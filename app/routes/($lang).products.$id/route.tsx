import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData, useLocation, useSearchParams } from "@remix-run/react"
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  DownloadIcon,
  FileIcon,
  FlagIcon,
  HeartIcon,
  ImagesIcon,
  Loader2Icon,
  LockIcon,
  PencilIcon,
  Share2Icon,
} from "lucide-react"
import { useContext, useEffect, useMemo, useState } from "react"
import { toast } from "sonner"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import {
  marketBreadcrumbJsonLd,
  marketProductJsonLd,
} from "~/components/market/market-jsonld"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import {
  marketMeta,
  marketProductCardUrl,
} from "~/components/market/market-meta"
import {
  isVisibleInMode,
  useMarketRatingMode,
} from "~/components/market/market-mode"
import {
  MarketCategoryBadge,
  MarketProductGrid,
  MarketRatingBadge,
  MarketSectionHeading,
  MarketUserAvatar,
} from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { Link } from "~/lib/app/locale-router"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import {
  downloadMarketFile,
  formatBytes,
  formatMarketDate,
  isAdultRating,
  MarketApiError,
  type MarketFile,
  type MarketHomeData,
  type MarketLinkedWork,
  type MarketProduct,
  type MarketProductDetail,
  type MarketUsers,
  marketCategoryLabel,
  marketErrorMessage,
  marketGet,
  marketPost,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { fetchMarketInternal } from "~/lib/server/market-api.server"
import { cn } from "~/lib/utils"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { MIN_CUSTOM_COINS } from "~/lib/premium-coins"
import { LazyPurchasePremiumCoinsDialog as PurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import { getPathLocale } from "~/utils/locale-path"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export async function loader(props: LoaderFunctionArgs) {
  const id = props.params.id ?? ""
  if (!/^\d+$/.test(id)) throw new Response("Not Found", { status: 404 })
  const detail = await fetchMarketInternal<MarketProductDetail>(
    props.context,
    `/products/${id}`,
  )
  // 販売中でないもの（下書き・削除）は、本人・買った人だけ画面で読み直して出す
  return json(
    { id, detail },
    { headers: { "Cache-Control": "private, no-store" } },
  )
}

export const meta: MetaFunction<typeof loader> = (props) => {
  const i18n = getLinguiI18nForLang(props.params.lang)
  const detail = props.data?.detail
  const product = detail?.product
  if (!product) {
    return marketMeta({
      lang: props.params.lang,
      title: i18n._(msg({ message: "商品が見つかりません", context: "meta" })),
      noindex: true,
    })
  }
  const user = detail.users[product.userId]
  const summary = i18n._({
    ...msg({
      message:
        "{creator}さんの{category}「{title}」。{price}コインで購入して、高画質のファイルをダウンロードできます。",
      context: "meta",
    }),
    values: {
      creator: user?.name ?? "",
      category: marketCategoryLabel(product.category, i18n),
      title: product.title,
      price: product.priceCoins.toLocaleString(),
    },
  })
  return marketMeta({
    lang: props.params.lang,
    title: product.title,
    description: product.description
      ? `${product.description.replace(/\s+/g, " ")} ${summary}`
      : summary,
    image: marketProductCardUrl(props.params.lang, product),
    imageAlt: product.title,
    type: "article",
  })
}

const newClientKey = () =>
  `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

function ProductGallery(props: { images: string[]; title: string }) {
  const { t } = useLingui()
  const [index, setIndex] = useState(0)
  const current = props.images[index] ?? null
  return (
    <div className="space-y-2">
      <div className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl bg-muted">
        {current && (
          <img
            src={toResizedImageUrl(current, 1280) ?? current}
            alt={props.title}
            className="max-h-full max-w-full object-contain"
          />
        )}
        {/* ちちぷいのように、画像の上の矢印でも前後へ送れる */}
        {props.images.length > 1 && (
          <>
            <button
              type="button"
              aria-label={t`前の画像`}
              onClick={() =>
                setIndex(
                  (value) =>
                    (value - 1 + props.images.length) % props.images.length,
                )
              }
              className="-translate-y-1/2 absolute top-1/2 left-2 flex size-10 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur transition-colors hover:bg-background"
            >
              <ChevronLeftIcon className="size-5" />
            </button>
            <button
              type="button"
              aria-label={t`次の画像`}
              onClick={() =>
                setIndex((value) => (value + 1) % props.images.length)
              }
              className="-translate-y-1/2 absolute top-1/2 right-2 flex size-10 items-center justify-center rounded-full bg-background/80 shadow-sm backdrop-blur transition-colors hover:bg-background"
            >
              <ChevronRightIcon className="size-5" />
            </button>
            <span className="absolute right-2 bottom-2 rounded-full bg-black/55 px-2 py-0.5 font-bold text-[11px] text-white tabular-nums">
              {index + 1} / {props.images.length}
            </span>
          </>
        )}
      </div>
      {props.images.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {props.images.map((image, i) => (
            <button
              key={image}
              type="button"
              onClick={() => setIndex(i)}
              aria-label={`${i + 1}`}
              className={`size-16 shrink-0 overflow-hidden rounded-md border-2 ${i === index ? "border-primary" : "border-transparent opacity-70"}`}
            >
              <img
                src={toResizedImageUrl(image, 160) ?? image}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}

/** 紐づけた Aipictors の作品: 買った人・本人は専用ページへ、それ以外は「購入すると見られる」 */
function LinkedWorksNotice(props: {
  productId: string
  workCount: number
  works: MarketLinkedWork[] | null
  canOpen: boolean
}) {
  const { t } = useLingui()
  const images = props.works?.reduce((sum, w) => sum + w.images.length, 0) ?? 0
  if (!props.canOpen) {
    return (
      <div className="flex items-start gap-2.5 rounded-xl border border-dashed p-3 text-sm">
        <LockIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
        <p className="text-muted-foreground text-xs leading-relaxed">
          {t`Aipictors の作品 ${props.workCount} 点が入っています。購入すると、このマーケットの専用ページで全部の画像を見られます。`}
        </p>
      </div>
    )
  }
  return (
    <Link
      to={`/products/${props.productId}/view`}
      className="group flex items-center gap-3 rounded-xl border bg-card p-3 transition-colors hover:bg-muted/60"
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        <ImagesIcon className="size-5" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-bold text-sm">{t`購入者限定の作品を見る`}</span>
        <span className="block text-muted-foreground text-xs">
          {images > 0
            ? t`作品 ${props.workCount} 点・画像 ${images} 枚`
            : t`作品 ${props.workCount} 点`}
        </span>
      </span>
      <ChevronRightIcon className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

function PurchasedFiles(props: { files: MarketFile[] }) {
  const { t, i18n } = useLingui()
  const [busy, setBusy] = useState<string | null>(null)
  const download = async (file: MarketFile) => {
    setBusy(file.id)
    try {
      await downloadMarketFile(file)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setBusy(null)
    }
  }
  const downloadAll = async () => {
    for (const file of props.files) {
      await download(file)
    }
  }
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">{t`ダウンロード`}</p>
        {props.files.length > 1 && (
          <Button
            size="sm"
            variant="outline"
            onClick={downloadAll}
            disabled={busy !== null}
          >
            {t`すべて保存`}
          </Button>
        )}
      </div>
      <ul className="max-h-80 divide-y overflow-y-auto">
        {props.files.map((file) => (
          <li key={file.id} className="flex items-center gap-2 py-2 text-sm">
            <FileIcon className="size-4 shrink-0 text-muted-foreground" />
            <span className="min-w-0 flex-1 truncate">{file.name}</span>
            <span className="shrink-0 text-muted-foreground text-xs">
              {formatBytes(file.bytes)}
            </span>
            <Button
              size="icon"
              variant="ghost"
              className="size-8"
              aria-label={t`保存`}
              onClick={() => download(file)}
              disabled={busy !== null}
            >
              {busy === file.id ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                <DownloadIcon className="size-4" />
              )}
            </Button>
          </li>
        ))}
      </ul>
    </div>
  )
}

export default function MarketProductPage() {
  const { t, i18n } = useLingui()
  const loaderData = useLoaderData<typeof loader>()
  const auth = useContext(AuthContext)
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const mode = useMarketRatingMode()
  const {
    balance,
    isLoading: balanceLoading,
    refresh: reloadBalance,
  } = useCoinBalance()
  const [detail, setDetail] = useState<MarketProductDetail | null>(
    loaderData.detail,
  )
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [purchaseCoinsOpen, setPurchaseCoinsOpen] = useState(false)
  const [buying, setBuying] = useState(false)
  const [clientKey, setClientKey] = useState(newClientKey)
  const [favoriteBusy, setFavoriteBusy] = useState(false)
  const [recommended, setRecommended] = useState<{
    products: MarketProduct[]
    users: MarketUsers
  } | null>(null)
  // コインを買って戻ってきたら、残高が届いたところで購入の確認を開く
  const [resumeBuy, setResumeBuy] = useState(false)

  // ログインしていれば、買ったか・ファイル・本人かを読み直す
  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<MarketProductDetail>({ op: "product", id: loaderData.id })
      .then(setDetail)
      .catch(() => {})
  }, [auth.isLoggedIn, loaderData.id])

  // ちちぷいマーケットのように、ページの下に「おすすめ商品」（トップのおすすめから。表示の切り替えに合わせて読み直す）
  useEffect(() => {
    let canceled = false
    marketGet<MarketHomeData>({ op: "home", rating: mode })
      .then((home) => {
        if (canceled) return
        setRecommended({
          products: [...home.recommended, ...home.latest],
          users: home.users,
        })
      })
      .catch(() => {})
    return () => {
      canceled = true
    }
  }, [mode])

  // コインを買って戻ってきたとき: 購入を確かめて残高を取り直す
  const checkout = searchParams.get("checkout")
  const sessionId = searchParams.get("session_id")
  useEffect(() => {
    if (!checkout || !auth.isLoggedIn) return
    const clear = () => {
      const next = new URLSearchParams(searchParams)
      next.delete("checkout")
      next.delete("session_id")
      setSearchParams(next, { replace: true, preventScrollReset: true })
    }
    if (checkout === "premium-success" && sessionId) {
      void (async () => {
        // 支払いが済んだか確かめてから知らせる（コンビニ払いは戻った時点ではまだ払われていない）
        let reflected = false
        let paymentStatus: string | null = null
        try {
          const headers = await getViewerRequestHeaders({
            includeJsonContentType: true,
          })
          const response = await fetch("/api/stripe/premium-coins-confirm", {
            method: "POST",
            headers,
            body: JSON.stringify({ sessionId }),
          })
          const json = (await response.json()) as {
            error: string | null
            data?: { reflected?: boolean; paymentStatus?: string } | null
          }
          reflected =
            response.ok && !json.error && json.data?.reflected === true
          paymentStatus = json.data?.paymentStatus ?? null
        } catch {}
        reloadBalance()
        if (reflected) {
          toast.success(t`コインを購入しました。続けて商品を購入できます`)
          setResumeBuy(true)
        } else if (paymentStatus === "unpaid") {
          toast.message(
            t`コンビニでのお支払いを待っています。お支払いが確認されるとコインが付き、この商品を購入できます。`,
          )
        } else if (
          paymentStatus === "pending" ||
          paymentStatus === "rate_limited"
        ) {
          toast.message(
            t`決済を確認しています。しばらくしてから残高をご確認ください。`,
          )
        } else {
          toast.error(
            t`コインの購入を確認できませんでした。残高が増えていない場合はお問い合わせください`,
          )
        }
        clear()
      })()
    } else {
      clear()
    }
  }, [checkout, sessionId, auth.isLoggedIn])

  // 買ったコインが残高に入ったら、そのまま購入の確認を開く（足りるまでは待つ）
  useEffect(() => {
    if (!resumeBuy || !detail || !balance) return
    if (detail.purchased || detail.isOwner) {
      setResumeBuy(false)
      return
    }
    if (balance.premiumCoinsBalance >= detail.product.priceCoins) {
      setResumeBuy(false)
      setConfirmOpen(true)
    }
  }, [resumeBuy, detail, balance])

  const images = useMemo(() => {
    if (!detail) return []
    const list = [detail.product.coverUrl, ...detail.product.sampleUrls]
    return [...new Set(list.filter((v): v is string => Boolean(v)))]
  }, [detail])

  if (!detail) {
    return (
      <MarketLayout>
        <div className="py-20 text-center">
          <p className="font-bold">{t`商品が見つかりませんでした`}</p>
          <Link to="/" className="mt-4 inline-block text-primary underline">
            {t`マーケットのトップへ`}
          </Link>
        </div>
      </MarketLayout>
    )
  }

  const { product, users } = detail
  const seller = users[product.userId]
  const premium = balance?.premiumCoinsBalance ?? 0
  // 足りない分（100 枚単位・最低 100 枚）を、コインの購入画面で最初に選んでおく
  const shortageCoins = Math.max(
    MIN_CUSTOM_COINS,
    Math.ceil((product.priceCoins - premium) / 100) * 100,
  )
  const isAdult = isAdultRating(product.rating)
  const hiddenByMode = !isVisibleInMode(product.rating, mode)
  const purchasePath = `${location.pathname}`

  const onShare = async () => {
    const url = `https://market.aipictors.com/products/${product.id}`
    try {
      if (navigator.share) {
        await navigator.share({ title: product.title, url })
      } else {
        await navigator.clipboard.writeText(url)
        toast.success(t`URLをコピーしました`)
      }
    } catch {}
  }

  const onBuy = async () => {
    setBuying(true)
    try {
      await marketPost({
        op: "purchase",
        id: product.id,
        clientKey,
        priceCoins: product.priceCoins,
      })
      toast.success(t`購入しました。ファイルを保存できます`)
      setConfirmOpen(false)
      setClientKey(newClientKey())
      reloadBalance()
      setDetail(
        await marketGet<MarketProductDetail>({ op: "product", id: product.id }),
      )
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
      // 画面の残高が古くて足りなかったときは、そのままコインの購入へ
      if (
        error instanceof MarketApiError &&
        error.code === "INSUFFICIENT_COINS"
      ) {
        setConfirmOpen(false)
        reloadBalance()
        setPurchaseCoinsOpen(true)
      }
    } finally {
      setBuying(false)
    }
  }

  const favorited = detail.favorited === true
  const favoriteCount = product.favoriteCount ?? 0
  const onFavorite = async () => {
    if (!auth.isLoggedIn) {
      window.location.href = toMarketLoginUrl(location.pathname)
      return
    }
    // 押したらすぐ見た目を変え、失敗したら戻す
    const next = !favorited
    const apply = (on: boolean, count: number) =>
      setDetail((prev) =>
        prev
          ? {
              ...prev,
              favorited: on,
              product: { ...prev.product, favoriteCount: count },
            }
          : prev,
      )
    apply(next, Math.max(0, favoriteCount + (next ? 1 : -1)))
    setFavoriteBusy(true)
    try {
      const result = await marketPost<{
        favorited: boolean
        favoriteCount: number
      }>({ op: "favorite", id: product.id, on: next })
      apply(result.favorited, result.favoriteCount)
    } catch (error) {
      apply(favorited, favoriteCount)
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setFavoriteBusy(false)
    }
  }

  const onReport = async () => {
    const reason = window.prompt(
      t`通報の理由を書いてください（権利の侵害・規約違反など）`,
    )
    if (!reason) return
    try {
      await marketPost({ op: "report", id: product.id, reason })
      toast.success(t`通報しました。運営で確認します`)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  const buyButton = () => {
    if (detail.isOwner) {
      return (
        <div className="space-y-2">
          <Button asChild className="h-12 w-full font-bold">
            <Link to={`/sell/${product.id}`}>
              <PencilIcon className="mr-1 size-4" />
              {t`商品を編集する`}
            </Link>
          </Button>
        </div>
      )
    }
    if (detail.purchased) {
      return (
        <p className="rounded-lg bg-muted py-3 text-center font-bold text-sm">
          {t`購入済みです`}
        </p>
      )
    }
    if (product.status !== "ACTIVE") {
      return (
        <p className="rounded-lg bg-muted py-3 text-center font-bold text-sm">
          {t`この商品はいま販売していません`}
        </p>
      )
    }
    if (!auth.isLoggedIn) {
      return (
        <Button asChild className="h-12 w-full font-bold text-base">
          <a href={toMarketLoginUrl(location.pathname)}>
            {t`ログインして購入する`}
          </a>
        </Button>
      )
    }
    // 残高を読み込む前に押すと 0 枚として扱い、足りていてもコインの購入画面が出てしまうので待つ
    const waitingBalance = balance === null && balanceLoading
    return (
      <Button
        className="h-12 w-full font-bold text-base"
        disabled={waitingBalance}
        onClick={() =>
          // 残高が読めなかったときは確認へ進む（足りなければ購入時にコインの購入へ移る）
          balance === null || premium >= product.priceCoins
            ? setConfirmOpen(true)
            : setPurchaseCoinsOpen(true)
        }
      >
        {waitingBalance && <Loader2Icon className="mr-1 size-4 animate-spin" />}
        {t`購入する`}
      </Button>
    )
  }

  const moreFromSeller = detail.moreFromSeller.filter((p) =>
    isVisibleInMode(p.rating, mode),
  )
  // 他の商品の段と重ならないもの（同じ商品は 1 度だけ）
  const shownIds = new Set([product.id, ...moreFromSeller.map((p) => p.id)])
  const recommendedProducts = (recommended?.products ?? [])
    .filter((p) => {
      if (shownIds.has(p.id) || !isVisibleInMode(p.rating, mode)) return false
      shownIds.add(p.id)
      return true
    })
    .slice(0, 8)

  const locale = getPathLocale(location.pathname)
  return (
    <MarketLayout>
      <AppJsonLdScript
        jsonLd={[
          marketProductJsonLd(locale, i18n, product, detail.users),
          marketBreadcrumbJsonLd(locale, i18n, [
            {
              name: marketCategoryLabel(product.category, i18n),
              path: `/items?category=${product.category}`,
            },
            { name: product.title, path: `/products/${product.id}` },
          ]),
        ]}
      />
      {hiddenByMode ? (
        <div className="py-20 text-center">
          <p className="font-bold">{t`R-18 の商品です`}</p>
          <p className="mt-1 text-muted-foreground text-sm">
            {t`見るには、ヘッダーの切り替えで「すべて」を選んでください（18歳以上の方のみ）`}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          {detail.isOwner && searchParams.get("published") === "1" && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-4 lg:col-span-2">
              <p className="font-bold text-emerald-700 dark:text-emerald-300">
                {t`販売を始めました！`}
              </p>
              <p className="text-muted-foreground text-sm">
                {t`右上の「シェア」から X などで知らせると見てもらいやすくなります。売上は「出品の管理・売上」で確認できます。`}
              </p>
            </div>
          )}
          <div className="min-w-0 space-y-4">
            <ProductGallery images={images} title={product.title} />
            {product.tags.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Link
                    key={tag}
                    to={`/items?tag=${encodeURIComponent(tag)}`}
                    className="inline-flex min-h-6 items-center font-bold text-sm hover:underline"
                  >
                    #{tag}
                  </Link>
                ))}
              </div>
            )}
            {product.description && (
              <div className="whitespace-pre-wrap break-words rounded-xl border bg-card p-4 text-sm leading-relaxed">
                {product.description}
              </div>
            )}
          </div>
          <div className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="flex flex-wrap items-center gap-1">
              <MarketRatingBadge rating={product.rating} />
              <MarketCategoryBadge category={product.category} />
            </div>
            <Link
              to={`/sellers/${product.userId}`}
              className="flex items-center gap-2 text-sm hover:underline"
            >
              <MarketUserAvatar user={seller} size={28} />
              <span className="truncate">{seller?.name ?? ""}</span>
            </Link>
            <div className="flex items-start justify-between gap-2">
              <h1 className="font-bold text-xl leading-snug">
                {product.title}
              </h1>
              <Button
                variant="outline"
                size="sm"
                onClick={onShare}
                className="shrink-0"
              >
                <Share2Icon className="mr-1 size-4" />
                {t`シェア`}
              </Button>
            </div>
            {!detail.isOwner ? (
              <Button
                variant="outline"
                size="sm"
                aria-pressed={favorited}
                onClick={onFavorite}
                disabled={favoriteBusy}
                className={cn(
                  "h-9 gap-1.5 rounded-full",
                  favorited &&
                    "border-rose-300 bg-rose-50 text-rose-600 hover:bg-rose-100 hover:text-rose-700 dark:border-rose-900 dark:bg-rose-950/40",
                )}
              >
                <HeartIcon
                  className={cn("size-4", favorited && "fill-current")}
                />
                {favorited ? t`お気に入り済み` : t`お気に入り`}
                <span className="tabular-nums">
                  {favoriteCount.toLocaleString()}
                </span>
              </Button>
            ) : (
              favoriteCount > 0 && (
                <p className="flex items-center gap-1 text-muted-foreground text-sm">
                  <HeartIcon className="size-4 fill-rose-500 text-rose-500" />
                  {t`${favoriteCount.toLocaleString()}人がお気に入り`}
                </p>
              )
            )}
            <p className="py-2 text-center font-bold text-3xl">
              {product.priceCoins.toLocaleString()}
              <span className="ml-1 text-base">{t`コイン`}</span>
            </p>
            {buyButton()}
            {(product.workCount ?? 0) > 0 && (
              <LinkedWorksNotice
                productId={product.id}
                workCount={product.workCount ?? 0}
                works={detail.works ?? null}
                canOpen={detail.isOwner || detail.purchased}
              />
            )}
            <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-muted-foreground text-xs">
              {(product.workCount ?? 0) > 0 && (
                <>
                  <dt>{t`作品`}</dt>
                  <dd>{t`Aipictors の作品 ${product.workCount ?? 0} 点`}</dd>
                </>
              )}
              {(product.fileCount > 0 || !(product.workCount ?? 0)) && (
                <>
                  <dt>{t`ファイル`}</dt>
                  <dd>
                    {t`${product.fileCount} 個`}（
                    {formatBytes(product.fileBytes)}）
                  </dd>
                </>
              )}
              <dt>{t`販売開始`}</dt>
              <dd>{formatMarketDate(product.publishedAt)}</dd>
              {product.salesCount > 0 && (
                <>
                  <dt>{t`購入数`}</dt>
                  <dd>{product.salesCount.toLocaleString()}</dd>
                </>
              )}
            </dl>
            {detail.files && detail.files.length > 0 && (
              <PurchasedFiles files={detail.files} />
            )}
            <p className="text-muted-foreground text-xs leading-relaxed">
              {t`購入にはプレミアムコインを使います（フリーコインは使えません）。デジタル商品のため、購入後のキャンセル・返金はできません。`}
              {isAdult && t`この商品は18歳以上の方向けです。`}{" "}
              <a
                href={toWwwUrl("/market/terms")}
                className="underline"
                target="_blank"
                rel="noreferrer"
              >
                {t`マーケット利用規約`}
              </a>
            </p>
            {auth.isLoggedIn && !detail.isOwner && (
              <button
                type="button"
                onClick={onReport}
                className="flex items-center gap-1 text-muted-foreground text-xs hover:underline"
              >
                <FlagIcon className="size-3" />
                {t`この商品を通報する`}
              </button>
            )}
          </div>
        </div>
      )}
      {moreFromSeller.length > 0 && (
        <section className="mt-12">
          <MarketSectionHeading
            title={t`${seller?.name ?? ""}さんの他の商品`}
            moreTo={`/sellers/${product.userId}`}
          />
          <MarketProductGrid products={moreFromSeller} users={users} />
        </section>
      )}
      {recommendedProducts.length > 0 && (
        <section className="mt-12">
          <MarketSectionHeading
            title={t`おすすめ商品`}
            moreTo="/items?sort=recommended"
          />
          <MarketProductGrid
            products={recommendedProducts}
            users={{ ...recommended?.users, ...users }}
            mobileLimit={6}
          />
        </section>
      )}

      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t`購入の確認`}</DialogTitle>
            <DialogDescription>{product.title}</DialogDescription>
          </DialogHeader>
          <dl className="grid grid-cols-[1fr_auto] gap-y-2 text-sm">
            <dt>{t`価格`}</dt>
            <dd className="text-right font-bold">
              {product.priceCoins.toLocaleString()} {t`コイン`}
            </dd>
            {balance !== null && (
              <>
                <dt>{t`いまのプレミアムコイン`}</dt>
                <dd className="text-right">{premium.toLocaleString()}</dd>
                <dt>{t`購入後`}</dt>
                <dd className="text-right">
                  {(premium - product.priceCoins).toLocaleString()}
                </dd>
              </>
            )}
          </dl>
          <p className="text-muted-foreground text-xs">
            {t`デジタル商品のため、購入後のキャンセル・返金はできません。`}
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmOpen(false)}
              disabled={buying}
            >
              {t`やめる`}
            </Button>
            <Button onClick={onBuy} disabled={buying}>
              {buying && <Loader2Icon className="mr-1 size-4 animate-spin" />}
              {t`購入する`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* スマホ: 説明を読みながらでも買えるよう、価格と購入ボタンを下に固定する */}
      {!hiddenByMode &&
        !detail.isOwner &&
        !detail.purchased &&
        product.status === "ACTIVE" && (
          <>
            <div className="h-20 lg:hidden" />
            <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 px-3 py-2.5 backdrop-blur lg:hidden">
              <div className="mx-auto flex max-w-6xl items-center gap-3">
                <p className="shrink-0 font-bold text-lg tabular-nums">
                  {product.priceCoins.toLocaleString()}
                  <span className="ml-0.5 font-normal text-muted-foreground text-xs">
                    {t`コイン`}
                  </span>
                </p>
                <div className="min-w-0 flex-1">{buyButton()}</div>
              </div>
            </div>
          </>
        )}
      {auth.isLoggedIn && (
        <PurchasePremiumCoinsDialog
          currentBalance={premium}
          open={purchaseCoinsOpen}
          onOpenChange={(open) => {
            setPurchaseCoinsOpen(open)
            if (!open) reloadBalance()
          }}
          hideTrigger
          initialCoinAmount={shortageCoins}
          successPath={purchasePath}
          cancelPath={purchasePath}
        />
      )}
    </MarketLayout>
  )
}
