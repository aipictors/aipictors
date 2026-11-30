import { describe, expect, test } from "bun:test"
import { parse, print } from "graphql"
import { addContentLocales, contentLocalesFor } from "~/lib/content-locales"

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
