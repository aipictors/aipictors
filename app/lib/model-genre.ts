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

export const MODEL_GENRES: ModelGenre[] = [
  "illustration",
  "semi-real",
  "real",
  "background",
  "other",
]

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
