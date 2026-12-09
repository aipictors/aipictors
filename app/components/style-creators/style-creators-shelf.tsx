import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { ChevronRightIcon } from "lucide-react"
import { useContext } from "react"
import {
  StyleCreatorCard,
  StyleCreatorFragment,
  type StyleCreatorItem,
  toDisplayStyleCreators,
} from "~/components/style-creators/style-creator-card"
import { ShelfTracker } from "~/components/shelf-tracker"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { HomeSectionHeading } from "~/routes/($lang)._main._index/components/home-section-heading"

/** 作家のカードを横に流す一覧（見出し・「すべて見る」付き） */
export function StyleCreatorsShelf(props: {
  title: string
  description?: string
  creators: StyleCreatorItem[]
  link?: string
  className?: string
  /** R18 の一覧（見本・タグを R18 トップと同じ基準で絞り、リンクを /r に） */
  isSensitive?: boolean
  /** トップの見出しの形（左の色の線つき）にする */
  isHomeHeading?: boolean
  /** 読み込み中は同じ高さの枠を出す（トップの中段で、出たときに下の一覧がずれないように） */
  isLoading?: boolean
  /** フォローのボタンを出さない（キャッシュに載せるページ用） */
  hideFollow?: boolean
}) {
  const { t } = useLingui()
  const creators = toDisplayStyleCreators(props.creators, props.isSensitive)
  if (creators.length === 0 && !props.isLoading) return null
  return (
    <section className={cn("space-y-2.5", props.className)}>
      {props.isHomeHeading ? (
        <HomeSectionHeading
          title={props.title}
          description={props.description}
          link={props.link}
          linkLabel={t`すべて見る`}
        />
      ) : (
        <div className="flex items-end justify-between gap-3">
          <div className="min-w-0">
            <h2 className="font-bold text-lg">{props.title}</h2>
            {props.description && (
              <p className="text-muted-foreground text-xs">
                {props.description}
              </p>
            )}
          </div>
          {props.link && (
            <Link
              to={props.link}
              className="flex min-h-6 shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
            >
              {t`すべて見る`}
              <ChevronRightIcon className="size-4" />
            </Link>
          )}
        </div>
      )}
      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
        {creators.length === 0
          ? Array.from({ length: 4 }, (_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 中身のない仮の枠
                key={i}
                className="h-[330px] w-60 shrink-0 animate-pulse rounded-xl border bg-muted/50 sm:h-[358px] sm:w-64"
              />
            ))
          : creators.map((creator) => (
              <StyleCreatorCard
                key={creator.user.id}
                creator={creator}
                isSensitive={props.isSensitive}
                isCompact
                hideFollow={props.hideFollow}
              />
            ))}
      </div>
    </section>
  )
}

/**
 * 作家のページの「この作家が好きな人へ」: タグ・テイスト・画像の自動タグが似ている作家
 */
export function SimilarStyleCreatorsSection(props: {
  userId: string
  userName?: string | null
  isSensitive?: boolean
  className?: string
}) {
  const { t } = useLingui()
  const isSensitive = props.isSensitive === true
  const { data } = useQuery(similarStyleCreatorsQuery, {
    variables: { userId: props.userId, limit: 8, isSensitive },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const creators = data?.similarStyleCreators ?? []
  return (
    <ShelfTracker
      name={isSensitive ? "r18_user_style_similar" : "user_style_similar"}
    >
    <StyleCreatorsShelf
      className={props.className}
      title={
        props.userName
          ? t`${props.userName}さんが好きな人へ`
          : t`この作家が好きな人へ`
      }
      description={t`絵柄やよく描くものが近い作家`}
      creators={creators}
      link={isSensitive ? "/r/styles" : "/styles"}
      isSensitive={isSensitive}
    />
    </ShelfTracker>
  )
}

/**
 * トップの「絵柄で出会う」: ログインしていていいねの傾向が分かれば、近い・まだフォローしていない作家。
 * そうでなければ、絵柄やこだわりで選んだ作家（最近アクティブな作家が先）。isSensitive なら R18 の作品で集計した作家
 */
export function HomeStyleCreatorsSection(props: {
  isSensitive?: boolean
  className?: string
}) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const isSensitive = props.isSensitive === true
  const link = isSensitive ? "/r/styles" : "/styles"
  const matched = useQuery(matchedStyleCreatorsQuery, {
    skip: !authContext.isLoggedIn,
    variables: { limit: 12, isSensitive },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const matchedCreators = toDisplayStyleCreators(
    matched.data?.matchedStyleCreators ?? [],
    isSensitive,
  )
  const useMatched = authContext.isLoggedIn && matchedCreators.length >= 4
  const spotlight = useQuery(styleCreatorsQuery, {
    skip: useMatched || (authContext.isLoggedIn && matched.loading),
    variables: { style: null, offset: 0, limit: 12, isSensitive, activeOnly: true },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  if (useMatched) {
    return (
      <StyleCreatorsShelf
        className={props.className}
        title={t`あなたの好みに近い作家`}
        description={t`いいねした作品の絵柄・よく描くものから、まだフォローしていない作家を選びました`}
        creators={matchedCreators}
        link={link}
        isSensitive={isSensitive}
        isHomeHeading
      />
    )
  }
  return (
    <StyleCreatorsShelf
      className={props.className}
      title={t`絵柄で出会う作家`}
      description={t`絵柄やこだわりで選んだ、最近アクティブな作家`}
      creators={spotlight.data?.styleCreators ?? []}
      link={link}
      isSensitive={isSensitive}
      isHomeHeading
      isLoading={spotlight.loading || matched.loading}
    />
  )
}

export const styleCreatorsQuery = graphql(
  `query StyleCreators($style: String, $tag: String, $activeOnly: Boolean, $follow: String, $sort: String, $offset: Int!, $limit: Int!, $isSensitive: Boolean) {
    styleCreators(style: $style, tag: $tag, activeOnly: $activeOnly, follow: $follow, sort: $sort, offset: $offset, limit: $limit, isSensitive: $isSensitive) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)

export const matchedStyleCreatorsQuery = graphql(
  `query MatchedStyleCreators($limit: Int!, $isSensitive: Boolean) {
    matchedStyleCreators(limit: $limit, isSensitive: $isSensitive) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)

const similarStyleCreatorsQuery = graphql(
  `query SimilarStyleCreators($userId: ID!, $limit: Int!, $isSensitive: Boolean) {
    similarStyleCreators(userId: $userId, limit: $limit, isSensitive: $isSensitive) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)
