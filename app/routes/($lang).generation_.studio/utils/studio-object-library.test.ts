import { describe, expect, test } from "bun:test"
import {
  findStudioObject,
  toStudioObjectName,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  type StudioComposeLibraryItem,
  selectStudioComposeLibrary,
  toStudioComposeLibraryNote,
} from "~/routes/($lang).generation_.studio/utils/studio-compose-library"
import {
  isStudioLibraryId,
  registerStudioLibraryEntries,
  type StudioLibraryEntry,
  searchStudioLibrary,
  toStudioLibraryCategory,
} from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import {
  findStudioSeatSpec,
  fitSeatedPerson,
} from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  createObjectLayer,
  createPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const entry = (
  overrides: Partial<StudioLibraryEntry> & { id: string },
): StudioLibraryEntry => ({
  ja: "猫",
  en: "Cat",
  aliases: ["ねこ", "ネコ", "cat"],
  category: "animal",
  file: `glb/${overrides.id}.glb`,
  thumb: `thumbs/${overrides.id}.webp`,
  fit: { axis: "y", size: 0.3 },
  dims: [0.2, 0.3, 0.45],
  placement: "floor",
  seat: false,
  surfaceHeight: 0,
  tag: "cat",
  ...overrides,
})

registerStudioLibraryEntries([
  entry({ id: "animal/cat" }),
  entry({
    id: "furniture/bench-cushion",
    ja: "クッション付きベンチ",
    en: "Cushioned bench",
    aliases: ["ベンチ", "bench"],
    category: "furniture",
    fit: { axis: "y", size: 0.5 },
    dims: [1.4, 0.5, 0.45],
    seat: true,
    surfaceHeight: 0.45,
    tag: "bench",
  }),
  entry({
    id: "props/umbrella-closed",
    ja: "傘",
    en: "Closed umbrella",
    aliases: ["かさ", "アンブレラ", "umbrella"],
    category: "props",
    tag: "umbrella",
    credit: '"Umbrella" by someone (Poly Pizza)',
  }),
])

describe("studio-object-library", () => {
  test("id は「カテゴリ/名前」。前からの素材の id とは別", () => {
    expect(isStudioLibraryId("animal/cat")).toBe(true)
    expect(isStudioLibraryId("chair")).toBe(false)
    expect(isStudioLibraryId("unknown/cat")).toBe(false)
    expect(toStudioLibraryCategory("season/snowman")).toBe("season")
  })

  test("findStudioObject は前からの素材と、読み込んだ追加の素材の両方を引ける", () => {
    expect(findStudioObject("chair")?.file).toContain("chair")
    const cat = findStudioObject("animal/cat")
    expect(cat?.file).toBe(
      "https://assets.aipictors.com/generation/studio/objects/v2/glb/animal/cat.glb",
    )
    expect(cat?.tag).toBe("cat")
    expect(findStudioObject("animal/dragon")).toBeNull()
    const translate = (d: { message?: string }) => d.message ?? ""
    expect(toStudioObjectName(cat!, translate as never, "ja")).toBe("猫")
    expect(toStudioObjectName(cat!, translate as never, "en")).toBe("Cat")
  })

  test("検索はひらがな・カタカナ・英語で引ける", () => {
    expect(searchStudioLibrary("ネコ").map((item) => item.id)).toEqual([
      "animal/cat",
    ])
    expect(searchStudioLibrary("かさ")[0]?.id).toBe("props/umbrella-closed")
    expect(searchStudioLibrary("UMBRELLA")[0]?.id).toBe("props/umbrella-closed")
    expect(searchStudioLibrary("ドラゴン")).toEqual([])
  })

  test("座れる追加の素材は manifest の座面の高さで座れる", () => {
    const spec = findStudioSeatSpec("furniture/bench-cushion")
    expect(spec?.seatY).toBe(0.45)
    expect(findStudioSeatSpec("animal/cat")).toBeNull()
    const person = createPersonLayer({ name: "p", characterId: "doll" })
    const bench = createObjectLayer({
      name: "b",
      objectId: "furniture/bench-cushion",
      position: { x: 1, z: -1 },
    })
    const fit = fitSeatedPerson(person, bench)
    expect(fit).not.toBeNull()
    expect(Math.abs((fit?.x ?? 0) - 1)).toBeLessThan(0.01)
  })
})

describe("selectStudioComposeLibrary", () => {
  const item = (
    id: string,
    ja: string,
    aliases: string[],
  ): StudioComposeLibraryItem => ({
    id,
    en: id.split("/")[1],
    ja,
    aliases,
    dims: [0.3, 0.3, 0.4],
    seat: false,
    placement: "floor",
  })
  const items = [
    item("animal/cat", "猫", ["ねこ", "cat"]),
    item("animal/dog", "犬", ["いぬ", "dog"]),
    item("props/umbrella-closed", "傘", ["かさ", "umbrella"]),
    ...Array.from({ length: 10 }, (_, i) =>
      item(`nature/tree-${i}`, "木", ["き", "tree"]),
    ),
    item("nature/tree", "木", ["tree"]),
  ]

  test("文章に出てくる素材を選び、同じ名前の仲間は 3 つまで", () => {
    const picked = selectStudioComposeLibrary(
      "雨の日に傘をさす女の子と猫、木の下",
      items,
    )
    const ids = picked.map((p) => p.id)
    expect(ids).toContain("animal/cat")
    expect(ids).toContain("props/umbrella-closed")
    expect(ids).not.toContain("animal/dog")
    expect(
      ids.filter((id) => id.startsWith("nature/tree-")).length,
    ).toBeLessThanOrEqual(3)
  })

  test("ひらがな 1 文字の別名では当たらない（「き」で木が全部入らない）", () => {
    const picked = selectStudioComposeLibrary("きれいな部屋", items, 10)
    expect(picked.some((p) => p.id.startsWith("nature/tree-"))).toBe(false)
  })

  test("説明は英語で実寸と置き方", () => {
    expect(
      toStudioComposeLibraryNote({
        ...item("food/cup", "カップ", []),
        placement: "surface",
        dims: [0.1, 0.1, 0.1],
      }),
    ).toContain("put on a table")
  })
})
