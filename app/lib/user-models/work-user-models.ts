/**
 * 作品の生成情報から、使った「みんなのモデル」を読み取る（aipictors-system lib/work-user-models.ts と同じ書式）
 * - チェックポイント: `user/<modelId>.safetensors`（PNG info のモデル名）
 * - LoRA: プロンプトの `<lora:user_<modelId>:<weight>>`
 */

const MODEL_ID = "[A-Za-z0-9_-]{1,64}"

/** 作品ページに出すモデルの上限（プロンプトにたくさん書かれても読みすぎない） */
const MAX_WORK_USER_MODELS = 6

export type WorkUserModelRef = { id: string; kind: "CHECKPOINT" | "LORA" }

export const extractWorkUserModels = (
  texts: (string | null | undefined)[],
): WorkUserModelRef[] => {
  const refs = new Map<string, WorkUserModelRef>()
  const checkpoint = new RegExp(`user/(${MODEL_ID})\\.safetensors`, "g")
  const lora = new RegExp(`<lora:user_(${MODEL_ID}):`, "g")
  for (const text of texts) {
    if (typeof text !== "string" || text === "") continue
    for (const match of text.matchAll(checkpoint)) {
      refs.set(match[1], { id: match[1], kind: "CHECKPOINT" })
    }
    for (const match of text.matchAll(lora)) {
      if (!refs.has(match[1]))
        refs.set(match[1], { id: match[1], kind: "LORA" })
    }
  }
  // チェックポイントを先に
  return [...refs.values()]
    .sort(
      (a, b) =>
        Number(b.kind === "CHECKPOINT") - Number(a.kind === "CHECKPOINT"),
    )
    .slice(0, MAX_WORK_USER_MODELS)
}
