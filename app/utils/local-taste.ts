/**
 * ログインしていない人の好み（この端末の中だけ。サーバーには送らない）
 *
 * 見た作品のタグを localStorage に数えておき、ホームの「あなたへのおすすめ」で、ホームに読み込んである作品を
 * 端末の中で並べ替える（サーバーへの問い合わせは増えない）。全年齢と R18 は別に数える（R18 を見ても全年齢の並びに混ぜない）。
 *
 * EU・EEA・英国・スイスからの閲覧は、端末に閲覧の記録を置くのに事前の同意が要る（ePrivacy 指令 5 条 3 項。
 * EDPB Guidelines 2/2023 で localStorage も対象、閲覧に合わせた並べ替えは「厳密に必要」に当たらない）ので、
 * 本人が「オンにする」を押すまで記録しない。ほかの地域は最初からオンで、いつでもオフ・消去できる。
 * 地域は Cloudflare の /cdn-cgi/trace（配信の拠点が返す。Worker を起動しない）で見る
 */

export type TasteMode = "G" | "R18"

/** 本人の選択（on / off）。選んでいなければ地域で決める */
const CHOICE_KEY = "aip.taste.choice"
const dataKey = (mode: TasteMode) => `aip.taste.v1.${mode}`

/** 覚えておくタグの数 */
const MAX_TAGS = 150
/** 1 日ごとに点数をこの割合にする（2 週間ほどで半分） */
const DAILY_DECAY = 0.95
/** 並べ替えに使い始める、見た作品の数 */
export const MIN_TASTE_VIEWS = 3

/** 端末に閲覧の記録を置くのに事前の同意が要る地域（EU・EEA・英国・スイス） */
const CONSENT_REQUIRED_COUNTRIES = new Set([
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR",
  "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK",
  "SI", "ES", "SE", "IS", "LI", "NO", "GB", "CH",
])

type TasteData = {
  /** タグ → 点数（見た作品 1 つで 1） */
  tags: Record<string, number>
  /** 見た作品の数 */
  views: number
  /** 最近見た作品（おすすめから外す） */
  seen: string[]
  /** 最後に点数を減らした時刻（ms） */
  decayedAt: number
}

export type TasteChoice = "on" | "off" | null

const storage = () => {
  try {
    return typeof window === "undefined" ? null : window.localStorage
  } catch {
    return null
  }
}

export function getTasteChoice(): TasteChoice {
  const value = storage()?.getItem(CHOICE_KEY)
  return value === "on" || value === "off" ? value : null
}

/** オン・オフを選ぶ。オフにしたら記録も消す */
export function setTasteChoice(choice: "on" | "off") {
  const store = storage()
  if (store === null) return
  store.setItem(CHOICE_KEY, choice)
  if (choice === "off") clearTaste()
  notify()
}

/** 覚えた好みを消す（全年齢・R18 とも） */
export function clearTaste() {
  const store = storage()
  store?.removeItem(dataKey("G"))
  store?.removeItem(dataKey("R18"))
  notify()
}

let regionPromise: Promise<boolean> | null = null

/** 今の閲覧が、端末に記録を置くのに同意の要る地域からか（分からなければ要るとみなす） */
export function isConsentRequiredRegion(): Promise<boolean> {
  if (regionPromise) return regionPromise
  regionPromise = fetch("/cdn-cgi/trace")
    .then((response) => (response.ok ? response.text() : ""))
    .then((text) => {
      const country = text.match(/^loc=([A-Z]{2})$/m)?.[1]
      return country === undefined || CONSENT_REQUIRED_COUNTRIES.has(country)
    })
    .catch(() => true)
  return regionPromise
}

/** 好みを覚えてよいか（本人がオンにした、または同意の要らない地域で、オフにしていない） */
export async function isTasteEnabled(): Promise<boolean> {
  const choice = getTasteChoice()
  if (choice !== null) return choice === "on"
  return !(await isConsentRequiredRegion())
}

