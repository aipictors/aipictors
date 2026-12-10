import {
  type Pose,
  type PoseJoint,
  poseJoints,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import { studioPoseLibraryManifestUrl } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-manifest-url"

/**
 * 3Dスタジオのポーズ集（モーションキャプチャから作った 7,000 種以上）の読み込み・復号・検索。
 *
 * データは git にもバンドルにも入れず、R2（assets.aipictors.com/generation/studio/poses/v1/）に置く。
 * ファイル名にハッシュが付いているので長期キャッシュできる。
 * - manifest（カテゴリ・名前の部品・出典。数 KB）: ポーズ集を開いたときに 1 回
 * - カテゴリの塊（1 ポーズ 40 バイト）: そのカテゴリを開いたときだけ
 * - 検索の索引（1 ポーズ 8 バイト）: 検索したとき・「AIで構図」で選ぶときだけ
 * 作り方は scripts/studio-pose-library/（README）
 */

/** 名前の部品（動作の言葉・体の形の言葉）: [日本語, 英語, Danbooru 風のタグ, 別名] */
export type StudioPoseWord = [string, string, string, string]

export type StudioPoseCategory = {
  id: string
  ja: string
  en: string
  /** そのカテゴリのポーズに付くタグ */
  tags: string
  count: number
  file: string
  bytes: number
}

export type StudioPoseSource = {
  name: string
  url: string
  license: string
  licenseUrl: string
  credit: string
}

export type StudioPoseManifest = {
  version: number
  total: number
  categories: StudioPoseCategory[]
  terms: StudioPoseWord[]
  mods: StudioPoseWord[]
  search: { file: string; bytes: number }
  sources: StudioPoseSource[]
}

/** 1 つのポーズ（カテゴリの塊から復号したもの） */
export type StudioLibraryPose = {
  /** 「lib:<カテゴリ>/<番号>」 */
  id: string
  categoryId: string
  index: number
  pose: Pose
  /** 床から浮かせる高さ（m、ジャンプ） */
  liftY: number
  /** 椅子に座る形（近くの椅子に合わせる） */
  isSeated: boolean
  isLying: boolean
  /** 床に座る・しゃがむ・ひざをつく */
  isFloor: boolean
  /** こぶしを握る */
  isFist: boolean
  term: number
  mods: number[]
}

/** 検索の索引の 1 件（数値は持たない） */
export type StudioPoseIndexEntry = {
  categoryIndex: number
  index: number
  term: number
  mods: number[]
}

export const studioPoseRecordBytes = 40
const searchRecordBytes = 8
const angleScale = 180 / 127
const noMod = 255

export const studioPoseFlags = {
  seated: 1,
  lying: 2,
  floor: 4,
  fist: 8,
} as const

const readMagic = (view: DataView, magic: string) => {
  for (let i = 0; i < 4; i++) {
    if (view.getUint8(i) !== magic.charCodeAt(i)) {
      throw new Error("pose library: bad file")
    }
  }
}

/** 33 個の角度（int8）→ ポーズ */
export const decodeStudioPose = (bytes: Int8Array, offset = 0): Pose => {
  const pose = {} as Pose
  poseJoints.forEach((joint: PoseJoint, index) => {
    const base = offset + index * 3
    pose[joint] = {
      pitch: round1(bytes[base] * angleScale),
      roll: round1(bytes[base + 1] * angleScale),
      yaw: round1(bytes[base + 2] * angleScale),
    }
  })
  return pose
}

/** ポーズ → 33 個の角度（int8。テストと作る道具の確認用） */
export const encodeStudioPose = (pose: Pose): Int8Array => {
  const out = new Int8Array(33)
  poseJoints.forEach((joint, index) => {
    const value = pose[joint]
    out[index * 3] = toInt8(value.pitch)
    out[index * 3 + 1] = toInt8(value.roll)
    out[index * 3 + 2] = toInt8(value.yaw)
  })
  return out
}

const toInt8 = (degrees: number) =>
  Math.max(-127, Math.min(127, Math.round(degrees / angleScale)))

const round1 = (value: number) => Math.round(value * 10) / 10

/** カテゴリの塊（"SPL1"・件数 u16・1 件のバイト数 u8・予備 u8、続いて 1 件 40 バイト）を読む */
export const decodeStudioPoseChunk = (
  buffer: ArrayBuffer,
  categoryId: string,
): StudioLibraryPose[] => {
  const view = new DataView(buffer)
  readMagic(view, "SPL1")
  const count = view.getUint16(4, true)
  const size = view.getUint8(6)
  const bytes = new Int8Array(buffer)
  const poses: StudioLibraryPose[] = []
  for (let index = 0; index < count; index++) {
    const base = 8 + index * size
    const flags = view.getUint8(base + 34)
    poses.push({
      id: `lib:${categoryId}/${index}`,
      categoryId,
      index,
      pose: decodeStudioPose(bytes, base),
      liftY: view.getUint8(base + 33) / 100,
      isSeated: (flags & studioPoseFlags.seated) !== 0,
      isLying: (flags & studioPoseFlags.lying) !== 0,
      isFloor: (flags & studioPoseFlags.floor) !== 0,
      isFist: (flags & studioPoseFlags.fist) !== 0,
      term: view.getUint16(base + 35, true),
      mods: [
        view.getUint8(base + 37),
        view.getUint8(base + 38),
        view.getUint8(base + 39),
      ].filter((mod) => mod !== noMod),
    })
  }
  return poses
}

/** 検索の索引（"SPS1"・件数 u32、続いて 1 件 8 バイト: カテゴリ u8・番号 u16・言葉 u16・形 u8×3） */
export const decodeStudioPoseIndex = (
  buffer: ArrayBuffer,
): StudioPoseIndexEntry[] => {
  const view = new DataView(buffer)
  readMagic(view, "SPS1")
  const count = view.getUint32(4, true)
  const entries: StudioPoseIndexEntry[] = []
  for (let i = 0; i < count; i++) {
    const base = 8 + i * searchRecordBytes
    entries.push({
      categoryIndex: view.getUint8(base),
      index: view.getUint16(base + 1, true),
      term: view.getUint16(base + 3, true),
      mods: [
        view.getUint8(base + 5),
        view.getUint8(base + 6),
        view.getUint8(base + 7),
      ].filter((mod) => mod !== noMod),
    })
  }
  return entries
}

/** ポーズの名前（日本語のときは日本語、それ以外は英語） */
export const formatStudioPoseName = (
  manifest: StudioPoseManifest,
  item: { term: number; mods: number[] },
  locale: string,
) => {
  const column = locale === "ja" ? 0 : 1
  const term = manifest.terms[item.term]?.[column] ?? ""
  const mods = item.mods
    .slice(0, 2)
    .map((mod) => manifest.mods[mod]?.[column])
    .filter((value): value is string => Boolean(value))
  if (mods.length === 0) return term
  return column === 0
    ? `${term}・${mods.join("・")}`
    : `${term}, ${mods.join(", ")}`
}

/** 生成のプロンプトに足せるタグ（カテゴリ・動作・形） */
export const findStudioPoseTags = (
  manifest: StudioPoseManifest,
  item: { categoryIndex: number; term: number; mods: number[] },
) => {
  const parts = [
    manifest.categories[item.categoryIndex]?.tags ?? "",
    manifest.terms[item.term]?.[2] ?? "",
    ...item.mods.map((mod) => manifest.mods[mod]?.[2] ?? ""),
  ]
  const seen = new Set<string>()
  const tags: string[] = []
  for (const part of parts) {
    for (const raw of part.split(",")) {
      const tag = raw.trim()
      if (tag !== "" && !seen.has(tag)) {
        seen.add(tag)
        tags.push(tag)
      }
    }
  }
  return tags
}

// ---------------------------------------------------------------- 検索

/** 全角・半角、大文字・小文字、カタカナ・ひらがなの違いをなくす */
export const normalizeStudioPoseText = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )
    .trim()

