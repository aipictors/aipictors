import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { ArrowRightIcon } from "lucide-react"
import { useContext } from "react"
import { ShelfTracker } from "~/components/shelf-tracker"
import { ReadingWorkCard } from "~/components/works-index/reading-work-card"
import {
  READING_CONFIGS,
  type ReadingKind,
} from "~/components/works-index/reading-works-config"
import {
  ReadingWorksQuery,
  toReadingWorks,
} from "~/components/works-index/reading-works-query"
import { AuthContext } from "~/contexts/auth-context"
import { useRecommendTags } from "~/hooks/use-recommend-tags"
import { Link } from "~/lib/app/locale-router"
import { HomeSectionHeading } from "~/routes/($lang)._main._index/components/home-section-heading"
import { isFeaturableSensitiveText } from "~/utils/sensitive-tag-filter"
import type { ViewerRating } from "~/utils/viewer-ratings"

/** 棚 1 つの作品数（2 列で 2 段） */
const SHELF_LIMIT = 4

/** タグの棚の数 */
const TAG_SHELF_COUNT = 2

type Props = {
  kind: ReadingKind
  isSensitive: boolean
  ratings: ViewerRating[]
  /** 一覧・作品・作者のページのパス（R18 の一覧では /r を付ける） */
  toPath: (path: string) => string
}

/**
 * 小説・コラムの一覧の上の、おすすめの棚（全年齢・R18 とも）
 * あなたにおすすめ（いいねの傾向のタグ） → #タグ の作品（2 つ） → タグでさがす → シリーズで読む
 * 見る人ごとに変わるので、画面で取る（ページの HTML はだれにでも同じ）
 */
export function ReadingRecommendShelves(props: Props) {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const reading = READING_CONFIGS[props.kind]
  const name = i18n._(reading.name)
  const tags = useRecommendTags({
    isSensitive: props.isSensitive,
    workType: reading.workType,
    shelfCount: TAG_SHELF_COUNT,
  })
  const personalTags = tags.viewerTags.slice(0, 8)
  const personal = useReadingShelf(
    props,
    personalTags,
    !authContext.isLoggedIn || personalTags.length === 0,
  )
  const tag0 = tags.shelfTags[0]
  const tag1 = tags.shelfTags[1]
  const tagShelves = [
    { tag: tag0, result: useReadingShelf(props, tag0 ? [tag0.name] : []) },
    { tag: tag1, result: useReadingShelf(props, tag1 ? [tag1.name] : []) },
  ]
  const listPath = props.toPath(reading.path)
  const seriesPath = props.toPath(
    `/albums?type=${props.kind === "novel" ? "novel" : "column"}`,
  )

  // 上の棚に出した作品は下の棚で繰り返さない。R18 では、題名が未成年を連想させる作品を選んで見せる棚に出さない（一覧には残る）
  const shown = new Set<string>()
  const pick = <T extends { id: string; title: string }>(allWorks: T[]) => {
    const works = props.isSensitive
      ? allWorks.filter((work) => isFeaturableSensitiveText(work.title))
      : allWorks
    const fresh = works.filter((work) => !shown.has(work.id))
    const list = (fresh.length >= 2 ? fresh : works).slice(0, SHELF_LIMIT)
    for (const work of list) shown.add(work.id)
    return list
  }

  return (
    <div className="space-y-6">
      {personalTags.length > 0 && (
        <ReadingShelf
          name={`${props.isSensitive ? "r18_" : ""}${props.kind}_personal`}
          title={t`あなたにおすすめの${name}`}
          description={t`いいねした作品によく付いているタグから選びました`}
          works={pick(personal.works)}
          isLoading={personal.isLoading}
          toPath={props.toPath}
        />
      )}
      {tagShelves.map(({ tag, result }) =>
        tag ? (
          <ReadingShelf
            key={tag.name}
            name={`${props.isSensitive ? "r18_" : ""}${props.kind}_tag`}
            title={
              tag.isPersonal
                ? t`#${tag.name} を含むあなたにおすすめの${name}`
                : t`#${tag.name} の${name}`
            }
            link={`${listPath}?tag=${encodeURIComponent(tag.name)}`}
            works={pick(result.works)}
            isLoading={result.isLoading}
            toPath={props.toPath}
          />
        ) : null,
      )}
      {tags.chipTags.length > 0 && (
        <section className="space-y-2.5">
          <HomeSectionHeading title={t`タグでさがす`} />
          <ul className="flex flex-wrap gap-2">
            {tags.chipTags.map((tag) => (
              <li key={tag}>
                <Link
                  to={`${listPath}?tag=${encodeURIComponent(tag)}`}
                  className="block rounded-full bg-muted px-3 py-1 text-sm hover:bg-muted/70"
                >
                  #{tag}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      <Link
        to={seriesPath}
        className="flex min-h-6 items-center gap-1 font-medium text-sm hover:underline"
      >
        {props.kind === "novel"
          ? t`小説のシリーズを見る`
          : t`コラムのシリーズを見る`}
        <ArrowRightIcon className="size-3.5" />
      </Link>
    </div>
  )
}

function useReadingShelf(
  props: Pick<Props, "kind" | "ratings">,
  tagNames: string[],
  skip = tagNames.length === 0,
) {
  const { data, loading } = useQuery(ReadingWorksQuery, {
    skip,
    variables: {
      offset: 0,
      limit: SHELF_LIMIT * 2,
      where: {
        workType: READING_CONFIGS[props.kind].workType,
        ratings: props.ratings,
        isNowCreatedAt: true,
        orderBy: "LIKES_COUNT",
        tagNames,
      },
    },
    fetchPolicy: "cache-first",
    errorPolicy: "all",
    ssr: false,
  })
  return {
    works: data ? toReadingWorks(data.works, props.ratings) : [],
    isLoading: !skip && loading,
  }
}

function ReadingShelf(props: {
  name: string
  title: string
  description?: string
  link?: string
  works: ReturnType<typeof toReadingWorks>
  isLoading: boolean
  toPath: (path: string) => string
}) {
  const { t } = useLingui()
  if (!props.isLoading && props.works.length === 0) return null
  return (
    <ShelfTracker name={props.name}>
      <section className="space-y-2.5">
        <HomeSectionHeading
          title={props.title}
          description={props.description}
          link={props.link}
          linkLabel={t`すべて見る`}
        />
        <ul className="grid grid-cols-1 gap-2.5 lg:grid-cols-2 lg:gap-3">
          {props.works.length === 0
            ? Array.from({ length: 2 }, (_, i) => (
                <li
                  // biome-ignore lint/suspicious/noArrayIndexKey: 中身のない仮の枠
                  key={i}
                  className="h-32 animate-pulse rounded-xl border bg-muted/50"
                />
              ))
            : props.works.map((work) => (
                <li key={work.id} className="min-w-0">
                  <ReadingWorkCard
                    work={work}
                    to={props.toPath(`/posts/${work.id}`)}
                    userTo={props.toPath(`/users/${work.user?.id}`)}
                  />
                </li>
              ))}
        </ul>
      </section>
    </ShelfTracker>
  )
}
