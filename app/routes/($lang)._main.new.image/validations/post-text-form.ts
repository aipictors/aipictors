import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  check,
  maxLength,
  minLength,
  nullish,
  object,
  pipe,
  string,
} from "valibot"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  CAPTION_MAX_LENGTH,
  EN_CAPTION_MAX_LENGTH,
  postFormMessages,
} from "~/routes/($lang)._main.new.image/validations/post-image-form"
import { countBodyChars } from "~/utils/count-body-chars"

/** 画面の言語の文で入力チェックする */
export const createPostTextFormSchema = (i18n: I18n) =>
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
    // 表紙は任意（なければ本文の最初の画像、それもなければタイトル入りの画像を使う）
    thumbnailBase64: nullish(string()),
    md: pipe(
      string(),
      minLength(1, i18n._(msg`本文を入力してください`)),
      // 入力欄の文字数表示と同じ数え方（空白・改行・空行の印は数えない）
      check(
        (md) => countBodyChars(md) <= 50000,
        i18n._(msg`本文は50000文字以内で入力してください`),
      ),
    ),
  })

/** 型・テスト用（日本語の文） */
export const vPostTextForm = createPostTextFormSchema(
  getLinguiI18n(DEFAULT_LOCALE),
)
