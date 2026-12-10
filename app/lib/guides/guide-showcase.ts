import showcase from "~/lib/guides/guide-showcase.json"

/**
 * 解説記事の作例の画像（Aipictors の生成機の公式モデルで作った全年齢の画像）。
 * 作り方は scripts/guide-showcase/（呪文・モデル・seed は guide-showcase.json に残す）
 */
export type GuideImage = {
  id: string
  width: number
  height: number
  /** 置いてある幅（{id}-{seed}-{幅}.webp） */
  widths: number[]
  modelId: string
  model: string
  prompt: string
  negativePrompt: string
  seed: number
}

const PUBLIC_PREFIX = "https://assets.aipictors.com/seo/guides"

const IMAGES = showcase.images as Record<string, GuideImage>

export const findGuideImage = (id: string): GuideImage | null =>
  IMAGES[id] ?? null

export const toGuideImageUrl = (image: GuideImage, width: number) =>
  `${PUBLIC_PREFIX}/${image.id}-${image.seed}-${width}.webp`

/** <img> の src（いちばん小さい幅）・srcSet */
export const toGuideImageSources = (image: GuideImage) => {
  const widths = [...image.widths].sort((a, b) => a - b)
  return {
    src: toGuideImageUrl(image, widths[0] ?? image.width),
    srcSet: widths
      .map((width) => `${toGuideImageUrl(image, width)} ${width}w`)
      .join(", "),
  }
}

/** 作例と同じモデル・呪文を入れた状態で生成画面を開く URL（/generation/nsfw の作例と同じ） */
export const toGuideGenerationUrl = (image: GuideImage) => {
  const params = new URLSearchParams({
    model: image.modelId,
    prompts: image.prompt,
    negativeprompts: image.negativePrompt,
  })
  return `/generation?${params.toString()}`
}

/** SNS のカード用の 1200x630 の JPEG（カバー画像だけ。LINE などは WebP を出さないため） */
export const toGuideOgImageUrl = (image: GuideImage) =>
  `${PUBLIC_PREFIX}/${image.id}-${image.seed}-og.jpg`
