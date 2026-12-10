import { useLingui } from "@lingui/react/macro"
import { BrushIcon, CheckIcon, HeartIcon, ImageUpIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { useLocalPrice } from "~/hooks/use-approx-price-text"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { planCtaClassName } from "~/routes/($lang)._main.plus._index/components/pass-plan-description"
import { toDailyGachaPulls } from "~/routes/($lang)._main.plus._index/components/plus-coin-uses"
import {
  getPlanSpec,
  type PlanKey,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"
import { trackGrowthEvent } from "~/utils/track-growth-event"

type PersonaId = "create" | "post" | "fan"

/**
 * 「どんな使い方をする人か」を選ぶと、その人にうれしい特典とおすすめのプランを出す
 * （生成しない人にもプランの良さが伝わるように）
 */
export function PlusPersonaBenefits() {
  const { t: tl, i18n } = useLingui()
  // 現地通貨だけで見せる国では円を出さない
  const lp = useLocalPrice()
  const [persona, setPersona] = useState<PersonaId>("create")
  const free = getPlanSpec("FREE")
  const lite = getPlanSpec("LITE")
  const standard = getPlanSpec("STANDARD")
  const premium = getPlanSpec("PREMIUM")

  const liteImagesPerRequest = lite.imagesPerRequest
  const premiumDailyImages = premium.dailyImages
  const standardLoraModels = standard.loraModels
  const premiumModelSlots = premium.modelSlots
  const liteVideoSeconds = lite.video.maxDurationSeconds
  const liteVideoDailySeconds = lite.video.dailyTotalDurationSeconds
  const freeVideoSeconds = free.video.maxDurationSeconds
  const liteDailyCoins = toMoneyNumberText(lite.dailyFreeCoins)
  const premiumDailyCoins = toMoneyNumberText(premium.dailyFreeCoins)
  const dailyGachaPulls = toDailyGachaPulls(lite.dailyFreeCoins)
  const liteAvatarFrames = lite.avatarFrames
  const premiumAvatarFrames = premium.avatarFrames
  const liteVideoFree = lite.videoGeneration.freePerMonth
  const premiumVideoFree = premium.videoGeneration.freePerMonth
  const liteLoraTraining = lite.loraTrainingFreePerMonth
  const standardLoraTraining = standard.loraTrainingFreePerMonth

  const personas: Array<{
    id: PersonaId
    icon: typeof BrushIcon
    label: string
    recommended: PlanKey
    headline: string
    points: string[]
  }> = [
    {
      id: "create",
      icon: BrushIcon,
      label: tl`AIで生成する`,
      recommended: "STANDARD",
      headline: tl`待ち時間が減って、作れる枚数が増える`,
      points: [
        tl`1回のクリックで${liteImagesPerRequest}枚（無料は1枚）、1日最大${premiumDailyImages}枚`,
        tl`スタンダード以上は混んでいても最優先で生成・高速モード・予約生成`,
        tl`画像から生成・AI画像修正・Gemini Nano Banana`,
        tl`動画生成は毎月${liteVideoFree}〜${premiumVideoFree}本、LoRA の学習は毎月${liteLoraTraining}〜${standardLoraTraining}回まで無料`,
        tl`LoRA を最大${standardLoraModels}個、モデル登録は毎月最大${premiumModelSlots}GB`,
      ],
    },
    {
      id: "post",
      icon: ImageUpIcon,
      label: tl({ message: `作品を投稿する`, context: "I post my work" }),
      recommended: "STANDARD",
      headline: tl`作品をもっと多くの人に見てもらえる`,
      points: [
        tl`スタンダード以上は毎週1作品、トップの「おすすめ作品」の先頭に PR の印付きで7日間`,
        tl`名前の横に認証マーク`,
        tl`動画は1本${liteVideoSeconds}秒・1日${liteVideoDailySeconds}秒まで投稿できる（無料は${freeVideoSeconds}秒）`,
        tl`生成した画像をそのまま投稿。保存期間も最大2年に`,
      ],
    },
    {
      id: "fan",
      icon: HeartIcon,
      label: tl`見る・推す`,
      recommended: "LITE",
      headline: tl`広告なしで見て、毎日のコインで推せる`,
      points: [
        tl`サイトの広告がすべて消える`,
        tl`毎日${liteDailyCoins}〜${premiumDailyCoins}フリーコイン。推しやリクエストに使える`,
        tl`毎日のフリーコインで限定枠ガチャを1日${dailyGachaPulls}回引ける`,
        tl`プラン限定のアイコン枠（ライト${liteAvatarFrames}種〜プレミアム${premiumAvatarFrames}種）と認証マーク`,
      ],
    },
  ]

  const current = personas.find((item) => item.id === persona) ?? personas[0]
  const plan = getPlanSpec(current.recommended)
  // 1 か月を 30 日として 1 日あたりの目安
  const perDay = Math.round(plan.price / 30)
  const perDayPrice = lp.price(plan.price / 30)
  const planName = i18n.locale === DEFAULT_LOCALE ? plan.name : plan.enName

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-bold text-xl md:text-2xl">
          {tl`あなたの使い方に合うプランは？`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {tl`生成しない人にも、うれしい特典があります。`}
        </p>
      </div>
      <div
        role="tablist"
        aria-label={tl`使い方`}
        className="grid grid-cols-3 gap-1 rounded-2xl border bg-muted/40 p-1"
      >
        {personas.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === persona}
            onClick={() => {
              setPersona(item.id)
              trackGrowthEvent("plus_persona", item.id)
            }}
            className={cn(
              "flex flex-col items-center gap-1 rounded-xl px-2 py-2.5 font-bold text-xs transition-colors sm:flex-row sm:justify-center sm:text-sm",
              item.id === persona
                ? "bg-background text-violet-700 shadow-sm dark:text-violet-300"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <item.icon className="size-4" />
            {item.label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        className="grid gap-5 rounded-3xl border bg-gradient-to-br from-violet-500/10 via-transparent to-sky-500/10 p-5 md:grid-cols-[1fr_240px] md:items-center md:p-7"
      >
        <div className="space-y-3">
          <p className="font-extrabold text-lg md:text-xl">
            {current.headline}
          </p>
          <ul className="space-y-2">
            {current.points.map((point) => (
              <li key={point} className="flex items-start gap-2 text-sm">
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-violet-500" />
                <span>{point}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-2xl border bg-background/80 p-4 text-center backdrop-blur">
          <p className="text-muted-foreground text-xs">
            {tl({ message: `おすすめ`, context: "Our pick" })}
          </p>
          <p className="font-extrabold text-xl">{planName}</p>
          <p className="mt-1 font-bold text-2xl tabular-nums">
            {lp.price(plan.price)}
            <span className="font-normal text-muted-foreground text-xs">
              {tl`/月`}
            </span>
          </p>
          <p className="text-muted-foreground text-xs">
            {lp.isLocalOnly
              ? tl`1日あたり約${perDayPrice}`
              : tl`1日あたり約${perDay}円`}
          </p>
          <Button
            asChild
            size="lg"
            className={cn(planCtaClassName, "mt-3 w-full")}
          >
            <a
              href="#plans"
              onClick={() =>
                trackGrowthEvent("plus_persona_cta", current.recommended)
              }
            >
              {tl`${planName}を見る`}
            </a>
          </Button>
        </div>
      </div>
    </section>
  )
}
