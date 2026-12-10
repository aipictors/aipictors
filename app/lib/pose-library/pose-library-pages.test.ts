import { describe, expect, test } from "bun:test"
import { createPoseLibraryJsonLd } from "~/lib/pose-library/pose-library-json-ld"
import {
  buildPoseCategoryPage,
  buildPoseIndexPage,
  decodePoseLabels,
  listPoseSitemapPages,
  pickPoseSamples,
  toPoseSearchCards,
} from "~/lib/pose-library/pose-library-pages"
import {
  parsePosePageParam,
  toPoseCategoryPath,
  toPoseLocationPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import { toUrlSetXml } from "~/lib/server/sitemap.server"
import type { StudioPoseManifest } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import { buildAlternateLocaleUrls } from "~/utils/locale-path"

const manifest: StudioPoseManifest = {
  version: 1,
  total: 130,
  categories: [
    {
      id: "walk",
      ja: "歩く・走る",
      en: "Walk / Run",
      tags: "walking",
      count: 130,
      file: "walk.abc.bin",
      bytes: 8 + 130 * 40,
    },
    {
      id: "empty",
      ja: "空",
      en: "Empty",
      tags: "",
      count: 0,
      file: "empty.abc.bin",
      bytes: 8,
    },
  ],
  terms: [
    ["歩く", "Walk", "walking", ""],
    ["サルサ", "Salsa", "dancing, salsa", ""],
  ],
  mods: [
    ["両手を上げる", "arms up", "arms up", "バンザイ"],
    ["片足立ち", "standing on one leg", "standing on one leg", ""],
  ],
  search: { file: "search.abc.bin", bytes: 0 },
  sources: [
    {
      name: "100STYLE",
      url: "https://www.ianxmason.com/100style/",
      license: "CC BY 4.0",
      licenseUrl: "https://creativecommons.org/licenses/by/4.0/",
      credit: "Ian Mason, Sebastian Starke, Taku Komura",
    },
  ],
}

/** カテゴリの塊（番号が偶数は「歩く」、奇数は「サルサ・両手を上げる・片足立ち」） */
const makeChunk = (count: number) => {
  const buffer = new ArrayBuffer(8 + count * 40)
  const view = new DataView(buffer)
  ;[..."SPL1"].forEach((char, i) => view.setUint8(i, char.charCodeAt(0)))
  view.setUint16(4, count, true)
  view.setUint8(6, 40)
  for (let i = 0; i < count; i++) {
    const base = 8 + i * 40
    const isOdd = i % 2 === 1
    view.setUint16(base + 35, isOdd ? 1 : 0, true)
    view.setUint8(base + 37, isOdd ? 0 : 255)
    view.setUint8(base + 38, isOdd ? 1 : 255)
    view.setUint8(base + 39, 255)
  }
  return buffer
}

describe("ポーズ資料集の URL", () => {
  test("?page= は 2 ページ目から。1・数でない値は転送", () => {
    expect(parsePosePageParam(null)).toBe(0)
    expect(parsePosePageParam("2")).toBe(1)
    expect(parsePosePageParam("1")).toBeNull()
    expect(parsePosePageParam("abc")).toBeNull()
    expect(toPoseCategoryPath("walk")).toBe("/generation/poses/walk")
    expect(toPoseCategoryPath("walk", 1)).toBe("/generation/poses/walk?page=2")
    expect(toPoseLocationPath("walk", 61)).toBe(
      "/generation/poses/walk?page=2#pose-61",
    )
    expect(toPoseThumbUrl("walk", 3)).toBe(
      "https://assets.aipictors.com/generation/studio/poses/v1/thumbs/walk/3.webp",
    )
  })

  test("canonical・hreflang はページ番号を残し、x-default は英語", () => {
    const urls = buildAlternateLocaleUrls(
      "/en/generation/poses/walk",
      "https://www.aipictors.com",
      "?page=2&utm=x",
    )
    expect(urls.canonical).toBe(
      "https://www.aipictors.com/en/generation/poses/walk?page=2",
    )
    expect(urls.hasLocaleAlternates).toBe(true)
    const byLang = new Map(urls.alternates.map((a) => [a.hreflang, a.href]))
    expect(byLang.get("ja")).toBe(
      "https://www.aipictors.com/generation/poses/walk?page=2",
    )
    expect(byLang.get("x-default")).toBe(
      "https://www.aipictors.com/en/generation/poses/walk?page=2",
    )
  })
})

describe("ポーズ資料集の loader の組み立て", () => {
  test("名前の部品だけ読む", () => {
    const labels = decodePoseLabels(makeChunk(5), 3, 10)
    expect(labels).toEqual([
      { index: 3, term: 1, mods: [0, 1] },
      { index: 4, term: 0, mods: [] },
    ])
    expect(() => decodePoseLabels(new ArrayBuffer(8), 0, 1)).toThrow()
  })

  test("入口: 件数のあるカテゴリと代表のサムネ", () => {
    const page = buildPoseIndexPage(manifest, "ja")
    expect(page.total).toBe(130)
    expect(page.categories).toEqual([
      { id: "walk", name: "歩く・走る", count: 130, samples: [0, 32, 65, 97] },
    ])
    expect(page.credits[0].name).toBe("100STYLE")
    expect(pickPoseSamples(2)).toEqual([0, 1])
  })

  test("カテゴリ: 60 件ずつ、日本語は日本語の名前・ほかは英語", () => {
    const chunk = makeChunk(130)
    const ja = buildPoseCategoryPage(manifest, "walk", chunk, 0, "ja")
    expect(ja?.pageCount).toBe(3)
    expect(ja?.cards).toHaveLength(60)
    expect(ja?.cards[1]).toEqual({
      categoryId: "walk",
      index: 1,
      name: "サルサ・両手を上げる・片足立ち",
      tags: ["walking", "dancing", "salsa", "arms up", "standing on one leg"],
    })
    const ko = buildPoseCategoryPage(manifest, "walk", chunk, 2, "ko")
    expect(ko?.cards.map((card) => card.index)).toEqual(
      Array.from({ length: 10 }, (_, i) => 120 + i),
    )
    expect(ko?.cards[1].name).toBe("Salsa, arms up, standing on one leg")
    expect(ko?.category.name).toBe("Walk / Run")
    expect(buildPoseCategoryPage(manifest, "walk", chunk, 3, "ja")).toBeNull()
    expect(buildPoseCategoryPage(manifest, "nope", chunk, 0, "ja")).toBeNull()
  })

  test("検索の結果はカード", () => {
    const cards = toPoseSearchCards(
      manifest,
      [
        { categoryIndex: 0, index: 7, term: 1, mods: [0] },
        { categoryIndex: 9, index: 1, term: 0, mods: [] },
      ],
      "en",
    )
    expect(cards).toEqual([
      {
        categoryId: "walk",
        index: 7,
        name: "Salsa, arms up",
        tags: ["walking", "dancing", "salsa", "arms up"],
      },
    ])
  })

  test("構造化データ: パンくずと ImageObject", () => {
    const chunk = makeChunk(130)
    const page = buildPoseCategoryPage(manifest, "walk", chunk, 1, "en")
    const [collection, breadcrumb] = createPoseLibraryJsonLd({
      lang: "en",
      name: "Walk / Run poses",
      description: "d",
      path: "/generation/poses/walk?page=2",
      parents: [{ name: "Pose library", path: "/generation/poses" }],
      cards: page?.cards,
    }) as unknown as [
      {
        url: string
        mainEntity: {
          itemListElement: {
            item: { "@type": string; contentUrl: string; url: string }
          }[]
        }
      },
      { itemListElement: { item: string }[] },
    ]
    expect(collection.url).toBe(
      "https://www.aipictors.com/en/generation/poses/walk?page=2",
    )
    const first = collection.mainEntity.itemListElement[0].item
    expect(first["@type"]).toBe("ImageObject")
    expect(first.contentUrl).toBe(toPoseThumbUrl("walk", 60))
    expect(first.url).toBe(
      "https://www.aipictors.com/en/generation/poses/walk?page=2#pose-60",
    )
    expect(breadcrumb.itemListElement.map((item) => item.item)).toEqual([
      "https://www.aipictors.com/en",
      "https://www.aipictors.com/en/generation/poses",
      "https://www.aipictors.com/en/generation/poses/walk?page=2",
    ])
  })
})

describe("ポーズ資料集のサイトマップ", () => {
  test("カテゴリの全ページとサムネ。読めなかったカテゴリは 1 ページ目だけ", () => {
    const pages = listPoseSitemapPages(
      manifest,
      new Map([["walk", makeChunk(130)]]),
    )
    expect(pages.map((page) => page.path)).toEqual([
      "/generation/poses/walk",
      "/generation/poses/walk?page=2",
      "/generation/poses/walk?page=3",
    ])
    expect(pages[0].images).toHaveLength(60)
    expect(pages[0].images[1]).toEqual({
      loc: toPoseThumbUrl("walk", 1),
      title: "Salsa, arms up, standing on one leg",
      titles: { ja: "サルサ・両手を上げる・片足立ち" },
    })
    expect(
      listPoseSitemapPages(manifest, new Map()).map((page) => page.path),
    ).toEqual(["/generation/poses/walk"])
  })

  test("日本語・英語の URL と hreflang（x-default）、画像のタイトルは言語別", () => {
    const pages = listPoseSitemapPages(
      manifest,
      new Map([["walk", makeChunk(130)]]),
    )
    const xml = toUrlSetXml(
      pages.slice(1, 2).map((page) => ({
        loc: `https://www.aipictors.com${page.path}`,
        images: page.images.slice(0, 2),
      })),
      { locales: ["ja", "en"] },
    )
    expect(xml).toContain(
      "<loc>https://www.aipictors.com/generation/poses/walk?page=2</loc>",
    )
    expect(xml).toContain(
      "<loc>https://www.aipictors.com/en/generation/poses/walk?page=2</loc>",
    )
    expect(xml).toContain(
      'hreflang="x-default" href="https://www.aipictors.com/en/generation/poses/walk?page=2"',
    )
    expect(xml).toContain(
      "<image:title>サルサ・両手を上げる・片足立ち</image:title>",
    )
    expect(xml).toContain(
      "<image:title>Salsa, arms up, standing on one leg</image:title>",
    )
  })
})
