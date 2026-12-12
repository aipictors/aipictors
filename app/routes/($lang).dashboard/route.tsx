import { getLinguiI18nForLang } from "~/lib/i18n/lingui"
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { useSearchParams } from "@remix-run/react"
import { Link } from "~/lib/app/locale-router"
import { Loader2Icon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { marketMeta } from "~/components/market/market-meta"
import { MarketRatingBadge } from "~/components/market/market-product-card"
import { MarketSellerOnboarding } from "~/components/market/market-seller-onboarding"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { AuthContext } from "~/contexts/auth-context"
import {
  type MarketManualPayoutSummary,
  type MarketSales,
  type MarketSeller,
  formatMarketDate,
  marketErrorMessage,
  marketGet,
  marketPost,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export const meta: MetaFunction = (props) =>
  marketMeta({
    lang: props.params.lang,
    title: getLinguiI18nForLang(props.params.lang)._(
      msg({ message: "出品の管理・売上", context: "meta" }),
    ),
    noindex: true,
  })

type Me = { seller: MarketSeller | null; sales: MarketSales }
const TABS = ["products", "sales", "payout", "seller"] as const
type Tab = (typeof TABS)[number]

function ProductsTab(props: { sales: MarketSales }) {
  const { t } = useLingui()
  const statusLabel: Record<string, string> = {
    ACTIVE: t`販売中`,
    DRAFT: t`下書き`,
    HIDDEN: t`販売停止中`,
    BANNED: t`運営が停止中`,
  }
  if (props.sales.products.length === 0) {
    return (
      <div className="mx-auto max-w-lg space-y-4 py-10 text-center">
        <p className="font-bold text-lg">{t`はじめての出品`}</p>
        <ol className="space-y-2 text-left text-sm">
          <li className="rounded-lg bg-muted/60 p-3">
            <span className="font-bold">1.</span>{" "}
            {t`表紙・サンプル画像とタイトルを決める（Aipictors に投稿した作品からも作れます）`}
          </li>
          <li className="rounded-lg bg-muted/60 p-3">
            <span className="font-bold">2.</span>{" "}
            {t`価格（10コイン〜）と年齢区分を選ぶ`}
          </li>
          <li className="rounded-lg bg-muted/60 p-3">
            <span className="font-bold">3.</span>{" "}
            {t`販売するファイル（画像・ZIP・PDF・動画）を入れて販売開始`}
          </li>
        </ol>
        <Button asChild size="lg" className="font-bold">
          <Link to="/sell">{t`出品する`}</Link>
        </Button>
      </div>
    )
  }
  return (
    <ul className="divide-y">
      {props.sales.products.map((p) => (
        <li key={p.id} className="flex items-center gap-3 py-3">
          <div className="size-16 shrink-0 overflow-hidden rounded-md bg-muted">
            {p.coverUrl && (
              <img
                src={toResizedImageUrl(p.coverUrl, 160) ?? p.coverUrl}
                alt=""
                className="size-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1">
            <div className="flex items-center gap-1">
              <MarketRatingBadge rating={p.rating} />
              <span className="rounded bg-muted px-1.5 text-[11px]">
                {statusLabel[p.status] ?? p.status}
              </span>
            </div>
            <p className="truncate font-bold text-sm">{p.title}</p>
            <p className="text-muted-foreground text-xs">
              {p.priceCoins.toLocaleString()} {t`コイン`}・
              {t`${p.salesCount} 件売れました`}
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-1 sm:flex-row">
            <Button asChild size="sm" variant="outline">
              <Link to={`/sell/${p.id}`}>{t`編集`}</Link>
            </Button>
            {p.status === "ACTIVE" && (
              <Button asChild size="sm" variant="ghost">
                <Link to={`/products/${p.id}`}>{t`見る`}</Link>
              </Button>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}

function SalesTab(props: { sales: MarketSales }) {
  const { t } = useLingui()
  const { totals, recent } = props.sales
  const channelLabel = {
    STRIPE: t`クリエイター報酬`,
    MANUAL: t`振込（R-18）`,
    COIN: t`コイン`,
  }
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [t`売れた数`, totals.count.toLocaleString()],
          [t`コインで受け取り`, `${totals.coinIncome.toLocaleString()}`],
          [t`クリエイター報酬`, `¥${totals.stripeYen.toLocaleString()}`],
          [t`振込（R-18）`, `¥${totals.manualYen.toLocaleString()}`],
        ].map(([label, value]) => (
          <div key={label} className="rounded-xl border p-3">
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="font-bold text-lg">{value}</p>
          </div>
        ))}
      </div>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {t`全年齢・R-15 の売上の報酬は「クリエイター報酬」（毎月10日・25日に Stripe で振込）、R-18 の売上は「振込」タブから申請します。報酬は売れてから7日間保留されます。`}{" "}
        <a
          href={toWwwUrl("/settings/creator-rewards")}
          className="text-primary underline"
        >
          {t`クリエイター報酬の設定・明細`}
        </a>
      </p>
      {recent.length > 0 && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground text-xs">
              <th className="py-2 font-normal">{t`日付`}</th>
              <th className="py-2 font-normal">{t`商品`}</th>
              <th className="py-2 text-right font-normal">{t`価格`}</th>
              <th className="py-2 text-right font-normal">{t`受け取り`}</th>
            </tr>
          </thead>
          <tbody>
            {recent.map((r) => (
              <tr key={r.purchaseId} className="border-b">
                <td className="py-2 text-xs">
                  {formatMarketDate(r.createdAt)}
                </td>
                <td className="max-w-40 truncate py-2">
                  <Link
                    to={`/products/${r.productId}`}
                    className="hover:underline"
                  >
                    {r.title}
                  </Link>
                </td>
                <td className="py-2 text-right">
                  {r.priceCoins.toLocaleString()}
                </td>
                <td className="py-2 text-right text-xs">
                  {r.earnedYen > 0 && (
                    <span className="block">
                      ¥{r.earnedYen.toLocaleString()}（
                      {channelLabel[r.payoutChannel]}）
                    </span>
                  )}
                  {r.coinIncome > 0 && (
                    <span className="block text-muted-foreground">
                      {r.coinIncome.toLocaleString()} {t`コイン`}
                    </span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

const BANK_FIELDS: Array<[string, MessageDescriptor, string]> = [
  ["legalName", msg`氏名（法人は法人名）`, ""],
  ["legalNameKana", msg`フリガナ`, ""],
  ["birthDate", msg`生年月日（個人のみ・YYYY-MM-DD）`, "1990-01-31"],
  ["postalCode", msg`郵便番号`, "100-0001"],
  ["address", msg`住所`, ""],
  ["phone", msg`電話番号`, ""],
  ["bankName", msg`銀行名`, ""],
  ["bankCode", msg`銀行コード（4桁・任意）`, ""],
  ["branchName", msg`支店名`, ""],
  ["branchCode", msg`支店コード（3桁・任意）`, ""],
  ["accountNumber", msg`口座番号`, ""],
  ["accountHolderKana", msg`口座名義（カナ）`, ""],
]

function PayoutTab() {
  const { t, i18n } = useLingui()
  const [summary, setSummary] = useState<MarketManualPayoutSummary | null>(null)
  const [form, setForm] = useState<Record<string, string>>({
    taxKind: "INDIVIDUAL",
    accountType: "SAVINGS",
  })
  const [open, setOpen] = useState(false)
  const [sending, setSending] = useState(false)

  const load = () =>
    marketGet<MarketManualPayoutSummary>({ op: "manual-payouts" })
      .then(setSummary)
      .catch(() => {})
  useEffect(() => {
    void load()
  }, [])

  if (!summary) {
    return <Loader2Icon className="mx-auto my-10 size-6 animate-spin" />
  }

  const submit = async () => {
    setSending(true)
    try {
      await marketPost({ op: "manual-payout-request", ...form })
      toast.success(t`振込を申請しました。運営が確認して振り込みます`)
      setOpen(false)
      await load()
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setSending(false)
    }
  }

  const statusLabel = {
    REQUESTED: t`申請中`,
    PAID: t`振込済み`,
    REJECTED: t`差し戻し`,
  }

  return (
    <div className="space-y-6">
      <p className="text-muted-foreground text-xs leading-relaxed">
        {t`R-18 の商品の売上（有料で購入されたコイン分、1コイン0.5円）は、Stripe を使わず運営から銀行口座へ振り込みます。報酬が 3,000 円以上になったら申請できます。振込手数料 500 円、個人の方は源泉徴収税 10.21% を差し引きます。申請からおおむね2週間以内に振り込みます。`}
      </p>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          [t`申請できる額`, summary.availableYen],
          [t`保留中（7日）`, summary.holdingYen],
          [t`申請中`, summary.requestedYen],
          [t`振込済み`, summary.paidYen],
        ].map(([label, value]) => (
          <div key={String(label)} className="rounded-xl border p-3">
            <p className="text-muted-foreground text-xs">{label}</p>
            <p className="font-bold text-lg">
              ¥{Number(value).toLocaleString()}
            </p>
          </div>
        ))}
      </div>
      {!open ? (
        <Button disabled={!summary.canRequest} onClick={() => setOpen(true)}>
          {t`振込を申請する`}
        </Button>
      ) : (
        <div className="space-y-4 rounded-xl border p-4">
          <div className="flex gap-4 text-sm">
            {(
              [
                ["INDIVIDUAL", t`個人・個人事業主`],
                ["CORPORATION", t`法人`],
              ] as const
            ).map(([value, label]) => (
              <label key={value} className="flex items-center gap-1.5">
                <input
                  type="radio"
                  name="taxKind"
                  checked={form.taxKind === value}
                  onChange={() => setForm((f) => ({ ...f, taxKind: value }))}
                />
                {label}
              </label>
            ))}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {BANK_FIELDS.map(([key, label, placeholder]) => (
              <div key={key} className="space-y-1">
                <Label htmlFor={`bank-${key}`} className="text-xs">
                  {i18n._(label)}
                </Label>
                <Input
                  id={`bank-${key}`}
                  value={form[key] ?? ""}
                  placeholder={placeholder}
                  onChange={(event) =>
                    setForm((f) => ({ ...f, [key]: event.target.value }))
                  }
                />
              </div>
            ))}
            <div className="space-y-1">
              <Label className="text-xs">{t`口座の種類`}</Label>
              <select
                value={form.accountType}
                onChange={(event) =>
                  setForm((f) => ({ ...f, accountType: event.target.value }))
                }
                className="h-10 w-full rounded-md border bg-background px-3 text-sm"
              >
                <option value="SAVINGS">{t`普通`}</option>
                <option value="CHECKING">{t`当座`}</option>
              </select>
            </div>
          </div>
          <p className="text-muted-foreground text-xs">
            {t`口座・住所は暗号化して保存し、振込・税務（支払調書）のためだけに使います。`}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => setOpen(false)}>
              {t`やめる`}
            </Button>
            <Button onClick={submit} disabled={sending}>
              {sending && <Loader2Icon className="mr-1 size-4 animate-spin" />}
              {t`¥${summary.availableYen.toLocaleString()} の振込を申請`}
            </Button>
          </div>
        </div>
      )}
      {summary.requests.length > 0 && (
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b text-left text-muted-foreground text-xs">
              <th className="py-2 font-normal">{t`申請日`}</th>
              <th className="py-2 font-normal">{t`状態`}</th>
              <th className="py-2 text-right font-normal">{t`報酬`}</th>
              <th className="py-2 text-right font-normal">{t`振込額`}</th>
            </tr>
          </thead>
          <tbody>
            {summary.requests.map((r) => (
              <tr key={r.id} className="border-b">
                <td className="py-2 text-xs">
                  {formatMarketDate(r.createdAt)}
                </td>
                <td className="py-2">
                  {statusLabel[r.status]}
                  {r.note && (
                    <span className="block text-muted-foreground text-xs">
                      {r.note}
                    </span>
                  )}
                </td>
                <td className="py-2 text-right">
                  ¥{r.grossYen.toLocaleString()}
                </td>
                <td className="py-2 text-right font-bold">
                  ¥{r.netYen.toLocaleString()}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/** 出品の管理・売上・振込（マーケット） */
export default function MarketDashboardPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const [searchParams, setSearchParams] = useSearchParams()
  const [me, setMe] = useState<Me | null>(null)
  const tabParam = searchParams.get("tab")
  const tab: Tab = TABS.includes(tabParam as Tab)
    ? (tabParam as Tab)
    : "products"

  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<Me>({ op: "me" })
      .then(setMe)
      .catch(() => {})
  }, [auth.isLoggedIn])

  if (auth.isNotLoggedIn) {
    return (
      <MarketLayout>
        <div className="py-16 text-center">
          <Button asChild>
            <a href={toMarketLoginUrl("/dashboard")}>{t`ログイン`}</a>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  const labels: Record<Tab, string> = {
    products: t`出品した商品`,
    sales: t`売上`,
    payout: t`振込（R-18）`,
    seller: t`出品者の設定`,
  }

  return (
    <MarketLayout>
      <div className="mb-4 flex items-center justify-between gap-2">
        <h1 className="font-bold text-xl">{t`出品の管理・売上`}</h1>
        <Button asChild size="sm">
          <Link to="/sell">{t`出品する`}</Link>
        </Button>
      </div>
      <div className="-mx-3 mb-6 flex gap-1 overflow-x-auto border-b px-3">
        {TABS.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setSearchParams({ tab: value }, { replace: true })}
            className={cn(
              "shrink-0 border-b-2 px-3 py-2 font-bold text-sm",
              tab === value
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground",
            )}
          >
            {labels[value]}
          </button>
        ))}
      </div>
      {!me ? (
        <Loader2Icon className="mx-auto my-10 size-6 animate-spin" />
      ) : tab === "products" ? (
        <ProductsTab sales={me.sales} />
      ) : tab === "sales" ? (
        <SalesTab sales={me.sales} />
      ) : tab === "payout" ? (
        <PayoutTab />
      ) : (
        <MarketSellerOnboarding
          seller={me.seller}
          asSettings
          onSaved={(seller) => setMe({ ...me, seller })}
        />
      )}
    </MarketLayout>
  )
}
