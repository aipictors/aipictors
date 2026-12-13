import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  json,
  type LoaderFunctionArgs,
  type MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import {
  ArrowLeftIcon,
  DownloadIcon,
  FileIcon,
  ImagesIcon,
  Loader2Icon,
  LockIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import { MarketRatingBadge } from "~/components/market/market-product-card"
import { MarketWorkViewer } from "~/components/market/market-work-viewer"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import {
  downloadMarketFile,
  formatBytes,
  type MarketFile,
  type MarketProductDetail,
  marketErrorMessage,
  marketGet,
} from "~/lib/market/market-api"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export async function loader(props: LoaderFunctionArgs) {
  const id = props.params.id ?? ""
  if (!/^\d+$/.test(id)) throw new Response("Not Found", { status: 404 })
  return json({ id }, { headers: { "Cache-Control": "private, no-store" } })
}

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "購入者限定のページ", context: "meta" }),
    ),
    noindex: true,
  })

/**
 * 購入者限定のページ（/products/:id/view）: 商品に紐づけた Aipictors の作品の画像と、ファイルの保存。
 * 見られるのは購入者・出品者本人・運営だけ（aipictors-api が確かめる）
 */
export default function MarketProductViewPage() {
  const { t, i18n } = useLingui()
  const { id } = useLoaderData<typeof loader>()
  const auth = useContext(AuthContext)
  const [detail, setDetail] = useState<MarketProductDetail | null | "error">(
    null,
  )
  const [busy, setBusy] = useState<string | null>(null)

  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<MarketProductDetail>({ op: "product", id })
      .then(setDetail)
      .catch(() => setDetail("error"))
  }, [auth.isLoggedIn, id])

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

  if (auth.isNotLoggedIn) {
    return (
      <MarketLayout>
        <div className="mx-auto max-w-md space-y-3 py-16 text-center">
          <LockIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="font-bold">{t`購入者限定のページです`}</p>
          <Button asChild>
            <a
              href={toMarketLoginUrl(`/products/${id}/view`)}
            >{t`ログインして見る`}</a>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  if (detail === null || auth.isLoading) {
    return (
      <MarketLayout>
        <Loader2Icon className="mx-auto my-20 size-6 animate-spin text-muted-foreground" />
      </MarketLayout>
    )
  }

  const canOpen =
    detail !== "error" &&
    (detail.purchased || detail.isOwner || detail.works != null)
  if (detail === "error" || !canOpen) {
    return (
      <MarketLayout>
        <div className="mx-auto max-w-md space-y-3 py-16 text-center">
          <LockIcon className="mx-auto size-8 text-muted-foreground" />
          <p className="font-bold">{t`購入した人だけが見られるページです`}</p>
          <p className="text-muted-foreground text-sm">{t`商品を購入すると、紐づけられた作品の画像とファイルをここで見られます。`}</p>
          <Button asChild variant="outline">
            <Link to={`/products/${id}`}>{t`商品ページへ`}</Link>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  const { product } = detail
  const works = detail.works ?? []
  const files = detail.files ?? []
  const imageCount = works.reduce((sum, w) => sum + w.images.length, 0)

  return (
    <MarketLayout>
      <div className="mx-auto max-w-5xl space-y-6">
        <Link
          to={`/products/${product.id}`}
          className="inline-flex min-h-6 items-center gap-1 text-muted-foreground text-sm hover:underline"
        >
          <ArrowLeftIcon className="size-4" />
          {t`商品ページへ`}
        </Link>
        <header className="flex items-center gap-4 rounded-2xl border bg-card p-4">
          <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-muted">
            {product.coverUrl && (
              <img
                src={
                  toResizedImageUrl(product.coverUrl, 240) ?? product.coverUrl
                }
                alt=""
                className="size-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-[11px] text-emerald-900 dark:bg-emerald-500/20 dark:text-emerald-200">
                <LockIcon className="size-3" />
                {detail.purchased
                  ? t`購入済み`
                  : detail.isOwner
                    ? t`購入者に見えるページ（本人の確認用）`
                    : t`購入者に見えるページ（運営の確認用）`}
              </span>
              <MarketRatingBadge rating={product.rating} />
            </div>
            <h1 className="truncate font-bold text-lg md:text-xl">
              {product.title}
            </h1>
            <p className="text-muted-foreground text-xs">
              {[
                works.length > 0
                  ? t`作品 ${works.length} 点・画像 ${imageCount} 枚`
                  : null,
                files.length > 0 ? t`ファイル ${files.length} 個` : null,
              ]
                .filter(Boolean)
                .join("・")}
            </p>
          </div>
        </header>

        {works.length > 0 && (
          <section className="space-y-4">
            <h2 className="flex items-center gap-1.5 font-bold">
              <ImagesIcon className="size-4 text-primary" />
              {t`作品`}
            </h2>
            <MarketWorkViewer works={works} />
            <p className="text-muted-foreground text-xs">
              {t`このページの画像は購入した方だけが見られます。個人で楽しむ範囲でご利用ください（再配布・転載はできません）。`}
            </p>
          </section>
        )}

        {files.length > 0 && (
          <section className="space-y-3 rounded-2xl border bg-card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-bold">{t`ファイル`}</h2>
              {files.length > 1 && (
                <Button
                  size="sm"
                  variant="outline"
                  disabled={busy !== null}
                  onClick={async () => {
                    for (const file of files) await download(file)
                  }}
                >
                  {t`すべて保存`}
                </Button>
              )}
            </div>
            <ul className="divide-y">
              {files.map((file) => (
                <li
                  key={file.id}
                  className="flex items-center gap-2 py-2 text-sm"
                >
                  <FileIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">
                    {formatBytes(file.bytes)}
                  </span>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="size-9"
                    aria-label={t`保存`}
                    disabled={busy !== null}
                    onClick={() => download(file)}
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
          </section>
        )}
      </div>
    </MarketLayout>
  )
}
