import type { AiModel } from "~/routes/($lang)._main.new.image/types/model"

/**
 * 比べるためにモデル名を整える
 * 「Krea2」で「Krea 2」が、「flux2」で「FLUX.2」が見つかるように、大文字小文字・全角半角・空白・記号の違いを無視する
 * （API がモデルを足すときに同じモデルとみなす規則と同じ。aipictors-system lib/ai-model-name.ts）
 */
export const toComparableModelName = (text: string) => {
  return text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[\s\-_.・()（）]/g, "")
}

/**
 * モデルを名前順に並べ、検索語で絞り込む
 */
export const filterAiModels = (models: AiModel[], searchTerm: string) => {
  const term = toComparableModelName(searchTerm)
  return [...models]
    .sort((a, b) => a.name.localeCompare(b.name))
    .filter((model) => toComparableModelName(model.name).includes(term))
}

/**
 * 入れた名前を新しいモデルとして足せるか（空でなく、表記ゆれを除いて同じ名前のモデルが一覧にない）
 */
export const canAddAiModel = (models: AiModel[], name: string) => {
  const term = toComparableModelName(name.trim())
  if (term.length === 0) return false
  return !models.some((model) => toComparableModelName(model.name) === term)
}

/**
 * もう選ばせないモデル（「CustomModel(その他)」はどのモデルか分からないので、名前で選ぶか足してもらう）。
 * すでにこのモデルの作品を編集するときは、選ばれている間だけ一覧に残す
 */
export const isRetiredAiModel = (model: AiModel) =>
  /^custommodel/i.test(model.name.trim())

/** 一覧に出すモデル（もう選ばせないものは、選ばれているときだけ残す） */
export const selectableAiModels = (
  models: AiModel[],
  selectedId: string | null,
) =>
  models.filter((model) => !isRetiredAiModel(model) || model.id === selectedId)

/**
 * 生成したモデルの名前（PNG info の Model:「WAI-illustrious-SDXL_v17.0」「hakoMayD.safetensors [3fa2af39e8]」など）から、
 * 一覧の同じ名前のモデルを探す。拡張子とハッシュを外し、比べる形が同じものだけ（似ているだけのものは選ばない）
 */
export const findAiModelByGenerationModelName = (
  models: AiModel[],
  modelName: string | null | undefined,
): AiModel | null => {
  if (typeof modelName !== "string") return null
  const term = toComparableModelName(
    modelName
      .trim()
      .replace(/\s*\[[0-9a-f]+\]\s*$/i, "")
      .replace(/\.(safetensors|ckpt|pt|bin|gguf)$/i, ""),
  )
  if (term.length === 0) return null
  return (
    models.find(
      (model) =>
        !isRetiredAiModel(model) && toComparableModelName(model.name) === term,
    ) ?? null
  )
}
