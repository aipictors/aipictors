import { describe, expect, test } from "bun:test"
import { toProgressData } from "./progress-data"

describe("toProgressData", () => {
  test("生成中のサーバーとその位置を返す", () => {
    const found = toProgressData([
      null,
      { queued: true, textinfo: "In queue: 3" },
      {
        active: true,
        progress: 1.4,
        eta: 2,
        live_preview: "p",
        id_live_preview: 7,
      },
    ])
    expect(found?.index).toBe(2)
    expect(found?.data).toEqual({
      state: "active",
      progress: 1,
      eta: 2,
      preview: "p",
      previewId: 7,
      queuePosition: null,
    })
  })

  test("待ち行列にあれば queued と順番", () => {
    const found = toProgressData([
      {},
      { queued: true, textinfo: "In queue: 3" },
    ])
    expect(found?.index).toBe(1)
    expect(found?.data.state).toBe("queued")
    expect(found?.data.queuePosition).toBe(3)
  })

  test("終わっていれば completed", () => {
    expect(toProgressData([null, { completed: true }])?.data.state).toBe(
      "completed",
    )
  })

  test("どこにも無ければ null（順番待ち）", () => {
    expect(toProgressData([null, {}, { active: false }])).toBeNull()
    expect(toProgressData([])).toBeNull()
  })
})
