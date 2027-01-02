import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { GenerationConfigState } from "~/routes/($lang).generation._index/machines/models/generation-config-state"
import {
  freeGenerationMaxPixels,
  isCustomSizeType,
  parseGenerationSize,
} from "~/routes/($lang).generation._index/types/generation-size"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"

type Props = {
  config: GenerationConfigState
  passType: string | null | undefined
  generationType: "IMAGE_TO_IMAGE" | "INPAINTING" | "TEXT_TO_IMAGE"
  inProgressImageGenerationTasksCount: number
  maxTasksCount: number
  /**
   * 選んでいるモデルのファイル名
   */
  modelName?: string | null
}

/**
 * ControlNet の画像があるのに、モジュールか重みが未設定（途中の状態）
 */
export const isControlNetIncomplete = (
  config: Pick<
    GenerationConfigState,
    "controlNetImageBase64" | "controlNetWeight" | "controlNetModule"
  >,
) =>
  config.controlNetImageBase64 !== null &&
  config.controlNetImageBase64 !== "" &&
  (config.controlNetWeight === null || config.controlNetModule === null)

/**
 * 生成を送れない理由
 */
export type GenerationSubmitBlock = {
  log: { message: string; details?: Record<string, unknown> }
  toast: MessageDescriptor
  /**
   * スマホでは上に出す
   */
  isTopCenterOnMobile?: boolean
  /**
   * プランに入れば送れるとき（トーストではなく、プランの案内を出す）
   */
  planGate?: {
    requiredPlan: "LITE" | "STANDARD"
    title: MessageDescriptor
    description: MessageDescriptor
    source: string
  }
}

/**
 * プランと設定の組み合わせで送れないものを、上から順に調べる
 */
