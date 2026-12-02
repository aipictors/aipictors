/**
 * 3D スタジオは生成のたびに、共有の生成設定へ ControlNet・画像から生成・サイズを書いて生成ボタンを押す。
 * その値をテキスト版の保存データ（localStorage / IndexedDB）に残さないため、
 * スタジオを開いている間は、保存する状態のこれらの項目をスタジオが書き換える前の値にして保存する
 * （戻る・別タブ・リロード・クラッシュ・直接 URL のどの離れ方でも、テキスト版には引き継がれない）
 */
const isMaskedKey = (key: string) =>
  key.startsWith("controlNet") || key.startsWith("i2i") || key === "sizeType"

let mask: Record<string, unknown> | null = null

/** 設定から、保存時に固定する項目だけを取り出す */
export const pickStudioPersistMask = (
  config: object,
): Record<string, unknown> =>
  Object.fromEntries(Object.entries(config).filter(([key]) => isMaskedKey(key)))

export const setStudioPersistMask = (next: Record<string, unknown> | null) => {
  mask = next
}

export const hasStudioPersistMask = () => mask !== null

/** 保存する状態に固定値を重ねる（スタジオを開いていないときはそのまま） */
export const applyStudioPersistMask = <T>(snapshot: T): T => {
  if (mask === null) return snapshot
  if (typeof snapshot !== "object" || snapshot === null) return snapshot
  const record = snapshot as Record<string, unknown>
  const context = record.context
  if (typeof context !== "object" || context === null) return snapshot
  return { ...record, context: { ...context, ...mask } } as T
}

/** スタジオが顔の自動修正を勝手に入れたときの印（離れるときに戻す。戻せなかったときは次に生成画面を開いたときに戻す） */
export const studioFaceFixMarkerKey = "aipictors-studio-facefix"

/** 前回のスタジオが顔の自動修正を戻さずに終わっていたら、元（オフ）に戻す */
export const clearStaleStudioFaceFix = (storage: Storage) => {
  if (storage.getItem(studioFaceFixMarkerKey) === null) return
  storage.removeItem(studioFaceFixMarkerKey)
  storage.setItem("generation.faceFix", "false")
}
