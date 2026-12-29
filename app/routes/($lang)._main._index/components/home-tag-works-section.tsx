import { useLingui } from "@lingui/react/macro"
import { LightbulbIcon } from "lucide-react"
import { HeartGlyph } from "~/components/heart-glyph"
import { useEffect, useState } from "react"
import { LikeButton } from "~/components/like-button"
import { Skeleton } from "~/components/ui/skeleton"
import { useContentText } from "~/hooks/use-content-text"
import { useViewerHiddenUserIds } from "~/hooks/use-viewer-hidden-user-ids"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { HomeSectionHeading } from "~/routes/($lang)._main._index/components/home-section-heading"
import type {
  HomeTagWorksResponse,
  HomeTagWorksRow,
} from "~/routes/api.home-tag-works/route"
import {
  type GridColumnBreakpoint,
  incompleteRowHiddenClassName,
} from "~/utils/grid-layout"
import { filterWorksByHiddenUsers } from "~/utils/hidden-user-works"
import { getJstDate } from "~/utils/jst-date"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import { filterWorksByRatings } from "~/utils/viewer-ratings"

/** 作品を折り返して並べる（ちちぷいのトップと同じく、横にスクロールさせず何段も見せる。PC は 6 列） */
const gridClassName =
  "grid grid-cols-3 gap-x-2 gap-y-3 sm:grid-cols-4 lg:grid-cols-6 md:gap-x-2.5"

/** 上の列数（3 / sm:4 / lg:6）。最後の段が埋まらない作品をその幅でだけ隠す */
/** 一覧を出す最少の作品数（PC の 1 段） */
const SHELF_MIN_WORKS = 6

const SHELF_BREAKPOINTS: GridColumnBreakpoint[] = [
  { columns: 3, hiddenClassName: "max-sm:hidden" },
  { columns: 4, hiddenClassName: "sm:max-lg:hidden" },
  { columns: 6, hiddenClassName: "lg:hidden" },
]

/**
 * タグごとの作品（今日のお題と人気タグを、タグごとに 2 段の一覧で並べる）
 *
 * initialRows があれば（トップの loader で取った分）それを最初の HTML から出す。
 * なければ HomeDeferredSection の中に置き、画面に近づいてから /api/home-tag-works（拠点のキャッシュ）を読む
 */
export function HomeTagWorksSection(props: {
  /** R18 のトップ（R18 の作品を出し、リンクを /r に） */
  isSensitive?: boolean
  initialRows?: HomeTagWorksRow[]
}) {
  const hasInitialRows = (props.initialRows?.length ?? 0) > 0
  const [rows, setRows] = useState<HomeTagWorksRow[] | null>(
    hasInitialRows ? (props.initialRows ?? null) : null,
  )

  useEffect(() => {
    if (hasInitialRows) return
    let isActive = true
    fetch(`/api/home-tag-works${props.isSensitive ? "?sensitive=1" : ""}`)
      .then((response) => (response.ok ? response.json() : { rows: [] }))
      .then((body: HomeTagWorksResponse) => {
        if (isActive) setRows(Array.isArray(body.rows) ? body.rows : [])
      })
      .catch(() => {
        if (isActive) setRows([])
      })
    return () => {
      isActive = false
    }
  }, [props.isSensitive, hasInitialRows])

  if (rows === null) return <HomeTagWorksPlaceholder />
  if (rows.length === 0) return null

  return (
    <section className="space-y-6">
      {rows.map((row) => (
        <HomeTagWorksRowView
          key={row.tag}
          row={row}
          isSensitive={props.isSensitive}
        />
      ))}
    </section>
  )
}

function HomeTagWorksRowView(props: {
  row: HomeTagWorksRow
  isSensitive?: boolean
}) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const { row } = props
  const label = t.tag(row.tag, row.enTag) ?? row.tag
  const today = getJstDate()
  const prefix = props.isSensitive ? "/r" : ""
  const link = row.isTheme
    ? `${prefix}/themes/${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`
    : `${prefix}/tags/${encodeURIComponent(row.tag)}`
  return (
    <HomeWorksShelf
      title={row.isTheme ? tl`今日のお題「${label}」` : `#${label}`}
      link={link}
      works={row.works}
      isSensitive={props.isSensitive}
    />
  )
}

/**
 * 見出しと作品の一覧（いま人気・タグごとの作品・デイリーランキングで共通）。showRank で左上に順位を出す
 */
