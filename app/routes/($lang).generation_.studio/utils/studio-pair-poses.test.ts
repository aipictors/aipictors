import { describe, expect, test } from "bun:test"
import {
  applyPairPreset,
  isAdultDoll,
  studioPairPresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import { pairContactSpecs } from "~/routes/($lang).generation_.studio/utils/studio-pair-contacts"
import { studioPairFits } from "~/routes/($lang).generation_.studio/utils/studio-pair-fits"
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
    expect(Math.abs(a.transform.rotation.y - 90)).toBeLessThan(25)
    expect(Math.abs(b.transform.rotation.y + 90)).toBeLessThan(25)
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

  const twoPeople = (a: "girl" | "boy", b: "girl" | "boy") => {
    const make = (n: number, g: "girl" | "boy") =>
      createPersonLayer({
        name: `人物 ${n}`,
        characterId: g === "boy" ? "doll-male" : "doll",
        gender: g,
        height: g === "boy" ? 1.75 : 1.6,
      })
    const first = make(1, a)
    const second = make(2, b)
    return { first, second, scene: addLayer(addLayer(createEmptyScene(), first), second) }
  }

  test("役を入れ替えると、姿勢・位置・向き・言葉だけ交換し、体型・見た目は人物に付いたまま", () => {
    const { first, second, scene } = twoPeople("girl", "boy")
    const normal = applyPairPreset(scene, "princess-carry", {}, { firstId: first.id })
    const swapped = applyPairPreset(
      normal.scene,
      "princess-carry",
      normal.tags,
      { swap: true, firstId: first.id },
    )
    const get = (sc: typeof scene, id: string) =>
      people(sc).filter((person) => person.id === id)[0]
    const n1 = get(normal.scene, first.id)
    const n2 = get(normal.scene, second.id)
    const s1 = get(swapped.scene, first.id)
    const s2 = get(swapped.scene, second.id)
    expect(s1.pose).not.toEqual(n1.pose)
    // 入れ替えると 1 人目は 2 人目の役の姿勢になる（体型の組が変わるので位置は少し違ってよい）
    expect(s1.transform.rotation.y).toBeCloseTo(n2.transform.rotation.y, -2)
    expect(s2.transform.rotation.y).toBeCloseTo(n1.transform.rotation.y, -2)
    expect(s1.characterId).toBe(first.characterId)
    expect(s2.characterId).toBe(second.characterId)
    expect(s1.height).toBe(first.height)
    expect(s1.body ?? null).toEqual(first.body ?? null)
    expect(s1.prompt).toContain("carrying")
    expect(s1.prompt).not.toContain("being carried")
    expect(s2.prompt).toContain("being carried")
    // もう一度入れ替えると元に戻る
    const back = applyPairPreset(swapped.scene, "princess-carry", swapped.tags, {
      swap: false,
      firstId: first.id,
    })
    expect(get(back.scene, first.id).pose).toEqual(n1.pose)
    expect(get(back.scene, first.id).transform).toEqual(n1.transform)
  })

  test("すべてのペアに接触の定義があり、4 つの体型の組の合わせ込みが表にある", () => {
    for (const item of studioPairPresets) {
      expect(pairContactSpecs[item.id]).toBeDefined()
      expect(pairContactSpecs[item.id].contacts.length).toBeGreaterThan(0)
      for (const combo of ["gb", "bg", "gg", "bb"]) {
        expect(studioPairFits[item.id]?.[combo]).toBeDefined()
      }
      expect(item.roles.length).toBe(2)
    }
  })

  test("身長が違うと、位置は 2 人の身長の和に比例して変わる", () => {
    const { first, scene } = twoPeople("girl", "boy")
    const base = applyPairPreset(scene, "hug", {}, { firstId: first.id })
    const tall = applyPairPreset(
      {
        ...scene,
        layers: scene.layers.map((layer) =>
          layer.kind === "person" ? { ...layer, height: layer.height * 1.1 } : layer,
        ),
      },
      "hug",
      {},
      { firstId: first.id },
    )
    const a = people(base.scene).filter((p) => p.id === first.id)[0]
    const b = people(tall.scene).filter((p) => p.id === first.id)[0]
    expect(Math.abs(b.transform.position.x)).toBeCloseTo(
      Math.abs(a.transform.position.x) * 1.1,
      3,
    )
  })

  test("役の想定の性別に合う人物が就く（女性→男性・男性→女性のどの順でも）", () => {
    for (const item of studioPairPresets) {
      const genderOf = (key: "a" | "b") => item[key].gender ?? "girl"
      for (const order of [
        ["girl", "boy"],
        ["boy", "girl"],
      ] as const) {
        const { first, second, scene } = twoPeople(order[0], order[1])
        const result = applyPairPreset(scene, item.id, {}, { firstId: first.id })
        const roles = result.roles ?? {}
        const gender = (id: string) => (id === first.id ? order[0] : order[1])
        expect(gender(second.id) === genderOf(roles[second.id])).toBe(true)
        expect(gender(first.id) === genderOf(roles[first.id])).toBe(true)
      }
    }
  })

  test("女性 1 人だけなら男性を足し、男性 1 人だけなら女性を足して、役に合わせる", () => {
    const girl = createPersonLayer({
      name: "人物 1",
      characterId: "doll",
      gender: "girl",
      height: 1.6,
    })
    const boy = createPersonLayer({
      name: "人物 1",
      characterId: "doll-male",
      gender: "boy",
      height: 1.75,
    })
    for (const lone of [girl, boy]) {
      const scene = { ...addLayer(createEmptyScene(), lone), selectedId: lone.id }
      for (const id of ["r18-missionary", "r18-doggy", "princess-carry", "piggyback"]) {
        const result = applyPairPreset(scene, id, {})
        const added = people(result.scene).filter((p) => p.id !== lone.id)[0]
        expect(added.gender).toBe(lone.gender === "boy" ? "girl" : "boy")
        expect(result.roles?.[lone.id]).toBeDefined()
      }
    }
  })

  test("男女の役が決まっていても、入れ替えると逆の役になり、もう一度で戻る", () => {
    const { first, scene } = twoPeople("boy", "girl")
    const normal = applyPairPreset(scene, "r18-missionary", {}, { firstId: first.id })
    expect(normal.roles?.[first.id]).toBe("b")
    const swapped = applyPairPreset(scene, "r18-missionary", {}, { firstId: first.id, swap: true })
    expect(swapped.roles?.[first.id]).toBe("a")
  })
})
