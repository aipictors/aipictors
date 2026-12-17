/** 待ち列に並ぶぴくたーちゃん 1 人分 */
export type QueueSlot = {
  /** 描き分けと key に使う通し番号（並び直しても変わらない） */
  id: number
  /** 先頭が終わって左へ抜けていくところ */
  isLeaving: boolean
}

/**
 * 待ち人数が変わったときの並び。減った分は先頭から「抜けていく」印を付け（描き終わったら removeLeft で消す）、
 * 増えた分は後ろに足す。抜けていく途中の人は人数に数えない
 */
export const nextQueueSlots = (
  slots: QueueSlot[],
  count: number,
  nextId: () => number,
): QueueSlot[] => {
  const staying = slots.filter((slot) => !slot.isLeaving)
  const target = Math.max(0, count)
  if (staying.length === target) return slots
  if (staying.length > target) {
    const leaveIds = new Set(
      staying.slice(0, staying.length - target).map((slot) => slot.id),
    )
    return slots.map((slot) =>
      leaveIds.has(slot.id) ? { ...slot, isLeaving: true } : slot,
    )
  }
  const added: QueueSlot[] = []
  for (let i = staying.length; i < target; i++) {
    added.push({ id: nextId(), isLeaving: false })
  }
  return [...slots, ...added]
}

/** 抜け終わった人を列から外す */
export const removeLeft = (slots: QueueSlot[]): QueueSlot[] =>
  slots.filter((slot) => !slot.isLeaving)

/**
 * 推定の待ち時間（秒）。実際に列が進んだ速さが分かればそれを、まだなら GPU の台数からの目安を使う
 * @param count 自分を含む待ち人数
 * @param observedSecondsPerPerson 見ている間に 1 人進むのにかかった平均秒数
 * @param workingGpus 生成できる状態の GPU の台数
 */
export const estimateQueueSeconds = (props: {
  count: number
  observedSecondsPerPerson: number | null
  workingGpus: number | null
}): number => {
  if (props.count <= 0) return 0
  if (props.observedSecondsPerPerson !== null) {
    return props.count * props.observedSecondsPerPerson
  }
  // 1 件はおよそ 25 秒。GPU が何台かあれば同時に進む
  const gpus = Math.max(1, props.workingGpus ?? 1)
  return Math.ceil((props.count * TYPICAL_SECONDS_PER_TASK) / gpus)
}

export const TYPICAL_SECONDS_PER_TASK = 25
