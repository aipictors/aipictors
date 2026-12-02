import { describe, expect, test } from "bun:test"
import { createLatestDraftWriter } from "~/routes/($lang)._main.new.image/utils/latest-draft-writer"

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

describe("createLatestDraftWriter", () => {
  test("画像を続けて足しても、書き込みは最新の 1 回だけ", async () => {
    const written: (number[] | null)[] = []
    const writer = createLatestDraftWriter<number[]>(async (payload) => {
      written.push(payload)
    }, 20)
    const items: number[] = []
    for (let i = 0; i < 20; i++) {
      items.push(i)
      writer.schedule([...items])
    }
    await wait(60)
    expect(written).toHaveLength(1)
    expect(written[0]).toHaveLength(20)
  })

  test("書いている最中の変更は、書き終わってから最新だけを書き、同時には書かない", async () => {
    const written: (string | null)[] = []
    let active = 0
    let maxActive = 0
    const writer = createLatestDraftWriter<string>(async (payload) => {
      active++
      maxActive = Math.max(maxActive, active)
      await wait(30)
      written.push(payload)
      active--
    }, 0)
    writer.schedule("a")
    await wait(5)
    writer.schedule("b")
    await wait(1)
    writer.schedule("c")
    await wait(100)
    expect(maxActive).toBe(1)
    expect(written).toEqual(["a", "c"])
  })

  test("保存のあとの削除は、削除が最後になる", async () => {
    const written: (string | null)[] = []
    const writer = createLatestDraftWriter<string>(async (payload) => {
      written.push(payload)
    }, 10)
    writer.schedule("a")
    writer.schedule(null)
    await wait(40)
    expect(written).toEqual([null])
  })

  test("flush は待たずに書く", async () => {
    const written: (string | null)[] = []
    const writer = createLatestDraftWriter<string>(async (payload) => {
      written.push(payload)
    }, 10_000)
    writer.schedule("a")
    await writer.flush()
    expect(written).toEqual(["a"])
  })
})
