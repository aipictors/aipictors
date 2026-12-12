import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  BrushIcon,
  CoinsIcon,
  FrameIcon,
  GiftIcon,
  HandHeartIcon,
  type LucideIcon,
  MegaphoneIcon,
  ShoppingBagIcon,
  SparklesIcon,
  WalletIcon,
} from "lucide-react"
import {
  GACHA_FREE_DAILY_LIMIT,
  GACHA_PRICES,
} from "~/components/gacha/gacha-rules"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { HelpFourKoma } from "~/routes/($lang)._main.help._index/components/help-four-koma"
import type { HelpMangaPanel } from "~/routes/($lang)._main.help._index/components/help-sections"
import {
  GENERATION_COIN_COST,
  getPlanSpec,
  PLAN_KEYS,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toMoneyNumberText } from "~/utils/to-money-number-text"
import { trackGrowthEvent } from "~/utils/track-growth-event"

/** その日のフリーコインでガチャを何回引けるか（1 日の上限あり） */
export const toDailyGachaPulls = (coins: number) =>
  Math.min(GACHA_FREE_DAILY_LIMIT, Math.floor(coins / GACHA_PRICES.free))

const PANELS: [HelpMangaPanel, HelpMangaPanel, HelpMangaPanel, HelpMangaPanel] =
  [
    {
      image: "coinuse-1",
      caption: msg`毎日届くコイン。生成しない日はどうする？`,
      bubbles: [
        {
          text: msg`生成しないと使い道ない…？`,
          at: "tr",
        },
      ],
    },
    {
      image: "coinuse-2",
      caption: msg`好きなクリエイターを「推し」て応援。購入コインならクリエイターの報酬に`,
      bubbles: [
        {
          text: msg({ message: `推しにエール！`, context: "Go, fave!" }),
          at: "tr",
        },
      ],
    },
    {
      image: "coinuse-3",
      caption: msg`アイコン枠を買ったり、限定枠ガチャを引いたり`,
      captionAt: "bottom",
      bubbles: [{ text: msg`URきて〜！`, at: "tl" }],
    },
    {
      image: "coinuse-4",
      caption: msg`作品の宣伝枠や、クリエイターへのリクエストにも`,
      bubbles: [
        {
          text: msg`使い道いっぱい！`,
          at: "tr",
        },
      ],
    },
  ]

type CoinUse = {
  id: string
  icon: LucideIcon
  /** アイコンの色 */
  tone: string
  title: string
  body: string
  /** 使えるコイン */
  coins: "both" | "premium"
  to: string
  link: string
}

/**
 * プランのページの「コインの使い道」。4 コマと、使い道すべての一覧、プランごとの 1 日の目安
 */
