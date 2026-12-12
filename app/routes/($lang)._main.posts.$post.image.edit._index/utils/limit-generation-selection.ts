/**
 * 生成履歴から選んだ画像を、画像の上限（maxCount）に収まる分だけにする（選んだ順に残す）。
 * 編集画面は今の枚数に足すので、残りの枠だけ入れる
 */
export const limitGenerationSelection = (props: {
  currentCount: number
  maxCount: number
  urls: string[]
  ids: string[]
  nanoids: string[]
}) => {
  const remaining = Math.max(0, props.maxCount - props.currentCount)
  return {
    urls: props.urls.slice(0, remaining),
    ids: props.ids.slice(0, remaining),
    nanoids: props.nanoids.slice(0, remaining),
    isTruncated: props.urls.length > remaining,
  }
}
