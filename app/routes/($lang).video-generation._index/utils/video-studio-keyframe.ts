import { addQualityPrompt } from "~/lib/user-models/recommended-prompts"
import { calcGenerationModelCoinCost } from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import {
  findRepresentativeModel,
  settingsForRepresentative,
} from "~/routes/($lang).generation._index/utils/representative-models"
import type {
  StudioAspect,
  StudioGenre,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

/**
 * 長い動画のシーンの最初の絵（キーフレーム）を、今までの画像生成（GraphQL の createImageGenerationTask）で作るための入力。
 * モデルは「イラスト」「セミリアル」「リアル」の代表モデルとおすすめ設定（生成画面のボタンと同じ）。
 * 動画は絵の縦横で作られるので、絵は動画と同じ縦横の SDXL の大きさにする
 */

type ImageModel = { id: string; name: string; type: string }

/** 縦横ごとの絵の大きさ（SDXL で約 100 万画素。種類にない 16:9・9:16 は幅・高さで指定） */
export const STUDIO_KEYFRAME_SIZES: Record<
  StudioAspect,
  { sizeType: string } | { width: number; height: number }
> = {
  "16:9": { width: 1344, height: 768 },
  "3:2": { sizeType: "SD3_1216_832" },
  "4:3": { sizeType: "SD3_1152_896" },
  "1:1": { sizeType: "SD3_1024_1024" },
  "3:4": { sizeType: "SD3_896_1152" },
  "2:3": { sizeType: "SD3_832_1216" },
  "9:16": { width: 768, height: 1344 },
}

/** コインの計算に使う大きさの種類（幅・高さ指定は CUSTOM_幅_高さ） */
export const studioKeyframeSizeType = (aspect: StudioAspect) => {
  const size = STUDIO_KEYFRAME_SIZES[aspect]
  return "sizeType" in size
    ? size.sizeType
    : `CUSTOM_${size.width}_${size.height}`
}

const modelVae = (modelType: string) =>
  modelType === "SDXL" ? "sdxl_vae" : "vae-ft-mse-840000-ema-pruned"

/** アニメは Anima（登録されていれば）。名前は DiT の登録名 anima.safetensors */
const isAnima = (model: ImageModel) => /^anima\.safetensors/i.test(model.name)

/** Anima のおすすめ設定（生成サーバーの DIT_MODELS の範囲: 20〜50 段・CFG 3〜6） */
const ANIMA_SETTINGS = {
  steps: 30,
  scale: 4.5,
  sampler: "Euler a",
  scheduler: null,
  clipSkip: 2,
  vae: "",
  qualityPrompt: "masterpiece, best quality, score_8, anime",
  negativePrompt:
    "worst quality, low quality, score_1, score_2, score_3, nsfw, blurry, bad anatomy, bad hands, extra fingers, watermark, text",
}

/** テイストから使うモデルを選ぶ（アニメは Anima があれば Anima。登録されていなければ null） */
export const findStudioModel = <T extends ImageModel>(
  genre: StudioGenre,
  models: T[],
) => {
  if (genre === "illustration") {
    const anima = models.find(isAnima)
    if (anima) return anima
  }
  return findRepresentativeModel(genre, models)
}

const studioSettings = (genre: StudioGenre, model: ImageModel) =>
  isAnima(model) ? ANIMA_SETTINGS : settingsForRepresentative(genre, model.name)

/** 最後の絵を最初の絵から描き直すときの変化の強さ（人物・背景・構図を残してポーズと表情を変える。0.6 だと構図まで変わることがあった） */
export const STUDIO_END_FRAME_DENOISE = 0.5
/** 中割りの描き直しの強さ（最初の絵と最後の絵の間の姿。最後の絵より弱く） */
export const STUDIO_MID_FRAME_DENOISE = 0.4

/** シーンの絵の生成の入力（CreateImageGenerationTaskInput） */
export const toStudioKeyframeInput = (props: {
  model: ImageModel
  genre: StudioGenre
  aspect: StudioAspect
  /** 登場人物の見た目のタグ + シーンのタグ */
  imagePrompt: string
  seed: number
  /** 最後の絵: 最初の絵から描き直す（img2img）。無ければ文章から */
  sourceImageUrl?: string | null
  /** 描き直しの強さ（無ければ最後の絵と同じ） */
  denoise?: number
  /** NSFW の作品: ネガティブの nsfw を外す */
  nsfw?: boolean
}) => {
  const settings = studioSettings(props.genre, props.model)
  const isImageToImage = Boolean(props.sourceImageUrl)
  return {
    count: 1,
    model: props.model.name,
    vae: settings.vae ?? modelVae(props.model.type),
    prompt: addQualityPrompt(props.imagePrompt, settings.qualityPrompt),
    // 動画は全年齢だけなので、ネガティブに nsfw を入れたおすすめ設定のまま
    negativePrompt: props.nsfw
      ? settings.negativePrompt.replace(/\bnsfw\b,?\s*/gi, "")
      : settings.negativePrompt,
    seed: props.seed,
    steps: settings.steps,
    scale: settings.scale,
    sampler: settings.sampler,
    scheduler: settings.scheduler,
    clipSkip: settings.clipSkip,
    isPromptGenerationEnabled: false,
    type: isImageToImage
      ? ("IMAGE_TO_IMAGE" as const)
      : ("TEXT_TO_IMAGE" as const),
    t2tImageUrl: props.sourceImageUrl ?? "",
    ...(isImageToImage
      ? {
          t2tDenoisingStrengthSize: String(
            props.denoise ?? STUDIO_END_FRAME_DENOISE,
          ),
        }
      : {}),
    controlNetImageUrl: null,
    ...STUDIO_KEYFRAME_SIZES[props.aspect],
  }
}

/** 1 枚のコイン（生成ボタンと同じ計算） */
export const studioKeyframeCoins = (props: {
  model: ImageModel
  genre: StudioGenre
  aspect: StudioAspect
}) =>
  calcGenerationModelCoinCost({
    modelKey: props.model.name,
    modelType: props.model.type,
    generationType: "TEXT_TO_IMAGE",
    upscaleSize: null,
    sizeType: studioKeyframeSizeType(props.aspect),
    steps: studioSettings(props.genre, props.model).steps,
  })

/** シーンの絵の Seed（同じ作品は近い Seed で絵柄をそろえる。描き直しはランダム） */
export const studioSceneSeed = (projectSeed: number, index: number) =>
  (projectSeed + index * 7919) % 2147483647

export const randomStudioSeed = () => Math.floor(Math.random() * 2147483646)
