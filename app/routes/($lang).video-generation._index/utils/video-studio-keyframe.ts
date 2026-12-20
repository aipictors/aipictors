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

/** 画風から使うモデルを選ぶ（登録されていなければ null） */
export const findStudioModel = <T extends ImageModel>(
  genre: StudioGenre,
  models: T[],
) => findRepresentativeModel(genre, models)

/** シーンの絵の生成の入力（CreateImageGenerationTaskInput） */
export const toStudioKeyframeInput = (props: {
  model: ImageModel
  genre: StudioGenre
  aspect: StudioAspect
  /** 登場人物の見た目のタグ + シーンのタグ */
  imagePrompt: string
  seed: number
}) => {
  const settings = settingsForRepresentative(props.genre, props.model.name)
  return {
    count: 1,
    model: props.model.name,
    vae: settings.vae ?? modelVae(props.model.type),
    prompt: addQualityPrompt(props.imagePrompt, settings.qualityPrompt),
    // 動画は全年齢だけなので、ネガティブに nsfw を入れたおすすめ設定のまま
    negativePrompt: settings.negativePrompt,
    seed: props.seed,
    steps: settings.steps,
    scale: settings.scale,
    sampler: settings.sampler,
    scheduler: settings.scheduler,
    clipSkip: settings.clipSkip,
    isPromptGenerationEnabled: false,
    type: "TEXT_TO_IMAGE" as const,
    t2tImageUrl: "",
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
    steps: settingsForRepresentative(props.genre, props.model.name).steps,
  })

/** シーンの絵の Seed（同じ作品は近い Seed で絵柄をそろえる。描き直しはランダム） */
export const studioSceneSeed = (projectSeed: number, index: number) =>
  (projectSeed + index * 7919) % 2147483647

export const randomStudioSeed = () => Math.floor(Math.random() * 2147483646)
