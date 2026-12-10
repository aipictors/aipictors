import { useLingui } from "@lingui/react/macro"
import { ImagePlusIcon } from "lucide-react"
import { useRef } from "react"
import { toast } from "sonner"
import { Switch } from "~/components/ui/switch"
import { readBoardImage } from "~/routes/($lang).generation_.studio/utils/studio-reference-board"
import { putDrawingImage } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import type {
  StudioLayer,
  StudioObjectLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioObjectLayer
  onChange: (
    updater: (layer: StudioLayer) => StudioLayer,
    mergeKey?: string,
  ) => void
}

/**
 * 参考画像の板の設定: 画像を選ぶ・生成の制御画像に入れるか。位置・回転・大きさ・不透明度は
 * ほかの物と同じスライダーで変える
 */
export function StudioBoardControls(props: Props) {
  const { t } = useLingui()
  const inputRef = useRef<HTMLInputElement>(null)
  const board = props.layer.board
  if (board === undefined) return null
  return (
    <div
      className="space-y-2 rounded-md border p-2.5"
      data-testid="studio-board"
    >
      <button
        type="button"
        onClick={() => inputRef.current?.click()}
        className="flex h-9 w-full items-center justify-center gap-1.5 rounded-md border bg-background text-xs hover:bg-muted"
      >
        <ImagePlusIcon className="size-4" />
        {board.imageId === null ? t`参考画像を選ぶ` : t`画像を変える`}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={async (event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file === undefined) return
          const image = await readBoardImage(file)
          const imageId = crypto.randomUUID()
          if (image === null || !(await putDrawingImage(imageId, image.src))) {
            toast(t`画像を読み込めませんでした`)
            return
          }
          props.onChange(
            (current) =>
              current.kind === "object" && current.board !== undefined
                ? {
                    ...current,
                    board: {
                      ...current.board,
                      imageId,
                      aspect: image.aspect,
                    },
                  }
                : current,
            `board-image:${props.layer.id}`,
          )
        }}
      />
      <div className="flex items-center justify-between gap-2 text-xs">
        <span>{t`生成の制御画像に入れる`}</span>
        <Switch
          aria-label={t`生成の制御画像に入れる`}
          checked={board.isInControl}
          onCheckedChange={(checked) =>
            props.onChange(
              (current) =>
                current.kind === "object" && current.board !== undefined
                  ? {
                      ...current,
                      influences: checked ? ["depth"] : [],
                      board: { ...current.board, isInControl: checked },
                    }
                  : current,
              `board-control:${props.layer.id}`,
            )
          }
        />
      </div>
      <p className="text-[11px] text-muted-foreground leading-snug">
        {t`オフのあいだは、奥行き・骨格・書き出しの画像に写りません（編集の画面だけの目安です）。不透明度・位置・回転・大きさは上のスライダーで変えられます`}
      </p>
    </div>
  )
}
