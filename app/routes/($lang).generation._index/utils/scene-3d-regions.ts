import type { SceneCharacterRegion } from "~/routes/($lang).generation._index/utils/scene-3d-character"

/**
 * 3D で決めた、人形ごとのキャラを描く範囲（最後に「決定」したもの）。生成の依頼に付けて送る。
 * 生成サーバーは、範囲の文が今のプロンプトにあるときだけ使うので、あとでプロンプトを書き換えても食い違わない
 */
let currentRegions: SceneCharacterRegion[] = []

export const setScene3dRegions = (regions: SceneCharacterRegion[]) => {
  currentRegions = regions
}

/** 送る形（JSON の文字列）。範囲が無ければ null */
export const findScene3dRegionsJson = (prompt: string): string | null => {
  const used = currentRegions.filter((region) => prompt.includes(region.prompt))
  return used.length >= 2 ? JSON.stringify(used) : null
}
