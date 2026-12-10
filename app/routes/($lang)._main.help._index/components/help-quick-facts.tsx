import { useLingui } from "@lingui/react/macro"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { ALBUM_WORKS_LIMIT } from "~/routes/($lang)._main.help._index/components/help-guide-meta"
import {
  GENERATION_COIN_COST,
  getPlanSpec,
  PLAN_KEYS,
  type PlanKey,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { RETENTION_DAYS } from "~/routes/($lang).generation._index/utils/generation-retention"

const toNumber = (value: number) => value.toLocaleString("en-US")

/**
 * 数字の早見表。値はプランのページ・生成画面・サーバーと同じ定数から取る（ここに数字を直書きしない）
 */
export function HelpQuickFacts() {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const coinLocalPrice = lp.price(80)
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const specs = PLAN_KEYS.map((plan) => getPlanSpec(plan))
  // 英語の文だけにあるドルの目安（日本語の文では空）
  const toUsd = (yen: number) =>
    isDefaultLocale ? "" : toApproxText(yen, i18n.locale)

  const retentionText = (plan: PlanKey) => {
    const days = RETENTION_DAYS[plan]
    return days >= 365 ? tl`${days / 365}年` : tl`${Math.round(days / 30)}か月`
  }

  const yesNo = (value: boolean) => (value ? "○" : "—")

  const coinUsd = toUsd(80)

  const planRows: Array<{ label: string; value: (plan: PlanKey) => string }> = [
    {
      label: lp.isLocalOnly
        ? tl({ message: "月額", context: "Monthly price" })
        : tl`月額（税込）`,
      value: (plan) => {
        const price = getPlanSpec(plan).price
        const priceText = toNumber(price)
        if (lp.isLocalOnly) return price === 0 ? tl`無料` : lp.price(price)
        const usd = toUsd(price)
        return price === 0 ? tl`無料` : tl`${priceText}円${usd}`
      },
    },
    {
      label: tl`毎日のフリーコイン`,
      value: (plan) => toNumber(getPlanSpec(plan).dailyFreeCoins),
    },
    {
      label: tl`1 日の通常生成の目安`,
      value: (plan) => toNumber(getPlanSpec(plan).dailyImages),
    },
    {
      label: tl`1 回の生成枚数（通常）`,
      value: (plan) => toNumber(getPlanSpec(plan).imagesPerRequest),
    },
    {
      label: tl`同時に生成できる数`,
      value: (plan) => toNumber(getPlanSpec(plan).concurrentTasks),
    },
    {
      label: tl`生成の順番（混雑時）`,
      value: (plan) =>
        ({
          normal: tl`通常`,
          ahead: tl({ message: `無料より先`, context: "Before Free" }),
          first: tl`最優先`,
        })[getPlanSpec(plan).queueOrder],
    },
    {
      label: tl`画像から生成・Nano Banana`,
      value: (plan) => yesNo(getPlanSpec(plan).imageToImage),
    },
    {
      label: tl`Nano Banana 2・予約生成`,
      value: (plan) => {
        const spec = getPlanSpec(plan)
        return yesNo(spec.nanoBanana2 && spec.reservation)
      },
    },
    {
      label: tl`Gemini をフリーコインで（週）`,
      value: (plan) => {
        const count = getPlanSpec(plan).geminiWeeklyImages
        return count > 0 ? toNumber(count) : "—"
      },
    },
    {
      label: tl`生成画像の保存期間（2027/1/1 から）`,
      value: retentionText,
    },
    {
      label: tl`保護できる生成画像`,
      value: (plan) => {
        const count = getPlanSpec(plan).favoriteHistories
        return count > 0 ? toNumber(count) : "—"
      },
    },
    {
      label: tl`シリーズに入れられる作品`,
      value: (plan) => toNumber(ALBUM_WORKS_LIMIT[plan]),
    },
    {
      label: tl`動画（1 本 / 1 日合計）`,
      value: (plan) => {
        const video = getPlanSpec(plan).video
        return tl`${video.maxDurationSeconds}秒 / ${video.dailyTotalDurationSeconds}秒`
      },
    },
    {
      label: tl`宣伝枠の特典`,
      // 宣伝枠の特典はスタンダード・プレミアム（/promotion と利用規約）
      value: (plan) =>
        plan === "STANDARD" || plan === "PREMIUM" ? tl`週 1 作品` : "—",
    },
    {
      label: tl({
        message: `広告の非表示・認証マーク`,
        context: "No ads, verified badge",
      }),
      value: (plan) => yesNo(getPlanSpec(plan).noAdvertisement),
    },
  ]

  const coinRows = [
    {
      label: tl`毎日のフリーコイン`,
      value: tl`その日の 24 時（日本時間）に失効。翌日に持ち越せない`,
    },
    {
      label: tl`推しで受け取ったフリーコイン`,
      value: tl`受け取りから 30 日（1 日 300 枚まで）`,
    },
    {
      label: tl`購入したプレミアムコイン`,
      value: tl`購入日から 3 か月`,
    },
    {
      label: tl`使われる順番（生成）`,
      value: tl`フリーコイン → 足りない分だけプレミアムコイン。同じ種類は期限の近い順`,
    },
    {
      label: tl`プレミアムコインの購入`,
      value: lp.isLocalOnly
        ? tl`100 枚 ${coinLocalPrice} から。1,000 枚以上は 1 割おまけ`
        : tl`100 枚 80 円から。1,000 枚以上は 1 割おまけ${coinUsd}`,
    },
    {
      label: tl`推しの pt`,
      value: tl`フリー 1 枚 = 1pt、プレミアム 1 枚 = 10pt`,
    },
  ]

  const costRows = [
    {
      label: tl({ message: `通常`, context: "Standard" }),
      value: GENERATION_COIN_COST.standard,
    },
    {
      label: tl`高解像度（1 回 1 枚）`,
      value: GENERATION_COIN_COST.highResolution,
    },
    {
      label: tl`画像から生成（1 回 1 枚）`,
      value: GENERATION_COIN_COST.imageToImage,
    },
    { label: "Nano Banana", value: GENERATION_COIN_COST.nanoBanana },
    { label: "Nano Banana 2", value: GENERATION_COIN_COST.nanoBanana2 },
  ]

  return (
    <section
      id="numbers"
      aria-labelledby="help-numbers-title"
      className="scroll-mt-20 space-y-4"
    >
      <div className="space-y-1">
        <h2 id="help-numbers-title" className="font-bold text-2xl">
          {tl`数字の早見表`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {tl`プラン・コイン・上限をまとめました。くわしい条件は各章とプランのページを見てください。`}
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border bg-card">
        <table className="w-full min-w-[520px] text-xs sm:text-sm">
          <caption className="p-3 text-left font-semibold">
            {tl`プランごとの違い`}
          </caption>
          <thead>
            <tr className="border-t bg-muted/50">
              <th
                scope="col"
                className="sticky left-0 bg-muted p-2 text-left font-medium"
              >
                <span className="sr-only">{tl`項目`}</span>
              </th>
              {specs.map((spec) => (
                <th
                  key={spec.plan}
                  scope="col"
                  className="p-2 text-center font-semibold"
                >
                  {isDefaultLocale ? spec.name : spec.enName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {planRows.map((row) => (
              <tr key={row.label} className="border-t">
                <th
                  scope="row"
                  className="sticky left-0 max-w-36 bg-card p-2 text-left font-normal text-muted-foreground sm:max-w-none"
                >
                  {row.label}
                </th>
                {PLAN_KEYS.map((plan) => (
                  <td key={plan} className="p-2 text-center tabular-nums">
                    {row.value(plan)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-[1.4fr_1fr]">
        <div className="rounded-2xl border bg-card">
          <h3 className="p-3 font-semibold">{tl`コインの期限と使われる順`}</h3>
          <dl className="divide-y border-t text-sm">
            {coinRows.map((row) => (
              <div
                key={row.label}
                className="grid gap-1 p-3 sm:grid-cols-[11rem_1fr]"
              >
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="rounded-2xl border bg-card">
          <h3 className="p-3 font-semibold">{tl`生成 1 枚あたりのコイン`}</h3>
          <dl className="divide-y border-t text-sm">
            {costRows.map((row) => (
              <div
                key={row.label}
                className="flex items-center justify-between gap-2 p-3"
              >
                <dt className="text-muted-foreground">{row.label}</dt>
                <dd className="font-semibold tabular-nums">
                  {toNumber(row.value)}
                </dd>
              </div>
            ))}
          </dl>
          <p className="border-t p-3 text-muted-foreground text-xs leading-5">
            {tl`失敗した分のコインは使われません。Gemini の週の枠は毎週月曜 0 時（日本時間）に戻り、超えた分はプレミアムコインで作れます。`}{" "}
            <Link to="/plus" className="underline">
              {tl`プランを比べる`}
            </Link>
          </p>
        </div>
      </div>
    </section>
  )
}