const wordHaystack = (word: StudioPoseWord) =>
  normalizeStudioPoseText(word.join(" "))

/**
 * 言葉でポーズを探す（空白で区切った言葉をすべて含むもの）。
 * 1 つの言葉はカテゴリ名・動作・体の形・タグ・別名のどれかに入っていればよい
 */
export const searchStudioPoses = (
  manifest: StudioPoseManifest,
  entries: StudioPoseIndexEntry[],
  query: string,
  limit = 2000,
): StudioPoseIndexEntry[] => {
  const words = normalizeStudioPoseText(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return []
  const termHay = manifest.terms.map(wordHaystack)
  const modHay = manifest.mods.map(wordHaystack)
  const catHay = manifest.categories.map((category) =>
    normalizeStudioPoseText(
      `${category.id} ${category.ja} ${category.en} ${category.tags}`,
    ),
  )
  // 英語の「arms up」などは続けて 1 つの言葉として探す（どこかの言葉に入っていれば）
  const allHay = [...termHay, ...modHay, ...catHay]
  const tokens: string[] = []
  for (let i = 0; i < words.length; ) {
    let end = i + 1
    for (let j = words.length; j > i + 1; j--) {
      const phrase = words.slice(i, j).join(" ")
      if (allHay.some((hay) => hay.includes(phrase))) {
        end = j
        break
      }
    }
    tokens.push(words.slice(i, end).join(" "))
    i = end
  }
  const sets = tokens.map((token) => ({
    terms: new Set(
      termHay.flatMap((hay, index) => (hay.includes(token) ? [index] : [])),
    ),
    mods: new Set(
      modHay.flatMap((hay, index) => (hay.includes(token) ? [index] : [])),
    ),
    cats: new Set(
      catHay.flatMap((hay, index) => (hay.includes(token) ? [index] : [])),
    ),
  }))
  const scored: { entry: StudioPoseIndexEntry; score: number }[] = []
  for (const entry of entries) {
    let score = 0
    let isMatch = true
    for (const set of sets) {
      if (set.terms.has(entry.term)) score += 3
      else if (entry.mods.some((mod) => set.mods.has(mod))) score += 2
      else if (set.cats.has(entry.categoryIndex)) score += 1
      else {
        isMatch = false
        break
      }
    }
    if (isMatch) scored.push({ entry, score })
  }
  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((item) => item.entry)
}

/** タグを言葉に分ける（"arms up, looking back" → ["arms up", "looking back", "arms", "up", ...]） */
const splitTagWords = (text: string) => {
  const phrases = normalizeStudioPoseText(text)
    .replace(/_/g, " ")
    .split(/[,、，\n]/)
    .map((value) => value.trim())
    .filter(Boolean)
  const words = phrases.flatMap((phrase) => phrase.split(/\s+/))
  return { phrases, words: words.filter((word) => word.length > 2) }
}

/**
 * 「AIで構図」の設計図のポーズの説明（タグ）に合うポーズを、合う順に並べる。
 * 7,000 の id は AI に送らず、AI が出したタグとカテゴリの候補からこちらで選ぶ（原価が増えない）
 * @param categoryIds 選んでよいカテゴリ（座る・寝るなど、プリセットの種類と同じ形のもの）
 * @param seed 同じ点数のときの選び方（同じ設計図なら同じポーズ）
 */
export const rankStudioPosesByTags = (
  manifest: StudioPoseManifest,
  entries: StudioPoseIndexEntry[],
  props: { tags: string; categoryIds: string[]; seed?: number; limit?: number },
): { entry: StudioPoseIndexEntry; score: number }[] => {
  const { phrases, words } = splitTagWords(props.tags)
  if (phrases.length === 0) return []
  const allowed = new Set(
    props.categoryIds
      .map((id) => manifest.categories.findIndex((item) => item.id === id))
      .filter((index) => index >= 0),
  )
  const scoreWord = (word: StudioPoseWord | undefined) => {
    if (word === undefined) return 0
    const tags = splitTagWords(`${word[1]}, ${word[2]}, ${word[3]}`)
    let score = 0
    for (const phrase of phrases) {
      if (tags.phrases.includes(phrase)) score += 3
    }
    for (const value of words) {
      if (tags.words.includes(value)) score += 1
    }
    return score
  }
  const termScores = manifest.terms.map(scoreWord)
  const modScores = manifest.mods.map(scoreWord)
  const seed = props.seed ?? 0
  const scored: { entry: StudioPoseIndexEntry; score: number; tie: number }[] =
    []
  for (const entry of entries) {
    if (allowed.size > 0 && !allowed.has(entry.categoryIndex)) continue
    const score =
      (termScores[entry.term] ?? 0) * 1.5 +
      entry.mods.reduce((sum, mod) => sum + (modScores[mod] ?? 0), 0)
    if (score <= 0) continue
    scored.push({
      entry,
      score,
      tie: hash32(seed, entry.categoryIndex * 65536 + entry.index),
    })
  }
  scored.sort((a, b) => b.score - a.score || a.tie - b.tie)
  return scored
    .slice(0, props.limit ?? 12)
    .map(({ entry, score }) => ({ entry, score }))
}

const hash32 = (a: number, b: number) => {
  let h = (a * 0x9e3779b1) ^ (b * 0x85ebca6b)
  h = Math.imul(h ^ (h >>> 16), 0x7feb352d)
  h = Math.imul(h ^ (h >>> 15), 0x846ca68b)
  return (h ^ (h >>> 16)) >>> 0
}

// ---------------------------------------------------------------- 読み込み（メモリに 1 回だけ）

const baseUrl = studioPoseLibraryManifestUrl.slice(
  0,
  studioPoseLibraryManifestUrl.lastIndexOf("/") + 1,
)

let manifestPromise: Promise<StudioPoseManifest> | null = null
const chunkPromises = new Map<string, Promise<StudioLibraryPose[]>>()
let indexPromise: Promise<StudioPoseIndexEntry[]> | null = null

const fetchOk = async (url: string) => {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`pose library: ${response.status}`)
  return response
}

