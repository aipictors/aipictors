import {
  officialCheckpointLoraFamily,
  officialLoraFamily,
} from "~/lib/user-models/lora-compat"
import {
  addNegativePrompt,
  addQualityPrompt,
} from "~/lib/user-models/recommended-prompts"
import { findControlNetModelName } from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
  isBatchCoinDiscountModel,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import {
  findRepresentativeModel,
  REPRESENTATIVE_MODELS,
  type RepresentativeGenre,
  type RepresentativeSettings,
  settingsForRepresentative,
} from "~/routes/($lang).generation._index/utils/representative-models"
import type {
  GenerationChatMode,
  GenerationChatProposal,
} from "~/routes/($lang).generation_.chat/types/generation-chat"

/**
 * 対話の提案（AI が返したもの）を、生成画面の設定に入れる内容にする。
 * AI の答えはそのまま信じず、ここでもう一度確かめる（知らないモデル・LoRA は使わない、モデルに合わない LoRA は外す、
 * プランの LoRA の数まで、画像が無いのに画像を使うモードにしない）。生成は今までの生成の仕組みで頼む
 */

export type ChatModel = {
  id: string
  name: string
  displayName: string
  type: string
}

export type ChatLora = {
  name: string
  triggerWord: string | null
}

export type ChatReference =
  | { kind: "none" }
  | { kind: "i2i"; strength: number }
  | {
      kind: "controlnet"
      module: string
      model: string
      weight: number
    }

export type ChatGenerationPlan = {
  model: ChatModel
  /** 今のモデルから変わるか（変わるときはモデルに合うおすすめの設定も入れる） */
  isModelChanged: boolean
  settings: RepresentativeSettings
  sizeType: string
  promptText: string
  negativePromptText: string
  loras: { name: string; weight: number }[]
  /** モデルに合わない・数を超えたので外した LoRA */
  droppedLoras: string[]
  reference: ChatReference
  mode: GenerationChatMode
}

export type ChatGenerationPlanError =
  | "no_model"
  | "needs_image"
  | "controlnet_unsupported"

/**
 * 対話で選べるモデル（SD1.5・SDXL。DiT・Gemini・FLUX は外す。R18 向けのモデルも選べる）。
 * Gemini・MOSS などコインが何倍もかかるモデルを AI が選ばないようにする
 */
export const isChatSelectableModel = (model: {
  name: string
  displayName: string
  type: string
}): boolean => {
  if (model.type !== "SD1" && model.type !== "SDXL") return false
  if (findDitModelLabel(model.name) !== null) return false
  return true
}

/** R18（成人向け）向けのモデルか（名前に R18 が入る）。対話の最初のモデルには選ばない */
export const isR18Model = (model: { displayName: string }): boolean =>
  /R18/i.test(model.displayName)

const sd1IllustrationSettings: RepresentativeSettings = {
  sizeType: "SD1_512_768",
  sampler: "DPM++ 2M",
  scheduler: "Karras",
  steps: 25,
  scale: 7,
  clipSkip: 2,
  vae: null,
  qualityPrompt: "masterpiece, best quality",
  negativePrompt:
    "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark",
}

const chatGenres: RepresentativeGenre[] = [
  "illustration",
  "semi-real",
  "real",
  "background",
]

/**
 * モデルに合うおすすめの設定（代表モデルならその設定、ほかは種類ごとのイラスト向けの設定）
 */
export const findChatModelSettings = (
  model: ChatModel,
): RepresentativeSettings => {
  for (const genre of chatGenres) {
    const isRepresentative = REPRESENTATIVE_MODELS[genre].modelNames.some(
      (name) => model.name.startsWith(name),
    )
    if (isRepresentative) return settingsForRepresentative(genre, model.name)
  }
  if (model.type === "SDXL") return REPRESENTATIVE_MODELS.illustration.settings
  return sd1IllustrationSettings
}

/**
 * 対話で最初に使うモデル（今のモデルが対話で選べるならそのまま、だめならイラストの代表モデル）
 */
export const findChatBaseModel = (
  models: ChatModel[],
  currentModelId: string | null,
): ChatModel | null => {
  const current = models.find((model) => model.id === currentModelId)
  if (current && isChatSelectableModel(current)) return current
  return (
    findRepresentativeModel("illustration", models) ??
    models.find(
      (model) =>
        model.type === "SDXL" &&
        isChatSelectableModel(model) &&
        !isR18Model(model),
    ) ??
    models.find(
      (model) => isChatSelectableModel(model) && !isR18Model(model),
    ) ??
    null
  )
}

/**
 * 「今のモデルのまま」のときに使うモデル。設定パネルで選んだモデルを尊重する（提供を終えた FLUX だけは代える）
 */
export const findChatKeepModel = (
  models: ChatModel[],
  currentModelId: string | null,
): ChatModel | null => {
  const current = models.find((model) => model.id === currentModelId)
  if (current && current.type !== "FLUX") return current
  return findChatBaseModel(models, currentModelId)
}

