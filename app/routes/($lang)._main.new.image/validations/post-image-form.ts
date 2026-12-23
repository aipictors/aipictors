import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { maxLength, minLength, object, pipe, string } from "valibot"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/** キャプションの文字数の上限（API 側には上限がない。小説の前書きなど長い説明を書けるように） */
export const CAPTION_MAX_LENGTH = 10000
/** 英語のキャプションの上限（訳すと長くなるので日本語の 2 倍） */
export const EN_CAPTION_MAX_LENGTH = 20000

/** 投稿フォームの入力チェックの文（post-text-form.ts でも使う） */
export const postFormMessages = {
  titleRequired: msg`タイトルを入力してください`,
  titleTooLong: msg`タイトルは120文字以内で入力してください`,
  captionTooLong: msg`キャプションは10000文字以内で入力してください`,
  enTitleTooLong: msg`英語のタイトルは1000文字以内で入力してください`,
  enCaptionTooLong: msg`英語のキャプションは20000文字以内で入力してください`,
  thumbnailRequired: msg`サムネイル画像を設定してください`,
}

/** 画面の言語の文で入力チェックする */
export const createPostImageFormSchema = (i18n: I18n) =>
  object({
    title: pipe(
      string(),
      minLength(1, i18n._(postFormMessages.titleRequired)),
      maxLength(120, i18n._(postFormMessages.titleTooLong)),
    ),
    caption: pipe(
      string(),
      maxLength(CAPTION_MAX_LENGTH, i18n._(postFormMessages.captionTooLong)),
    ),
    // 英語は自動翻訳で入り、日本語より長くなることがある（上限はサーバーと同じ）
    enTitle: pipe(
      string(),
      maxLength(1000, i18n._(postFormMessages.enTitleTooLong)),
    ),
    enCaption: pipe(
      string(),
      maxLength(EN_CAPTION_MAX_LENGTH, i18n._(postFormMessages.enCaptionTooLong)),
    ),
    thumbnailBase64: string(i18n._(postFormMessages.thumbnailRequired)),
  })

/** 型・テスト用（日本語の文） */
export const vPostImageForm = createPostImageFormSchema(
  getLinguiI18n(DEFAULT_LOCALE),
)
