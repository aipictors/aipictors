import { useLingui } from "@lingui/react/macro"
import { ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import { useState } from "react"
import { cn } from "~/lib/utils"

type Props = {
  sceneText: string
  noteText: string
  /** 入力中は mergeKey 付きで履歴をまとめる */
  onChange: (patch: { sceneText?: string; noteText?: string }) => void
  isCompact?: boolean
  /** パネルの中に置く（折りたたまず、欄だけ出す） */
  isFlat?: boolean
}

/**
 * 「シーン・背景」と「補足情報」を文章で書く欄（日本語 OK。生成のプロンプトの後ろに足す）。
 * スマホは生成バーの上で折りたたむ
 */
export function StudioSceneText(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const filled = props.sceneText.trim() !== "" || props.noteText.trim() !== ""
  const field =
    "h-11 w-full rounded-lg border bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-fuchsia-400 md:h-9 md:text-xs"
  if (props.isFlat) {
    return (
      <div className="space-y-1.5" data-testid="studio-scene-text">
        <input
          value={props.sceneText}
          onChange={(event) => props.onChange({ sceneText: event.target.value })}
          maxLength={200}
          placeholder={t`シーン・背景（例: 夕方の教室、窓から光）`}
          aria-label={t`シーン・背景`}
          className={field}
        />
        <input
          value={props.noteText}
          onChange={(event) => props.onChange({ noteText: event.target.value })}
          maxLength={200}
          placeholder={t`補足（例: やわらかい色、アニメ塗り、映画のワンシーン風）`}
          aria-label={t`補足情報`}
          className={field}
        />
      </div>
    )
  }

  return (
    <div
      className={cn(
        "rounded-2xl border bg-background/95 shadow-sm backdrop-blur",
        props.isCompact ? "mb-1.5" : "mx-3 mt-2",
      )}
      data-testid="studio-scene-text"
    >
      <button
        type="button"
        onClick={() => setIsOpen((current) => !current)}
        aria-expanded={isOpen}
        className="flex h-11 w-full items-center justify-between gap-2 px-3 text-xs md:h-8"
      >
        <span className="truncate font-medium">
          {t`シーン・背景 / 補足`}
          {filled && !isOpen && (
            <span className="ml-2 text-fuchsia-600">
              {props.sceneText || props.noteText}
            </span>
          )}
        </span>
        {isOpen ? (
          <ChevronDownIcon className="size-4 shrink-0" />
        ) : (
          <ChevronUpIcon className="size-4 shrink-0" />
        )}
      </button>
      {isOpen && (
        <div className="space-y-1.5 px-3 pb-2">
          <input
            value={props.sceneText}
            onChange={(event) =>
              props.onChange({ sceneText: event.target.value })
            }
            maxLength={200}
            placeholder={t`シーン・背景（例: 夕方の教室、窓から光）`}
            aria-label={t`シーン・背景`}
            className={field}
          />
          <input
            value={props.noteText}
            onChange={(event) =>
              props.onChange({ noteText: event.target.value })
            }
            maxLength={200}
            placeholder={t`補足（例: やわらかい色、アニメ塗り、映画のワンシーン風）`}
            aria-label={t`補足情報`}
            className={field}
          />
        </div>
      )}
    </div>
  )
}
