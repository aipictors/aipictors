import { useLingui } from "@lingui/react/macro"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeOffIcon,
  GlobeIcon,
  ImagesIcon,
  LinkIcon,
  Loader2Icon,
  LockIcon,
  PlusIcon,
  TriangleAlertIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useMemo, useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  MARKET_RATING_LABELS,
  type MarketRating,
  type MarketSellerWork,
  type MarketWorkAccessType,
  marketGet,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

/** 紐づけられる作品の数（aipictors-api の MARKET_WORKS_MAX と同じ） */
export const MARKET_WORKS_MAX = 50
const PAGE = 48
const RATING_RANK: Record<MarketRating, number> = {
  G: 0,
  R15: 1,
  R18: 2,
  R18G: 3,
}

export const workFitsRating = (
  work: { rating: MarketRating },
  rating: MarketRating,
) => RATING_RANK[work.rating] <= RATING_RANK[rating]

/** 購入しなくても Aipictors で見られる公開範囲 */
const isOpenAccess = (access: MarketWorkAccessType) =>
  access === "PUBLIC" || access === "SILENT"

const editPath = (work: MarketSellerWork) => {
  const kind =
    work.postType === "text"
      ? "text"
      : work.postType === "video" || work.postType === "animation"
        ? "animation"
        : "image"
  return toWwwUrl(`/posts/${work.id}/${kind}/edit`)
}

function AccessBadge(props: {
  access: MarketWorkAccessType
  className?: string
}) {
  const { t } = useLingui()
  const open = isOpenAccess(props.access)
  const label: Record<MarketWorkAccessType, string> = {
    PUBLIC: t`公開`,
    SILENT: t`公開（新着なし）`,
    LIMITED: t`限定公開`,
    PRIVATE: t`非公開`,
    DRAFT: t`下書き`,
  }
  const Icon = open
    ? GlobeIcon
    : props.access === "LIMITED"
      ? LinkIcon
      : props.access === "PRIVATE"
        ? LockIcon
        : EyeOffIcon
  return (
    <span
      className={cn(
        "inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 font-bold text-[10px] leading-none",
        open
          ? "bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200"
          : "bg-emerald-100 text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200",
        props.className,
      )}
    >
      <Icon className="size-3" />
      {label[props.access]}
    </span>
  )
}