/** 失敗したら次に呼んだときにもう一度読む */
const retryable = <T>(load: () => Promise<T>, clear: () => void): Promise<T> =>
  load().catch((error) => {
    clear()
    throw error
  })

export const loadStudioPoseManifest = () => {
  if (manifestPromise === null) {
    manifestPromise = retryable(
      async () =>
        (await (
          await fetchOk(studioPoseLibraryManifestUrl)
        ).json()) as StudioPoseManifest,
      () => {
        manifestPromise = null
      },
    )
  }
  return manifestPromise
}

export const loadStudioPoseCategory = async (categoryId: string) => {
  const cached = chunkPromises.get(categoryId)
  if (cached) return cached
  const promise = retryable(
    async () => {
      const manifest = await loadStudioPoseManifest()
      const category = manifest.categories.find(
        (item) => item.id === categoryId,
      )
      if (category === undefined) return []
      const buffer = await (
        await fetchOk(`${baseUrl}${category.file}`)
      ).arrayBuffer()
      return decodeStudioPoseChunk(buffer, categoryId)
    },
    () => {
      chunkPromises.delete(categoryId)
    },
  )
  chunkPromises.set(categoryId, promise)
  return promise
}

export const loadStudioPoseIndex = () => {
  if (indexPromise === null) {
    indexPromise = retryable(
      async () => {
        const manifest = await loadStudioPoseManifest()
        const buffer = await (
          await fetchOk(`${baseUrl}${manifest.search.file}`)
        ).arrayBuffer()
        return decodeStudioPoseIndex(buffer)
      },
      () => {
        indexPromise = null
      },
    )
  }
  return indexPromise
}

/** 「lib:<カテゴリ>/<番号>」のポーズ */
export const loadStudioLibraryPose = async (id: string) => {
  const match = /^lib:([a-z-]+)\/(\d+)$/.exec(id)
  if (match === null) return null
  const poses = await loadStudioPoseCategory(match[1])
  return poses[Number(match[2])] ?? null
}
