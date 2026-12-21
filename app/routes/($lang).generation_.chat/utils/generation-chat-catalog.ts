import {
  officialCheckpointLoraFamily,
  officialLoraFamily,
} from "~/lib/user-models/lora-compat"
import { findDitModelLabel } from "~/routes/($lang).generation._index/utils/dit-models"
import {
  findChatKeepModel,
  isChatSelectableModel,
  isR18Model,
} from "~/routes/($lang).generation_.chat/utils/chat-generation-plan"

/**
 * AI に渡すモデル・LoRA の一覧（サイトのサーバーで作って aipictors-api に送る）。
 * 文字数がそのまま費用になるので、説明は短く、今のモデルで効かない LoRA は送らない
 */

type ModelSource = {
  id: string
  name: string
  displayName: string
  type: string
  category: string
  style: string
}

type LoraSource = {
  name: string
  description: string | null
  genre: string | null
}

const styleNote: Record<string, string> = {
  ILLUSTRATION: "anime illustration",
  SEMI_REAL: "semi-realistic",
  REAL: "realistic",
}

const categoryNote: Record<string, string> = {
  BACKGROUND: "scenery/background",
  ANIMAL: "animals/furry",
  BIKINI_MODEL: "realistic people",
  FIGURE: "figure-like",
  ILLUSTRATION_BOY: "boys",
}

export const toChatCatalogModels = (models: ModelSource[]) =>
  models.filter(isChatSelectableModel).map((model) => ({
    id: model.id,
    name: model.displayName || model.name,
    note: [
      model.type === "SD1" ? "SD1.5" : "SDXL",
      // AI が成人向けの依頼で選べるように印を付ける
      isR18Model(model)
        ? "R18 / adult-specialized, good for explicit content"
        : "",
      styleNote[model.style] ?? "",
      categoryNote[model.category] ?? "",
    ]
      .filter(Boolean)
      .join(", "),
  }))

/**
 * 今のモデル（対話で選べないモデルなら代わりに使うモデル）で効く LoRA だけ
 */
export const toChatCatalogLoras = (props: {
  loras: LoraSource[]
  models: ModelSource[]
  currentModelId: string | null
}) => {
  const base = findChatKeepModel(props.models, props.currentModelId)
  if (base === null) return []
  const family = officialCheckpointLoraFamily({
    type: base.type,
    isDit: findDitModelLabel(base.name) !== null,
  })
  if (family === null || family === "NONE") return []
  return props.loras
    .filter((lora) => officialLoraFamily(lora.name) === family)
    .map((lora) => ({
      name: lora.name,
      note: [
        lora.genre,
        (lora.description ?? "").replace(/になります[。１-９0-9]*$/, ""),
      ]
        .filter((part) => part && part.trim() !== "")
        .join(" ")
        .slice(0, 36),
    }))
}
