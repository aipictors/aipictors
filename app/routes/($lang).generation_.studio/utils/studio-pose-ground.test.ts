import { describe, expect, test } from "bun:test"
import {
  createStandingPose,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { StudioComposeBlueprint } from "~/routes/($lang).generation_.studio/utils/studio-compose"
import {
  hasAirborneWords,
  isAirborneTerm,
  isComposePersonAirborne,
  isStudioPoseGrounded,
  measureStudioPoseGround,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-ground"

const blueprint = (
  sceneJa: string,
  people: { tags?: string; poseTags?: string }[],
): StudioComposeBlueprint => ({
  template: "none",
  sceneTags: "",
  sceneJa,
  objects: [],
  people: people.map((item) => ({
    model: "doll",
    gender: "girl",
    pose: "stand",
    x: 0,
    z: 0,
    facing: 0,
    lift: 0,
    sitOn: -1,
    tags: item.tags ?? "",
    poseTags: item.poseTags,
  })),
  camera: { angle: "eye", shot: "full", azimuth: 0, subject: 0 },
})

describe("空中の言葉", () => {
  test("ジャンプ・浮遊・逆立ちなどは空中、立つ・歩く・座るは空中ではない", () => {
    for (const text of [
      "ジャンプしている",
      "空を飛ぶ",
      "宙に浮く",
      "逆立ちをする",
      "側転",
      "プールにダイブ",
      "jumping, midair",
      "flying through the sky",
      "doing a handstand",
      "floating",
    ]) {
      expect([text, hasAirborneWords(text)]).toEqual([text, true])
    }
    for (const text of [
      "傘をさして歩いている",
      "動物園でキリンを見上げる",
      "犬の散歩",
      "落ち着いた表情",
      "飛行機を見上げる",
      "walking, holding umbrella, looking up",
      "sitting on a chair",
      "butterfly on the hand",
    ]) {
      expect([text, hasAirborneWords(text)]).toEqual([text, false])
    }
  })

  test("人物のタグに言葉があるか。シーンの文章は人物が 1 人のときだけ見る", () => {
    const one = blueprint("公園で空を飛ぶ女の子", [{ tags: "smile" }])
    expect(isComposePersonAirborne(one, 0)).toBe(true)
    const two = blueprint("公園で空を飛ぶ鳥を見上げる二人", [{}, {}])
    expect(isComposePersonAirborne(two, 0)).toBe(false)
    const jumping = blueprint("公園", [{}, { poseTags: "jumping, arms up" }])
    expect(isComposePersonAirborne(jumping, 0)).toBe(false)
    expect(isComposePersonAirborne(jumping, 1)).toBe(true)
    expect(isComposePersonAirborne(jumping, 5)).toBe(false)
  })

  test("空中の動作の言葉", () => {
    expect(isAirborneTerm(["ジャンプ", "Jumping", "jumping", "跳ぶ"])).toBe(
      true,
    )
    expect(
      isAirborneTerm(["逆さま", "Upside down", "upside-down, handstand", ""]),
    ).toBe(true)
    expect(isAirborneTerm(["歩く", "Walking", "walking", "あるく"])).toBe(false)
    expect(isAirborneTerm(undefined)).toBe(false)
  })
})

describe("足が床に着くポーズ", () => {
  test("まっすぐ立つポーズは足が床に着いている", () => {
    const ground = measureStudioPoseGround(createStandingPose())
    expect(ground.gapMin).toBeCloseTo(0, 5)
    expect(ground.gapMax).toBeLessThan(0.01)
    expect(isStudioPoseGrounded(ground)).toBe(true)
  })

  test("両足を前に上げて浮いた形（足が体のいちばん低い点より上）は床に着かない", () => {
    const pose: Pose = {
      ...createStandingPose(),
      rightUpperLeg: { pitch: -110, roll: 0, yaw: 0 },
      leftUpperLeg: { pitch: -110, roll: 0, yaw: 0 },
    }
    const ground = measureStudioPoseGround(pose)
    expect(ground.gapMin).toBeGreaterThan(0.1)
    expect(isStudioPoseGrounded(ground)).toBe(false)
  })

  test("つま先立ち・片足を高く上げた形は、立っているとは見なさない。足がほぼ着いていて平らなら立っている", () => {
    const base = { gapMin: 0, gapMax: 0, contactHeel: 0.06, offset: 0.1 }
    expect(isStudioPoseGrounded(base)).toBe(true)
    expect(isStudioPoseGrounded({ ...base, contactHeel: 0.12 })).toBe(false)
    expect(isStudioPoseGrounded({ ...base, gapMax: 0.3 })).toBe(true)
    expect(isStudioPoseGrounded({ ...base, gapMax: 0.45 })).toBe(false)
    expect(
      isStudioPoseGrounded({ ...base, gapMax: 0.3, contactHeel: 0.09 }),
    ).toBe(false)
    expect(isStudioPoseGrounded({ ...base, gapMax: 0.3, offset: 0.3 })).toBe(
      false,
    )
    expect(isStudioPoseGrounded({ ...base, gapMin: 0.15 })).toBe(false)
  })
})
