import { describe, expect, test } from "bun:test"
import {
  applyPairPreset,
  isAdultDoll,
  studioPairPresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  studioPosePresets,
  studioR18PosePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import {
  addLayer,
  createEmptyScene,
  createPersonLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const people = (scene: ReturnType<typeof createEmptyScene>) =>
  scene.layers.filter(
    (layer): layer is StudioPersonLayer => layer.kind === "person",
  )

const original = (scene: ReturnType<typeof createEmptyScene>) =>
  people(scene).filter((person) => person.name === "人物 1")[0]

const oneDoll = (characterId: "doll" | "doll-chibi" = "doll") =>
  addLayer(
    createEmptyScene(),
    createPersonLayer({ name: "人物 1", characterId, height: 1.6 }),
  )

describe("ペアポーズ", () => {
  test("1 人だけのシーンに 2 人目を足して、位置と向きを合わせる", () => {
    const result = applyPairPreset(oneDoll(), "hug")
    expect(result.isFailed).toBe(false)
    const a = original(result.scene)
    const b = people(result.scene).filter((person) => person.id !== a.id)[0]
    expect(people(result.scene).length).toBe(2)
    expect(a.transform.rotation.y).toBe(90)
    expect(b.transform.rotation.y).toBe(-90)
    expect(b.transform.position.x).toBeGreaterThan(a.transform.position.x)
    expect(b.characterId).toBe("doll-male")
    expect(a.prompt).toContain("hug")
  })

  test("前のペアポーズの言葉は外してから新しい言葉を足す", () => {
    const first = applyPairPreset(oneDoll(), "hug")
    const second = applyPairPreset(first.scene, "hold-hands", first.tags)
    const a = original(second.scene)
    expect(a.prompt).not.toContain("hug")
    expect(a.prompt).toContain("holding hands")
  })

  test("R18 のペアポーズはちびなどを大人の体型の人形に直す", () => {
    const result = applyPairPreset(oneDoll("doll-chibi"), "r18-missionary")
    expect(result.adjusted).toBe(1)
    for (const person of people(result.scene)) {
      expect(isAdultDoll(person)).toBe(true)
    }
  })

  test("全年齢のペアポーズは体型を変えない", () => {
    const result = applyPairPreset(oneDoll("doll-chibi"), "hug")
    expect(result.adjusted).toBe(0)
    expect(original(result.scene).characterId).toBe("doll-chibi")
  })

  test("ペアポーズの ID が重ならず、R18 の ID は r18- で始まる", () => {
    const ids = studioPairPresets.map((item) => item.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const item of studioPairPresets) {
      expect(item.id.startsWith("r18-")).toBe(item.rating === "r18")
    }
  })

  test("R18 の単独ポーズは全年齢の一覧に入らない", () => {
    expect(studioR18PosePresets.length).toBeGreaterThanOrEqual(8)
    const all = new Set(studioPosePresets.map((item) => item.id))
    for (const item of studioR18PosePresets) {
      expect(all.has(item.id)).toBe(false)
      expect(item.rating).toBe("r18")
    }
  })

  test("幼さのある体型・小さい身長は大人の人形ではない", () => {
    const base = people(oneDoll())[0]
    expect(isAdultDoll(base)).toBe(true)
    expect(isAdultDoll({ ...base, height: 1.2 })).toBe(false)
    expect(isAdultDoll({ ...base, characterId: "doll-semi" })).toBe(false)
  })
})
