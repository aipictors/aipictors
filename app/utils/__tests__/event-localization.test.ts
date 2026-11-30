import { describe, expect, test } from "bun:test"
import {
  getIndexedEventLocales,
  localizeEventDescription,
  localizeEventTitle,
  localizeOfficialEventDescriptionHtml,
} from "~/utils/event-localization"

const event = {
  title: "秋の焼き芋大会",
  description: "<p>焼き芋の<b>イラスト</b>を募集します</p>",
  sourceLocale: "ja",
  titleTranslations: [
    { locale: "en", text: "Autumn Sweet Potato Festival" },
    { locale: "ko", text: "가을 군고구마 대회" },
  ],
  descriptionTranslations: [
    { locale: "ko", text: "<p>군고구마 <b>일러스트</b>를 모집합니다</p>" },
  ],
}

describe("localizeEventTitle", () => {
  test("その言語の訳 → 英語の訳 → 原文（日本語の画面は原文）", () => {
    expect(localizeEventTitle("ko", event)).toBe("가을 군고구마 대회")
    expect(localizeEventTitle("es", event)).toBe("Autumn Sweet Potato Festival")
    expect(localizeEventTitle("ja", event)).toBe("秋の焼き芋大会")
    // 訳がなければ今までどおり原文
    expect(localizeEventTitle("es", { title: "秋の焼き芋大会" })).toBe(
      "秋の焼き芋大会",
    )
  })
})

describe("localizeEventDescription", () => {
  test("訳を使ったかどうか。運営の説明は訳を使うときだけ文字として安全な HTML に", () => {
    expect(localizeEventDescription("ko", event).translated).toBe(true)
    expect(localizeEventDescription("ja", event)).toEqual({
      text: event.description,
      translated: false,
    })
    expect(localizeOfficialEventDescriptionHtml("ko", event)).toBe(
      "군고구마 일러스트를 모집합니다<br>",
    )
    // 訳がなければ原文の HTML のまま
    expect(localizeOfficialEventDescriptionHtml("es", event)).toBe(
      event.description,
    )
  })
})

describe("getIndexedEventLocales", () => {
  test("題名の訳がある言語と日本語だけ", () => {
    expect(getIndexedEventLocales(event)).toEqual(["ja", "en", "ko"])
    expect(getIndexedEventLocales({ title: "秋の焼き芋大会" })).toEqual(["ja"])
    expect(
      getIndexedEventLocales({
        title: "Autumn",
        sourceLocale: "en",
        titleTranslations: [{ locale: "es", text: " " }],
      }),
    ).toEqual(["ja", "en"])
  })
})
