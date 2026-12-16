import { afterEach, describe, expect, test } from "bun:test"
import {
  findEnteredIconMotion,
  ICON_MOTION_DURATION_MS,
  ICON_MOTION_PLAY_CLASS,
  installIconMotion,
  playIconMotion,
} from "~/utils/icon-motion"

const setup = () => {
  document.body.innerHTML = `
    <a class="icon-motion" id="row"><svg class="lucide lucide-house"><path id="path" /></svg><span id="label">ホーム</span></a>
    <div id="outside"></div>
  `
  return {
    row: document.getElementById("row") as Element,
    path: document.getElementById("path") as Element,
    label: document.getElementById("label") as Element,
    outside: document.getElementById("outside") as Element,
  }
}

afterEach(() => {
  document.body.innerHTML = ""
})

describe("playIconMotion", () => {
  test("再生の印を付け、動きの長さのあとに外す（途中でマウスが外れても残る）", () => {
    const { row } = setup()
    const scheduled: [() => void, number][] = []
    expect(
      playIconMotion(row, (callback, ms) => scheduled.push([callback, ms])),
    ).toBe(true)
    expect(row.classList.contains(ICON_MOTION_PLAY_CLASS)).toBe(true)
    expect(scheduled[0][1]).toBe(ICON_MOTION_DURATION_MS)
    scheduled[0][0]()
    expect(row.classList.contains(ICON_MOTION_PLAY_CLASS)).toBe(false)
  })

  test("再生中にもう一度乗っても最初からにしない", () => {
    const { row } = setup()
    const scheduled: unknown[] = []
    playIconMotion(row, (callback) => scheduled.push(callback))
    expect(playIconMotion(row, (callback) => scheduled.push(callback))).toBe(
      false,
    )
    expect(scheduled).toHaveLength(1)
  })
})

describe("findEnteredIconMotion", () => {
  test("外から入ったときは行を返す", () => {
    const { row, path, outside } = setup()
    expect(findEnteredIconMotion(path, outside)).toBe(row)
    expect(findEnteredIconMotion(row, null)).toBe(row)
  })

  test("行の中の子要素の間を動いたときは返さない", () => {
    const { path, label } = setup()
    expect(findEnteredIconMotion(label, path)).toBeNull()
  })

  test(".icon-motion の外は返さない", () => {
    const { outside } = setup()
    expect(findEnteredIconMotion(outside, null)).toBeNull()
  })
})

describe("installIconMotion", () => {
  test("マウスが乗ると再生し、タッチでは再生しない", () => {
    const { row, path, outside } = setup()
    const uninstall = installIconMotion(document)
    try {
      path.dispatchEvent(
        new PointerEvent("pointerover", {
          bubbles: true,
          pointerType: "touch",
          relatedTarget: outside,
        }),
      )
      expect(row.classList.contains(ICON_MOTION_PLAY_CLASS)).toBe(false)
      path.dispatchEvent(
        new PointerEvent("pointerover", {
          bubbles: true,
          pointerType: "mouse",
          relatedTarget: outside,
        }),
      )
      expect(row.classList.contains(ICON_MOTION_PLAY_CLASS)).toBe(true)
    } finally {
      uninstall()
    }
  })
})
