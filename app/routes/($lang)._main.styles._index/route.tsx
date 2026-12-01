import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import { useContext } from "react"
import {
  StyleCreatorCard,
  StyleCreatorFragment,
} from "~/components/style-creators/style-creator-card"
import {
  matchedStyleCreatorsQuery,
  StyleCreatorsShelf,
  styleCreatorsQuery,
} from "~/components/style-creators/style-creators-shelf"
import {
  findStyleName,
  isKnownStyle,
  STYLE_NAMES,
} from "~/components/style-creators/style-names"
import { config, META } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { loaderClient } from "~/lib/loader-client"
import { cn } from "~/lib/utils"
import { createMeta } from "~/utils/create-meta"

const PER_PAGE = 24
/** テイストの選択肢に出す最低の作家数 */
const MIN_STYLE_CREATORS = 2

export const meta: MetaFunction = (props) => {
  return createMeta(META.STYLES, undefined, props.params.lang)
}

// 並びは日替わり・集計は 3 時間ごとなので、拠点で 2 分使い回す
export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export async function loader(props: LoaderFunctionArgs) {
  const url = new URL(props.request.url)
  const styleParam = url.searchParams.get("style")
  const style = isKnownStyle(styleParam) ? styleParam : null
  const page = Math.max(
    1,
    Math.min(10, Number.parseInt(url.searchParams.get("page") ?? "1", 10) || 1),
  )
  const result = await loaderClient.query({
    query: stylesPageQuery,
    variables: { style, offset: (page - 1) * PER_PAGE, limit: PER_PAGE + 1 },
  })
  return {
    style,
    page,
    styles: result.data.creatorStyles,
    creators: result.data.styleCreators,
  }
}

/**
 * 絵柄・テイストでさがす: お題に頼らず自分の絵柄を続けている作家を、テイスト別に日替わりで紹介する。
 * ログインしていれば、いいねの傾向に近い・まだフォローしていない作家を先頭に出す
 */
export default function StylesPage() {
  const { t, i18n } = useLingui()
  const data = useLoaderData<typeof loader>()
  const authContext = useContext(AuthContext)

  // サーバーの描画は未ログイン扱いなので、ログインしている人はフォロー中かどうかを取り直す
  const viewerList = useQuery(styleCreatorsQuery, {
    skip: !authContext.isLoggedIn,
    variables: {
      style: data.style,
      offset: (data.page - 1) * PER_PAGE,
      limit: PER_PAGE + 1,
    },
    fetchPolicy: "cache-and-network",
    ssr: false,
  })
  const matched = useQuery(matchedStyleCreatorsQuery, {
    skip: !authContext.isLoggedIn || data.page !== 1 || data.style !== null,
    variables: { limit: 12 },
    fetchPolicy: "cache-first",
    ssr: false,
  })

  const allCreators = viewerList.data?.styleCreators ?? data.creators
  const creators = allCreators.slice(0, PER_PAGE)
  const hasNextPage = allCreators.length > PER_PAGE
  const styleName = data.style ? findStyleName(data.style) : null
  const counts = new Map(data.styles.map((s) => [s.id, s.creatorCount]))
  const styleChoices = STYLE_NAMES.filter(
    (s) => (counts.get(s.id) ?? 0) >= MIN_STYLE_CREATORS,
  )
  const toPageLink = (page: number) => {
    const params = new URLSearchParams()
    if (data.style) params.set("style", data.style)
    if (page > 1) params.set("page", String(page))
    const query = params.toString()
    return query ? `/styles?${query}` : "/styles"
  }

  return (
    <div className="space-y-6 pb-10">
      <header className="space-y-2">
        <h1 className="font-bold text-2xl">
          {styleName
            ? t`${i18n._(styleName)}の作家`
            : t`絵柄・テイストでさがす`}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t`お題に頼らず、自分の絵柄やこだわりを続けている作家を日替わりで紹介しています。お題以外の作品の割合・絵柄の一貫性・よく付けるタグから選び、まだ知られていない作家ほど上に出やすくしています。`}
        </p>
      </header>

      <nav aria-label={t`テイスト`}>
        <ul className="flex flex-wrap gap-2">
          <li>
            <StyleChip to="/styles" isActive={data.style === null}>
              {t`すべて`}
            </StyleChip>
          </li>
          {styleChoices.map((s) => (
            <li key={s.id}>
              <StyleChip
                to={`/styles?style=${encodeURIComponent(s.id)}`}
                isActive={data.style === s.id}
              >
                {i18n._(s.name)}
                <span className="ml-1 text-muted-foreground text-xs tabular-nums">
                  {counts.get(s.id)}
                </span>
              </StyleChip>
            </li>
          ))}
        </ul>
      </nav>

      <StyleCreatorsShelf
        title={t`あなたの好みに近い作家`}
        description={t`いいねした作品の絵柄・よく描くものから、まだフォローしていない作家を選びました`}
        creators={matched.data?.matchedStyleCreators ?? []}
      />

      <section className="space-y-3">
        {matched.data?.matchedStyleCreators.length ? (
          <h2 className="font-bold text-lg">{t`今日の作家`}</h2>
        ) : null}
        {creators.length === 0 ? (
          <p className="py-12 text-center text-muted-foreground text-sm">
            {t`このテイストの作家はまだいません`}
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {creators.map((creator) => (
              <StyleCreatorCard key={creator.user.id} creator={creator} />
            ))}
          </div>
        )}
      </section>

      {(data.page > 1 || hasNextPage) && (
        <nav className="flex justify-center gap-3" aria-label={t`ページ`}>
          {data.page > 1 && (
            <Link
              to={toPageLink(data.page - 1)}
              className="rounded-full border px-4 py-2 text-sm hover:bg-muted"
            >
              {t`前へ`}
            </Link>
          )}
          {hasNextPage && (
            <Link
              to={toPageLink(data.page + 1)}
              className="rounded-full border px-4 py-2 text-sm hover:bg-muted"
            >
              {t`もっと見る`}
            </Link>
          )}
        </nav>
      )}
    </div>
  )
}

function StyleChip(props: {
  to: string
  isActive: boolean
  children: React.ReactNode
}) {
  return (
    <Link
      to={props.to}
      aria-current={props.isActive ? "page" : undefined}
      className={cn(
        "block rounded-full border px-3.5 py-1.5 font-medium text-sm transition-colors",
        props.isActive
          ? "border-primary bg-primary text-primary-foreground"
          : "hover:bg-muted",
      )}
    >
      {props.children}
    </Link>
  )
}

const stylesPageQuery = graphql(
  `query StylesPage($style: String, $offset: Int!, $limit: Int!) {
    creatorStyles {
      id
      creatorCount
    }
    styleCreators(style: $style, offset: $offset, limit: $limit) {
      ...StyleCreator
    }
  }`,
  [StyleCreatorFragment],
)
