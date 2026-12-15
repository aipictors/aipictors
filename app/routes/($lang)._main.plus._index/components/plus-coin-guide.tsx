import { useLingui } from "@lingui/react/macro"
import { CoinsIcon } from "lucide-react"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import {
  GENERATION_COIN_COST,
  getPlanSpec,
  PLAN_KEYS,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { toMoneyNumberText } from "~/utils/to-money-number-text"

/**
 * コインの仕組み
 */
export function PlusCoinGuide() {
  const { t: tl, i18n } = useLingui()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const free = getPlanSpec("FREE")
  const standard = getPlanSpec("STANDARD")
  // 1 回 4 枚は 2 枚目以降が 2 割引（10 + 8 × 3 = 34 コイン）
  const fourImagesCoinCost = calcBatchGenerationCoinCost({
    perImageCoinCost: GENERATION_COIN_COST.standard,
    imagesPerRequest: 4,
  })
  // ステップ数が 30 を超えた分は時間に合わせて増える（通常生成の 40・50 段の例）
  const stepsCoinCost40 = calcGenerationModelCoinCost({
    modelKey: "",
    modelType: null,
    generationType: "TEXT_TO_IMAGE",
    upscaleSize: null,
    steps: 40,
  })
  const stepsCoinCost50 = calcGenerationModelCoinCost({
    modelKey: "",
    modelType: null,
    generationType: "TEXT_TO_IMAGE",
    upscaleSize: null,
    steps: 50,
  })
  const standardRounds = Math.floor(
    standard.dailyFreeCoins / fourImagesCoinCost,
  )

  const costs = [
    {
      label: tl`通常生成`,
      cost: GENERATION_COIN_COST.standard,
      note: tl`プランは1回4枚＝${fourImagesCoinCost}コイン（2枚目からは2割引）、無料は${free.imagesPerRequest}枚＝${GENERATION_COIN_COST.standard * free.imagesPerRequest}コイン`,
    },
    {
      label: tl({ message: "高解像度", context: "High resolution" }),
      cost: GENERATION_COIN_COST.highResolution,
      note: tl`1回1枚`,
    },
    {
      label: tl`画像から生成`,
      cost: GENERATION_COIN_COST.imageToImage,
      note: tl`1回1枚・ライト以上`,
    },
    {
      label: "Gemini Nano Banana",
      cost: GENERATION_COIN_COST.nanoBanana,
      note: tl`ライト以上・フリーコインで作れる枚数に週の枠あり`,
    },
    {
      label: "Nano Banana 2",
      cost: GENERATION_COIN_COST.nanoBanana2,
      note: tl`スタンダード以上・フリーコインで作れる枚数に週の枠あり`,
    },
  ]

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-bold text-xl md:text-2xl">{tl`コインの仕組み`}</h2>
        <p className="text-muted-foreground text-sm">
          {tl`毎日0時（日本時間）にフリーコインが届き、生成するとその分だけ使われます。使い切れなかったフリーコインはその日のうちに失効します。`}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {PLAN_KEYS.map((plan) => {
          const spec = getPlanSpec(plan)
          return (
            <div
              key={plan}
              className="rounded-2xl border bg-card p-3 text-center"
            >
              <p className="font-bold text-sm">
                {isDefaultLocale ? spec.name : spec.enName}
              </p>
              <p className="mt-1 flex items-center justify-center gap-1 font-extrabold text-xl">
                <CoinsIcon className="size-4 text-amber-500" />
                {toMoneyNumberText(spec.dailyFreeCoins)}
              </p>
              <p className="text-muted-foreground text-xs">
                {tl`毎日・通常生成${spec.dailyImages}枚分`}
              </p>
            </div>
          )
        })}
      </div>
      <div className="overflow-hidden rounded-2xl border">
        <p className="border-b bg-muted/50 px-4 py-2 font-bold text-sm">
          {tl`1枚あたりのコイン`}
        </p>
        <ul className="divide-y">
          {costs.map((item) => (
            <li
              key={item.label}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm"
            >
              <div className="min-w-0">
                <p className="font-medium">{item.label}</p>
                <p className="text-muted-foreground text-xs">{item.note}</p>
              </div>
              <p className="shrink-0 font-bold tabular-nums">
                {tl`${item.cost}コイン`}
              </p>
            </li>
          ))}
        </ul>
      </div>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {tl`ステップ数（Steps）は50まで選べます。30まではこの表のとおりで、31以上は生成にかかる時間に合わせて1枚のコインが「ステップ数÷30」倍（切り上げ）になります（例：通常生成は40で${stepsCoinCost40}コイン、50で${stepsCoinCost50}コイン）。Z-Image Turbo など段数が決まっているモデルは変わりません。`}
      </p>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {tl`Gemini は1枚の費用が高いため、毎日のフリーコインで作れるのは週にライト5枚・スタンダード20枚・プレミアム40枚まで（Nano Banana 2 はその半分。毎週月曜0時に戻ります）。超えた分はプレミアムコインで作れます。ほかのモデルに枠はありません。`}
      </p>
      <p className="text-muted-foreground text-xs leading-relaxed">
        {tl`例：スタンダードなら毎日${standard.dailyFreeCoins}コインで、通常生成を1回4枚×${standardRounds}回（${standardRounds * 4}枚）できます。生成ではフリーコインが先に使われ、足りない分は購入したプレミアムコインから使われます。`}
      </p>
    </section>
  )
}
