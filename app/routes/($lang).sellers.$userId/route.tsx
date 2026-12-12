import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { useLocation } from "@remix-run/react"
import { getPathLocale } from "~/utils/locale-path"
import {
  marketBreadcrumbJsonLd,
  marketSellerJsonLd,
} from "~/components/market/market-jsonld"
import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { useEffect, useState } from "react"
import { MarketLayout } from "~/components/market/market-layout"
import {
  marketMeta,
  marketSellerCardUrl,
} from "~/components/market/market-meta"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import { msg } from "@lingui/core/macro"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketProductGrid,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import {
  type MarketProduct,
  type MarketSellerBio,
  type MarketUsers,
  marketGet,
  pickSellerBio,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"
import { fetchMarketInternal } from "~/lib/server/market-api.server"

type SellerData = {
  seller: (MarketSellerBio & { status: string }) | null
  products: MarketProduct[]
  users: MarketUsers
}

export async function loader(props: LoaderFunctionArgs) {
  const userId = props.params.userId ?? ""
  if (!/^\d+$/.test(userId)) throw new Response("Not Found", { status: 404 })
  const data = await fetchMarketInternal<SellerData>(
    props.context,
    `/sellers/${userId}?rating=all`,
  )
  return json(
    { userId, data },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const i18n = getLinguiI18nForLang(props.params.lang)
  const userId = props.data?.userId ?? ""
  const user = props.data?.data?.users[userId]
  const count = props.data?.data?.products.length ?? 0
  if (!user) {
    return marketMeta({
      lang: props.params.lang,
      title: i18n._(msg({ message: "出品者", context: "meta" })),
      noindex: true,
    })
  }
  const title = i18n._({
    ...msg({ message: "{name}さんのショップ", context: "meta" }),
    values: { name: user.name },
  })
  const summary = i18n._({
    ...msg({
      message:
        "{name}さんが Aipictors マーケットで販売している AI 作品（{count}点）。",
      context: "meta",
    }),
    values: { name: user.name, count: count.toLocaleString() },
  })
  return marketMeta({
    lang: props.params.lang,
    title,
    description: pickSellerBio(props.data?.data?.seller, i18n.locale)
      ? `${summary}${pickSellerBio(props.data?.data?.seller, i18n.locale)}`
      : summary,
    image: marketSellerCardUrl(props.params.lang, userId),
    imageAlt: title,
    type: "profile",
    // 販売中の商品がない出品者のページは検索に載せない
    noindex: count === 0,
  })
}

/** 出品者のページ（紹介文と販売中の商品） */
export default function MarketSellerPage() {
  const { t, i18n } = useLingui()
  const location = useLocation()
  const { userId, data: initial } = useLoaderData<typeof loader>()
  const mode = useMarketRatingMode()
  const [data, setData] = useState<SellerData | null>(initial)

  useEffect(() => {
    if (mode === "all") {
      setData(initial)
      return
    }
    marketGet<SellerData>({ op: "seller", userId, rating: mode })
      .then(setData)
      .catch(() => {})
  }, [mode, userId, initial])

  const user = data?.users[userId]
  // ちちぷいの出品者のページのように、年齢区分のタブで絞れる
  const [ratingTab, setRatingTab] = useState<"all" | "G" | "R15" | "R18">("all")
  const shown = (data?.products ?? []).filter((p) =>
    isVisibleInMode(p.rating, mode),
  )
  const products = shown.filter((p) =>
    ratingTab === "all"
      ? true
      : ratingTab === "R18"
        ? p.rating === "R18" || p.rating === "R18G"
        : p.rating === ratingTab,
  )
  const ratingTabs = (
    [
      ["all", t`すべて`],
      ["G", t`全年齢`],
      ["R15", "R-15"],
      ["R18", "R-18"],
    ] as const
  ).filter(
    ([value]) =>
      value === "all" ||
      shown.some((p) =>
        value === "R18"
          ? p.rating === "R18" || p.rating === "R18G"
          : p.rating === value,
      ),
  )

  const locale = getPathLocale(location.pathname)
  return (
    <MarketLayout>
      {user && (
        <AppJsonLdScript
          jsonLd={[
            marketSellerJsonLd(locale, {
              userId,
              name: user.name,
              login: user.login,
              iconUrl: user.iconUrl,
              bio: pickSellerBio(data?.seller, i18n.locale),
              products: data?.products ?? [],
            }),
            marketBreadcrumbJsonLd(locale, i18n, [
              {
                name: t`${user.name}さんのショップ`,
                path: `/sellers/${userId}`,
              },
            ]),
          ]}
        />
      )}
      <div className="mb-8 flex flex-col items-center gap-3 text-center sm:flex-row sm:text-left">
        <MarketUserAvatar user={user} size={88} className="border" />
        <div className="min-w-0 space-y-1">
          <h1 className="font-bold text-xl">
            {user ? t`${user.name}さんのマーケット` : t`出品者`}
          </h1>
          {pickSellerBio(data?.seller, i18n.locale) && (
            <p className="whitespace-pre-wrap text-muted-foreground text-sm">
              {pickSellerBio(data?.seller, i18n.locale)}
            </p>
          )}
          {user && (
            <a
              href={toWwwUrl(`/users/${encodeURIComponent(user.login)}`)}
              className="inline-flex min-h-6 items-center text-primary text-sm hover:underline"
            >
              {t`Aipictors のプロフィールを見る`}
            </a>
          )}
        </div>
      </div>
      <h2 className="mb-2 font-bold text-lg">{t`商品一覧`}</h2>
      {ratingTabs.length > 2 && (
        <div className="mb-4 flex gap-1 border-b">
          {ratingTabs.map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={ratingTab === value}
              onClick={() => setRatingTab(value)}
              className={cn(
                "-mb-px h-10 border-b-2 px-3 text-sm transition-colors",
                ratingTab === value
                  ? "border-foreground font-bold"
                  : "border-transparent text-muted-foreground hover:text-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      )}
      {products.length === 0 ? (
        <p className="py-16 text-center text-muted-foreground">
          {t`販売中の商品はありません`}
        </p>
      ) : (
        <MarketProductGrid products={products} users={data?.users ?? {}} />
      )}
    </MarketLayout>
  )
}
