import { describe, expect, test } from "bun:test"
import { Vector3 } from "three"
import {
  computeSkeleton,
  createStandingPose,
  findFloatingTags,
  findVisibleKeypoints,
  mirrorPose,
  posePresets,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  findCameraAngleTags,
  replaceCameraAngleTags,
} from "~/routes/($lang).generation._index/utils/scene-3d-prompt"

const person = (changes: Partial<ScenePerson> = {}): ScenePerson => ({
  id: "a",
  x: 0,
  z: 0,
  yaw: 0,
  height: 1.6,
  pose: createStandingPose(),
  ...changes,
})

const index = {
  nose: 0,
  neck: 1,
  rightShoulder: 2,
  rightWrist: 4,
  leftShoulder: 5,
  leftWrist: 7,
  rightKnee: 9,
  rightAnkle: 10,
  rightEye: 14,
  leftEar: 17,
}

describe("computeSkeleton", () => {
  test("立つと頭が上・足が床で、右手は -X 側", () => {
    const k = computeSkeleton(person()).keypoints
    expect(k[index.nose].y).toBeGreaterThan(1.3)
    expect(k[index.rightAnkle].y).toBeLessThan(0.15)
    expect(k[index.rightAnkle].y).toBeGreaterThan(0)
    expect(k[index.rightShoulder].x).toBeLessThan(0)
    expect(k[index.leftShoulder].x).toBeGreaterThan(0)
    // 鼻は前（+Z）
    expect(k[index.nose].z).toBeGreaterThan(k[index.neck].z)
  })

  test("向きを 180 度にすると前後と左右が入れ替わる", () => {
    const k = computeSkeleton(person({ yaw: 180 })).keypoints
    expect(k[index.nose].z).toBeLessThan(k[index.neck].z)
    expect(k[index.rightShoulder].x).toBeGreaterThan(0)
  })

  test("身長と位置が反映される", () => {
    const small = computeSkeleton(person({ height: 0.8 })).keypoints
    const moved = computeSkeleton(person({ x: 2, z: -1 })).keypoints
    expect(small[index.nose].y).toBeLessThan(0.8)
    expect(moved[index.neck].x).toBeCloseTo(2)
    expect(moved[index.neck].z).toBeCloseTo(-1)
  })

  test("手を挙げると右手首が頭より上", () => {
    const raise = posePresets.find((item) => item.id === "raise")
    if (raise === undefined) throw new Error("no preset")
    const k = computeSkeleton(person({ pose: raise.pose })).keypoints
    expect(k[index.rightWrist].y).toBeGreaterThan(k[index.nose].y)
    expect(k[index.leftWrist].y).toBeLessThan(k[index.neck].y)
  })

  test("いすに座るとひざが前に出て、腰の高さまで下がる", () => {
    const chair = posePresets.find((item) => item.id === "chair")
    if (chair === undefined) throw new Error("no preset")
    const k = computeSkeleton(person({ pose: chair.pose })).keypoints
    expect(k[index.rightKnee].z).toBeGreaterThan(0.3)
    expect(k[index.neck].y).toBeLessThan(1.2)
    expect(k[index.rightAnkle].y).toBeLessThan(0.15)
  })

  test("寝ころぶと全部が床の近く", () => {
    const lie = posePresets.find((item) => item.id === "lie")
    if (lie === undefined) throw new Error("no preset")
    const k = computeSkeleton(person({ pose: lie.pose })).keypoints
    for (const point of k) {
      expect(point.y).toBeLessThan(0.5)
    }
  })

  test("浮遊のポーズは全部が床から離れ、浮かせる高さだけ上がる", () => {
    for (const id of ["float-reach", "float-soft", "float-back"]) {
      const item = posePresets.find((preset) => preset.id === id)
      if (item === undefined) throw new Error(`no preset ${id}`)
      expect(item.lift ?? 0).toBeGreaterThan(0.3)
      const onFloor = computeSkeleton(person({ pose: item.pose })).keypoints
      const floating = computeSkeleton(
        person({ pose: item.pose, lift: item.lift }),
      ).keypoints
      for (const [i, point] of floating.entries()) {
        expect(point.y).toBeGreaterThan(0.3)
        expect(point.y - onFloor[i].y).toBeCloseTo(item.lift ?? 0)
      }
    }
  })

  test("全部のプリセットで点が NaN にならない", () => {
    for (const item of posePresets) {
      for (const pose of [item.pose, mirrorPose(item.pose)]) {
        for (const point of computeSkeleton(person({ pose })).keypoints) {
          expect(Number.isFinite(point.x + point.y + point.z)).toBe(true)
        }
      }
    }
  })
})

