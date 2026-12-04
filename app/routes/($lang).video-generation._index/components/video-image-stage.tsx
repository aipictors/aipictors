import { useLingui } from "@lingui/react/macro"
import { ImagePlusIcon, Loader2Icon, WandSparklesIcon } from "lucide-react"
import { useRef, useState } from "react"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import { FILE_DROP_ZONE_ATTRIBUTE } from "~/utils/file-drop-zone"
import {
  MagicCastOverlay,
  MagicSparkles,
} from "~/routes/($lang).video-generation._index/components/video-magic-effects"

export type VideoStageImage = {
  src: string
  width: number
  height: number
}

type Props = {
  image: VideoStageImage | null
  isLoading: boolean
  /** 「魔法をかける」を押した直後の演出中 */
  isCasting: boolean
  onPickFile: (file: File | undefined) => void
  onClear: () => void
}

/**
 * 画像から作るときの入力欄。画像を入れるとまわりが淡く光り、きらきらが漂う。
 * 演出中は魔法陣と光の筋が画像の上を走る
 */
export function VideoImageStage(props: Props) {
  const { t } = useLingui()
  const fileRef = useRef<HTMLInputElement>(null)
  const [isDragging, setIsDragging] = useState(false)
  const { image } = props

  const input = (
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
  )

  if (!image) {
    return (
      <div>
        {input}
        <button
          type="button"
          disabled={props.isLoading}
          onClick={() => fileRef.current?.click()}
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
          className={cn(
            "relative flex aspect-[16/10] w-full flex-col items-center justify-center gap-3 overflow-hidden rounded-xl border-2 border-dashed border-violet-300 bg-gradient-to-br from-violet-50 to-fuchsia-50 px-4 text-center text-muted-foreground text-sm transition-colors hover:border-fuchsia-400 sm:aspect-[16/8] dark:border-violet-700 dark:from-violet-950/40 dark:to-fuchsia-950/30",
            isDragging &&
              "border-fuchsia-500 bg-fuchsia-100 dark:bg-fuchsia-950/60",
          )}
          data-testid="video-image-drop"
          // ここへのドロップは root の「画像を落とすと投稿画面へ移る」処理に渡さない
          {...{ [FILE_DROP_ZONE_ATTRIBUTE]: "" }}
        >
          <MagicSparkles count={9} />
          {props.isLoading ? (
            <Loader2Icon className="size-8 animate-spin text-violet-500" />
          ) : (
            <span className="flex size-14 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-lg">
              <ImagePlusIcon className="size-7" />
            </span>
          )}
          <span>{t`画像をドロップ、またはタップして選ぶ`}</span>
        </button>
      </div>
    )
  }

  const ratio = image.width / image.height
  return (
    <div className="flex flex-col gap-2">
      {input}
      <div
        className="relative mx-auto w-full"
        style={{
          aspectRatio: `${image.width} / ${image.height}`,
          maxHeight: "60vh",
          maxWidth: `calc(60vh * ${ratio})`,
        }}
        data-testid="video-image-stage"
      >
        {/* 縁の外へはみ出して漂うきらきら */}
        <MagicSparkles count={16} className="-inset-3" />
        <div className="aip-magic-frame aip-magic-glow relative size-full overflow-hidden rounded-xl">
          <img
            src={image.src}
            alt={t`選んだ画像`}
            className={cn(
              "size-full object-contain",
              props.isCasting && "aip-magic-absorb",
            )}
          />
          {props.isCasting && <MagicCastOverlay />}
        </div>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={props.isCasting}
          onClick={() => fileRef.current?.click()}
        >
          <WandSparklesIcon className="mr-1 size-4" />
          {t`画像を変える`}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          disabled={props.isCasting}
          onClick={props.onClear}
        >
          {t`画像を外す`}
        </Button>
      </div>
    </div>
  )
}
