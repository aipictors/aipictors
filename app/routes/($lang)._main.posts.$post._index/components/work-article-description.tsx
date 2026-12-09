import { useLingui } from "@lingui/react/macro"
import type { Dispatch, SetStateAction } from "react"
import { cn } from "~/lib/utils"

export const parseTextWithLinks = (text: string) => {
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const parts = text.split(urlRegex)

  return parts.map((part, index) => {
    if (urlRegex.test(part)) {
      return (
        <a
          target="_blank"
          rel="noopener noreferrer nofollow ugc"
          className="text-blue-500"
          key={index.toString()}
          href={part}
        >
          {part}
        </a>
      )
    }
    return part
  })
}

/**
 * 作品の説明（訳と原文の切り替えはタイトルの下の翻訳ボタンでまとめて行う）
 */
export function WorkArticleDescription(props: {
  displayDescription: string
  isDescriptionExpanded: boolean
  isDescriptionLong: boolean
  setIsDescriptionExpanded: Dispatch<SetStateAction<boolean>>
}) {
  const { t } = useLingui()
  const {
    displayDescription,
    isDescriptionExpanded,
    isDescriptionLong,
    setIsDescriptionExpanded,
  } = props

  // キャプションがタグや生成情報に埋もれないように背景を付ける（空なら枠も出さない）
  if (displayDescription.trim().length === 0) return null

  return (
    <div className="space-y-2 rounded-lg bg-muted px-3 py-2.5">
      <p
        className={cn(
          "overflow-hidden whitespace-pre-wrap break-words text-sm leading-relaxed md:text-base",
          isDescriptionLong && !isDescriptionExpanded && "line-clamp-6",
        )}
      >
        {parseTextWithLinks(displayDescription)}
      </p>
      {isDescriptionLong && (
        <button
          type="button"
          className="min-h-6 font-medium text-muted-foreground text-sm hover:text-foreground"
          onClick={() => setIsDescriptionExpanded((value) => !value)}
        >
          {isDescriptionExpanded
            ? t({ message: `閉じる`, context: "Show less" })
            : t`続きを読む`}
        </button>
      )}
    </div>
  )
}
