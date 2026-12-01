import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { ChevronRightIcon } from "lucide-react"
import { useContext } from "react"
import {
  StyleCreatorCard,
  StyleCreatorFragment,
  type StyleCreatorItem,
} from "~/components/style-creators/style-creator-card"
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
  /** トップの見出しの形（左の色の線つき）にする */
  isHomeHeading?: boolean
  /** 読み込み中は同じ高さの枠を出す（トップの中段で、出たときに下の一覧がずれないように） */
  isLoading?: boolean
}) {
  const { t } = useLingui()
  if (props.creators.length === 0 && !props.isLoading) return null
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
              className="flex shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
            >
              {t`すべて見る`}
              <ChevronRightIcon className="size-4" />
            </Link>
          )}
        </div>
      )}
      <div className="-mx-1 flex snap-x gap-3 overflow-x-auto px-1 pb-2">
        {props.creators.length === 0
          ? Array.from({ length: 4 }, (_, i) => (
              <div
                // biome-ignore lint/suspicious/noArrayIndexKey: 中身のない仮の枠
                key={i}
                className="h-[330px] w-60 shrink-0 animate-pulse rounded-xl border bg-muted/50 sm:h-[358px] sm:w-64"
              />
            ))
          : props.creators.map((creator) => (
              <StyleCreatorCard
                key={creator.user.id}
                creator={creator}
                isCompact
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
  className?: string
}) {
  const { t } = useLingui()
  const { data } = useQuery(similarStyleCreatorsQuery, {
    variables: { userId: props.userId, limit: 8 },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const creators = data?.similarStyleCreators ?? []
  return (
    <StyleCreatorsShelf
      className={props.className}
      title={
        props.userName
          ? t`${props.userName}さんが好きな人へ`
          : t`この作家が好きな人へ`
      }
      description={t`絵柄やよく描くものが近い作家`}
      creators={creators}
      link="/styles"
    />
  )
}

/**
 * トップの「絵柄で出会う」: ログインしていていいねの傾向が分かれば、近い・まだフォローしていない作家。
 * そうでなければ、お題に頼らず自分の絵柄を続けている作家の日替わり
 */
export function HomeStyleCreatorsSection(props: { className?: string }) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const matched = useQuery(matchedStyleCreatorsQuery, {
    skip: !authContext.isLoggedIn,
    variables: { limit: 12 },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const matchedCreators = matched.data?.matchedStyleCreators ?? []
  const useMatched = authContext.isLoggedIn && matchedCreators.length >= 4
  const spotlight = useQuery(styleCreatorsQuery, {
    skip: useMatched || (authContext.isLoggedIn && matched.loading),
    variables: { style: null, offset: 0, limit: 12 },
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
        link="/styles"
        isHomeHeading
      />
    )
  }
  return (
    <StyleCreatorsShelf
      className={props.className}
      title={t`絵柄で出会う作家`}
      description={t`お題に頼らず、自分の絵柄を続けている作家を日替わりで紹介`}
      creators={spotlight.data?.styleCreators ?? []}
      link="/styles"
      isHomeHeading
      isLoading={spotlight.loading || matched.loading}
    />
  )
}

export const styleCreatorsQuery = graphql(
  `query StyleCreators($style: String, $offset: Int!, $limit: Int!) {
    styleCreators(style: $style, offset: $offset, limit: $limit) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)

export const matchedStyleCreatorsQuery = graphql(
  `query MatchedStyleCreators($limit: Int!) {
    matchedStyleCreators(limit: $limit) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)

const similarStyleCreatorsQuery = graphql(
  `query SimilarStyleCreators($userId: ID!, $limit: Int!) {
    similarStyleCreators(userId: $userId, limit: $limit) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)
