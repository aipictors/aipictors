import { beforeAll, describe, expect, test } from "bun:test"
import { createMeta, metadata, truncateDescription } from "~/utils/create-meta"
import { config, META } from "~/config"
import { loadLinguiCatalogForTest } from "../../../scripts/test/load-lingui-catalog"

const titleOf = (tags: ReturnType<typeof createMeta>) =>
  tags.find((tag) => "title" in tag)?.title
const descriptionOf = (tags: ReturnType<typeof createMeta>) =>
  tags.find((tag) => "name" in tag && tag.name === "description")?.content

describe("createMeta", () => {
  beforeAll(() => {
    loadLinguiCatalogForTest("en")
    loadLinguiCatalogForTest("ko")
    loadLinguiCatalogForTest("zh-Hant")
  })

  test("日本語のメタデータが正しく生成される", () => {
    const data = {
      title: "テストタイトル",
      description: "テストの説明",
      image: "https://example.com/test-image.jpg",
      isIndex: true,
      isTop: false,
    }

    const metaTags = createMeta(data)

    expect(metaTags).toContainEqual({
      title: "テストタイトル - Aipictors",
    })
    expect(metaTags).toContainEqual({
      name: "description",
      content: "テストの説明",
    })
    expect(metaTags).toContainEqual({
      name: "twitter:image",
      content: "https://example.com/test-image.jpg",
    })
    expect(metaTags).toContainEqual({
      name: "robots",
      content: "index, follow, max-image-preview:large",
    })
  })

  test("英語のメタデータが正しく生成される", () => {
    const data = {
      enTitle: "Test Title",
      enDescription: "Test Description",
      image: "https://example.com/test-image.jpg",
      isIndex: true,
      isTop: true,
    }

    const metaTags = createMeta(data, {}, "en")

    expect(metaTags).toContainEqual({
      title: "Test Title - Aipictors",
    })
    expect(metaTags).toContainEqual({
      name: "description",
      content: "Test Description",
    })
    expect(metaTags).toContainEqual({
      name: "twitter:image",
      content: "https://example.com/test-image.jpg",
    })
    expect(metaTags).toContainEqual({ property: "og:type", content: "website" })
    expect(metaTags).toContainEqual({ property: "og:locale", content: "en_US" })
  })

  test("動的データが正しく置換される", () => {
    const data = {
      title: "テスト{{name}}",
      description: "説明{{value}}",
      image: "https://example.com/{{imagePath}}",
      isIndex: false,
    }

    const dynamicData = {
      name: "タイトル",
      value: "100",
      imagePath: "dynamic-image.jpg",
    }

    const metaTags = createMeta(data, dynamicData)

    expect(metaTags).toContainEqual({
      title: "テストタイトル - Aipictors",
    })
    expect(metaTags).toContainEqual({ name: "description", content: "説明100" })
    expect(metaTags).toContainEqual({
      name: "twitter:image",
      content: "https://example.com/dynamic-image.jpg",
    })
    expect(metaTags).toContainEqual({
      name: "robots",
      content: "noindex, nofollow",
    })
  })

  test("デフォルトのメタデータが使用される", () => {
    const data = {}

    const metaTags = createMeta(data)

    expect(metaTags).toContainEqual({ title: metadata.titleJA })
    expect(metaTags).toContainEqual({
      name: "description",
      content: metadata.descriptionJA,
    })
    expect(metaTags).toContainEqual({
      name: "twitter:image",
      content: config.defaultOgpImageUrl,
    })
  })

  test("英語のデフォルト説明文が使われる", () => {
    const metaTags = createMeta({}, undefined, "en")

    expect(metaTags).toContainEqual({ title: metadata.titleEN })
    expect(metaTags).toContainEqual({
      name: "description",
      content: metadata.descriptionEN,
    })
    expect(metaTags).toContainEqual({
      property: "og:site_name",
      content: metadata.nameEN,
    })
  })

  test("固定の文（META）は言語ごとの訳を使う", () => {
    expect(titleOf(createMeta(META.ARCHIVE))).toBe("過去の名作 - Aipictors")
    expect(titleOf(createMeta(META.ARCHIVE, undefined, "en"))).toBe(
      "Past Masterpieces - Aipictors",
    )
    const ko = createMeta(META.ARCHIVE, undefined, "ko")
    expect(titleOf(ko)).not.toContain("Past Masterpieces")
    expect(titleOf(ko)).toContain("Aipictors")
    expect(descriptionOf(ko)).not.toContain("Pictor-chan picks")
    expect(
      titleOf(createMeta(META.ARCHIVE, undefined, "zh-hant")),
    ).not.toContain("Past Masterpieces")
  })

  test("記述子の文の変数を埋める（渡されなかった変数は空）", () => {
    const tags = createMeta(META.STICKER, { title: "ねこ", user: "みやび" })
    expect(titleOf(tags)).toBe("「ねこ」のAIイラストスタンプ - Aipictors")
    expect(titleOf(createMeta(META.STICKER, { title: "cat" }, "en"))).toBe(
      '"cat" AI illustration sticker - Aipictors',
    )
  })

  test("投稿者の文（文字列）は日本語以外では英語の値を使う", () => {
    const data = { title: "ねこ", enTitle: "Cat" }
    expect(titleOf(createMeta(data, undefined, "ko"))).toStartWith("Cat - ")
  })

  test("画像の変数が空なら既定の画像を使う", () => {
    const tags = createMeta(META.USERS, { title: "a", url: "" })
    expect(tags).toContainEqual({
      property: "og:image",
      content: config.defaultOgpImageUrl,
    })
    expect(tags).toContainEqual({
      name: "twitter:image",
      content: config.defaultOgpImageUrl,
    })
  })

  test("トップのタイトルは言語ごとの訳", () => {
    expect(titleOf(createMeta(META.HOME))).toBe(metadata.titleJA)
    expect(titleOf(createMeta(META.HOME, undefined, "en"))).toBe(
      metadata.titleEN,
    )
    expect(titleOf(createMeta(META.HOME, undefined, "ko"))).toStartWith(
      "Aipictors - ",
    )
  })
})

describe("truncateDescription", () => {
  test("短い文はそのまま", () => {
    expect(truncateDescription("短い説明")).toBe("短い説明")
  })

  test("英語は単語の途中で切らない", () => {
    const text = `${"word ".repeat(30)}generate images for free in the browser`
    const result = truncateDescription(text)
    expect(result.length).toBeLessThanOrEqual(155)
    expect(result.endsWith("…")).toBe(true)
    expect(text.startsWith(result.slice(0, -1))).toBe(true)
    expect(text.charAt(result.length - 1)).toBe(" ")
  })

  test("元の文の … と重ねない", () => {
    expect(truncateDescription(`${"あ".repeat(153)}… ${"い".repeat(20)}`)).toBe(
      `${"あ".repeat(153)}…`,
    )
  })

  test("日本語は 155 文字で切る", () => {
    const result = truncateDescription("あ".repeat(300))
    expect(result).toBe(`${"あ".repeat(154)}…`)
  })
})
