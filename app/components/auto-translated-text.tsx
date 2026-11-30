import { useLingui } from "@lingui/react/macro"
import { LanguagesIcon, LoaderCircleIcon } from "lucide-react"
import type React from "react"
import { toast } from "sonner"
import type {
  AutoTranslation,
  AutoTranslations,
} from "~/hooks/use-auto-translation"
import { useAutoTranslation } from "~/hooks/use-auto-translation"
import { useLocale } from "~/hooks/use-locale"
import { getLocaleConfig } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"

/**
 * 利用者が書いた文の翻訳ボタン（サイトのどこでも同じ見た目と動き）。
 * 訳がない: 「〇〇語に翻訳」→ 押すと文がその場で訳に替わる
 * 訳を出している: 「翻訳済み · 原文を表示」/ 原文を出している: 「翻訳を表示」
 * どちらも出せないときは何も出さない
 */
export function AutoTranslationToggle(props: {
  translation: AutoTranslation | AutoTranslations
  className?: string
}) {
  const { t } = useLingui()
  const locale = useLocale()
  const { translation } = props

  if (!translation.isTranslated && !translation.canTranslate) return null

  const languageName = getLocaleConfig(locale).nativeName

  const onClick = async (event: React.MouseEvent) => {
    // カードのリンクの中に置かれても、ページを移らない
    event.preventDefault()
    event.stopPropagation()
    if (translation.isTranslated) {
      translation.toggle()
      return
    }
    if (translation.isTranslating) return
    const isDone = await translation.translate()
    if (!isDone) {
      toast.error(t`翻訳に失敗しました。しばらくしてからお試しください。`)
    }
  }

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={translation.isTranslating}
      aria-live="polite"
      className={cn(
        // 指で押しやすいように、文字の周りまで押せる範囲を広げる（見た目の余白は負のマージンで打ち消す）。
        // 背景はマウスのときだけ（スマホで押した後に灰色が残らないように）
        "-mx-2 -my-1.5 inline-flex min-h-8 w-fit items-center gap-1.5 rounded-md px-2 py-1.5 text-muted-foreground text-xs transition-colors hover:text-foreground [@media(hover:hover)]:hover:bg-muted disabled:cursor-default",
        props.className,
      )}
    >
      {translation.isTranslating ? (
        <LoaderCircleIcon aria-hidden className="size-3.5 animate-spin" />
      ) : (
        <LanguagesIcon aria-hidden className="size-3.5" />
      )}
      {translation.isTranslating ? (
        <span>{t`翻訳中…`}</span>
      ) : translation.isTranslated ? (
        translation.isShowingOriginal ? (
          <span className="underline underline-offset-2">{t`翻訳を表示`}</span>
        ) : (
          <>
            <span>{t`翻訳済み`}</span>
            <span aria-hidden>·</span>
            <span className="underline underline-offset-2">{t`原文を表示`}</span>
          </>
        )
      ) : (
        <span className="underline underline-offset-2">
          {t`${languageName}に翻訳`}
        </span>
      )}
    </button>
  )
}

/**
 * 利用者が書いた文。英語の画面では日本語を自動で英語にして、原文との切り替えを付ける
 */
export function AutoTranslatedText(props: {
  text: string | null | undefined
  className?: string
  toggleClassName?: string
}) {
  const translation = useAutoTranslation(props.text)
  return (
    <>
      <p className={props.className}>{translation.text}</p>
      <AutoTranslationToggle
        translation={translation}
        className={props.toggleClassName}
      />
    </>
  )
}

/**
 * 文の中に置く短い文（タイトル・お知らせなど）。英語の画面では日本語を自動で英語にする（切り替えは付けない）
 */
export function AutoTranslatedInline(props: {
  text: string | null | undefined
}) {
  return <>{useAutoTranslation(props.text).text}</>
}