export function HomeWorksShelf(props: {
  title: string
  link: string
  works: HomeTagWorksRow["works"]
  showRank?: boolean
  /** 見出しの下の短い説明 */
  description?: string
  /** 画像を読む幅（大きく見せる欄は広めに） */
  imageWidth?: number
  /** R18 の作品（作品ページを /r に） */
  isSensitive?: boolean
}) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const viewerRatings = useViewerRatings()
  const hiddenUserIds = useViewerHiddenUserIds()
  // 一覧はサーバーで「全年齢と R15」で取ってキャッシュしているので、R15 を出さない設定の人には R15 を外す
  const ratedWorks = props.isSensitive
    ? props.works
    : filterWorksByRatings(props.works, viewerRatings.normalRatings)
  // 未ログインとして取った一覧なので、ブロック・ミュートした人の作品もここで外す（ランキングは順位がずれるので外さない）
  const works = props.showRank
    ? ratedWorks
    : filterWorksByHiddenUsers(ratedWorks, hiddenUserIds)
  // PC の 1 段（6 列）に満たない一覧は、右に穴が空くので出さない
  if (works.length < SHELF_MIN_WORKS) return null
  return (
    <div className="space-y-2.5">
      <HomeSectionHeading
        title={props.title}
        description={props.description}
        link={props.link}
        linkLabel={tl`すべて見る`}
      />
      <ul className={gridClassName}>
        {works.map((work, index) => {
          const title = t.workTitle(work.title, work.enTitle, work)
          // 正方形に切り抜くので、横長の絵は枠より横に広く描かれる分だけ大きい版にする
          const imageWidth = Math.round(
            (props.imageWidth ?? 240) *
              Math.max(
                1,
                work.smallThumbnailImageWidth /
                  work.smallThumbnailImageHeight || 1,
              ),
          )
          return (
            // どの画面幅でも最後の段に穴を空けない（埋まらない分はその幅でだけ隠す）
            <li
              key={work.id}
              className={cn(
                "min-w-0",
                incompleteRowHiddenClassName(
                  index,
                  works.length,
                  SHELF_BREAKPOINTS,
                ),
              )}
            >
              <div className="relative">
                <Link
                  to={`${props.isSensitive ? "/r" : ""}/posts/${work.id}`}
                  className="group block space-y-1.5"
                >
                  <div className="relative aspect-square overflow-hidden rounded-xl bg-muted">
                    <img
                      src={
                        toResizedImageUrl(
                          work.smallThumbnailImageURL,
                          imageWidth,
                        ) ?? work.smallThumbnailImageURL
                      }
                      // 2 倍・3 倍の画面では大きい版（同じ版だと引き伸ばされてぼける）
                      srcSet={toResizedImageDensitySrcSet(
                        work.smallThumbnailImageURL,
                        imageWidth,
                      )}
                      alt={title}
                      loading="lazy"
                      decoding="async"
                      className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03] motion-reduce:transition-none"
                    />
                    {props.showRank && (
                      <span
                        className={cn(
                          "absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full font-bold text-white text-xs tabular-nums",
                          index === 0
                            ? "bg-amber-500"
                            : index === 1
                              ? "bg-slate-400"
                              : index === 2
                                ? "bg-orange-700"
                                : "bg-black/60",
                        )}
                      >
                        {index + 1}
                      </span>
                    )}
                    <span className="absolute bottom-1.5 left-1.5 flex items-center gap-0.5 rounded-full bg-black/55 px-1.5 py-0.5 font-bold text-[11px] text-white tabular-nums">
                      <HeartGlyph className="size-3 fill-pink-500 text-pink-500" />
                      {work.likesCount}
                    </span>
                  </div>
                  <p className="line-clamp-1 font-medium text-xs">{title}</p>
                </Link>
                {/* 一覧からそのままいいね（他の欄と同じ部品。リンクの外に置いて作品ページへ移らないように）。
                    ほかの一覧とそろえて画像の右下に置く（下に題名があるので、画像と同じ正方形の枠を重ねて位置を決める） */}
                <div className="pointer-events-none absolute inset-x-0 top-0 aspect-square">
                  <div className="pointer-events-auto absolute right-0 bottom-0">
                    <LikeButton
                      size={44}
                      targetWorkId={work.id}
                      targetWorkOwnerUserId={work.user?.id ?? ""}
                      defaultLikedCount={work.likesCount}
                      isBackgroundNone={true}
                      strokeWidth={2}
                    />
                  </div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

export function HomeTagWorksPlaceholder() {
  const { t } = useLingui()
  return (
    <section className="space-y-2.5" aria-busy="true">
      <p className="flex items-center gap-1.5 font-bold text-lg">
        <LightbulbIcon className="size-5 text-muted-foreground" />
        {t`タグごとの作品`}
      </p>
      <div className={gridClassName}>
        {Array.from({ length: 12 }, (_, index) => (
          <Skeleton
            key={index.toString()}
            className="aspect-square rounded-xl"
          />
        ))}
      </div>
    </section>
  )
}