describe("findFloatingTags", () => {
  test("浮かせた人形がいれば浮遊のタグ、床にいれば無し", () => {
    expect(findFloatingTags([person()])).toEqual([])
    expect(findFloatingTags([person({ lift: 0.05 })])).toEqual([])
    expect(findFloatingTags([person(), person({ lift: 0.6 })])).toEqual([
      "floating",
      "midair",
    ])
  })

  test("浮遊のタグはアングルと一緒に入れ替わる", () => {
    expect(
      replaceCameraAngleTags("1girl, floating, midair, smile", ["full body"]),
    ).toBe("1girl, smile, full body")
  })
})

describe("mirrorPose", () => {
  test("右手を挙げたポーズを反転すると左手が挙がる", () => {
    const raise = posePresets.find((item) => item.id === "raise")
    if (raise === undefined) throw new Error("no preset")
    const k = computeSkeleton(
      person({ pose: mirrorPose(raise.pose) }),
    ).keypoints
    expect(k[index.leftWrist].y).toBeGreaterThan(k[index.nose].y)
    expect(k[index.rightWrist].y).toBeLessThan(k[index.neck].y)
  })
})

describe("findVisibleKeypoints", () => {
  test("正面からは目と鼻が見え、後ろからは見えない", () => {
    const skeleton = computeSkeleton(person())
    const front = findVisibleKeypoints(skeleton, new Vector3(0, 1.4, 4))
    const back = findVisibleKeypoints(skeleton, new Vector3(0, 1.4, -4))
    expect(front[index.nose]).toBe(true)
    expect(front[index.rightEye]).toBe(true)
    expect(back[index.nose]).toBe(false)
    expect(back[index.rightEye]).toBe(false)
    // 耳は後ろからも見える
    expect(back[index.leftEar]).toBe(true)
  })

  test("右の横からは左耳が見えない", () => {
    const skeleton = computeSkeleton(person())
    const visible = findVisibleKeypoints(skeleton, new Vector3(-4, 1.4, 0))
    expect(visible[index.leftEar]).toBe(false)
  })
})

describe("findCameraAngleTags", () => {
  const base = {
    relativeAzimuth: 0,
    elevation: 0,
    roll: 0,
    framing: 0.8,
    fov: 35,
  }

  test("正面・全身は facing viewer と full body", () => {
    expect(findCameraAngleTags(base)).toEqual(["facing viewer", "full body"])
  })

  test("見下ろし・後ろ・顔アップ・傾き", () => {
    expect(
      findCameraAngleTags({
        ...base,
        elevation: 60,
        relativeAzimuth: -170,
        framing: 3.5,
        roll: 15,
      }),
    ).toEqual([
      "from above",
      "high angle",
      "from behind",
      "close-up",
      "portrait",
      "dutch angle",
    ])
  })

  test("あおり・横・上半身・広角", () => {
    expect(
      findCameraAngleTags({
        ...base,
        elevation: -20,
        relativeAzimuth: 90,
        framing: 2,
        fov: 80,
      }),
    ).toEqual(["from below", "from side", "upper body", "wide-angle lens"])
  })
})

describe("replaceCameraAngleTags", () => {
  test("後ろに足す", () => {
    expect(replaceCameraAngleTags("1girl, smile", ["from above"])).toBe(
      "1girl, smile, from above",
    )
  })

  test("前に足したアングルは入れ替える", () => {
    expect(
      replaceCameraAngleTags("1girl, from above, full body, smile", [
        "from below",
        "upper body",
      ]),
    ).toBe("1girl, smile, from below, upper body")
  })

  test("空のプロンプト・末尾のカンマ", () => {
    expect(replaceCameraAngleTags("", ["full body"])).toBe("full body")
    expect(replaceCameraAngleTags("1girl,", ["full body"])).toBe(
      "1girl, full body",
    )
  })

  test("足すものが無ければアングルだけ消す", () => {
    expect(replaceCameraAngleTags("1girl, from side", [])).toBe("1girl")
  })
})
