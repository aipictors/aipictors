import { parse as parseValibot, safeParse } from "valibot"
import {
  literal,
  nullable,
  number,
  object,
  optional,
  string,
  union,
} from "valibot"

/**
 * 生成の構成の URL（/generation/recipe/:id）の中身。
 * 生成設定と、3D スタジオで作ったときはそのときのシーン（人形・ポーズ・光源・カメラ）を丸ごと持つ。
 * 保存は aipictors-api の generation_recipes（routes/generation-recipes.ts）
 */
export const generationRecipeConfigSchema = object({
  modelId: string(),
  modelType: string(),
  steps: number(),
  sampler: string(),
  scheduler: optional(nullable(string())),
  scale: number(),
  vae: optional(nullable(string())),
  clipSkip: number(),
  prompt: string(),
  negativePrompt: string(),
  seed: number(),
  sizeType: string(),
  width: optional(nullable(number())),
  height: optional(nullable(number())),
  /** みんなのモデル（チェックポイント）で生成したとき、そのモデルの ID */
  userCheckpointModelId: optional(nullable(string())),
})

export const generationRecipeSchema = object({
  v: literal(1),
  kind: union([literal("studio"), literal("generation")]),
  config: generationRecipeConfigSchema,
  /** 3D スタジオのシーン（StudioScene の JSON 文字列） */
  sceneJson: optional(nullable(string())),
  /** 作ったときの画像（一覧や確認の表示用。生成には使わない） */
  imageUrl: optional(nullable(string())),
})

export type GenerationRecipe = ReturnType<
  typeof parseValibot<typeof generationRecipeSchema>
>

export const parseGenerationRecipe = (value: unknown) => {
  const result = safeParse(generationRecipeSchema, value)
  return result.success ? result.output : null
}

/** URL の ?recipe= の形（英小文字と数字） */
export const isGenerationRecipeId = (value: string | null): value is string =>
  value !== null && /^[a-z0-9]{6,16}$/.test(value)

export const toGenerationRecipeUrl = (id: string) =>
  `https://www.aipictors.com/generation/recipe/${id}`

/** 公開の API から中身を読む（ログイン不要） */
export const fetchGenerationRecipe = async (id: string) => {
  const response = await fetch(
    `/api/generation-recipes?id=${encodeURIComponent(id)}`,
  )
  if (!response.ok) return null
  const json = (await response.json()) as {
    data?: { kind: string; data: unknown } | null
  }
  return parseGenerationRecipe(json.data?.data ?? null)
}
