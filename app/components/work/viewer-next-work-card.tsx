import { useLingui } from "@lingui/react/macro"
import { ChevronRight } from "lucide-react"
import { useEffect } from "react"
import { Button } from "~/components/ui/button"
import { logEvent } from "~/utils/event-log"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = {
  /** いま見ている作品（どの作品の最後の画像から押されたかの記録に使う） */
  workId: string
  /** 一覧の次の作品の小さいサムネイル */
  nextThumbnailUrl?: string | null
  /** 押したときだけ次の作品へ進む（自動では移らない） */
  onNext: () => void
}

/**
 * ビューアで複数枚の作品の最後の画像まで見たあとに出す「次の作品へ」ボタン。
 * 画像側（ImagesPreview の endCard）が最後の画像の次の操作で出す。
 */
export function ViewerNextWorkCard(props: Props) {
  const { t } = useLingui()
  // カードが出た回数（押された回数 viewer_next_work との比で、ボタンの使われ方を見る）
  useEffect(() => {
    const id = Number(props.workId)
    if (Number.isFinite(id)) logEvent("viewer_end_card_view", { work: id })
  }, [props.workId])
  return (
    <div className="space-y-3">
      <p className="text-center font-bold text-sm">{t`最後の画像です`}</p>
      <Button
        type="button"
        // 拡大表示の中で押したときは拡大表示を閉じる（ImagesPreview の endCard）
        data-end-card-leave=""
        className="h-12 w-full gap-2"
        onClick={() => {
          const id = Number(props.workId)
          if (Number.isFinite(id)) logEvent("viewer_next_work", { work: id })
          props.onNext()
        }}
      >
        {props.nextThumbnailUrl && (
          <img
            src={toResizedImageUrl(props.nextThumbnailUrl, 96)}
            alt=""
            className="size-8 rounded object-cover"
          />
        )}
        {t`次の作品へ`}
        <ChevronRight className="size-5" />
      </Button>
    </div>
  )
}