export const findGenerationSubmitBlock = (
  props: Props,
): GenerationSubmitBlock | null => {
  const {
    config,
    passType,
    generationType,
    inProgressImageGenerationTasksCount,
    maxTasksCount,
  } = props

  const isStandardOrPremium = passType === "STANDARD" || passType === "PREMIUM"

  const isLiteOrStandardOrPremium =
    passType === "LITE" || passType === "STANDARD" || passType === "PREMIUM"

  const isGeminiNanoBananaModel =
    config.modelId === "gemini-2.5-flash-image" ||
    config.modelId === "gemini-3.1-flash-image-preview"

  if (isGeminiNanoBananaModel && !isLiteOrStandardOrPremium) {
    return {
      log: {
        message: "Blocked: Gemini Nano Banana requires LITE+",
        details: {
          modelId: config.modelId,
          plan: passType ?? null,
        },
      },
      toast: msg`Gemini Nano Banana はライト以上、Nano Banana 2 はスタンダード以上のプランで利用できます。`,
      planGate: {
        requiredPlan:
          config.modelId === "gemini-3.1-flash-image-preview"
            ? "STANDARD"
            : "LITE",
        title:
          config.modelId === "gemini-3.1-flash-image-preview"
            ? msg`Nano Banana 2 はスタンダード以上で使えます`
            : msg`Gemini Nano Banana はライト以上で使えます`,
        description: msg`プランに入ると、このモデルですぐ生成できます。ほかのモデルは無料のまま使えます。`,
        source: "gemini",
      },
    }
  }

  // GEMINIの場合は画像から生成をプラン関係なく利用可能
  if (
    config.i2iImageBase64 &&
    !isLiteOrStandardOrPremium &&
    config.modelType !== "GEMINI"
  ) {
    return {
      log: { message: "Blocked: IMG2IMG requires LITE+" },
      toast: msg`img2imgはLITE以上のプランでご利用いただけます。`,
      planGate: {
        requiredPlan: "LITE",
        title: msg`画像から生成（img2img）はライト以上で使えます`,
        description: msg`選んだ画像の構図を引き継いで、モデルの絵柄で描き直せます。顔や服を残したまま言葉で直す「AI画像修正」も使えます。無料のまま作るときは、画像を外してください。`,
        source: "i2i",
      },
    }
  }

  if (config.generationCount > 1 && !isStandardOrPremium) {
    return {
      log: {
        message: "Blocked: multi-count requires STANDARD+",
        details: { count: config.generationCount },
      },
      toast: msg`STANDARD以上のプランで生成回数をまとめて指定できます。`,
      planGate: {
        requiredPlan: "STANDARD",
        title: msg`続けて生成（予約生成）はスタンダード以上で使えます`,
        description: msg`同じ設定で何回も続けて生成できます。無料のまま作るときは、回数を1回にしてください。`,
        source: "repeat",
      },
    }
  }

  // 生成中かつスタンダード、プレミアム以外ならサブスクに誘導
  if (inProgressImageGenerationTasksCount !== 0 && !isStandardOrPremium) {
    return {
      log: {
        message: "Blocked: concurrent generation requires STANDARD+",
        details: { inProgressImageGenerationTasksCount },
      },
      toast: msg`STANDARD以上のプランで複数枚同時生成可能です。`,
      planGate: {
        requiredPlan: "STANDARD",
        title: msg`生成中に次の生成を始めるのはスタンダード以上で使えます`,
        description: msg`スタンダード以上なら、待たずに続けて生成できます（優先生成つき）。今の生成が終わるのを待てば、無料のままでも次を作れます。`,
        source: "concurrent",
      },
    }
  }

  // i2iの場合は連続生成数を超過していたらエラーにする
  if (
    (generationType === "IMAGE_TO_IMAGE" || generationType === "INPAINTING") &&
    inProgressImageGenerationTasksCount + config.generationCount > maxTasksCount
  ) {
    return {
      log: {
        message: "Blocked: IMG2IMG concurrent limit",
        details: {
          inProgress: inProgressImageGenerationTasksCount,
          requestCount: config.generationCount,
          maxTasksCount,
        },
      },
      toast: msg`同時生成枚数の上限です。`,
    }
  }

  if (config.generationCount > 1 && config.controlNetImageBase64 !== null) {
    return {
      log: { message: "Blocked: ControlNet with multi-count not allowed" },
      toast: msg`ControlNetを使用する場合は1枚ずつ生成下さい。`,
    }
  }

  // FLUX（flux.1 schnell / pro）は提供を終了した。前に選んでいた人が送れないようにする
  if (config.modelType === "FLUX") {
    return {
      log: { message: "Blocked: FLUX discontinued" },
      toast: msg`FLUXモデルは提供を終了しました。ほかのモデルを選んでください。`,
      isTopCenterOnMobile: true,
    }
  }

  if (isCustomSizeType(config.sizeType)) {
    const { width, height } = parseGenerationSize(config.sizeType)
    const scale =
      config.upscaleSize !== null && config.upscaleSize > 1
        ? config.upscaleSize
        : 1
    if (
      !isLiteOrStandardOrPremium &&
      width * scale * height * scale > freeGenerationMaxPixels
    ) {
      return {
        log: {
          message: "Blocked: size over free limit",
          details: { width, height, scale },
        },
        toast: msg`サブスクに入っていない場合、出力サイズは 2048×2048（約4メガピクセル）までです`,
        isTopCenterOnMobile: true,
        planGate: {
          requiredPlan: "LITE",
          title: msg`このサイズはライト以上で使えます`,
          description: msg`無料の出力サイズは 2048×2048（約4メガピクセル）までです。プランに入ると、このまま大きいサイズで生成できます。`,
          source: "size",
        },
      }
    }
  }

  if (config.upscaleSize === 2 && config.i2iImageBase64) {
    return {
      log: { message: "Blocked: HighRes with IMG2IMG" },
      toast: msg`高解像度とi2iの組み合わせは現在一時停止しております、申し訳ございません`,
      isTopCenterOnMobile: true,
    }
  }

  // SD2 のモデル（SD2Scream・hakoMayD・hakoMayBoy）は ControlNet に対応していない。
  // 生成サーバーにある ControlNet は SD1.5・SDXL 用だけなので、送るとエラーになる
  if (config.modelType === "SD2" && config.controlNetImageBase64 !== null) {
    return {
      log: {
        message: "Blocked: ControlNet with SD2 model",
        details: { model: props.modelName ?? null },
      },
      toast: msg`SD2 のモデルでは ControlNet（ポーズ・線画などの指定）を使えません。画像を外すか、ほかのモデルを選んでください。`,
      isTopCenterOnMobile: true,
    }
  }

  // Z-Image などの新しい世代のモデルは ControlNet に対応していない（生成サーバーが受け付けない）
  const ditModelLabel = findDitModelLabel(props.modelName)
  if (ditModelLabel !== null && config.controlNetImageBase64 !== null) {
    return {
      log: {
        message: "Blocked: ControlNet with DiT model",
        details: { model: props.modelName },
      },
      toast: msg`${ditModelLabel} では ControlNet（ポーズ・線画などの指定）を使えません。画像を外すか、ほかのモデルを選んでください。`,
      isTopCenterOnMobile: true,
    }
  }

  if (isControlNetIncomplete(config)) {
    return {
      log: { message: "Blocked: ControlNet settings incomplete" },
      toast: msg`ControlNetの画像が設定されていますが、詳細設定が完了していません。画像を消すか、設定を完了して下さい。`,
    }
  }

  return null
}
