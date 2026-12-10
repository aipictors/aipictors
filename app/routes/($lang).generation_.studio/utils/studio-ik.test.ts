import { Vector3 } from "three"
import { describe, expect, it } from "bun:test"
import {
  computeSkeleton,
  createStandingPose,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  crouch,
  findHipHeight,
  findLimbEnd,
  findPoleAngle,
  moveHip,
  setPoleAngle,
  solveLimb,
} from "~/routes/($lang).generation_.studio/utils/studio-ik"

const person = (yaw = 0): ScenePerson => ({
  id: "p",
  x: 0,
  z: 0,
  yaw,
  height: 1.6,
  pose: createStandingPose(),
})

const ankle = (p: ScenePerson, index: number) => {
  const s = computeSkeleton(p)
  return s.keypoints[index].clone().sub(s.pelvis)
}

describe("studio-ik", () => {
  it("足首を目標へ付ける", () => {
    const p = person()
    const target = findLimbEnd(p, "rightLeg").add(new Vector3(0.05, 0.1, 0.15))
    const pose = solveLimb(p, "rightLeg", target)
    const moved = ankle({ ...p, pose }, 10)
    expect(moved.distanceTo(target)).toBeLessThan(0.01)
  })

  it("腰を下げると足の位置はそのままで骨盤が下がり、ひざが曲がる", () => {
    const p = person()
    const before = computeSkeleton(p)
    const pose = crouch(p, 0.3)
    const after = computeSkeleton({ ...p, pose })
    // 骨盤から足首までの高さが 0.3m 縮む（つま先が床に着くので、全体の高さは足首の浮き分ずれる）
    const gap = (s: typeof before) => s.pelvis.y - s.keypoints[10].y
    expect(gap(after)).toBeCloseTo(gap(before) - 0.3, 1)
    expect(after.keypoints[10].x).toBeCloseTo(before.keypoints[10].x, 1)
    expect(after.keypoints[13].z).toBeCloseTo(before.keypoints[13].z, 1)
    expect(pose.rightLowerLeg.pitch).toBeLessThan(-40)
    expect(findHipHeight({ ...p, pose })).toBeLessThan(findHipHeight(p) - 0.15)
  })

  it("腰を横へ動かしても足は床の同じ所にある", () => {
    const p = person()
    const before = computeSkeleton(p)
    const { pose, dx, dz } = moveHip(p, new Vector3(0.08, -0.1, 0.05))
    const moved = { ...p, x: p.x + dx, z: p.z + dz, pose }
    const after = computeSkeleton(moved)
    expect(after.keypoints[10].x).toBeCloseTo(before.keypoints[10].x, 1)
    expect(after.keypoints[10].z).toBeCloseTo(before.keypoints[10].z, 1)
  })

  it("ひざの向きを回すと、足首は動かずひざの出る向きだけ変わる", () => {
    const p = person()
    const crouched = { ...p, pose: crouch(p, 0.25) }
    const base = findPoleAngle(crouched, "rightLeg")
    const turned = { ...crouched, pose: setPoleAngle(crouched, "rightLeg", 40) }
    expect(findPoleAngle(turned, "rightLeg")).toBeGreaterThan(base + 15)
    expect(
      ankle(turned, 10).distanceTo(ankle(crouched, 10)),
    ).toBeLessThan(0.02)
    const other = {
      ...crouched,
      pose: setPoleAngle(crouched, "rightLeg", -40),
    }
    expect(findPoleAngle(other, "rightLeg")).toBeLessThan(base - 15)
  })

  it("腕のひじの向きも指定できる", () => {
    const p = person()
    const reach = {
      ...p,
      pose: solveLimb(
        p,
        "rightArm",
        findLimbEnd(p, "rightArm").add(new Vector3(0, 0.1, 0.2)),
      ),
    }
    const turned = {
      ...reach,
      pose: setPoleAngle(reach, "rightArm", 50),
    }
    expect(findPoleAngle(turned, "rightArm")).toBeGreaterThan(
      findPoleAngle(reach, "rightArm") + 15,
    )
  })
})
