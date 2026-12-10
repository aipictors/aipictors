import { describe, expect, test } from "bun:test"
import {
  computeSkeleton,
  createStandingPose,
  type Pose,
  poseJoints,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import sample from "~/routes/($lang).generation_.studio/utils/__fixtures__/studio-pose-library-sample.json"
import { isComposeLibraryPoseFit } from "~/routes/($lang).generation_.studio/utils/studio-compose"
import { findStudioPoseBreakage } from "~/routes/($lang).generation_.studio/utils/studio-pose-check"
import {
  appendStudioPromptTags,
  applyStudioLibraryPose,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import {
  decodeStudioPose,
  decodeStudioPoseChunk,
  decodeStudioPoseIndex,
  encodeStudioPose,
  findStudioPoseTags,
  formatStudioPoseName,
  normalizeStudioPoseText,
  rankStudioPosesByTags,
  type StudioPoseIndexEntry,
  type StudioPoseManifest,
  searchStudioPoses,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { studioPosePresets } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import { createPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

/** sample.json の pose（関節の順に [pitch, roll, yaw]）→ Pose */
const toPose = (rows: number[][]): Pose => {
  const pose = {} as Pose
  poseJoints.forEach((joint, index) => {
    const [pitch, roll, yaw] = rows[index]
    pose[joint] = { pitch, roll, yaw }
  })
  return pose
}

const manifest: StudioPoseManifest = {
  version: 1,
  total: 4,
  categories: [
    {
      id: "stand",
      ja: "立つ",
      en: "Standing",
      tags: "standing",
      count: 2,
      file: "stand.x.bin",
      bytes: 88,
    },
    {
      id: "sit",
      ja: "座る",
      en: "Sitting",
      tags: "sitting",
      count: 1,
      file: "sit.x.bin",
      bytes: 48,
    },
    {
      id: "dance",
      ja: "ダンス",
      en: "Dance",
      tags: "dancing",
      count: 1,
      file: "dance.x.bin",
      bytes: 48,
    },
  ],
  terms: [
    ["立つ", "Standing", "standing", ""],
    ["あぐら", "Cross-legged", "sitting, indian style", "胡坐"],
    ["サルサ", "Salsa", "dancing, salsa", "ラテン latin"],
  ],
  mods: [
    ["両手を上げる", "arms up", "arms up", "バンザイ ばんざい"],
    ["腕組み", "crossed arms", "crossed arms", "うでぐみ"],
    ["見上げる", "looking up", "looking up", "うえをみる"],
  ],
  search: { file: "search.x.bin", bytes: 40 },
  sources: [],
}

const entries: StudioPoseIndexEntry[] = [
  { categoryIndex: 0, index: 0, term: 0, mods: [0] },
  { categoryIndex: 0, index: 1, term: 0, mods: [1, 2] },
  { categoryIndex: 1, index: 0, term: 1, mods: [1] },
  { categoryIndex: 2, index: 0, term: 2, mods: [0, 2] },
]

/** build.py と同じ形の塊を作る */
const makeChunk = (
  rows: {
    pose: Pose
    lift: number
    flags: number
    term: number
    mods: number[]
  }[],
) => {
  const buffer = new ArrayBuffer(8 + rows.length * 40)
  const view = new DataView(buffer)
  "SPL1".split("").forEach((char, i) => view.setUint8(i, char.charCodeAt(0)))
  view.setUint16(4, rows.length, true)
  view.setUint8(6, 40)
  rows.forEach((row, index) => {
    const base = 8 + index * 40
    new Int8Array(buffer, base, 33).set(encodeStudioPose(row.pose))
    view.setUint8(base + 33, Math.round(row.lift * 100))
    view.setUint8(base + 34, row.flags)
    view.setUint16(base + 35, row.term, true)
    const mods = [...row.mods, 255, 255, 255].slice(0, 3)
    mods.forEach((mod, i) => view.setUint8(base + 37 + i, mod))
  })
  return buffer
}

describe("ポーズ集のデータ", () => {
  test("角度を int8 にしても 1° 未満のずれで戻る（43 種のプリセット）", () => {
    for (const preset of studioPosePresets) {
      const back = decodeStudioPose(encodeStudioPose(preset.pose))
      for (const joint of poseJoints) {
        for (const axis of ["pitch", "roll", "yaw"] as const) {
          expect(
            Math.abs(back[joint][axis] - preset.pose[joint][axis]),
          ).toBeLessThan(0.8)
        }
      }
    }
  })

  test("カテゴリの塊を読む（浮き・フラグ・名前の部品）", () => {
    const pose = studioPosePresets.find((item) => item.id === "jump")?.pose
    if (!pose) throw new Error("no jump")
    const poses = decodeStudioPoseChunk(
      makeChunk([
        { pose, lift: 0.42, flags: 8, term: 2, mods: [0] },
        {
          pose: createStandingPose(),
          lift: 0,
          flags: 1 | 4,
          term: 1,
          mods: [],
        },
      ]),
      "jump",
    )
    expect(poses).toHaveLength(2)
    expect(poses[0].id).toBe("lib:jump/0")
    expect(poses[0].liftY).toBeCloseTo(0.42)
    expect(poses[0].isFist).toBe(true)
    expect(poses[0].mods).toEqual([0])
    expect(poses[1].isSeated).toBe(true)
    expect(poses[1].isFloor).toBe(true)
    expect(poses[1].mods).toEqual([])
    expect(() => decodeStudioPoseChunk(new ArrayBuffer(8), "x")).toThrow()
  })

  test("検索の索引を読む", () => {
    const buffer = new ArrayBuffer(8 + 8 * 2)
    const view = new DataView(buffer)
    "SPS1".split("").forEach((char, i) => view.setUint8(i, char.charCodeAt(0)))
    view.setUint32(4, 2, true)
    view.setUint8(8, 3)
    view.setUint16(9, 1200, true)
    view.setUint16(11, 7, true)
    view.setUint8(13, 1)
    view.setUint8(14, 255)
    view.setUint8(15, 255)
    const [first] = decodeStudioPoseIndex(buffer)
    expect(first).toEqual({ categoryIndex: 3, index: 1200, term: 7, mods: [1] })
  })

  test("日本語・英語・ひらがな・カタカナで探せる（言葉はすべて含むもの）", () => {
    expect(normalizeStudioPoseText("バンザイ")).toBe("ばんざい")
    const ids = (query: string) =>
      searchStudioPoses(manifest, entries, query).map(
        (entry) => `${entry.categoryIndex}/${entry.index}`,
      )
    expect(ids("ばんざい")).toEqual(["0/0", "2/0"])
    expect(ids("arms up")).toEqual(["0/0", "2/0"])
    expect(ids("座る 腕組み")).toEqual(["1/0"])
    expect(ids("ｓａｌｓａ")).toEqual(["2/0"])
    expect(ids("立つ 見上げる")).toEqual(["0/1"])
    expect(ids("")).toEqual([])
    expect(ids("宇宙遊泳")).toEqual([])
  })

  test("名前とタグ", () => {
    expect(formatStudioPoseName(manifest, entries[1], "ja")).toBe(
      "立つ・腕組み・見上げる",
    )
    expect(formatStudioPoseName(manifest, entries[1], "en")).toBe(
      "Standing, crossed arms, looking up",
    )
    expect(findStudioPoseTags(manifest, entries[3])).toEqual([
      "dancing",
      "salsa",
      "arms up",
      "looking up",
    ])
  })

  test("AIで構図: 説明タグに一番合うポーズ（カテゴリの中で）", () => {
    const [best] = rankStudioPosesByTags(manifest, entries, {
      tags: "arms up, looking up",
      categoryIds: ["stand", "dance"],
    })
    expect(best.entry.categoryIndex).toBe(2)
    const [onlyStand] = rankStudioPosesByTags(manifest, entries, {
      tags: "crossed arms",
      categoryIds: ["stand"],
    })
    expect(onlyStand.entry).toEqual(entries[1])
    expect(
      rankStudioPosesByTags(manifest, entries, {
        tags: "school uniform, smile",
        categoryIds: [],
      }),
    ).toEqual([])
  })

  test("AIで構図: プリセットと同じ形のポーズだけ当てる", () => {
    const base = { liftY: 0, isSeated: false, isLying: false, isFloor: false }
    expect(isComposeLibraryPoseFit("stand", base)).toBe(true)
    expect(isComposeLibraryPoseFit("chair", base)).toBe(false)
    expect(isComposeLibraryPoseFit("chair", { ...base, isSeated: true })).toBe(
      true,
    )
    expect(isComposeLibraryPoseFit("lie", { ...base, isLying: true })).toBe(
      true,
    )
    expect(isComposeLibraryPoseFit("seiza", { ...base, isFloor: true })).toBe(
      true,
    )
    expect(isComposeLibraryPoseFit("jump", base)).toBe(false)
    expect(isComposeLibraryPoseFit("jump", { ...base, liftY: 0.4 })).toBe(true)
    expect(isComposeLibraryPoseFit("wave", { ...base, liftY: 0.4 })).toBe(false)
  })

  test("人物に当てる（数値をそのまま保存・ジャンプは浮かせる・こぶし）", () => {
    const person = createPersonLayer({ name: "A" })
    const pose = studioPosePresets.find((item) => item.id === "run")?.pose
    if (!pose) throw new Error("no run")
    const next = applyStudioLibraryPose(person, {
      pose,
      liftY: 0.3,
      isFist: true,
    })
    expect(next.pose).toEqual(pose)
    expect(next.pose).not.toBe(pose)
    expect(next.transform.position.y).toBe(0.3)
    expect(next.hands?.left.preset).toBe("fist")
    const grounded = applyStudioLibraryPose(person, {
      pose,
      liftY: 0,
      isFist: false,
    })
    expect(grounded.transform.position.y).toBe(person.transform.position.y)
    expect(grounded.hands?.right.preset).toBe("relax")
  })

  test("タグをプロンプトに足す（重なりは足さない）", () => {
    expect(appendStudioPromptTags("", ["arms up"])).toBe("arms up")
    expect(
      appendStudioPromptTags("smile, Arms Up", ["arms up", "looking up"]),
    ).toBe("smile, Arms Up, looking up")
  })
})

describe("ポーズの破綻チェック", () => {
  test("43 種のプリセットは貫通しない（可動域は手で作ったので見ない）", () => {
    for (const preset of studioPosePresets) {
      expect([
        preset.id,
        findStudioPoseBreakage(preset.pose, 0, { skipLimits: true }),
      ]).toEqual([preset.id, null])
    }
  })

  test("可動域の外・腕が胴を通る・脚が交差して埋まる・負の浮きは破綻", () => {
    const standing = createStandingPose()
    expect(
      findStudioPoseBreakage({
        ...standing,
        rightLowerLeg: { pitch: 60, roll: 0, yaw: 0 },
      }),
    ).toBe("limit rightLowerLeg.pitch")
    // 右の前腕を胴の中へ（上腕を前に、ひじを内側へ強く曲げる）
    expect(
      findStudioPoseBreakage({
        ...standing,
        rightUpperArm: { pitch: 0, roll: -40, yaw: 0 },
        rightLowerArm: { pitch: 0, roll: -20, yaw: 0 },
      }),
    ).toMatch(/^(arm|upperarm)-torso r$/)
    expect(
      findStudioPoseBreakage({
        ...standing,
        rightUpperLeg: { pitch: 0, roll: -15, yaw: 0 },
        leftUpperLeg: { pitch: 0, roll: -15, yaw: 0 },
      }),
    ).toMatch(/^(thigh-thigh|shin-shin|shin-thigh)$/)
    expect(findStudioPoseBreakage(standing, -0.1)).toBe("floor")
  })

  test("ポーズ集のランダム 100 個（作ったデータの見本）: 破綻なし・床に着く・カテゴリに合う形", () => {
    expect(sample.length).toBe(100)
    for (const item of sample) {
      const pose = toPose(item.pose)
      expect([item.id, findStudioPoseBreakage(pose, item.lift)]).toEqual([
        item.id,
        null,
      ])
      const skeleton = computeSkeleton({
        id: "s",
        x: 0,
        z: 0,
        yaw: 0,
        height: 1.6,
        pose,
      })
      const lowest = Math.min(...skeleton.keypoints.map((point) => point.y))
      // いちばん低い点が床（0.04m の余白）に着いている
      expect(lowest).toBeGreaterThan(0.02)
      expect(lowest).toBeLessThan(0.3)
      const pelvisHeight = skeleton.pelvis.y
      if (item.category === "lie") expect(pelvisHeight).toBeLessThan(0.5)
      if (item.category === "stand" || item.category === "walk") {
        expect(pelvisHeight).toBeGreaterThan(0.55)
      }
      if (item.category === "jump") expect(item.lift).toBeGreaterThanOrEqual(0)
    }
  })
})
