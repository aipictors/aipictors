import { useLingui } from "@lingui/react/macro"
import {
  ArrowUpIcon,
  BrushIcon,
  ImageIcon,
  Loader2Icon,
  PaperclipIcon,
  PenLineIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Switch } from "~/components/ui/switch"
import { cn } from "~/lib/utils"
import type { GenerationChatSourceKind } from "~/routes/($lang).generation_.chat/types/generation-chat"

export type ChatComposerSource = {
  kind: Exclude<GenerationChatSourceKind, "none">
  thumbnail: string
  label: string
}

type Props = {
  value: string
  onChange: (value: string) => void
  onSubmit: () => void
  onAttach: (kind: "lineart" | "sketch" | "image", file: File) => void
  onClearSource: () => void
  source: ChatComposerSource | null
  quickReplies: string[]
  onQuickReply: (text: string) => void
  isSending: boolean
  isDisabled: boolean
  maxText: number
  /** 今日あと何回話せるか（null は読み込み中） */
  remaining: number | null
  placeholder: string
  /** Enter で送る（PC）。スマホは改行 */
  submitOnEnter: boolean
  onFocus?: () => void
  /** 送ったらすぐ生成する（オフなら提案の「この内容で生成」を押すまで作らない） */
  autoGenerate: boolean
  onAutoGenerateChange: (value: boolean) => void
}

/**
 * 入力欄（スマホは画面の下に固定）。画像の添付（線画・ラフ・画像）とおすすめの返事
 */
export function ChatComposer(props: Props) {
  const { t } = useLingui()
  const textareaRef = useRef<HTMLTextAreaElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const attachKindRef = useRef<"lineart" | "sketch" | "image">("lineart")

  // 中身に合わせて高さを変える（5 行まで）
  useEffect(() => {
    const element = textareaRef.current
    if (!element) return
    element.style.height = "auto"
    element.style.height = `${Math.min(element.scrollHeight, 140)}px`
  }, [props.value])

  const pickFile = (kind: "lineart" | "sketch" | "image") => {
    attachKindRef.current = kind
    fileRef.current?.click()
  }

  const canSend =
    props.value.trim() !== "" &&
    !props.isSending &&
    !props.isDisabled &&
    props.value.length <= props.maxText

  return (
    <div className="space-y-2">
      {props.quickReplies.length > 0 && (
        <div
          className="-mx-1 flex gap-1.5 overflow-x-auto px-1 pb-0.5"
          data-testid="chat-quick-replies"
        >
          {props.quickReplies.map((text) => (
            <button
              key={text}
              type="button"
              disabled={props.isSending || props.isDisabled}
              onClick={() => props.onQuickReply(text)}
              className="shrink-0 rounded-full border border-violet-200 bg-violet-50 px-3 py-1 text-violet-800 text-xs hover:bg-violet-100 disabled:opacity-50 dark:border-violet-900 dark:bg-violet-950 dark:text-violet-200"
            >
              {text}
            </button>
          ))}
        </div>
      )}
      {props.source && (
        <div className="flex items-center gap-2 rounded-xl border bg-muted/50 p-1.5 pr-2 text-xs">
          <img
            src={props.source.thumbnail}
            alt=""
            className="size-10 rounded-md border bg-white object-cover"
          />
          <span className="min-w-0 flex-1 truncate">{props.source.label}</span>
          <button
            type="button"
            onClick={props.onClearSource}
            aria-label={t`添付を外す`}
            className="rounded-full p-1 hover:bg-background"
          >
            <XIcon className="size-4" />
          </button>
        </div>
      )}
      <form
        className="flex items-end gap-1.5 rounded-3xl border bg-background p-1.5 shadow-sm focus-within:ring-2 focus-within:ring-violet-400/60"
        onSubmit={(event) => {
          event.preventDefault()
          if (canSend) props.onSubmit()
        }}
      >
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button
              type="button"
              aria-label={t`画像を添付`}
              className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              data-testid="chat-attach"
            >
              <PaperclipIcon className="size-4" />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top">
            <DropdownMenuItem onClick={() => pickFile("lineart")}>
              <PenLineIcon className="mr-2 size-4" />
              {t`線画を添付（色を塗る）`}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => pickFile("sketch")}>
              <BrushIcon className="mr-2 size-4" />
              {t`ラフ・落書きを添付（仕上げる）`}
            </DropdownMenuItem>
            <DropdownMenuItem onClick={() => pickFile("image")}>
              <ImageIcon className="mr-2 size-4" />
              {t`絵・写真を添付（修正・線画化）`}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={(event) => {
            const file = event.target.files?.[0]
            event.target.value = ""
            if (file) props.onAttach(attachKindRef.current, file)
          }}
        />
        <textarea
          ref={textareaRef}
          value={props.value}
          rows={1}
          maxLength={props.maxText + 50}
          placeholder={props.placeholder}
          onFocus={props.onFocus}
          onChange={(event) => props.onChange(event.target.value)}
          onKeyDown={(event) => {
            if (
              props.submitOnEnter &&
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault()
              if (canSend) props.onSubmit()
            }
          }}
          className="max-h-36 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-base outline-none placeholder:text-muted-foreground md:text-sm"
          data-testid="chat-input"
        />
        <button
          type="submit"
          disabled={!canSend}
          aria-label={t`送る`}
          className={cn(
            "flex size-9 shrink-0 items-center justify-center rounded-full text-white transition-opacity",
            "bg-gradient-to-br from-fuchsia-500 to-violet-500 disabled:opacity-40",
          )}
          data-testid="chat-send"
        >
          {props.isSending ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <ArrowUpIcon className="size-4" />
          )}
        </button>
      </form>
      <p className="flex justify-between px-2 text-[10px] text-muted-foreground">
        <span className="flex min-w-0 items-center gap-2">
          <label className="flex shrink-0 cursor-pointer items-center gap-1">
            <Switch
              checked={props.autoGenerate}
              onCheckedChange={props.onAutoGenerateChange}
              className="h-4 w-7 [&>span]:size-3 [&>span]:data-[state=checked]:translate-x-3"
              data-testid="chat-auto-generate"
            />
            {t`送ったらすぐ生成`}
          </label>
          <span className="min-w-0 truncate">
            <span className="hidden sm:inline">
              {props.autoGenerate
                ? t`会話は無料。提案はそのまま生成してコインを使います`
                : t`会話は無料。「この内容で生成」を押したときだけコインを使います`}
            </span>
            <span className="sm:hidden">
              {props.autoGenerate ? t`提案をそのまま生成` : t`押すまで生成しない`}
            </span>
          </span>
        </span>
        <span
          className={cn(
            "shrink-0 pl-2",
            props.value.length > props.maxText && "text-destructive",
          )}
        >
          {props.remaining !== null && t`今日あと${props.remaining}回 · `}
          {props.value.length}/{props.maxText}
        </span>
      </p>
    </div>
  )
}
