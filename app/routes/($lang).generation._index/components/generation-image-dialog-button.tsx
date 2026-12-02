import { Suspense } from "react"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
} from "~/components/ui/dialog"
import { GenerationTaskContentImagePlaceHolder } from "~/routes/($lang).generation._index/components/generation-task-content-image-place-holder"
import { cn } from "~/lib/utils"
import { GenerationCutoutButton } from "~/routes/($lang).generation._index/components/generation-cutout-button"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"

type Props = {
  taskId: string
  children: React.ReactNode
  isAbsolute?: boolean
  imageUrl: string
  thumbnailUrl: string
  userToken: string
  /** 背景を透過した画像（市松模様の上に出す） */
  isTransparentBackground?: boolean
  /** あれば、拡大表示の下に「背景を透過」を出す（結果の nanoid） */
  cutoutNanoid?: string
}

/**
 * 生成画像のダイアログのボタン
 */
export function GenerationImageDialogButton(props: Props) {
  const normalizedImageUrl = normalizeGenerativeFileUrl(props.imageUrl)

  return (
    <Dialog>
      <DialogTrigger
        className={
          props.isAbsolute === true
            ? "absolute right-2 bottom-2 rounded-full hover:opacity-80"
            : "m-auto block"
        }
      >
        <span>{props.children}</span>
      </DialogTrigger>
      <DialogContent className={"max-h-[96vh] w-[auto] max-w-[96vw]"}>
        <Suspense
          fallback={
            <GenerationTaskContentImagePlaceHolder
              className={"m-auto max-h-96 w-72 max-w-['50vw']"}
            />
          }
        >
          {/* 大きく出した画像を押したら閉じる（押しても何も起きず、生成ページのスマホで「反応しないクリック」が最も多かった） */}
          <DialogClose asChild>
            <img
              className={cn(
                "m-auto h-[auto] max-h-[88vh] max-w-[88vw] cursor-zoom-out",
                props.isTransparentBackground && "generation-checker",
              )}
              alt={"-"}
              src={normalizedImageUrl}
              data-generative-raw={props.imageUrl}
              onError={(event) => {
                const img = event.currentTarget
                const raw = img.dataset.generativeRaw
                if (!raw) return
                if (img.dataset.generativeFallback === "true") {
                  return
                }
                img.dataset.generativeFallback = "true"
                img.src = raw
              }}
            />
          </DialogClose>
          {props.cutoutNanoid && !props.isTransparentBackground && (
            <div className="flex justify-center pt-2">
              <GenerationCutoutButton
                variant="zoom"
                nanoids={[props.cutoutNanoid]}
              />
            </div>
          )}
        </Suspense>
      </DialogContent>
    </Dialog>
  )
}
