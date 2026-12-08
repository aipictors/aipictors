import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  getPlanSpec,
  LORA_TRAINING_PAID_PLAN_COINS,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"

type Highlight = {
  /** public/images/plus-benefits/ の下のファイル名（拡張子なし。ぴくたーちゃんの文字なしイラスト） */
  image: string
  /** ひと目で分かる大きな字（数字など） */
  big: string
  title: string
  description: string
  /** どのプランから使えるか */
  from: "LITE" | "STANDARD"
  href?: string
}

/**
 * プランの特典をイラストつきのカードで並べる（チェックリストの文字だけだと、何が増えるのかがぱっと見で分からないため）
 * 数値は plan-specs から取る。イラストは ~/Documents/aipictors-plus-benefit-art の gen.py（Gemini、文字なし）で描いたもの
 */
export function PlusBenefitHighlights() {
  const { t } = useLingui()
  const lite = getPlanSpec("LITE")
  const standard = getPlanSpec("STANDARD")
  const premium = getPlanSpec("PREMIUM")

  const imagesPerRequest = lite.imagesPerRequest
  const premiumDailyImages = premium.dailyImages
  const liteVideoFree = lite.videoGeneration.freePerMonth
  const premiumVideoFree = premium.videoGeneration.freePerMonth
  const liteLoraTraining = lite.loraTrainingFreePerMonth
  const standardLoraTraining = standard.loraTrainingFreePerMonth
  const loraTrainingCoins = LORA_TRAINING_PAID_PLAN_COINS
  const premiumConcurrent = premium.concurrentTasks
  const liteFrames = lite.avatarFrames
  const premiumFrames = premium.avatarFrames

  const highlights: Highlight[] = [
    {
      image: "images",
      big: t`${imagesPerRequest}枚`,
      title: t`1回のクリックで${imagesPerRequest}枚`,
      description: t`無料は1枚ずつ。毎日のフリーコインで1日最大${premiumDailyImages}枚まで作れます`,
      from: "LITE",
      href: "/generation",
    },
    {
      image: "noads",
      big: t({ message: `広告0`, context: "Benefit badge: zero ads" }),
      title: t({ message: `広告の非表示`, context: "No ads" }),
      description: t`サイトの広告がすべて消えて、作品をじっくり見られます`,
      from: "LITE",
    },
    {
      image: "edit",
      big: t({ message: `AI修正`, context: "Benefit badge: AI retouching" }),
      title: t`画像から生成・AI画像修正`,
      description: t`手持ちの画像をもとに生成したり、気になるところだけAIで描き直したりできます`,
      from: "LITE",
      href: "/generation",
    },
    {
      image: "video",
      big: t`毎月${liteVideoFree}〜${premiumVideoFree}本`,
      title: t`動画生成が無料で`,
      description: t`画像や文章から音つきの短い動画を作れます。無料枠のあとはプレミアムコインで`,
      from: "LITE",
      href: "/video-generation",
    },
    {
      image: "lora",
      big: t`毎月${liteLoraTraining}〜${standardLoraTraining}回`,
      title: t`LoRA の学習が無料で`,
      description: t`好きなキャラや絵柄を覚えたモデルを作れます。無料枠のあとは1回${loraTrainingCoins}コイン（1割引き）`,
      from: "LITE",
      href: "/models/train",
    },
    {
      image: "priority",
      big: t({
        message: `最優先`,
        context: "Benefit badge: top queue priority",
      }),
      title: t`混んでいても先に生成`,
      description: t`同時に最大${premiumConcurrent}件まで生成、高速生成モード・予約生成も使えます`,
      from: "STANDARD",
    },
    {
      image: "promotion",
      big: t`毎週1作品`,
      title: t`トップで作品を宣伝`,
      description: t`ホームの「おすすめ作品」の先頭に、PR の印付きで7日間出せます`,
      from: "STANDARD",
      href: "/promotion",
    },
    {
      image: "frames",
      big: t`${liteFrames}〜${premiumFrames}種`,
      title: t`限定アイコン枠・動くアイコン`,
      description: t`プラン限定の枠と認証マーク。GIF やアニメーション WebP のアイコン・ヘッダーも使えます`,
      from: "LITE",
    },
  ]

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-bold text-xl md:text-2xl">
          {t`Aipictors+ でできること`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {t`ライトから使える特典と、スタンダード以上の特典をひと目で。`}
        </p>
      </div>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {highlights.map((item, index) => {
          const card = (
            <>
              <div className="relative aspect-square overflow-hidden bg-muted">
                <img
                  src={`/images/plus-benefits/${item.image}.webp`}
                  alt=""
                  width={480}
                  height={480}
                  // 最初に見える段（スマホ 2 列・PC 4 列）は一番大きい絵（LCP）になるので遅延させない
                  loading={index < 4 ? "eager" : "lazy"}
                  fetchPriority={index < 2 ? "high" : undefined}
                  decoding="async"
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
                <span
                  className={cn(
                    "absolute top-2 left-2 rounded-full px-2 py-0.5 font-bold text-[10px] text-white shadow md:text-xs",
                    item.from === "LITE"
                      ? "bg-sky-500"
                      : "bg-gradient-to-r from-violet-500 to-fuchsia-500",
                  )}
                >
                  {item.from === "LITE" ? t`ライトから` : t`スタンダードから`}
                </span>
                <span className="absolute right-2 bottom-2 rounded-xl bg-white/90 px-2.5 py-1 font-black text-base text-violet-700 shadow-md md:text-xl dark:bg-black/70 dark:text-violet-300">
                  {item.big}
                </span>
              </div>
              <div className="space-y-1 p-3">
                <p className="font-bold text-sm leading-snug md:text-base">
                  {item.title}
                </p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {item.description}
                </p>
              </div>
            </>
          )
          return (
            <li
              key={item.image}
              className="group overflow-hidden rounded-2xl border bg-card"
            >
              {item.href ? (
                <Link to={item.href} className="block h-full">
                  {card}
                </Link>
              ) : (
                card
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
