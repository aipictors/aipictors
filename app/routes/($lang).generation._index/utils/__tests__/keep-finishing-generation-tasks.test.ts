import { describe, expect, test } from "bun:test"
import {
  KEEP_FINISHING_TASK_MS,
  keepFinishingGenerationTasks,
} from "~/routes/($lang).generation._index/utils/keep-finishing-generation-tasks"

const task = (nanoid: string, status = "IN_PROGRESS") => ({ nanoid, status })

describe("keepFinishingGenerationTasks", () => {
  test("生成が終わって生成中の一覧から抜け、できあがりにまだ無いタスクは残す", () => {
    const a = task("a")
    const kept = keepFinishingGenerationTasks(
      [a],
      [],
      [task("b", "PENDING")],
      new Set(),
      new Set(["a"]),
      1000,
    )
    expect(kept).toEqual([{ task: a, since: 1000 }])
  })

  test("できあがりの一覧に届いたら外す", () => {
    const a = task("a")
    const kept = keepFinishingGenerationTasks(
      [],
      [{ task: a, since: 1000 }],
      [],
      new Set(["a"]),
      new Set(["a"]),
      2000,
    )
    expect(kept).toEqual([])
  })

  test("生成が終わったと分かっていないタスク（取り消し・削除）は残さない", () => {
    const kept = keepFinishingGenerationTasks(
      [task("a")],
      [],
      [],
      new Set(),
      new Set(),
      1000,
    )
    expect(kept).toEqual([])
  })

  test("長く届かないときはあきらめて外す", () => {
    const a = task("a")
    const kept = keepFinishingGenerationTasks(
      [],
      [{ task: a, since: 0 }],
      [],
      new Set(),
      new Set(["a"]),
      KEEP_FINISHING_TASK_MS,
    )
    expect(kept).toEqual([])
  })

  test("同じタスクを二重に残さない", () => {
    const a = task("a")
    const kept = keepFinishingGenerationTasks(
      [a],
      [{ task: a, since: 500 }],
      [],
      new Set(),
      new Set(["a"]),
      1000,
    )
    expect(kept).toEqual([{ task: a, since: 500 }])
  })
})