export function PlusCoinUses() {
  const { t: tl } = useLingui()

  const standardCost = GENERATION_COIN_COST.standard
  const gachaPrice = GACHA_PRICES.free
  const gachaDailyLimit = GACHA_FREE_DAILY_LIMIT
  const uses: CoinUse[] = [
    {
      id: "generation",
      icon: BrushIcon,
      tone: "text-violet-500 bg-violet-500/10",
      title: tl({ message: `画像生成`, context: "Generate images" }),
      body: tl`通常生成は1枚${standardCost}コイン。高解像度・画像から生成・Gemini にも使えます。`,
      coins: "both",
      to: "/generation",
      link: tl`生成する`,
    },
    {
      id: "support",
      icon: HandHeartIcon,
      tone: "text-pink-500 bg-pink-500/10",
      title: tl`推し（応援）`,
      body: tl`プロフィールの「推す」や作品ページの「作者を推す」から、クリエイターをコインで応援。フリーコインもプレミアムコインも使え、推しランキングにも載ります（推しはユーザーへの推しだけで、作品への推しは終了しました）。`,
      coins: "both",
      to: "/coin-rankings?kind=received",
      link: tl`推しランキングを見る`,
    },
    {
      id: "gacha",
      icon: SparklesIcon,
      tone: "text-amber-500 bg-amber-500/10",
      title: tl({ message: `スペシャル枠ガチャ`, context: "Frame gacha" }),
      body: tl`ガチャでしか出ない限定アイコン枠。フリーコインなら${gachaPrice}コインで1日${gachaDailyLimit}回まで（プレミアムコインなら何回でも）。`,
      coins: "both",
      to: "/gacha",
      link: tl`ガチャを引く`,
    },
    {
      id: "frames",
      icon: FrameIcon,
      tone: "text-sky-500 bg-sky-500/10",
      title: tl`アイコン枠を買う`,
      body: tl`プロフィールやコメントのアイコンを飾る枠をコインで。スペシャル枠はプレミアムコイン限定です。`,
      coins: "both",
      to: "/settings/profile",
      link: tl({ message: `枠を選ぶ`, context: "Pick a frame" }),
    },
    {
      id: "promotion",
      icon: MegaphoneIcon,
      tone: "text-orange-500 bg-orange-500/10",
      title: tl`作品の宣伝枠`,
      body: tl`プレミアムコイン500枚で、作品を7日間トップの「おすすめ作品」の先頭に PR の印付きで。スタンダード以上なら週1作品が無料です。`,
      coins: "premium",
      to: "/promotion",
      link: tl`宣伝枠について`,
    },
    {
      id: "requests",
      icon: GiftIcon,
      tone: "text-emerald-500 bg-emerald-500/10",
      title: tl`リクエスト（依頼）`,
      body: tl`クリエイターのプランからコインで作品を依頼。フリーかプレミアムのどちらか一方で払います（「プレミアムコインのみ」のプランもあります）。お断り・期限切れなら全額戻ります。`,
      coins: "both",
      to: "/requests",
      link: tl`リクエストを見る`,
    },
    {
      id: "market",
      icon: ShoppingBagIcon,
      tone: "text-indigo-500 bg-indigo-500/10",
      title: tl`マーケットで買う・売る`,
      body: tl`クリエイターの画像集・マンガ・壁紙などをプレミアムコインで購入できます。自分の作品を出品すれば、売上は換金できます（全年齢はクリエイター報酬、R-18 は銀行振込）。`,
      coins: "premium",
      to: "/market",
      link: tl`マーケットを見る`,
    },
    {
      id: "rewards",
      icon: WalletIcon,
      tone: "text-teal-600 bg-teal-500/10",
      title: tl`受け取って報酬に`,
      body: tl`あなたへの推しが購入したプレミアムコインで届くと、1,000コインにつき500円の報酬として振り込まれます（クリエイター報酬に参加した方。R18・R18G の作品を公開している方は対象外）。`,
      coins: "premium",
      to: "/settings/creator-rewards",
      link: tl`クリエイター報酬`,
    },
  ]

  return (
    <section id="coin-uses" className="scroll-mt-24 space-y-5">
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 font-bold text-amber-600 text-sm dark:text-amber-400">
          <CoinsIcon className="size-4" />
          {tl`生成しない人にも`}
        </p>
        <h2 className="font-bold text-xl md:text-2xl">
          {tl`コインの使い道は、生成だけじゃない`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {tl`プランで毎日届くフリーコインは、推し・ガチャ・アイコン枠・リクエストにも使えます。その日のうちに使い切るのがおトクです。プレミアムコインはマーケットの作品の購入にも。`}
        </p>
      </div>

      <HelpFourKoma
        title={msg({
          message: `コインの使い道`,
          context: "What can coins do?",
        })}
        panels={PANELS}
      />

      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {uses.map((use) => (
          <li
            key={use.id}
            className={cn(
              "flex flex-col gap-2 rounded-2xl border bg-card p-4",
              // 終わりの 2 つ（マーケット・受け取る側の使い道）は横いっぱいにして、一覧の終わりをそろえる
              use.id === "market" &&
                "bg-gradient-to-r from-indigo-500/10 to-transparent sm:col-span-2 lg:col-span-3",
              use.id === "rewards" &&
                "bg-gradient-to-r from-teal-500/10 to-transparent sm:col-span-2 lg:col-span-3",
            )}
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  "flex size-9 shrink-0 items-center justify-center rounded-xl",
                  use.tone,
                )}
              >
                <use.icon className="size-5" />
              </span>
              <p className="font-bold">{use.title}</p>
              <span
                className={cn(
                  "ml-auto shrink-0 rounded-full px-2 py-0.5 font-bold text-[10px]",
                  use.coins === "both"
                    ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                    : "bg-fuchsia-500/15 text-fuchsia-700 dark:text-fuchsia-300",
                )}
              >
                {use.coins === "both"
                  ? tl`フリーコインOK`
                  : tl`プレミアムコイン`}
              </span>
            </div>
            <p className="flex-1 text-muted-foreground text-sm leading-relaxed">
              {use.body}
            </p>
            <Link
              to={use.to}
              onClick={() => trackGrowthEvent("plus_coin_use_click", use.id)}
              className="font-bold text-sm text-violet-600 underline-offset-4 hover:underline dark:text-violet-400"
            >
              {use.link}
              {" →"}
            </Link>
          </li>
        ))}
      </ul>

      <PlusDailyCoinTable />
    </section>
  )
}

/**
 * プランごとに、毎日のフリーコインでできることの目安
 */
function PlusDailyCoinTable() {
  const { t: tl, i18n } = useLingui()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE

  return (
    <div className="overflow-hidden rounded-2xl border">
      <p className="border-b bg-muted/50 px-4 py-2 font-bold text-sm">
        {tl`毎日のフリーコインで、1日にできることの目安`}
      </p>
      <div>
        <table className="w-full text-center text-xs sm:text-sm">
          <thead>
            <tr className="border-b text-muted-foreground text-xs">
              <th className="px-2 py-2 sm:px-3 text-left font-medium">
                {tl`プラン`}
              </th>
              <th className="px-2 py-2 sm:px-3 font-medium">
                {tl`毎日のコイン`}
              </th>
              <th className="px-2 py-2 sm:px-3 font-medium">
                {tl`全部生成なら`}
              </th>
              <th className="px-2 py-2 sm:px-3 font-medium">
                {tl`全部ガチャなら`}
              </th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {PLAN_KEYS.map((plan) => {
              const spec = getPlanSpec(plan)
              const isFree = plan === "FREE"
              return (
                <tr
                  key={plan}
                  className={cn(plan === "STANDARD" && "bg-violet-500/5")}
                >
                  <td className="px-2 py-2.5 sm:px-3 text-left font-bold">
                    {isDefaultLocale ? spec.name : spec.enName}
                  </td>
                  <td
                    className={cn(
                      "px-2 py-2.5 sm:px-3 tabular-nums",
                      !isFree && "font-bold",
                    )}
                  >
                    {toMoneyNumberText(spec.dailyFreeCoins)}
                  </td>
                  <td className="px-2 py-2.5 sm:px-3 tabular-nums">
                    {tl({
                      message: `${spec.dailyImages}枚`,
                      context: "{0} images",
                    })}
                  </td>
                  <td className="px-2 py-2.5 sm:px-3 tabular-nums">
                    {tl`${toDailyGachaPulls(spec.dailyFreeCoins)}回`}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t px-4 py-2 text-muted-foreground text-xs leading-relaxed">
        {tl`生成・推し・ガチャなどに好きに分けて使えます。毎日のフリーコインはその日の24時（日本時間）に失効します。`}
      </p>
    </div>
  )
}
