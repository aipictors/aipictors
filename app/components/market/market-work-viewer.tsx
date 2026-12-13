import { useLingui } from "@lingui/react/macro"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ExternalLinkIcon,
  ImageOffIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import {
  fetchMarketWorkImageUrl,
  type MarketLinkedWork,
} from "~/lib/market/market-api"
import { cn } from "~/lib/utils"

/** ログインのトークン付きで読んだ画像（blob の URL） */
function AuthImage(props: {
  path: string
  alt: string
  className?: string
  eager?: boolean
}) {
  const [src, setSrc] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    let alive = true
    setSrc(null)
    setFailed(false)
    fetchMarketWorkImageUrl(props.path)
      .then((url) => alive && setSrc(url))
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [props.path])
  if (failed) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted text-muted-foreground",
          props.className,
        )}
      >
        <ImageOffIcon className="size-5" />
      </div>
    )
  }
  if (!src) {
    return (
      <div
        className={cn(
          "flex items-center justify-center bg-muted",
          props.className,
        )}
      >
        <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
      </div>
    )
  }
  return (
    <img
      src={src}
      alt={props.alt}
      className={props.className}
      draggable={false}
    />
  )
}

type Flat = {
  work: MarketLinkedWork
  index: number
  url: string
  thumbnailUrl: string
}

/**
 * 購入者が見る、商品に紐づけた Aipictors の作品。作品ごとに画像（差分も）を並べ、押すと大きく見られる
 */
export function MarketWorkViewer(props: {
  works: MarketLinkedWork[]
  compact?: boolean
}) {
  const { t } = useLingui()
  const flat: Flat[] = props.works.flatMap((work) =>
    work.images.map((image, index) => ({ work, index, ...image })),
  )
  const [open, setOpen] = useState<number | null>(null)

  const go = useCallback(
    (delta: number) =>
      setOpen((prev) =>
        prev === null ? prev : (prev + delta + flat.length) % flat.length,
      ),
    [flat.length],
  )

  useEffect(() => {
    if (open === null) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(null)
      if (event.key === "ArrowRight") go(1)
      if (event.key === "ArrowLeft") go(-1)
    }
    window.addEventListener("keydown", onKey)
    // 前後の画像を先に読んでおく
    for (const delta of [1, -1]) {
      const next = flat[(open + delta + flat.length) % flat.length]
      if (next) fetchMarketWorkImageUrl(next.url).catch(() => {})
    }
    return () => window.removeEventListener("keydown", onKey)
  }, [open, go])

  if (props.works.length === 0) return null
  let cursor = 0

  return (
    <div className="space-y-6">
      {props.works.map((work, workIndex) => {
        const start = cursor
        cursor += work.images.length
        return (
          <section key={work.id} className="space-y-2">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h3 className="min-w-0 font-bold text-sm">
                <span className="mr-1.5 text-muted-foreground tabular-nums">
                  {workIndex + 1}.
                </span>
                {work.title || t`無題`}
                {work.images.length > 1 && (
                  <span className="ml-1.5 font-normal text-muted-foreground text-xs">{t`${work.images.length}枚`}</span>
                )}
              </h3>
              {work.aipictorsUrl && (
                <a
                  href={work.aipictorsUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex min-h-6 items-center gap-1 text-primary text-xs hover:underline"
                >
                  {t`Aipictors で開く`}
                  <ExternalLinkIcon className="size-3" />
                </a>
              )}
            </div>
            <ul
              className={cn(
                "grid gap-1.5",
                props.compact
                  ? "grid-cols-4 sm:grid-cols-6"
                  : "grid-cols-2 sm:grid-cols-3 md:grid-cols-4",
              )}
            >
              {work.images.map((image, index) => (
                <li key={image.url}>
                  <button
                    type="button"
                    onClick={() => setOpen(start + index)}
                    className="block w-full overflow-hidden rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label={t`${work.title || t`無題`} の ${index + 1} 枚目を大きく見る`}
                  >
                    <AuthImage
                      path={image.thumbnailUrl}
                      alt=""
                      className="aspect-square w-full object-cover transition-transform duration-300 hover:scale-105"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )
      })}

      {open !== null && flat[open] && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={flat[open].work.title}
          className="fixed inset-0 z-50 flex flex-col bg-black/95 text-white"
          data-backdrop="1"
          onClick={(event) => {
            // 画像や矢印ではなく、まわりの暗い所を押したら閉じる
            if ((event.target as HTMLElement).dataset.backdrop) setOpen(null)
          }}
          onKeyDown={() => {}}
        >
          <div className="flex items-center justify-between gap-2 p-3 text-sm">
            <p className="min-w-0 truncate">
              {flat[open].work.title || t`無題`}
              <span className="ml-2 text-white/60 tabular-nums">
                {open + 1} / {flat.length}
              </span>
            </p>
            <button
              type="button"
              aria-label={t`閉じる`}
              className="flex size-10 items-center justify-center rounded-full hover:bg-white/10"
              onClick={() => setOpen(null)}
            >
              <XIcon className="size-5" />
            </button>
          </div>
          <div
            data-backdrop="1"
            className="relative flex min-h-0 flex-1 items-center justify-center px-2 pb-4"
          >
            <AuthImage
              key={flat[open].url}
              path={flat[open].url}
              alt={flat[open].work.title}
              className="max-h-[calc(100dvh-5rem)] max-w-full select-none object-contain"
            />
            {flat.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={t`前の画像`}
                  className="-translate-y-1/2 absolute top-1/2 left-2 flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                  onClick={(event) => {
                    event.stopPropagation()
                    go(-1)
                  }}
                >
                  <ChevronLeftIcon className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label={t`次の画像`}
                  className="-translate-y-1/2 absolute top-1/2 right-2 flex size-11 items-center justify-center rounded-full bg-white/10 hover:bg-white/20"
                  onClick={(event) => {
                    event.stopPropagation()
                    go(1)
                  }}
                >
                  <ChevronRightIcon className="size-6" />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
