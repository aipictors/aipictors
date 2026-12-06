import { describe, expect, test } from "bun:test"
import { createCatalogI18n } from "~/lib/i18n/__tests__/catalog-i18n"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import {
  normalizeSettingsSearchText,
  searchSettings,
} from "~/routes/($lang).settings._index/utils/settings-search"

const ja = getLinguiI18n("ja")
const en = createCatalogI18n("en")
/** 日本語の画面で見つからなければ英語の画面で（英語の語は英語の画面で探す） */
const firstHref = (query: string) =>
  (searchSettings(query, ja)[0] ?? searchSettings(query, en)[0])?.href
const firstJa = (query: string) => searchSettings(query, ja)[0]?.label.message

describe("設定の検索", () => {
  test("カタカナ・ひらがな・全角半角・大文字小文字・長音をそろえる", () => {
    expect(normalizeSettingsSearchText("スタンプ")).toBe("すたんぷ")
    expect(normalizeSettingsSearchText("ＰＵＳＨ 通知")).toBe("push通知")
    expect(normalizeSettingsSearchText("ﾊﾟｽﾜｰﾄﾞ")).toBe("ぱすわど")
  })

  test("日本語・ひらがな・カタカナ・英語のどれでもページが見つかる", () => {
    expect(firstHref("スタンプ")).toBe("/settings/sticker")
    expect(firstHref("すたんぷ")).toBe("/settings/sticker")
    expect(firstHref("sticker")).toBe("/settings/sticker")
    expect(firstHref("Stickers")).toBe("/settings/sticker")
    expect(firstHref("通知")).toBe("/settings/notification")
    expect(firstHref("つうち")).toBe("/settings/notification")
    expect(firstHref("ツウチ")).toBe("/settings/notification")
    expect(firstHref("notification")).toBe("/settings/notification")
  })

  test("一覧のいいね数は「いいね数」「いいねの数」「一覧」で見つかる（画面の表示・テーマの中）", () => {
    expect(firstJa("いいね数")).toBe("作品一覧にいいね数を表示する")
    expect(firstHref("いいね数")).toBe("/settings/color")
    expect(firstHref("いいねの数")).toBe("/settings/color")
    expect(firstHref("like count")).toBe("/settings/color")
  })

  test("前の名前（表示コンテンツ・カラーテーマ・アカウント設定）でも見つかる", () => {
    expect(firstHref("表示コンテンツ")).toBe("/settings/restriction")
    expect(firstHref("カラーテーマ")).toBe("/settings/color")
    expect(firstHref("アカウント設定")).toBe("/settings/account")
  })

  test("ページの中の項目でも見つかり、下の階層の URL に飛ぶ", () => {
    expect(firstHref("パスワード")).toBe("/settings/account/password")
    expect(firstHref("password")).toBe("/settings/account/password")
    expect(firstHref("たいかい")).toBe("/settings/account/withdrawal")
    expect(firstHref("ダークモード")).toBe("/settings/color")
    expect(firstHref("dark")).toBe("/settings/color")
    expect(firstJa("アイコン枠")).toBe("アイコン枠")
    expect(firstHref("振込")).toBe("/settings/creator-rewards")
    expect(firstHref("受け取り拒否")).toBe(
      "/settings/support-received#receive-setting",
    )
    expect(firstHref("受け取らない")).toBe(
      "/settings/support-received#receive-setting",
    )
    for (const query of [
      "推しの表示",
      "推し表示設定",
      "推しを隠す",
      "推しランキング",
      "推しコメント",
      "推しを表示しない",
      "hide oshi",
      "hide support",
    ]) {
      expect(firstHref(query)).toBe("/settings/oshi-display")
    }
    expect(firstHref("推し")).toBe("/settings/oshi-display")
    expect(firstHref("oshi")).toBe("/settings/oshi-display")
  })

  test("言い換えでも見つかる", () => {
    expect(searchSettings("R18", ja).map((e) => e.href)).toContain(
      "/settings/restriction",
    )
    expect(firstHref("ブロック")).toBe("/settings/blocked/users")
    expect(firstHref("ユーザーブロック")).toBe("/settings/blocked/users")
  })

  test("空白で区切るとすべての語を含むものだけ", () => {
    expect(firstHref("タグ ミュート")).toBe("/settings/muted/tags")
    expect(firstHref("ユーザー ミュート")).toBe("/settings/muted/users")
  })

  test("空や当たらない語は空", () => {
    expect(searchSettings("", ja)).toEqual([])
    expect(searchSettings("   ", ja)).toEqual([])
    expect(searchSettings("zzzzz", en)).toEqual([])
  })
})