const emptyTaste = (): TasteData => ({
  tags: {},
  views: 0,
  seen: [],
  decayedAt: Date.now(),
})

function readRaw(mode: TasteMode): TasteData {
  try {
    const raw = storage()?.getItem(dataKey(mode))
    if (!raw) return emptyTaste()
    const data = JSON.parse(raw) as Partial<TasteData>
    return {
      tags: data.tags ?? {},
      views: data.views ?? 0,
      seen: Array.isArray(data.seen) ? data.seen : [],
      decayedAt: data.decayedAt ?? Date.now(),
    }
  } catch {
    return emptyTaste()
  }
}

/** 日数に応じて点数を減らす（純粋な関数） */
export function decayTaste(data: TasteData, now: number): TasteData {
  const days = Math.floor((now - data.decayedAt) / 86_400_000)
  if (days <= 0) return data
  const factor = DAILY_DECAY ** days
  const tags: Record<string, number> = {}
  for (const [tag, score] of Object.entries(data.tags)) {
    const next = score * factor
    if (next >= 0.05) tags[tag] = next
  }
  return { ...data, tags, decayedAt: data.decayedAt + days * 86_400_000 }
}

/** 見た作品のタグを足す（純粋な関数）。タグは多い順に MAX_TAGS まで */
export function addTasteView(
  data: TasteData,
  workId: string,
  tags: string[],
  now: number,
): TasteData {
  const decayed = decayTaste(data, now)
  if (decayed.seen.includes(workId)) return decayed
  const next = { ...decayed.tags }
  const unique = [...new Set(tags.map((tag) => tag.trim()).filter(Boolean))]
  for (const tag of unique.slice(0, 20)) {
    next[tag] = (next[tag] ?? 0) + 1 / Math.sqrt(unique.length)
  }
  const kept = Object.entries(next)
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_TAGS)
  return {
    tags: Object.fromEntries(kept),
    views: decayed.views + 1,
    seen: [workId, ...decayed.seen].slice(0, 200),
    decayedAt: decayed.decayedAt,
  }
}

/** 作品を見たことを覚える（覚えてよいときだけ） */
export async function recordTasteView(
  mode: TasteMode,
  workId: string,
  tags: string[] | null | undefined,
) {
  if (!tags || tags.length === 0) return
  if (!(await isTasteEnabled())) return
  const store = storage()
  if (store === null) return
  const next = addTasteView(readRaw(mode), workId, tags, Date.now())
  try {
    store.setItem(dataKey(mode), JSON.stringify(next))
  } catch {
    // 保存できなくても閲覧は続ける
  }
}

/** 覚えた好み（減らした後）。記録が無ければ null */
export function readTaste(mode: TasteMode): TasteData | null {
  if (storage()?.getItem(dataKey(mode)) == null) return null
  return decayTaste(readRaw(mode), Date.now())
}

/** 作品の点数（タグの点数の合計。同じタグばかりにならないよう平方根で丸める） */
export function scoreWorkForTaste(
  tags: string[] | null | undefined,
  taste: TasteData,
) {
  let score = 0
  for (const tag of new Set(tags ?? [])) score += taste.tags[tag] ?? 0
  return Math.sqrt(score)
}

/** 好みに合う順に並べる（点数 0 と見た作品は外す。同じ点数は元の順） */
export function rankWorksForTaste<
  T extends { id: string; tagNames?: string[] | null },
>(works: T[], taste: TasteData, limit: number): T[] {
  const seen = new Set(taste.seen)
  return works
    .map((work, index) => ({
      work,
      index,
      score: seen.has(work.id) ? 0 : scoreWorkForTaste(work.tagNames, taste),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map((item) => item.work)
}

/* ───────── 変化の通知（同じタブの中で画面を更新する） ───────── */

const listeners = new Set<() => void>()

function notify() {
  for (const listener of listeners) listener()
}

export function subscribeTaste(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
