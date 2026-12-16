import { useLingui } from "@lingui/react/macro"
import {
  AlertTriangleIcon,
  DownloadIcon,
  ExpandIcon,
  Loader2Icon,
  PenLineIcon,
  SendIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { GenerationContinueNotice } from "~/components/generation/generation-continue-notice"
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { ChatGeneratingTile } from "~/routes/($lang).generation_.chat/components/chat-generating-tile"
import type { GenerationChatResult } from "~/routes/($lang).generation_.chat/hooks/use-generation-chat-results"
import { downloadImageFile } from "~/routes/($lang).generation._index/utils/download-image-file"
import { openPostPage } from "~/routes/($lang).generation._index/utils/open-post-page"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { toJstFileTimestamp } from "~/utils/to-jst-file-timestamp"

type Item = {
  nanoid: string
  createdAt: number
  result: GenerationChatResult | null
}

type Props = {
  items: Item[]
  now: number
  /** この絵を元に修正・派生する（元画像にして入力欄へ） */
  onUseAsSource: (result: GenerationChatResult) => void
  /** この絵を線画にする（元画像にして依頼を送る） */
  onMakeLineart: (result: GenerationChatResult) => void
}

/**
 * 会話から作った絵（生成履歴と同じ画像）。拡大・保存・投稿・これを元に修正・線画にする
 */
export function ChatResultGrid(props: Props) {
  const { t, i18n } = useLingui()
  const [openUrl, setOpenUrl] = useState<string | null>(null)
  const [downloading, setDownloading] = useState<string | null>(null)

  if (props.items.length === 0) return null

  const download = async (result: GenerationChatResult) => {
    if (!result.imageUrl || downloading) return
    setDownloading(result.nanoid)
    try {
      await downloadImageFile(toJstFileTimestamp(), result.imageUrl, {
        convertToPng: true,
        i18n,
      })
    } catch {
      toast(t`保存できませんでした`)
    } finally {
      setDownloading(null)
    }
  }

  const hasGenerating = props.items.some((item) => {
    const status = item.result?.status ?? null
    return (
      status !== "DONE" &&
      status !== "ERROR" &&
      status !== "CANCELED" &&
      props.now - item.createdAt * 1000 <= 8 * 60 * 1000
    )
  })

  return (
    <>
      {hasGenerating && <GenerationContinueNotice compact className="mt-2" />}
      <div
        className={cn(
          "mt-2 grid gap-2",
          props.items.length === 1 ? "grid-cols-1 sm:max-w-sm" : "grid-cols-2",
        )}
        data-testid="chat-result-grid"
      >
        {props.items.map((item) => {
          const result = item.result
          const isDone = result?.status === "DONE" && result.imageUrl
          const isFailed =
            result?.status === "ERROR" || result?.status === "CANCELED"
          const isTimeout =
            !isDone &&
            !isFailed &&
            props.now - item.createdAt * 1000 > 8 * 60 * 1000
          const ratio =
            result && result.width > 0 && result.height > 0
              ? `${result.width} / ${result.height}`
              : "2 / 3"
          return (
            <div
              key={item.nanoid}
              className="overflow-hidden rounded-xl border bg-muted/40"
            >
              <div className="relative" style={{ aspectRatio: ratio }}>
                {isDone && result ? (
                  <button
                    type="button"
                    className="block size-full"
                    onClick={() =>
                      setOpenUrl(
                        normalizeGenerativeFileUrl(result.imageUrl ?? ""),
                      )
                    }
                    aria-label={t`拡大して見る`}
                  >
                    <img
                      src={toResizedImageUrl(
                        normalizeGenerativeFileUrl(
                          result.thumbnailUrl || result.imageUrl || "",
                        ),
                        640,
                      )}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover"
                    />
                    <span className="absolute top-1.5 right-1.5 rounded-full bg-black/40 p-1 text-white">
                      <ExpandIcon className="size-3.5" />
                    </span>
                  </button>
                ) : (
                  <div className="flex size-full flex-col items-center justify-center gap-2 p-3 text-center text-muted-foreground text-xs">
                    {isFailed ? (
                      <>
                        <AlertTriangleIcon className="size-5 text-amber-500" />
                        {t`生成に失敗しました`}
                      </>
                    ) : isTimeout ? (
                      <>
                        <Loader2Icon className="size-5" />
                        {t`時間がかかっています。`}
                        <Link
                          to="/generation?mode=advanced"
                          className="underline"
                        >
                          {t`生成履歴で確かめる`}
                        </Link>
                      </>
                    ) : null}
                  </div>
                )}
                {!isDone && !isFailed && !isTimeout && (
                  <div className="absolute inset-0">
                    <ChatGeneratingTile
                      nanoid={item.nanoid}
                      createdAt={item.createdAt}
                      now={props.now}
                      status={result?.status ?? null}
                    />
                  </div>
                )}
              </div>
              {isDone && result && (
                <div className="flex flex-wrap gap-1 p-1.5">
                  <ActionButton
                    icon={<WandSparklesIcon className="size-3.5" />}
                    label={t`これを元に`}
                    onClick={() => props.onUseAsSource(result)}
                  />
                  <ActionButton
                    icon={<PenLineIcon className="size-3.5" />}
                    label={t`線画にする`}
                    onClick={() => props.onMakeLineart(result)}
                  />
                  <ActionButton
                    icon={
                      downloading === result.nanoid ? (
                        <Loader2Icon className="size-3.5 animate-spin" />
                      ) : (
                        <DownloadIcon className="size-3.5" />
                      )
                    }
                    label={t`保存`}
                    onClick={() => download(result)}
                  />
                  <ActionButton
                    icon={<SendIcon className="size-3.5" />}
                    label={t`投稿`}
                    onClick={() =>
                      openPostPage(`/new/image?generation=${result.nanoid}`)
                    }
                  />
                </div>
              )}
            </div>
          )
        })}
        <Dialog
          open={openUrl !== null}
          onOpenChange={(open) => !open && setOpenUrl(null)}
        >
          <DialogContent className="max-w-3xl p-2">
            <DialogTitle className="sr-only">{t`生成結果`}</DialogTitle>
            {openUrl && (
              <img
                src={openUrl}
                alt=""
                className="max-h-[85vh] w-full object-contain"
              />
            )}
          </DialogContent>
        </Dialog>
      </div>
    </>
  )
}

function ActionButton(props: {
  icon: React.ReactNode
  label: string
  onClick: () => void
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      className="inline-flex items-center gap-1 rounded-full border bg-background px-2 py-1 text-[11px] hover:bg-muted"
    >
      {props.icon}
      {props.label}
    </button>
  )
}