/** 自分の作品を少しずつ読む（選んだ作品が見つかるまで、最大 4 ページ先まで読んでおく） */
function useSellerWorks(selectedIds: string[]) {
  const [works, setWorks] = useState<MarketSellerWork[]>([])
  const [loading, setLoading] = useState(true)
  const [done, setDone] = useState(false)

  const loadMore = async (offset: number) => {
    setLoading(true)
    try {
      const data = await marketGet<{ works: MarketSellerWork[] }>({
        op: "seller-works",
        offset: String(offset),
      })
      setWorks((prev) => {
        const seen = new Set(prev.map((w) => w.id))
        return [...prev, ...data.works.filter((w) => !seen.has(w.id))]
      })
      if (data.works.length < PAGE) setDone(true)
      return data.works
    } catch {
      setDone(true)
      return []
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const found = new Set<string>()
      for (let page = 0; page < 4 && !cancelled; page++) {
        const list = await loadMore(page * PAGE)
        for (const w of list) found.add(w.id)
        if (list.length < PAGE || selectedIds.every((id) => found.has(id)))
          break
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  return { works, loading, done, loadMore: () => loadMore(works.length) }
}

/**
 * 出品の画面: 商品に Aipictors の投稿作品を紐づける。
 * 購入した人だけが、マーケットの中で作品の画像（差分も）を見られる。購入前は「作品 N 点」とだけ出る
 */
export function MarketLinkedWorksEditor(props: {
  workIds: string[]
  rating: MarketRating
  onChange: (workIds: string[]) => void
}) {
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  const { works, loading, done, loadMore } = useSellerWorks(props.workIds)
  const byId = useMemo(() => new Map(works.map((w) => [w.id, w])), [works])
  const selected = props.workIds
    .map((id) => byId.get(id))
    .filter((w): w is MarketSellerWork => Boolean(w))
  const openWorks = selected.filter((w) => isOpenAccess(w.accessType))
  const overRated = selected.filter((w) => !workFitsRating(w, props.rating))
  const totalImages = selected.reduce((sum, w) => sum + w.imageCount, 0)

  const move = (index: number, delta: number) => {
    const next = [...props.workIds]
    const target = index + delta
    if (target < 0 || target >= next.length) return
    ;[next[index], next[target]] = [next[target], next[index]]
    props.onChange(next)
  }

  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="flex items-center gap-1.5 font-bold text-sm">
            <ImagesIcon className="size-4 text-primary" />
            {t`Aipictors の作品を紐づける`}
          </p>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {t`購入した人だけが、マーケットの中で作品の画像（差分も）を見られます。購入前は「作品 ${props.workIds.length} 点」とだけ表示されます。作品は限定公開・非公開のままで大丈夫です。`}
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="gap-1 rounded-full"
          onClick={() => setOpen(true)}
        >
          <PlusIcon className="size-4" />
          {props.workIds.length > 0 ? t`作品を選び直す` : t`作品を選ぶ`}
        </Button>
      </div>

      {props.workIds.length > 0 && (
        <>
          <p className="text-muted-foreground text-xs">
            {t`${props.workIds.length} 点・画像 ${totalImages} 枚（この順に購入者へ表示されます）`}
          </p>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:grid-cols-5">
            {props.workIds.map((id, index) => {
              const work = byId.get(id)
              return (
                <li
                  key={id}
                  className="group relative overflow-hidden rounded-lg border bg-muted"
                >
                  <div className="aspect-square">
                    {work ? (
                      <img
                        src={
                          toResizedImageUrl(work.thumbnailUrl, 240) ??
                          work.thumbnailUrl
                        }
                        alt=""
                        loading="lazy"
                        className="size-full object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center">
                        <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  <span className="absolute top-1 left-1 flex size-5 items-center justify-center rounded-full bg-black/70 font-bold text-[10px] text-white">
                    {index + 1}
                  </span>
                  <button
                    type="button"
                    aria-label={t`外す`}
                    onClick={() =>
                      props.onChange(
                        props.workIds.filter((value) => value !== id),
                      )
                    }
                    className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-black/70 text-white hover:bg-black"
                  >
                    <XIcon className="size-3.5" />
                  </button>
                  {work && (
                    <div className="space-y-1 p-1.5">
                      <p className="truncate font-bold text-[11px]">
                        {work.title || t`無題`}
                      </p>
                      <div className="flex flex-wrap items-center gap-1">
                        <AccessBadge access={work.accessType} />
                        {work.imageCount > 1 && (
                          <span className="text-[10px] text-muted-foreground">{t`${work.imageCount}枚`}</span>
                        )}
                      </div>
                    </div>
                  )}
                  <div className="absolute inset-x-1 top-[calc(50%-0.75rem)] flex justify-between opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100">
                    <button
                      type="button"
                      aria-label={t`前へ`}
                      disabled={index === 0}
                      onClick={() => move(index, -1)}
                      className="flex size-6 items-center justify-center rounded-full bg-background/90 shadow disabled:invisible"
                    >
                      <ArrowLeftIcon className="size-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={t`後ろへ`}
                      disabled={index === props.workIds.length - 1}
                      onClick={() => move(index, 1)}
                      className="flex size-6 items-center justify-center rounded-full bg-background/90 shadow disabled:invisible"
                    >
                      <ArrowRightIcon className="size-3.5" />
                    </button>
                  </div>
                </li>
              )
            })}
          </ul>
        </>
      )}

      {overRated.length > 0 && (
        <p className="flex items-start gap-1.5 rounded-lg bg-destructive/10 p-2.5 text-destructive text-xs leading-relaxed">
          <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
          {t`商品の年齢区分（${MARKET_RATING_LABELS[props.rating]}）より上の作品が ${overRated.length} 点あります。年齢区分を上げるか、外してください。`}
        </p>
      )}
      {openWorks.length > 0 && (
        <div className="space-y-1.5 rounded-lg bg-amber-50 p-2.5 text-amber-900 text-xs leading-relaxed dark:bg-amber-500/10 dark:text-amber-200">
          <p className="flex items-start gap-1.5">
            <TriangleAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            {t`公開中の作品が ${openWorks.length} 点あります。購入しなくても Aipictors で見られるので、購入者だけに見せたいときは Aipictors で「限定公開」か「非公開」に変えてください。`}
          </p>
          <ul className="flex flex-wrap gap-x-3 gap-y-1 pl-5">
            {openWorks.slice(0, 6).map((work) => (
              <li key={work.id}>
                <a
                  href={editPath(work)}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold underline"
                >
                  {t`「${work.title.slice(0, 16) || t`無題`}」の公開範囲を変える`}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      <MarketWorkMultiPicker
        open={open}
        onOpenChange={setOpen}
        works={works}
        loading={loading}
        done={done}
        onLoadMore={loadMore}
        rating={props.rating}
        selected={props.workIds}
        onDone={(ids) => {
          props.onChange(ids)
          setOpen(false)
        }}
      />
    </div>
  )
}

type Filter = "all" | "closed" | "open"

function MarketWorkMultiPicker(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  works: MarketSellerWork[]
  loading: boolean
  done: boolean
  onLoadMore: () => void
  rating: MarketRating
  selected: string[]
  onDone: (ids: string[]) => void
}) {
  const { t } = useLingui()
  const [picked, setPicked] = useState<string[]>(props.selected)
  const [filter, setFilter] = useState<Filter>("all")

  useEffect(() => {
    if (props.open) setPicked(props.selected)
  }, [props.open])

  const list = props.works.filter((w) =>
    filter === "all"
      ? true
      : filter === "open"
        ? isOpenAccess(w.accessType)
        : !isOpenAccess(w.accessType),
  )
  const toggle = (id: string) =>
    setPicked((prev) =>
      prev.includes(id)
        ? prev.filter((v) => v !== id)
        : prev.length >= MARKET_WORKS_MAX
          ? prev
          : [...prev, id],
    )
  const filters: Array<[Filter, string]> = [
    ["all", t`すべて`],
    ["closed", t`限定公開・非公開`],
    ["open", t`公開中`],
  ]

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex max-h-[90vh] max-w-3xl flex-col gap-3">
        <DialogHeader>
          <DialogTitle>{t`紐づける作品を選ぶ`}</DialogTitle>
          <DialogDescription>
            {t`選んだ順に購入者へ表示されます（${MARKET_WORKS_MAX} 点まで）。商品の年齢区分（${MARKET_RATING_LABELS[props.rating]}）より上の作品は選べません。`}
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-1.5" role="tablist">
          {filters.map(([value, label]) => (
            <button
              key={value}
              type="button"
              role="tab"
              aria-selected={filter === value}
              onClick={() => setFilter(value)}
              className={cn(
                "h-8 rounded-full border px-3 font-bold text-xs transition-colors",
                filter === value
                  ? "border-foreground bg-foreground text-background"
                  : "text-muted-foreground hover:bg-muted",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="-mx-1 min-h-0 flex-1 overflow-y-auto px-1">
          {list.length === 0 && !props.loading ? (
            <div className="space-y-3 py-10 text-center text-sm">
              <p className="text-muted-foreground">{t`該当する作品がありません`}</p>
              {props.works.length === 0 && (
                <Button asChild variant="outline">
                  <a
                    href={toWwwUrl("/new/image")}
                  >{t`Aipictors に作品を投稿`}</a>
                </Button>
              )}
            </div>
          ) : (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {list.map((work) => {
                const order = picked.indexOf(work.id)
                const fits = workFitsRating(work, props.rating)
                return (
                  <li key={work.id}>
                    <button
                      type="button"
                      disabled={!fits}
                      aria-pressed={order >= 0}
                      onClick={() => toggle(work.id)}
                      className={cn(
                        "relative block w-full overflow-hidden rounded-lg border text-left transition-shadow disabled:cursor-not-allowed",
                        order >= 0
                          ? "ring-2 ring-primary ring-offset-2 ring-offset-background"
                          : "hover:shadow-md",
                      )}
                    >
                      <div className="aspect-square bg-muted">
                        <img
                          src={
                            toResizedImageUrl(work.thumbnailUrl, 240) ??
                            work.thumbnailUrl
                          }
                          alt=""
                          loading="lazy"
                          className={cn(
                            "size-full object-cover",
                            !fits && "opacity-30 grayscale",
                          )}
                        />
                      </div>
                      <span
                        className={cn(
                          "absolute top-1.5 right-1.5 flex size-6 items-center justify-center rounded-full border-2 font-bold text-[11px]",
                          order >= 0
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-white/90 bg-black/30",
                        )}
                      >
                        {order >= 0 ? order + 1 : null}
                      </span>
                      {!fits && (
                        <span className="absolute inset-x-1 top-[40%] rounded bg-background/90 px-1 py-0.5 text-center font-bold text-[10px]">
                          {t`${MARKET_RATING_LABELS[work.rating]} の作品`}
                        </span>
                      )}
                      <div className="space-y-1 p-1.5">
                        <p className="truncate font-bold text-[11px]">
                          {work.title || t`無題`}
                        </p>
                        <div className="flex flex-wrap items-center gap-1">
                          <AccessBadge access={work.accessType} />
                          {work.rating !== "G" && (
                            <span className="rounded bg-muted px-1 py-0.5 font-bold text-[10px] leading-none">
                              {MARKET_RATING_LABELS[work.rating]}
                            </span>
                          )}
                          {work.imageCount > 1 && (
                            <span className="text-[10px] text-muted-foreground">{t`${work.imageCount}枚`}</span>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
          {props.loading && (
            <div className="flex justify-center py-6">
              <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {!props.done && !props.loading && props.works.length > 0 && (
            <div className="flex justify-center pt-4">
              <Button variant="outline" size="sm" onClick={props.onLoadMore}>
                {t`もっと見る`}
              </Button>
            </div>
          )}
        </div>
        <DialogFooter className="flex-row items-center justify-between gap-2 border-t pt-3 sm:justify-between">
          <p className="text-muted-foreground text-sm">
            <CheckIcon className="mr-1 inline size-4 text-primary" />
            {t`${picked.length} 点を選択中`}
          </p>
          <div className="flex gap-2">
            {picked.length > 0 && (
              <Button variant="ghost" onClick={() => setPicked([])}>
                {t`選択を外す`}
              </Button>
            )}
            <Button onClick={() => props.onDone(picked)}>{t`決定`}</Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
