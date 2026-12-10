import { describe, expect, test } from "bun:test"
import { createStandingPose } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  applyStudioPoseToScene,
  parseStudioPoseParam,
  toStudioPoseHref,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-url"
import {
  addLayer,
  createEmptyScene,
  createPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const pose = (() => {
  const value = createStandingPose()
  value.leftUpperArm = { pitch: 10, roll: 80, yaw: 0 }
  return value
})()
const item = { pose, liftY: 0, isFist: false, isSeated: false }

describe("スタジオの ?pose=", () => {
  test("id の形だけ受け付け、?recipe= があれば当てない", () => {
    expect(parseStudioPoseParam("?pose=lib%3Awalk%2F12")).toBe("lib:walk/12")
    expect(parseStudioPoseParam("?pose=lib:walk/x")).toBeNull()
    expect(parseStudioPoseParam("?pose=lib:walk/1&recipe=abc")).toBeNull()
    expect(parseStudioPoseParam("")).toBeNull()
  })

  test("スタジオで開く URL は id をエンコードする", () => {
    expect(toStudioPoseHref("/en", "walk", 12)).toBe(
      "/en/generation/studio?pose=lib%3Awalk%2F12",
    )
  })

  test("最初の人物に当てる", () => {
    const first = createPersonLayer({ name: "A" })
    const second = createPersonLayer({ name: "B" })
    const scene = addLayer(addLayer(createEmptyScene(), first), second)
    const next = applyStudioPoseToScene(scene, item, () => {
      throw new Error("人物はいる")
    })
    const people = next.layers.filter((layer) => layer.kind === "person")
    expect(people).toHaveLength(2)
    expect(
      people[0].kind === "person" && people[0].pose.leftUpperArm.roll,
    ).toBe(80)
    // 2 人目はそのまま
    expect(people[1] === scene.layers[1]).toBe(true)
    expect(next.selectedId).toBe(scene.layers[0].id)
  })

  test("人物がいなければ置いてから当てる", () => {
    const next = applyStudioPoseToScene(createEmptyScene(), item, () =>
      createPersonLayer({ name: "new" }),
    )
    const people = next.layers.filter((layer) => layer.kind === "person")
    expect(people).toHaveLength(1)
    expect(
      people[0].kind === "person" && people[0].pose.leftUpperArm.roll,
    ).toBe(80)
  })
})
