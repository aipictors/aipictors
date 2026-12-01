/**
 * 公式モデルのジャンル分け。D1 の category・type とモデル名から決める（D1 は変えない）
 * 将来 generator_parameters にジャンル列を足すときは、この表を読み替えるだけで済む
 */

export type ModelGenre =
  | "illustration"
  | "semi-real"
  | "real"
  | "background"
  | "other"
  | "r18-illustration"
  | "r18-real"

export const MODEL_GENRES: ModelGenre[] = [
  "illustration",
  "semi-real",
  "real",
  "background",
  "other",
  "r18-illustration",
  "r18-real",
]

/**
 * R18 向けのジャンル（R18 表示にしているログイン中の人にだけ出す）
 */
export const isR18Genre = (genre: ModelGenre) =>
  genre === "r18-illustration" || genre === "r18-real"

/**
 * R18 の絞り込みに入れるモデル（ファイル名の先頭。NSFW に対応した公式モデル）
 * D1 に R18 の印がないので、フロントの表で持つ。代表モデルを入れ替えたらここも足す
 */
export const R18_MODEL_NAMES: Record<
  "r18-illustration" | "r18-real",
  string[]
> = {
  "r18-illustration": [
    "oneObsession_15Noobai",
    "visionaryIllustrious_v3",
    "flanimeIllustriousXL",
    "mhillustrious_v10",
  ],
  "r18-real": ["cyberIllustrious_v12", "beretMixReal_v120VAE", "fudukiMix_v20"],
}

/**
 * ジャンルの絞り込みに合うか（R18 は表、それ以外は classifyModelGenre）
 */
export const matchesModelGenre = (model: GenreSource, genre: ModelGenre) => {
  if (genre === "r18-illustration" || genre === "r18-real") {
    return R18_MODEL_NAMES[genre].some((name) => model.name.startsWith(name))
  }
  return classifyModelGenre(model) === genre
}

type GenreSource = {
  name: string
  type?: string | null
  category?: string | null
}

/**
 * 名前でカテゴリを上書きするモデル（小文字の部分一致）
 */
const GENRE_BY_NAME: [string, ModelGenre][] = [
  ["realcartoon3d", "semi-real"],
  ["hotarubreedtypeasemi", "semi-real"],
  ["hotarubreedtypecsemi", "semi-real"],
  ["blazingdrive_", "semi-real"],
  ["beretmixreal", "real"],
  ["cyberrealisticxl", "real"],
  ["cyberillustrious", "real"],
  ["semirealmm", "semi-real"],
  ["moss_jibmix", "real"],
  ["moss_image", "other"],
  ["z_image", "other"],
]

const GENRE_BY_CATEGORY: Record<string, ModelGenre> = {
  ILLUSTRATION_GIRL: "illustration",
  ILLUSTRATION_BOY: "illustration",
  BIKINI_MODEL: "real",
  BACKGROUND: "background",
  ANIMAL: "other",
  FIGURE: "other",
  UNIVERSAL: "other",
}

export const classifyModelGenre = (model: GenreSource): ModelGenre => {
  const name = model.name.toLowerCase()
  for (const [part, genre] of GENRE_BY_NAME) {
    if (name.includes(part)) return genre
  }
  if (model.type === "FLUX" || model.type === "GEMINI") return "other"
  return GENRE_BY_CATEGORY[model.category ?? ""] ?? "illustration"
}

/**
 * R18 表示の人にだけ出すモデル（ファイル名・表示名の先頭。記号・大文字小文字は無視して比べる）
 */
const R18_MODEL_ONLY_NAMES = ["unholyDesireMix_v9", "cyberIllustrious_v12"]

const normalizeModelName = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]/g, "")

/**
 * R18 向けにだけ出すモデルか（R18 表示でない人の一覧・検索・詳細ページから隠す）
 * ファイル名（hash 付き）でも表示名（Unholy Desire Mix v9 (R18)）でも判定できる
 */
export const isR18OnlyModelName = (name: string | null | undefined) => {
  if (!name) return false
  const normalized = normalizeModelName(name)
  return R18_MODEL_ONLY_NAMES.some((part) =>
    normalized.startsWith(normalizeModelName(part)),
  )
}
