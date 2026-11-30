import { describe, expect, test } from "bun:test"
import { parse, print } from "graphql"
import {
  addContentLocale,
  addContentLocales,
  contentLocalesFor,
} from "~/lib/content-locales"
import { createContentText } from "~/hooks/use-content-text"

describe("contentLocalesFor", () => {
  test("画面の言語と英語の分だけ", () => {
    expect(contentLocalesFor("es")).toEqual(["es", "en"])
    expect(contentLocalesFor("zh-Hans")).toEqual(["zh-Hans", "en"])
    expect(contentLocalesFor("en")).toEqual(["en"])
    expect(contentLocalesFor("ja")).toEqual(["ja", "en"])
  })
})

describe("addContentLocales", () => {
  test("訳のフィールドに locales を足す（書いてあればそのまま、ほかのフィールドは触らない）", () => {
    const document = parse(`
      query Works { works { title titleTranslations { locale text } descriptionTranslations(locales: ["ko"]) { locale text } }
        tag { nameTranslations { locale text } } }
      fragment W on WorkNode { titleTranslations { locale text } }
    `)
    const printed = print(addContentLocales(document, ["de", "en"]))
    expect(printed).toContain('titleTranslations(locales: ["de", "en"])')
    expect(printed).toContain('nameTranslations(locales: ["de", "en"])')
    expect(printed).toContain('descriptionTranslations(locales: ["ko"])')
    expect(printed.match(/titleTranslations\(locales/g)?.length).toBe(2)
    expect(printed).toContain("title\n")
  })
})

describe("addContentLocale", () => {
  test("localizedTagNames に画面の言語を足す（書いてあればそのまま）", () => {
    const document = parse(`
      query Work { work { tagNames localizedTagNames enTagNames }
        other: work { localizedTagNames(locale: "fr") } }
    `)
    const printed = print(addContentLocale(document, "ko"))
    expect(printed).toContain('localizedTagNames(locale: "ko")')
    expect(printed).toContain('localizedTagNames(locale: "fr")')
    expect(printed).toContain("tagNames\n")
  })
})

describe("createContentText の tag", () => {
  test("API の localizedTagNames があればそれ、日本語の画面は元の名前", () => {
    expect(createContentText("ko").tag("猫", "cat", null, "고양이")).toBe(
      "고양이",
    )
    expect(createContentText("ko").tag("ロリ", null, null, null)).toBeNull()
    expect(createContentText("ko").tag("猫", "cat")).toBe("cat")
    expect(createContentText("ja").tag("猫", "cat", null, "cat")).toBe("猫")
  })
})
