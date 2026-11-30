import { useLingui } from "@lingui/react/macro"

/**
 * タイトル・キャプションは書いた言語から自動で各言語に訳すことの注記（英語の入力欄の代わり）
 * 訳は aipictors-cron の cron-translate が作り、API の localizedTitle などで出す
 */
export function PostFormAutoTranslateNote() {
  const { t } = useLingui()

  return (
    <p className="px-1 text-muted-foreground text-xs">
      {t`日本語・英語など、どの言語で書いても大丈夫です。タイトル・説明は自動で各言語に翻訳されます`}
    </p>
  )
}
