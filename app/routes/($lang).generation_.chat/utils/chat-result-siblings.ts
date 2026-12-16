/**
 * 1 回の依頼で何枚も作ったとき、2 枚目からは別の nanoid の結果になる（Seed は 1 枚目 +1, +2, …）。
 * 最近の結果から、同じプロンプト・同じモデルで Seed が続いているものを同じ依頼の分として探す
 */

type ResultLike = {
  nanoid: string
  prompt: string
  seed: number
  modelId: string | null
}

/** 1 回の依頼の枚数の上限（サーバーの上限より少し多め） */
const MAX_BATCH = 8

export const findBatchSiblings = (props: {
  main: ResultLike
  recent: ResultLike[]
  /** もう会話に結び付けた nanoid */
  known: Set<string>
}): string[] => {
  const { main } = props
  return props.recent
    .filter(
      (item) =>
        item.nanoid !== "" &&
        item.nanoid !== main.nanoid &&
        !props.known.has(item.nanoid) &&
        item.prompt === main.prompt &&
        item.modelId === main.modelId &&
        item.seed > main.seed &&
        item.seed < main.seed + MAX_BATCH,
    )
    .sort((a, b) => a.seed - b.seed)
    .map((item) => item.nanoid)
}
