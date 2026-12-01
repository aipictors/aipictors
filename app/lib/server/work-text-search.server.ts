import { TEXT_SEARCH_COUNT_LIMIT } from "~/lib/work-text-search-constants"

/**
 * 作品のタイトル・説明・タグの部分一致検索（Cloudflare D1 の検索用データベース aipictors-search）
 *
 * MySQL の LIKE '%…%' は全件を読むので重く、使っていなかった。
 * 公開中の作品のタイトル・英語タイトル・説明（先頭 300 文字）・タグ（スペース区切り）を D1 に写し、
 * FTS5 の trigram で 3 文字以上は索引から、2 文字以下はタイトルだけを LIKE で探す。
 * D1 には ID の並びだけを聞き、作品の中身は GraphQL から取る（削除・非公開になった作品はそこで落ちる）。
 * 同期は aipic サーバーの cron（scripts/search-index/sync-works.sh）で行う。
 */

type D1Like = {
  prepare(sql: string): {
    bind(...values: unknown[]): {
      all<T = Record<string, unknown>>(): Promise<{
        results: T[]
        meta?: { rows_read?: number }
      }>
      first<T = Record<string, unknown>>(): Promise<T | null>
    }
  }
}

/** MySQL の ageLimit（0: 全年齢, 3: R15, 1: R18, 2: R18G） */
const RATING_CODES: Record<"G" | "R15" | "R18", number[]> = {
  G: [0],
  R15: [3],
  R18: [1, 2],
}

export const getSearchDb = (context: unknown): D1Like | null => {
  const env = (context as { cloudflare?: { env?: Record<string, unknown> } })
    ?.cloudflare?.env
  const db = env?.SEARCH_DB
  return db && typeof (db as D1Like).prepare === "function"
    ? (db as D1Like)
    : null
}

/** 短い語の検索結果を置く KV（ページの共有キャッシュと同じ namespace） */
export const getSearchCacheKv = (context: unknown): SearchCacheKv | null => {
  const env = (context as { cloudflare?: { env?: Record<string, unknown> } })
    ?.cloudflare?.env
  const kv = env?.PAGE_CACHE
  return kv && typeof (kv as SearchCacheKv).get === "function"
    ? (kv as SearchCacheKv)
    : null
}

/** popular: タイトルに含むものを先にしていいね順、new / old: 投稿日順 */
export type WorkTextSearchOrder = "popular" | "new" | "old"

const toDateOrderSql = (order: WorkTextSearchOrder, column: string) =>
  order === "old" ? `${column} ASC` : `${column} DESC`

/**
 * D1 がまれに 40 秒以上応答しないことがあり、検索ページ全体が表示されなくなっていた。
 * 待つのはこの時間までにして、間に合わなければ失敗扱いにする（呼び出し側はタイトル・説明の結果なしで表示する）
 */
const TEXT_SEARCH_TIMEOUT_MS = 3000

export function searchWorkIdsByText(props: {
  db: D1Like
  kv?: SearchCacheKv | null
  query: string
  rating: "G" | "R15" | "R18"
  order?: WorkTextSearchOrder
  offset: number
  limit: number
  skipShortScan?: boolean
}): Promise<{ ids: string[]; count: number }> {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(
      () => reject(new Error("text search timed out")),
      TEXT_SEARCH_TIMEOUT_MS,
    )
  })
  return Promise.race([queryWorkIdsByText(props), timeout]).finally(() => {
    clearTimeout(timer)
  })
}

/**
 * 検索結果の ID をデータセンターの中で使い回す（FTS は 10 分、LIKE の全件読みは 1 日）。
 * 2 文字以下の語は trigram が使えず、1 回で約 66 万行読む（一覧と件数でページごとに 2 回）。
 * 上位をまとめて 1 回だけ読み、件数とどのページもその結果から返す。
 * LIKE の結果は全拠点共通の KV にも置く（読み直しが高いので）。
 */
const SEARCH_CACHE_ORIGIN = "https://www.aipictors.com/__cache/text-search/"
const FTS_CACHE_TTL_SECONDS = 60 * 10
/**
 * 2 文字以下の語で読む作品の上限（いいね順・投稿日順の上位。全件は 1 回 71 万行）。
 * 結果は上位 1,000 件までなので、上位 4 万件から探せば足りる（15 万件だと語ごとに 1 回 15 万行で、search DB の読み取りの 6 割だった）
 */
const SHORT_WORD_SCAN_LIMIT = 40_000
/** 2 文字以下の語の結果は 1 日使い回す（語・年齢・並び順の組み合わせが多く、6 時間だと読み直しが多い） */
const LIKE_CACHE_TTL_SECONDS = 60 * 60 * 24
/**
 * 3 文字以上でも、よく出る語（タグにもある語など）は当たる作品が多く 1 回 20 万行以上読む。
 * 読んだ行数が多かったものは全拠点共通の KV にも置き、6 時間使い回す
 */
