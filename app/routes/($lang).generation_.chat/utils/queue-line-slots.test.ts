import { describe, expect, test } from "bun:test"
import {
  estimateQueueSeconds,
  nextQueueSlots,
  type QueueSlot,
  removeLeft,
} from "~/routes/($lang).generation_.chat/utils/queue-line-slots"

const counter = (start = 0) => {
  let n = start
  return () => n++
}

describe("nextQueueSlots", () => {
  test("最初は人数分を並べる", () => {
    const slots = nextQueueSlots([], 3, counter())
    expect(slots.map((slot) => slot.id)).toEqual([0, 1, 2])
    expect(slots.every((slot) => !slot.isLeaving)).toBe(true)
  })

  test("減ったら先頭から抜けていく印を付け、消すのは removeLeft", () => {
    const start = nextQueueSlots([], 5, counter())
    const next = nextQueueSlots(start, 4, counter(5))
    expect(
      next.filter((slot) => slot.isLeaving).map((slot) => slot.id),
    ).toEqual([0])
    expect(removeLeft(next).map((slot) => slot.id)).toEqual([1, 2, 3, 4])
  })

  test("抜けている途中の人は数えない（続けて減っても二重に抜けない）", () => {
    const start = nextQueueSlots([], 5, counter())
    const once = nextQueueSlots(start, 4, counter(5))
    const twice = nextQueueSlots(once, 3, counter(5))
    expect(
      twice.filter((slot) => slot.isLeaving).map((slot) => slot.id),
    ).toEqual([0, 1])
  })

  test("増えたら後ろに足す（並んでいる人の番号は変わらない）", () => {
    const start: QueueSlot[] = [
      { id: 3, isLeaving: false },
      { id: 4, isLeaving: false },
    ]
    const next = nextQueueSlots(start, 4, counter(5))
    expect(next.map((slot) => slot.id)).toEqual([3, 4, 5, 6])
  })

  test("人数が同じなら同じ配列を返す", () => {
    const start = nextQueueSlots([], 2, counter())
    expect(nextQueueSlots(start, 2, counter(9))).toBe(start)
  })
})

describe("estimateQueueSeconds", () => {
  test("進んだ速さが分かればそれを使う", () => {
    expect(
      estimateQueueSeconds({
        count: 4,
        observedSecondsPerPerson: 30,
        workingGpus: 3,
      }),
    ).toBe(120)
  })

  test("まだなら GPU の台数で割った目安", () => {
    expect(
      estimateQueueSeconds({
        count: 6,
        observedSecondsPerPerson: null,
        workingGpus: 3,
      }),
    ).toBe(50)
    expect(
      estimateQueueSeconds({
        count: 2,
        observedSecondsPerPerson: null,
        workingGpus: null,
      }),
    ).toBe(50)
  })
})
