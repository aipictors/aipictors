import { useLingui } from "@lingui/react/macro"
import { ImagePlusIcon, Loader2Icon, XIcon } from "lucide-react"
import { useRef, useState } from "react"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { FILE_DROP_ZONE_ATTRIBUTE } from "~/utils/file-drop-zone"

type Props = {
  /** 参照する画像（付けると画像から作る。付けなければ文章から作る） */
  image: { src: string } | null
  isLoading: boolean
  onPickFile: (file: File | undefined) => void
  onClear: () => void
  prompt: string
  onPromptChange: (prompt: string) => void
  placeholder: string
  disabled?: boolean
}

/**
 * プロンプトの入力欄。左端の画像ボタン（普通の生成画面と同じ置き方）で参照画像を付ける。
 * 付けると小さなサムネイルになり、×で外せる。画像のドロップも受ける
 */
export function VideoPromptBox(props: Props) {
  const { t } = useLingui()
  const fileRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  return (
    <div
      className={cn(
        "flex items-start gap-2 rounded-xl border bg-background p-2 transition-colors focus-within:border-violet-400",
        isDragging && "border-fuchsia-500 bg-fuchsia-50 dark:bg-fuchsia-950/40",
      )}
      onDragOver={(event) => {
        event.preventDefault()
        setIsDragging(true)
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(event) => {
        event.preventDefault()
        setIsDragging(false)
        props.onPickFile(event.dataTransfer.files?.[0])
      }}
      data-testid="video-prompt-box"
      // ここへのドロップは root の「画像を落とすと投稿画面へ移る」処理に渡さない
      {...{ [FILE_DROP_ZONE_ATTRIBUTE]: "" }}
    >
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        data-testid="video-image-input"
        onChange={(event) => {
          props.onPickFile(event.target.files?.[0])
          event.target.value = ""
        }}
      />
      {props.image ? (
        <div
          className="relative size-16 shrink-0"
          data-testid="video-image-thumb"
        >
          <button
            type="button"
            disabled={props.disabled}
            onClick={() => fileRef.current?.click()}
            className="size-full overflow-hidden rounded-lg border"
            aria-label={t`参照する画像を変える`}
            title={t`参照する画像を変える`}
          >
            <img
              src={props.image.src}
              alt={t`参照する画像`}
              className="size-full object-cover"
            />
          </button>
          <button
            type="button"
            disabled={props.disabled}
            onClick={props.onClear}
            className="-right-1.5 -top-1.5 absolute flex size-5 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
            aria-label={t`参照する画像を外す`}
            title={t`参照する画像を外す`}
            data-testid="video-image-clear"
          >
            <XIcon className="size-3" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={props.disabled || props.isLoading}
          onClick={() => fileRef.current?.click()}
          className="flex size-16 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed text-muted-foreground transition-colors hover:border-violet-400 hover:text-violet-600 disabled:opacity-50"
          aria-label={t`画像を参照する`}
          title={t`画像を参照する（付けると、その画像から動画を作ります）`}
          data-testid="video-image-button"
        >
          {props.isLoading ? (
            <Loader2Icon className="size-5 animate-spin" />
          ) : (
            <ImagePlusIcon className="size-5" />
          )}
          <span className="text-[10px] leading-none">{t`画像`}</span>
        </button>
      )}
      <Textarea
        id="video-prompt"
        value={props.prompt}
        maxLength={1000}
        rows={4}
        onChange={(event) => props.onPromptChange(event.target.value)}
        placeholder={props.placeholder}
        className="min-h-16 flex-1 resize-none border-0 p-1 shadow-none focus-visible:ring-0"
        data-testid="video-prompt"
      />
    </div>
  )
}
