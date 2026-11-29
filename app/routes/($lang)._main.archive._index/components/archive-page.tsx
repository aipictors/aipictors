import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { useLocation, useSearchParams } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { graphql } from "gql.tada"
import { HistoryIcon, ShuffleIcon } from "lucide-react"
import { useContext, useEffect, useMemo, useState } from "react"
import { ResponsivePhotoWorksAlbum } from "~/components/responsive-photo-works-album"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { getLocalePrefix } from "~/routes/($lang)._main._index/utils/content-rating-path"
import {
  ARCHIVE_SEASONS,
  type ArchivePeriod,
  type ArchiveSeason,
  shuffleWorks,
} from "~/routes/($lang)._main.archive._index/utils/archive-picks"
import type { ArchiveData } from "~/routes/($lang)._main.archive._index/utils/load-archive.server"

/** 1 回に紹介する数 */
const SHOW_COUNT = 24

const PICTOR_CHAN_ICON_URL = "https://assets.aipictors.com/pictorchanicon.webp"

const SEASON_LABELS: Record<ArchiveSeason, [string, string]> = {
  spring: ["春", "Spring"],
  summer: ["夏", "Summer"],
  autumn: ["秋", "Autumn"],
  winter: ["冬", "Winter"],
}

/**
 * 過去の名作（年・季節・殿堂から、ぴくたーちゃんが毎日選び直して紹介する）
 */
export function ArchivePage(props: {
  data: ArchiveData
  isSensitive?: boolean
}) {
  const { data } = props
  const isSensitive = props.isSensitive === true
  const t = useTranslation()
  const { t: tl } = useLingui()
  const location = useLocation()
  const basePath = `${getLocalePrefix(location.pathname)}${isSensitive ? "/r" : ""}/archive`
  const [searchParams] = useSearchParams()

  const [shuffleCount, setShuffleCount] = useState(0)

  // 期間を変えたら今日の並びに戻す
  useEffect(() => {
    setShuffleCount(0)
  }, [searchParams.toString()])

  const shownWorks = useMemo(
    () =>
      shuffleWorks(
        data.works,
        `${data.dateText}:${searchParams.toString()}:${shuffleCount}`,
      ).slice(0, SHOW_COUNT),
    [data.works, data.dateText, searchParams.toString(), shuffleCount],
  )

  // ページはログインなしで作って共有するので、いいね済みかは開いた人ごとに聞く
  const authContext = useContext(AuthContext)
  const { data: viewerLikes } = useQuery(archiveViewerLikesQuery, {
    skip: !authContext.isLoggedIn || shownWorks.length === 0,
    errorPolicy: "ignore",
    variables: {
      limit: shownWorks.length,
      where: {
        ids: shownWorks.map((work) => work.id),
        ratings: isSensitive ? ["R18"] : ["G", "R15"],
      },
    },
  })
  const works = useMemo(() => {
    const likedById = new Map(
      viewerLikes?.works.map((work) => [work.id, work.isLiked]),
    )
    return shownWorks.map((work) => ({
      ...work,
      isLiked: likedById.get(work.id) ?? work.isLiked,
    }))
  }, [shownWorks, viewerLikes])

  const toUrl = (next: ArchivePeriod) => {
    const params = new URLSearchParams()
    if (next.year !== null) params.set("year", String(next.year))
    if (next.season !== null) params.set("season", next.season)
    const query = params.toString()
    return query === "" ? basePath : `${basePath}?${query}`
  }

  const { year, season } = data.period
  const seasonLabel = season === null ? null : SEASON_LABELS[season]

  const heading =
    year === null && seasonLabel === null
      ? tl`殿堂`
      : year === null && seasonLabel !== null
        ? t(`歴代の${seasonLabel[0]}`, `${seasonLabel[1]} of every year`)
        : t(
            `${year}年${seasonLabel ? `の${seasonLabel[0]}` : ""}`,
            `${seasonLabel ? `${seasonLabel[1]} ` : ""}${year}`,
          )

  const chipClassName = (isActive: boolean) =>
    cn(
      "shrink-0 rounded-full border px-3.5 py-1.5 font-bold text-sm transition active:scale-95",
      isActive
        ? "border-foreground bg-foreground text-background"
        : "bg-card hover:bg-muted",
    )

  return (
    <div className="mx-auto w-full max-w-5xl space-y-5 pb-16">
      <header className="flex items-start gap-3 rounded-2xl border bg-card p-4 md:p-5">
        {isSensitive ? (
          <span className="flex size-14 shrink-0 items-center justify-center rounded-full bg-muted">
            <HistoryIcon className="size-7 text-muted-foreground" />
          </span>
        ) : (
          <img
            src={PICTOR_CHAN_ICON_URL}
            alt={tl`ぴくたーちゃん`}
            width={56}
            height={56}
            className="size-14 shrink-0 rounded-full"
          />
        )}
        <div className="min-w-0 space-y-1">
          <h1 className="font-black text-xl md:text-2xl">
            {isSensitive ? tl`過去の名作（R18）` : tl`過去の名作`}
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {isSensitive
              ? tl`18歳以上の方向けに、埋もれてしまった作品を毎日選び直してご紹介します。いいねの多かった作品から、公開して30日以上たったものを選んでいます。`
              : tl`ぴくたーちゃんが、埋もれてしまった作品を毎日選び直してご紹介します！いいねの多かった作品から、公開して30日以上たったものを選んでいます。`}
          </p>
        </div>
      </header>

      <nav aria-label={tl`期間`} className="space-y-2">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Link
            to={toUrl({ year: null, season })}
            className={chipClassName(year === null)}
            aria-current={year === null ? "page" : undefined}
          >
            {season === null ? tl`殿堂` : tl`全年`}
          </Link>
          {data.years.map((item) => (
            <Link
              key={item}
              to={toUrl({ year: item, season })}
              className={chipClassName(year === item)}
              aria-current={year === item ? "page" : undefined}
            >
              {t(`${item}年`, String(item))}
            </Link>
          ))}
        </div>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          <Link
            to={toUrl({ year, season: null })}
            className={chipClassName(season === null)}
            aria-current={season === null ? "page" : undefined}
          >
            {tl`通年`}
          </Link>
          {ARCHIVE_SEASONS.map((item) => (
            <Link
              key={item}
              to={toUrl({ year, season: item })}
              className={chipClassName(season === item)}
              aria-current={season === item ? "page" : undefined}
            >
              {t(...SEASON_LABELS[item])}
            </Link>
          ))}
        </div>
      </nav>

      <div className="flex items-center justify-between gap-2">
        <h2 className="font-bold text-lg">{heading}</h2>
        {data.works.length > SHOW_COUNT && (
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setShuffleCount((count) => count + 1)}
          >
            <ShuffleIcon className="mr-1.5 size-4" />
            {tl`別の作品を見る`}
          </Button>
        )}
      </div>

      {works.length === 0 ? (
        <p className="rounded-2xl border bg-muted/20 px-4 py-12 text-center text-muted-foreground text-sm">
          {tl`この期間の作品はまだありません。`}
        </p>
      ) : (
        <ResponsivePhotoWorksAlbum
          works={works}
          size="large"
          isShowProfile={true}
          priorityCount={4}
          userLinkPrefix={isSensitive ? "/r/users" : undefined}
        />
      )}
    </div>
  )
}

const archiveViewerLikesQuery = graphql(
  `query ArchiveViewerLikes($limit: Int!, $where: WorksWhereInput!) {
    works(offset: 0, limit: $limit, where: $where) {
      id
      isLiked
    }
  }`,
)