/** LoRA・ControlNet が使える SD1.5 / SDXL のモデルか（Gemini・DiT は使えない） */
export const isStableDiffusionModel = (model: ChatModel) =>
  (model.type === "SD1" || model.type === "SDXL") &&
  findDitModelLabel(model.name) === null

const chatSizeTypes: Record<
  "SD1" | "SDXL",
  Record<"square" | "portrait" | "landscape", string>
> = {
  SD1: {
    square: "SD1_512_512",
    portrait: "SD1_512_768",
    landscape: "SD1_768_512",
  },
  SDXL: {
    square: "SD3_1024_1024",
    portrait: "SD3_832_1216",
    landscape: "SD3_1216_832",
  },
}

const isSizeForModelType = (sizeType: string, modelType: string) =>
  modelType === "SD1"
    ? sizeType.startsWith("SD1_")
    : sizeType.startsWith("SD3_") || sizeType.startsWith("CUSTOM_")

/**
 * 画像の縦横比（幅 / 高さ）に近い向き
 */
export const toChatAspect = (
  ratio: number,
): "square" | "portrait" | "landscape" => {
  if (ratio < 0.85) return "portrait"
  if (ratio > 1.18) return "landscape"
  return "square"
}

/**
 * 生成サイズを決める。元画像を使うときは元画像の向きに合わせる（ずれると絵が伸びる）
 */
export const findChatSizeType = (props: {
  aspect: GenerationChatProposal["aspect"]
  modelType: string
  currentSizeType: string
  defaultSizeType: string
  sourceAspectRatio: number | null
}): string => {
  const family = props.modelType === "SD1" ? "SD1" : "SDXL"
  if (props.sourceAspectRatio !== null) {
    return chatSizeTypes[family][toChatAspect(props.sourceAspectRatio)]
  }
  if (props.aspect !== "keep") return chatSizeTypes[family][props.aspect]
  if (isSizeForModelType(props.currentSizeType, props.modelType)) {
    return props.currentSizeType
  }
  return isSizeForModelType(props.defaultSizeType, props.modelType)
    ? props.defaultSizeType
    : chatSizeTypes[family].portrait
}

const lineartPrompt = "lineart, monochrome, greyscale, white background"
const lineartNegative =
  "color, colorful, shading, gradient, grey background, photo, painting"

/** 元画像を使うモード */
export const isImageMode = (mode: GenerationChatMode) =>
  mode === "edit_image" ||
  mode === "lineart_to_image" ||
  mode === "sketch_to_image" ||
  mode === "image_to_lineart"

const findReference = (
  mode: GenerationChatMode,
  proposal: GenerationChatProposal,
  modelType: string,
): ChatReference | "controlnet_unsupported" => {
  if (mode === "edit_image") {
    return {
      kind: "i2i",
      strength: Math.min(0.85, Math.max(0.2, proposal.strength)),
    }
  }
  if (
    mode === "lineart_to_image" ||
    mode === "image_to_lineart" ||
    mode === "sketch_to_image"
  ) {
    // 線画は輪郭をそのまま写す canny、ラフは線を清書する scribble（生成画面の ControlNet と同じモデル名）
    const module = mode === "sketch_to_image" ? "scribble_pidinet" : "canny"
    const model = findControlNetModelName(module, modelType)
    if (model === "") return "controlnet_unsupported"
    return {
      kind: "controlnet",
      module,
      model,
      weight:
        mode === "sketch_to_image"
          ? 0.85
          : mode === "image_to_lineart"
            ? 0.9
            : 1,
    }
  }
  return { kind: "none" }
}

const joinPrompt = (...parts: string[]) =>
  parts
    .map((part) => part.trim().replace(/^,|,$/g, "").trim())
    .filter((part) => part !== "")
    .join(", ")

/**
 * 提案から設定に入れる内容を作る
 */
