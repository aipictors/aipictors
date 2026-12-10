import { describe, expect, it } from "bun:test"
import { createStandingPose } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  copyPersonPose,
  mirrorPersonPose,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-copy"
import { createDefaultHands } from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

const person = (id: string, x: number): StudioPersonLayer =>
  ({
    id,
    kind: "person",
    name: id,
    transform: {
      position: { x, y: 0, z: 0 },
      rotation: { x: 0, y: 30, z: 0 },
      scale: { x: 1, y: 1, z: 1 },
    },
    height: 1.6,
    pose: createStandingPose(),
    prompt: id,
  }) as unknown as StudioPersonLayer

describe("studio-pose-copy", () => {
  it("ポーズだけコピーして位置・向き・名前は変えない", () => {
    const a = person("a", 0)
    a.pose.rightUpperArm = { pitch: 90, yaw: 10, roll: 20 }
    a.transform.position.y = 0.3
    const b = person("b", 2)
    const copied = copyPersonPose(a, b)
    expect(copied.pose.rightUpperArm.pitch).toBe(90)
    expect(copied.transform.position.x).toBe(2)
    expect(copied.transform.position.y).toBe(0.3)
    expect(copied.transform.rotation.y).toBe(30)
    expect(copied.prompt).toBe("b")
    expect(copied.pose).not.toBe(a.pose)
  })

  it("左右反転: 右腕の曲げが左腕へ移り、手も入れ替わる", () => {
    const a = person("a", 0)
    a.pose.rightUpperArm = { pitch: 90, yaw: 10, roll: 20 }
    const hands = createDefaultHands()
    hands.right.wrist = { pitch: 5, yaw: 12, roll: 7 }
    a.hands = hands
    const mirrored = mirrorPersonPose(a)
    expect(mirrored.pose.leftUpperArm.pitch).toBe(90)
    expect(mirrored.hands?.left.wrist).toEqual({ pitch: 5, yaw: -12, roll: -7 })
    const twice = mirrorPersonPose(mirrored)
    expect(twice.pose).toEqual(a.pose)
    expect(twice.hands?.right.wrist).toEqual(hands.right.wrist)
  })

  it("反転してコピーできる", () => {
    const a = person("a", 0)
    a.pose.leftLowerArm = { pitch: 80, yaw: 0, roll: 0 }
    const copied = copyPersonPose(a, person("b", 1), { isMirrored: true })
    expect(copied.pose.rightLowerArm.pitch).toBe(80)
  })
})
