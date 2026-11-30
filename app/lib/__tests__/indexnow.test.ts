import { expect, test } from "bun:test"
import {
  INDEXNOW_MAX_LOCALIZED_URLS,
  selectIndexNowUrls,
} from "~/lib/indexnow"

test("直近に公開された作品だけを送り、R18 は載せられる作品だけにする", () => {
  const now = 1_800_000_000
  const urls = selectIndexNowUrls(
    {
      general: [
        { id: "1", title: "猫", createdAt: now - 60 },
        { id: "2", title: "予約投稿", createdAt: now + 600 },
        { id: "3", title: "古い", createdAt: now - 3 * 60 * 60 },
      ],
      sensitive: [
        {
          id: "4",
          title: "熟女",
          createdAt: now - 60,
          rating: "R18",
          tagNames: ["熟女"],
        },
        {
          id: "5",
          title: "JK",
          createdAt: now - 60,
          rating: "R18",
          tagNames: [],
        },
        {
          id: "6",
          title: "猫",
          createdAt: now - 60,
          rating: "R18",
          tagNames: ["ロリ"],
        },
        {
          id: "7",
          title: "猫",
          createdAt: now - 60,
          rating: "R18G",
          tagNames: [],
        },
      ],
    },
    now,
  )
  expect(urls).toEqual([
    "https://www.aipictors.com/posts/1",
    "https://www.aipictors.com/r/posts/4",
  ])
})

test("全年齢の作品はタイトルの訳がある言語版も送る（上限まで）", () => {
  const now = 1_800_000_000
  const urls = selectIndexNowUrls(
    {
      general: [
        {
          id: "1",
          title: "猫",
          enTitle: "Cat",
          titleTranslations: [
            { locale: "en", text: "Cat" },
            { locale: "de", text: "Katze" },
          ],
          createdAt: now - 60,
        },
        { id: "2", title: "犬", createdAt: now - 60 },
      ],
      sensitive: [],
    },
    now,
  )
  expect(urls).toEqual([
    "https://www.aipictors.com/posts/1",
    "https://www.aipictors.com/posts/2",
    "https://www.aipictors.com/en/posts/1",
    "https://www.aipictors.com/de/posts/1",
  ])

  const many = selectIndexNowUrls(
    {
      general: Array.from({ length: 100 }, (_, index) => ({
        id: String(index),
        title: "猫",
        titleTranslations: ["en", "de", "fr", "es", "ko", "th", "vi", "it", "pt", "ru", "sv", "id", "hi", "zh-Hans", "zh-Hant"].map(
          (locale) => ({ locale, text: "x" }),
        ),
        createdAt: now - 60,
      })),
      sensitive: [],
    },
    now,
  )
  expect(many).toHaveLength(100 + INDEXNOW_MAX_LOCALIZED_URLS)
})
