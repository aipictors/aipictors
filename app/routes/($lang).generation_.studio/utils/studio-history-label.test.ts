import { describe, expect, test } from "bun:test"
import { findChangeKind } from "~/routes/($lang).generation_.studio/utils/studio-history-label"
import {
  addLayer,
  createEmptyScene,
  createPersonLayer,
  removeLayer,
  updateLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { createStandingPose } from "~/routes/($lang).generation._index/utils/scene-3d"

const base = () =>
  addLayer(createEmptyScene(), createPersonLayer({ name: "人物 1" }))

describe("変更の種類", () => {
  test("追加・削除", () => {
    const one = base()
    const two = addLayer(one, createPersonLayer({ name: "人物 2" }))
    expect(findChangeKind(one, two)).toBe("add")
    expect(findChangeKind(two, removeLayer(two, two.layers[1].id))).toBe(
      "remove",
    )
  })
  test("移動・ポーズ・その他", () => {
    const one = base()
    const id = one.layers[0].id
    const moved = updateLayer<StudioPersonLayer>(one, id, (l) => ({
      ...l,
      transform: { ...l.transform, position: { x: 1, y: 0, z: 0 } },
    }))
    expect(findChangeKind(one, moved)).toBe("move")
    const posed = updateLayer<StudioPersonLayer>(one, id, (l) => ({
      ...l,
      pose: { ...createStandingPose(), head: { pitch: 20, yaw: 0, roll: 0 } },
    }))
    expect(findChangeKind(one, posed)).toBe("pose")
    const named = updateLayer<StudioPersonLayer>(one, id, (l) => ({
      ...l,
      prompt: "smile",
    }))
    expect(findChangeKind(one, named)).toBe("property")
    expect(findChangeKind(one, one)).toBe("none")
  })
})