export const buildChatGenerationPlan = (props: {
  proposal: GenerationChatProposal
  models: ChatModel[]
  loras: ChatLora[]
  currentModelId: string | null
  currentSizeType: string
  /** 使える LoRA の数（プランの上限。対話では 3 まで） */
  maxLoras: number
  /** 元画像（添付・生成結果）があるか */
  hasSourceImage: boolean
  /** 元画像の幅 / 高さ（分からなければ null） */
  sourceAspectRatio: number | null
}): ChatGenerationPlan | ChatGenerationPlanError => {
  const { proposal } = props
  const base = findChatKeepModel(props.models, props.currentModelId)
  const chosen =
    proposal.modelId === "keep"
      ? base
      : (props.models.find(
          (model) =>
            model.id === proposal.modelId && isChatSelectableModel(model),
        ) ?? base)
  if (chosen === null) return "no_model"

  const mode: GenerationChatMode =
    isImageMode(proposal.mode) && !props.hasSourceImage ? "text" : proposal.mode
  if (isImageMode(proposal.mode) && !props.hasSourceImage) {
    return "needs_image"
  }

  const isControlNetMode =
    mode === "lineart_to_image" ||
    mode === "sketch_to_image" ||
    mode === "image_to_lineart"
  if (isControlNetMode && !isStableDiffusionModel(chosen)) {
    return "controlnet_unsupported"
  }
  const reference = findReference(mode, proposal, chosen.type)
  if (reference === "controlnet_unsupported") return "controlnet_unsupported"

  const settings = findChatModelSettings(chosen)
  // LoRA はモデルの系統と同じものだけ効く（Gemini・DiT は LoRA を使えない）
  const family = officialCheckpointLoraFamily({
    type: chosen.type,
    isDit: findDitModelLabel(chosen.name) !== null,
  })
  const knownLoras = new Map(props.loras.map((lora) => [lora.name, lora]))
  const loras: { name: string; weight: number }[] = []
  const droppedLoras: string[] = []
  for (const item of proposal.loras) {
    const lora = knownLoras.get(item.name)
    if (
      lora === undefined ||
      family === null ||
      officialLoraFamily(lora.name) !== family ||
      loras.length >= Math.max(0, Math.min(3, props.maxLoras)) ||
      loras.some((added) => added.name === lora.name)
    ) {
      droppedLoras.push(item.name)
      continue
    }
    loras.push({
      name: lora.name,
      weight: Math.round(Math.min(1, Math.max(0.1, item.weight)) * 100) / 100,
    })
  }

  const triggerWords = loras
    .map((lora) => knownLoras.get(lora.name)?.triggerWord ?? "")
    .filter((word) => word.trim() !== "")
  const subject =
    mode === "image_to_lineart"
      ? addQualityPrompt(proposal.prompt, lineartPrompt)
      : proposal.prompt
  const body = addQualityPrompt(
    joinPrompt(subject, ...triggerWords),
    settings.qualityPrompt,
  )
  const loraTags = loras.map((lora) => `<lora:${lora.name}:${lora.weight}>`)
  const promptText = [body, ...loraTags].join(" ").trim()

  // 成人向け（R18）の提案はおすすめ設定のネガティブから nsfw を外す（入ったままだと脱いだ絵・行為の絵にならない）
  const negativeBase = addNegativePrompt(
    proposal.nsfw === true
      ? removeNsfwTag(settings.negativePrompt)
      : settings.negativePrompt,
    proposal.negativePrompt,
  )
  const negativePromptText =
    mode === "image_to_lineart"
      ? addNegativePrompt(negativeBase, lineartNegative)
      : negativeBase

  return {
    model: chosen,
    isModelChanged: chosen.id !== props.currentModelId,
    settings,
    sizeType: findChatSizeType({
      aspect: proposal.aspect,
      modelType: chosen.type,
      currentSizeType: props.currentSizeType,
      defaultSizeType: settings.sizeType,
      sourceAspectRatio:
        mode === "text" || mode === "variation"
          ? null
          : props.sourceAspectRatio,
    }),
    promptText,
    negativePromptText,
    loras,
    droppedLoras,
    reference,
    mode,
  }
}

/**
 * 提案を入れるときに、モデルとおすすめの設定を入れ直すか。
 * 生成画面で「みんなのモデル」を選んでいると、裏の公式モデルが提案と同じでも、そのままでは
 * みんなのモデルで作られてしまう（提案のカードの表示・コインとずれる）ので、外して入れ直す
 */
export const shouldResetChatModel = (
  plan: Pick<ChatGenerationPlan, "isModelChanged">,
  isUserCheckpointActive: boolean,
): boolean => plan.isModelChanged || isUserCheckpointActive

/**
 * 提案のまま生成したときのコインの見込み（生成ボタンと同じ計算の関数を使う。実際の確認は生成ボタンの処理でする）
 */
export const estimateChatPlanCoins = (props: {
  plan: ChatGenerationPlan
  imagesPerRequest: number
  generationCount: number
  upscaleSize: number | null
  /** モデルを変えないときの今の Steps */
  currentSteps: number
  /** img2img を使えるプラン（ライト以上） */
  canImageToImage: boolean
}): { perImage: number; total: number } => {
  const { plan } = props
  const perImage = calcGenerationModelCoinCost({
    modelKey: plan.model.name,
    modelType: plan.model.type,
    generationType:
      plan.reference.kind === "i2i" && props.canImageToImage
        ? "IMAGE_TO_IMAGE"
        : "TEXT_TO_IMAGE",
    upscaleSize: props.upscaleSize,
    sizeType: plan.sizeType,
    steps: plan.isModelChanged ? plan.settings.steps : props.currentSteps,
  })
  const count =
    plan.reference.kind === "controlnet"
      ? 1
      : Math.max(1, props.generationCount)
  const total =
    calcBatchGenerationCoinCost({
      perImageCoinCost: perImage,
      imagesPerRequest: props.imagesPerRequest,
      isDiscount: isBatchCoinDiscountModel({
        modelKey: plan.model.name,
        modelType: plan.model.type,
      }),
    }) * count
  return { perImage, total }
}

/** ネガティブプロンプトから nsfw のタグだけを外す */
export const removeNsfwTag = (negative: string): string =>
  negative
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "" && !/^\(?nsfw(:[\d.]+)?\)?$/i.test(tag))
    .join(", ")
