import { useLingui } from "@lingui/react/macro"
import { CheckIcon, ChevronDownIcon, MinusIcon } from "lucide-react"
import { useState } from "react"
import {
  useApproxPriceText,
  useLocalPrice,
} from "~/hooks/use-approx-price-text"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import {
  getPlanSpec,
  PLAN_KEYS,
  type PlanKey,
  type PlanSpec,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"

type Row = {
  label: string
  /** 説明のページ（あれば項目名をリンクにする） */
  href?: string
  value(spec: PlanSpec): string | boolean
}

/**
 * スマホで最初に見せる行数（月額・枚数・コインなど、選ぶときにまず見る項目）
 */
const MOBILE_ROWS = 10

/**
 * 無料とプランの比較表
 */
export function PlusComparisonTable() {
  const { t: tl, i18n } = useLingui()
  const toApproxText = useApproxPriceText()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const specs = PLAN_KEYS.map((plan) => getPlanSpec(plan))
  // スマホでは 4 プランを横に並べると読めないので、無料と選んだプランの 2 つを並べる
  const [mobilePlan, setMobilePlan] = useState<PlanKey>("STANDARD")
  const [isAllRowsOpen, setIsAllRowsOpen] = useState(false)
  const isHiddenOnMobile = (plan: PlanKey) =>
    plan !== "FREE" && plan !== mobilePlan

  const rows: Row[] = [
    {
      label: lp.isLocalOnly
        ? tl({ message: "月額", context: "Monthly price" })
        : tl({ message: `月額（税込）`, context: "Monthly price" }),
      value: (spec) => {
        if (lp.isLocalOnly) return lp.price(spec.price)
        const price = toMoneyNumberText(spec.price)
        if (spec.price <= 0) return `¥${price}`
        const usd = isDefaultLocale ? "" : toApproxText(spec.price, i18n.locale)
        return tl`¥${price}${usd}`
      },
    },
    {
      label: tl`年払い（1か月あたり）`,
      value: (spec) => {
        if (spec.yearlyPrice <= 0) return "—"
        if (lp.isLocalOnly) {
          const perMonth = lp.price(Math.round(spec.yearlyPrice / 12))
          const yearTotal = lp.price(spec.yearlyPrice)
          return tl`${perMonth}（年${yearTotal}）`
        }
        return tl`¥${toMoneyNumberText(Math.round(spec.yearlyPrice / 12))}（年¥${toMoneyNumberText(spec.yearlyPrice)}）`
      },
    },
    {
      label: tl`生成画像の保存期間`,
      value: (spec) =>
        ({
          FREE: tl`3か月`,
          LITE: tl`6か月`,
          STANDARD: tl`1年`,
          PREMIUM: tl`2年`,
        })[spec.plan],
    },
    {
      label: tl`生成の順番`,
      value: (spec) =>
        ({
          normal: tl({ message: `通常`, context: "Standard queue" }),
          ahead: tl`無料より先`,
          first: tl`最優先`,
        })[spec.queueOrder],
    },
    {
      label: tl`1回の生成枚数`,
      value: (spec) => tl`${spec.imagesPerRequest}枚`,
    },
    {
      label: tl`毎日のフリーコイン`,
      value: (spec) => toMoneyNumberText(spec.dailyFreeCoins),
    },
    {
      label: tl`1日の生成（通常生成）`,
      value: (spec) => tl`${spec.dailyImages}枚`,
    },
    {
      label: tl({
        message: `同時に生成できる数`,
        context: "Generations running at once",
      }),
      value: (spec) => tl`${spec.concurrentTasks}件`,
    },
    {
      label: tl`高解像度（1回1枚）`,
      value: () => true,
    },
    {
      label: tl`画像から生成（1回1枚）`,
      value: (spec) =>
        !spec.imageToImage
          ? false
          : spec.imageEditDailyLimit === null
            ? tl`回数制限なし`
            : tl`1日${spec.imageEditDailyLimit}回まで`,
    },
    {
      label: tl`AI画像修正`,
      value: (spec) => spec.aiImageModification,
    },
    {
      label: "Gemini Nano Banana",
      value: (spec) => spec.nanoBanana,
    },
    {
      label: "Nano Banana 2",
      value: (spec) => spec.nanoBanana2,
    },
    {
      label: tl`Gemini をフリーコインで作れる枚数（週）`,
      value: (spec) =>
        spec.geminiWeeklyImages > 0
          ? tl`${spec.geminiWeeklyImages}枚`
          : tl`現在は未対応`,
    },
    {
      label: tl`高速生成モード`,
      value: (spec) => spec.fastMode,
    },
    {
      label: tl`予約生成`,
      value: (spec) => spec.reservation,
    },
    {
      label: tl`動画生成（毎月の無料枠）`,
      href: "/video-generation",
      value: (spec) =>
        spec.videoGeneration.freePerMonth > 0
          ? tl`${spec.videoGeneration.freePerMonth}本`
          : tl`コインで`,
    },
    {
      label: tl`LoRA の学習（毎月の無料枠）`,
      href: "/models/train",
      value: (spec) =>
        spec.loraTraining ? tl`${spec.loraTrainingFreePerMonth}回` : false,
    },
    {
      label: tl`LoRAモデル`,
      value: (spec) => tl`${spec.loraModels}個`,
    },
    {
      label: tl`保護できる生成画像`,
      value: (spec) =>
        spec.favoriteHistories === 0 ? false : tl`${spec.favoriteHistories}枚`,
    },
    {
      label: tl`モデル登録（みんなのモデル）`,
      value: (spec) => tl`毎月${spec.modelSlots}GBまで`,
    },
    {
      label: tl({ message: `広告の非表示`, context: "No ads" }),
      value: (spec) => spec.noAdvertisement,
    },
    {
      label: tl`宣伝作品（広告枠）`,
      href: "/promotion",
      value: (spec) =>
        spec.plan === "STANDARD" || spec.plan === "PREMIUM"
          ? tl`週1作品・ホームに7日間`
          : false,
    },
    {
      label: tl`認証マーク`,
      value: (spec) => spec.badge,
    },
    {
      label: tl`限定アイコン枠`,
      value: (spec) =>
        spec.avatarFrames > 0 ? tl`${spec.avatarFrames}種` : false,
    },
    {
      label: tl`動くアイコン・ヘッダー`,
      value: (spec) => spec.animatedProfileImage,
    },
    {
      label: tl`動画投稿（1本 / 1日合計）`,
      value: (spec) =>
        tl`${spec.video.maxDurationMinutes}分 / ${spec.video.dailyTotalDurationMinutes}分`,
    },
    {
      label: tl`シリーズに入れられる作品`,
      value: (spec) => tl`${spec.albumWorksLimit}件`,
    },
  ]

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-bold text-xl md:text-2xl">{tl`プランの比較`}</h2>
        <p className="text-muted-foreground text-sm">
          {tl`無料でも生成できます。プランに加入すると、生成できる枚数と使える機能が増えます。`}
        </p>
      </div>
      <div
        role="radiogroup"
        aria-label={tl`無料と比べるプラン`}
        className="flex rounded-full border bg-muted/60 p-1 md:hidden"
      >
        {specs
          .filter((spec) => spec.plan !== "FREE")
          .map((spec) => (
            <button
              key={spec.plan}
              type="button"
              role="radio"
              aria-checked={mobilePlan === spec.plan}
              onClick={() => setMobilePlan(spec.plan)}
              className={cn(
                "h-10 flex-1 rounded-full px-2 font-bold text-xs transition-colors motion-reduce:transition-none",
                mobilePlan === spec.plan
                  ? "bg-background text-violet-700 shadow dark:text-violet-300"
                  : "text-muted-foreground",
              )}
            >
              {isDefaultLocale ? spec.name : spec.enName}
            </button>
          ))}
      </div>
      <div className="overflow-x-auto rounded-2xl border">
        <table className="w-full table-fixed border-collapse text-sm md:min-w-[560px] md:table-auto">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="sticky left-0 z-10 w-[44%] bg-muted px-3 py-3 text-left font-medium text-muted-foreground text-xs md:w-auto">
                {tl({ message: `項目`, context: "Feature" })}
              </th>
              {specs.map((spec) => (
                <th
                  key={spec.plan}
                  className={cn(
                    "px-2 py-3 text-center font-bold md:w-[16%]",
                    spec.plan === "STANDARD" &&
                      "md:bg-violet-500/10 md:text-violet-700 md:dark:text-violet-300",
                    spec.plan === mobilePlan &&
                      "max-md:bg-violet-500/10 max-md:text-violet-700 max-md:dark:text-violet-300",
                    isHiddenOnMobile(spec.plan) && "hidden md:table-cell",
                  )}
                >
                  {isDefaultLocale ? spec.name : spec.enName}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, index) => (
              <tr
                key={row.label}
                className={cn(
                  "border-b last:border-b-0",
                  // スマホでは主な項目だけ先に見せる
                  index >= MOBILE_ROWS &&
                    !isAllRowsOpen &&
                    "hidden md:table-row",
                )}
              >
                <th className="sticky left-0 z-10 bg-background px-3 py-2.5 text-left font-normal text-xs md:text-sm">
                  {row.href ? (
                    <Link
                      to={row.href}
                      className="underline decoration-dotted underline-offset-2 hover:text-pink-600"
                    >
                      {row.label}
                    </Link>
                  ) : (
                    row.label
                  )}
                </th>
                {specs.map((spec) => {
                  const value = row.value(spec)
                  return (
                    <td
                      key={spec.plan}
                      className={cn(
                        "px-2 py-2.5 text-center tabular-nums md:whitespace-nowrap",
                        spec.plan === "STANDARD" && "md:bg-violet-500/5",
                        spec.plan === mobilePlan && "max-md:bg-violet-500/5",
                        isHiddenOnMobile(spec.plan) && "hidden md:table-cell",
                      )}
                    >
                      {value === true ? (
                        <CheckIcon
                          className="mx-auto size-4 text-violet-500"
                          aria-label={tl`あり`}
                        />
                      ) : value === false ? (
                        <MinusIcon
                          className="mx-auto size-4 text-muted-foreground/50"
                          aria-label={tl`なし`}
                        />
                      ) : (
                        <span
                          className={cn(
                            spec.plan !== "FREE" && "font-semibold",
                          )}
                        >
                          {value}
                        </span>
                      )}
                    </td>
                  )
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!isAllRowsOpen && (
        <button
          type="button"
          onClick={() => setIsAllRowsOpen(true)}
          className="flex h-11 w-full items-center justify-center gap-1 rounded-xl border text-muted-foreground text-sm hover:text-foreground md:hidden"
        >
          {tl`すべての項目を見る（全${rows.length}項目）`}
          <ChevronDownIcon className="size-4" />
        </button>
      )}
    </section>
  )
}