const HEAVY_FTS_ROWS = 20_000
const HEAVY_FTS_CACHE_TTL_SECONDS = 60 * 60 * 6

type SearchCacheKv = {
  get(key: string): Promise<string | null>
  put(
    key: string,
    value: string,
    options: { expirationTtl: number },
  ): Promise<void>
}

const getEdgeCache = () =>
  (globalThis as unknown as { caches?: { default?: Cache } }).caches?.default

const toSearchCacheKey = async (key: string) => {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(key),
  )
  return [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
}

async function cachedSearchIds(props: {
  key: string
  ttlSeconds: number
  kv?: SearchCacheKv | null
  /** false なら読んだ行数が多かったときだけ KV に置く */
  shareAll: boolean
  load: () => Promise<{ ids: number[]; rowsRead: number }>
}): Promise<number[]> {
  const hash = await toSearchCacheKey(props.key)
  const url = `${SEARCH_CACHE_ORIGIN}${hash}`
  const cache = getEdgeCache()
  const putEdge = async (body: string, ttlSeconds = props.ttlSeconds) => {
    await cache
      ?.put(
        url,
        new Response(body, {
          headers: {
            "content-type": "application/json",
            "cache-control": `public, max-age=${ttlSeconds}`,
          },
        }),
      )
      .catch(() => undefined)
  }
  const hit = await cache?.match(url).catch(() => undefined)
  if (hit) {
    return (await hit.json()) as number[]
  }
  const shared = await props.kv?.get(`text-search:${hash}`).catch(() => null)
  if (shared) {
    await putEdge(shared)
    return JSON.parse(shared) as number[]
  }
  const { ids, rowsRead } = await props.load()
  const body = JSON.stringify(ids)
  const share = props.shareAll || rowsRead >= HEAVY_FTS_ROWS
  const ttlSeconds = props.shareAll
    ? props.ttlSeconds
    : share
      ? HEAVY_FTS_CACHE_TTL_SECONDS
      : props.ttlSeconds
  await putEdge(body, ttlSeconds)
  if (share) {
    await props.kv
      ?.put(`text-search:${hash}`, body, { expirationTtl: ttlSeconds })
      .catch(() => undefined)
  }
  return ids
}

/** 1 回の検索で使う語の数の上限 */
const MAX_SEARCH_WORDS = 5

/**
 * 検索語を空白（半角・全角）で区切った語の並びにする（同じ語は 1 つ、先頭の # は外す）。
 * 語が 2 つ以上なら、すべての語に当たる作品だけを返す（AND）
 */
