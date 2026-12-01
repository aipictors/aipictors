import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useContext } from "react"
import {
  StyleCreatorCard,
  toDisplayStyleCreators,
} from "~/components/style-creators/style-creator-card"
import {
  matchedStyleCreatorsQuery,
  StyleCreatorsShelf,
  styleCreatorsQuery,
} from "~/components/style-creators/style-creators-shelf"
import {
  findStyleName,
  STYLE_NAMES,
} from "~/components/style-creators/style-names"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import type { StylesPageData } from "~/routes/($lang)._main.styles._index/utils/load-styles.server"
import { STYLES_PER_PAGE } from "~/routes/($lang)._main.styles._index/utils/styles-page-config"

/** テイストの選択肢に出す最低の作家数 */
const MIN_STYLE_CREATORS = 2

/**
 * 絵柄・テイストでさがす: お題に頼らず自分の絵柄を続けている作家を、テイスト別に日替わりで紹介する。
 * ログインしていれば、いいねの傾向に近い・まだフォローしていない作家を先頭に出す。
 * R18（/r/styles）は R18 の作品で集計した作家で、見本とタグは R18 トップと同じ基準で絞る
 */
export function StylesPage(props: { data: StylesPageData }) {
  const { t, i18n } = useLingui()
  const data = props.data
  const isSensitive = data.isSensitive
  const basePath = isSensitive ? "/r/styles" : "/styles"
  const authContext = useContext(AuthContext)

  // サーバーの描画は未ログイン扱いなので、ログインしている人はフォロー中かどうかを取り直す
  const viewerList = useQuery(styleCreatorsQuery, {
    skip: !authContext.isLoggedIn,
    variables: {
      style: data.style,
      offset: (data.page - 1) * STYLES_PER_PAGE,
      limit: STYLES_PER_PAGE + 1,
      isSensitive,
    },
    fetchPolicy: "cache-and-network",
    ssr: false,
  })
  const matched = useQuery(matchedStyleCreatorsQuery, {
    skip: !authContext.isLoggedIn || data.page !== 1 || data.style !== null,
    variables: { limit: 12, isSensitive },
    fetchPolicy: "cache-first",
    ssr: false,
  })

  const allCreators = viewerList.data?.styleCreators ?? data.creators
  const hasNextPage = allCreators.length > STYLES_PER_PAGE
  const creators = toDisplayStyleCreators(
    allCreators.slice(0, STYLES_PER_PAGE),
    isSensitive,
  )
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
    return query ? `${basePath}?${query}` : basePath
  }

  return (
    <div className="space-y-6 pb-10">
      <header className="space-y-2">
        <h1 className="font-bold text-2xl">
          {styleName
            ? isSensitive
              ? t`${i18n._(styleName)}の作家（R18）`
              : t`${i18n._(styleName)}の作家`
            : isSensitive
              ? t`絵柄・テイストでさがす（R18）`
              : t`絵柄・テイストでさがす`}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t`お題に頼らず、自分の絵柄やこだわりを続けている作家を日替わりで紹介しています。お題以外の作品の割合・絵柄の一貫性・よく付けるタグから選び、まだ知られていない作家ほど上に出やすくしています。`}
        </p>
      </header>

      <nav aria-label={t`テイスト`}>
        <ul className="flex flex-wrap gap-2">
          <li>
            <StyleChip to={basePath} isActive={data.style === null}>
              {t`すべて`}
            </StyleChip>
          </li>
          {styleChoices.map((s) => (
            <li key={s.id}>
              <StyleChip
                to={`${basePath}?style=${encodeURIComponent(s.id)}`}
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
        isSensitive={isSensitive}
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
              <StyleCreatorCard
                key={creator.user.id}
                creator={creator}
                isSensitive={isSensitive}
              />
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
