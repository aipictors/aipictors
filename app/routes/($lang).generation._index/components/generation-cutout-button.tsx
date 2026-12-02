import { useLingui } from "@lingui/react/macro"
import { Loader2Icon } from "lucide-react"
import { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import { GenerationCutoutIcon } from "~/routes/($lang).generation._index/components/generation-cutout-icon"
import {
  CUTOUT_MAX_BATCH,
  useGenerationCutout,
} from "~/routes/($lang).generation._index/hooks/use-generation-cutout"

type Props = {
  /** 背景を透過する履歴（結果）の nanoid。複数のとき最大 10 枚 */
  nanoids: string[]
  /**
   * overlay: カードの上に重ねる丸いボタン / menu: 詳細のボタン / toolbar: 選択中の操作 / zoom: 拡大表示の下
   */
  variant: "overlay" | "menu" | "toolbar" | "zoom"
  className?: string
  onDone?(): void
}

const SAMPLE_OFF =
  "https://assets.aipictors.com/generation-options/transparent-off.webp"
const SAMPLE_ON =
  "https://assets.aipictors.com/generation-options/transparent-on.webp"

/**
 * 履歴の画像の背景を透過するボタン。押すと、元の画像が残ることと上限を伝えてから実行する
 */
export function GenerationCutoutButton(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const { run, isLoading } = useGenerationCutout()

  const count = Math.min(props.nanoids.length, CUTOUT_MAX_BATCH)
  const isOver = props.nanoids.length > CUTOUT_MAX_BATCH
  const label = t`背景を透過`

  const trigger = (() => {
    if (props.variant === "overlay") {
      return (
        <button
          type="button"
          aria-label={label}
          title={label}
          disabled={isLoading}
          onClick={(event) => {
            event.stopPropagation()
            setIsOpen(true)
          }}
          className={cn(
            "z-10 flex size-8 items-center justify-center rounded-full bg-black/55 text-white shadow-sm backdrop-blur-sm transition-opacity hover:bg-black/75 focus-visible:opacity-100",
            props.className,
          )}
        >
          {isLoading ? (
            <Loader2Icon className="size-4 animate-spin" />
          ) : (
            <GenerationCutoutIcon className="size-4" />
          )}
        </button>
      )
    }
    return (
      <Button
        type="button"
        title={t`元の画像は残したまま、背景が透明な PNG を作ります`}
        variant={props.variant === "toolbar" ? "ghost" : "secondary"}
        size={props.variant === "toolbar" ? "icon" : "sm"}
        disabled={isLoading || props.nanoids.length === 0}
        onClick={() => setIsOpen(true)}
        className={cn(props.variant !== "toolbar" && "gap-1", props.className)}
      >
        {isLoading ? (
          <Loader2Icon className="size-4 animate-spin" />
        ) : (
          <GenerationCutoutIcon className="size-4" />
        )}
        {props.variant !== "toolbar" && label}
      </Button>
    )
  })()

  return (
    <>
      {trigger}
      <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-2">
              <GenerationCutoutIcon className="size-5" />
              {label}
            </AlertDialogTitle>
            <AlertDialogDescription asChild>
              <div className="space-y-3">
                <p>
                  {count > 1
                    ? t`選んだ${count}枚の人物や物だけを切り抜いて、背景が透明な PNG にします。`
                    : t`人物や物だけを切り抜いて、背景が透明な PNG にします。`}
                </p>
                <div className="grid max-w-[280px] grid-cols-2 gap-1.5">
                  <img
                    src={SAMPLE_OFF}
                    alt={t`切り抜く前の見本`}
                    className="aspect-[2/3] w-full rounded-md border object-cover"
                    loading="lazy"
                  />
                  <img
                    src={SAMPLE_ON}
                    alt={t`切り抜いた後の見本`}
                    className="aspect-[2/3] w-full rounded-md border object-cover"
                    loading="lazy"
                  />
                </div>
                <ul className="list-disc space-y-1 pl-5 text-xs">
                  <li>{t`元の画像は残ります（透過版は新しい履歴になります）`}</li>
                  <li>{t`コインはかかりません（1 日 30 枚まで）`}</li>
                  <li>{t`数秒でできます。できあがると履歴にお知らせします`}</li>
                  {isOver && (
                    <li>
                      {t`一度に頼めるのは${CUTOUT_MAX_BATCH}枚までなので、先頭の${CUTOUT_MAX_BATCH}枚を処理します`}
                    </li>
                  )}
                </ul>
              </div>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`キャンセル`}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                void run(props.nanoids).then((created) => {
                  if (created > 0) props.onDone?.()
                })
              }}
            >
              {count > 1 ? t`${count}枚を透過する` : t`透過する`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