export const splitSearchWords = (query: string) => {
  const words: string[] = []
  for (const raw of query
    .trim()
    .slice(0, 100)
    .split(/[\s　]+/)) {
    const word = raw.replace(/^[#＃]+/, "")
    if (word.length > 0 && !words.includes(word)) words.push(word)
  }
  return words.slice(0, MAX_SEARCH_WORDS)
}

/** 作品名・キャラ名の別名を引くときの形（search DB の name_aliases と同じ: NFKC・小文字） */
export const toNameAlias = (word: string) =>
  word.normalize("NFKC").toLowerCase().trim()

async function queryWorkIdsByText(props: {
  db: D1Like
  kv?: SearchCacheKv | null
  query: string
  rating: "G" | "R15" | "R18"
  order?: WorkTextSearchOrder
  offset: number
  limit: number
  skipShortScan?: boolean
}): Promise<{ ids: string[]; count: number }> {
  const words = splitSearchWords(props.query.slice(0, 100))
  if (words.length === 0) {
    return { ids: [], count: 0 }
  }
  const ratings = RATING_CODES[props.rating]
  const order = props.order ?? "popular"
  // 投稿日順で公開前の予約投稿が先頭に来ると、GraphQL で落ちてページが欠ける
  const isDateOrder = order !== "popular"
  const nowSeconds = Math.floor(Date.now() / 1000)
  const ratingPlaceholders = ratings.map(() => "?").join(",")
  const toLike = (word: string) =>
    `%${word.replace(/[\\%_]/g, (c) => `\\${c}`)}%`
  const likePattern = toLike(words[0] as string)

  // trigram は 3 文字以上でないと使えない。語が複数なら、1 つでも 3 文字以上の語があれば索引から絞る
  const isLong = (word: string) => Array.from(word).length >= 3
  const useFts = words.some(isLong)
  // クローラーには 2 文字以下の全文検索はしない（タグの一致は別に出る）
  if (!useFts && props.skipShortScan) {
    return { ids: [], count: 0 }
  }
  // 作品名・キャラ名の印（「ほむら」→ プロンプトに akemi homura と書いた作品も）。表は system の lib/work-name-keys.ts が作る
  const aliasMatch = (column: string) =>
    `${column} IN (SELECT work_id FROM work_name_keys WHERE concept IN (SELECT concept FROM name_aliases WHERE alias = ?))`
  // 語ごとの条件（すべて AND）。3 文字以上はタイトル・説明の索引とタグの索引、2 文字以下は列の LIKE
  const wordConditions = words.map((word) =>
    isLong(word)
      ? {
          sql: `(w.id IN (SELECT rowid FROM works_fts WHERE works_fts MATCH ?)
        OR w.id IN (SELECT rowid FROM works_tags_fts WHERE works_tags_fts MATCH ?)
        OR ${aliasMatch("w.id")})`,
          params: [
            `"${word.replace(/"/g, '""')}"`,
            `"${word.replace(/"/g, '""')}"`,
            toNameAlias(word),
          ],
        }
      : {
          sql: `(w.title LIKE ? ESCAPE '\\' OR w.en_title LIKE ? ESCAPE '\\' OR w.tags LIKE ? ESCAPE '\\' OR ${aliasMatch("w.id")})`,
          params: [toLike(word), toLike(word), toLike(word), toNameAlias(word)],
        },
  )
  const matchedIds = wordConditions.map((c) => c.sql).join("\n        AND ")
  const matchedParams = wordConditions.flatMap((c) => c.params)

  const selectIds = (limit: number, offset: number) =>
    useFts
      ? props.db
          .prepare(
            `SELECT w.id AS id FROM works w
           WHERE ${matchedIds} AND w.rating IN (${ratingPlaceholders})
             ${isDateOrder ? "AND w.created_at <= ?" : ""}
           ORDER BY ${
             order === "popular"
               ? "(w.title LIKE ? ESCAPE '\\') DESC, w.likes DESC"
               : toDateOrderSql(order, "w.created_at")
           }
           LIMIT ? OFFSET ?`,
          )
          .bind(
            ...matchedParams,
            ...ratings,
            ...(isDateOrder ? [nowSeconds] : [likePattern]),
            limit,
            offset,
          )
          .all<{ id: number }>()
      : props.db
          .prepare(
            `SELECT id FROM (
              SELECT id, title, en_title, tags, rating, likes, created_at FROM works
               ORDER BY ${order === "popular" ? "likes DESC" : toDateOrderSql(order, "created_at")}
               LIMIT ${SHORT_WORD_SCAN_LIMIT}
            ) AS w
          WHERE ${matchedIds}
            AND rating IN (${ratingPlaceholders})
            ${isDateOrder ? "AND created_at <= ?" : ""}
          ORDER BY ${
            order === "popular"
              ? "likes DESC"
              : toDateOrderSql(order, "created_at")
          } LIMIT ? OFFSET ?`,
          )
          .bind(
            ...matchedParams,
            ...ratings,
            ...(isDateOrder ? [nowSeconds] : []),
            limit,
            offset,
          )
          .all<{ id: number }>()

  if (props.offset + props.limit <= TEXT_SEARCH_COUNT_LIMIT) {
    const ids = await cachedSearchIds({
      key: JSON.stringify([words.join(" "), props.rating, order, "v2"]),
      ttlSeconds: useFts ? FTS_CACHE_TTL_SECONDS : LIKE_CACHE_TTL_SECONDS,
      kv: props.kv,
      shareAll: !useFts,
      load: async () => {
        const result = await selectIds(TEXT_SEARCH_COUNT_LIMIT, 0)
        return {
          ids: result.results.map((row) => row.id),
          rowsRead: result.meta?.rows_read ?? 0,
        }
      },
    })
    return {
      ids: ids
        .slice(props.offset, props.offset + props.limit)
        .map((id) => String(id)),
      count: ids.length,
    }
  }

  // 2 文字以下は全件を読むことになるので、候補の範囲より先のページは探さない
  if (!useFts) {
    return { ids: [], count: TEXT_SEARCH_COUNT_LIMIT }
  }

  const countSql = `SELECT count(*) AS c FROM (
             SELECT 1 FROM works w
              WHERE ${matchedIds} AND w.rating IN (${ratingPlaceholders})
              LIMIT ${TEXT_SEARCH_COUNT_LIMIT})`
  const [rows, countRow] = await Promise.all([
    selectIds(props.limit, props.offset),
    props.db
      .prepare(countSql)
      .bind(...matchedParams, ...ratings)
      .first<{ c: number }>(),
  ])
  return {
    ids: rows.results.map((row) => String(row.id)),
    count: countRow?.c ?? 0,
  }
}
