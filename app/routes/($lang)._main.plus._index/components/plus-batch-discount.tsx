import { useLingui } from "@lingui/react/macro"
import { TagIcon } from "lucide-react"
import { CoinIcon } from "~/components/coin-icon"
import { cn } from "~/lib/utils"
import { GENERATION_COIN_COST } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { calcBatchGenerationCoinCost } from "~/routes/($lang).generation._index/utils/generation-submit-coin"

/**
 * 1 回の生成（同じ呪文・Seed 違い）で実際に作った 4 枚（生成機の oneObsession、2026-12-08）
 */
const BATCH_IMAGES = [1, 2, 3, 4].map(
  (index) => `https://assets.aipictors.com/plus/batch-discount/${index}.webp`,
)

/** 例に出すモデルの 1 枚のコイン（MOSS Image は 60） */
const MOSS_COIN_COST = 60

/**
 * まとめて生成の割引（2 枚目から 2 割引）を、実際の 4 枚と 1 枚ごとのコインで見せる
 */
export function PlusBatchDiscount() {
  const { t } = useLingui()
  const perImage = GENERATION_COIN_COST.standard
  const extra = calcBatchGenerationCoinCost({
    perImageCoinCost: perImage,
    imagesPerRequest: 2,
  })
  const extraImageCoin = extra - perImage
  const rows = [1, 2, 3, 4].map((count) => ({
    count,
    regular: perImage * count,
    discounted: calcBatchGenerationCoinCost({
      perImageCoinCost: perImage,
      imagesPerRequest: count,
    }),
  }))
  const fourImages = rows[3]
  const mossRegular = MOSS_COIN_COST * 4
  const mossDiscounted = calcBatchGenerationCoinCost({
    perImageCoinCost: MOSS_COIN_COST,
    imagesPerRequest: 4,
  })

  return (
    <section
      aria-labelledby="plus-batch-discount"
      className="overflow-hidden rounded-3xl border bg-gradient-to-br from-pink-500/10 via-background to-violet-500/10 p-5 md:p-8"
    >
      <div className="space-y-2">
        <p className="inline-flex items-center gap-1.5 rounded-full bg-pink-500 px-3 py-1 font-bold text-white text-xs">
          <TagIcon className="size-3.5" />
          {t`まとめて割引`}
        </p>
        <h2
          id="plus-batch-discount"
          className="font-extrabold text-2xl leading-tight md:text-3xl"
        >
          {t`まとめて作ると、2枚目から2割引`}
        </h2>
        <p className="max-w-2xl text-muted-foreground text-sm leading-6">
          {t`1回の生成でモデルを読み込むのは最初の1回だけ。2枚目からは同じ流れで作れて軽いので、その分コインを安くしています。プランなら1回4枚まで、まとめて作るほどお得です。`}
        </p>
      </div>

      <div className="mt-6 grid items-center gap-6 lg:grid-cols-[1fr_auto]">
        {/* 実際に 1 回で作った 4 枚と、1 枚ごとのコイン */}
        <ul className="grid grid-cols-4 gap-2 md:gap-3">
          {BATCH_IMAGES.map((src, index) => {
            const isFirst = index === 0
            return (
              <li
                key={src}
                className="overflow-hidden rounded-2xl border bg-card shadow-sm"
              >
                <div className="relative">
                  <img
                    src={src}
                    alt={t`1回の生成で作った${index + 1}枚目`}
                    width={480}
                    height={702}
                    loading="lazy"
                    decoding="async"
                    className="aspect-[2/3] w-full object-cover"
                  />
                  <span className="absolute top-1.5 left-1.5 rounded-full bg-black/60 px-1.5 py-0.5 font-bold text-[10px] text-white">
                    {t`${index + 1}枚目`}
                  </span>
                  {!isFirst && (
                    <span className="absolute top-1.5 right-1.5 rounded-full bg-pink-500 px-1.5 py-0.5 font-bold text-[10px] text-white">
                      -20%
                    </span>
                  )}
                </div>
                <p
                  className={cn(
                    "flex items-center justify-center gap-1 py-1.5 font-bold text-sm tabular-nums",
                    !isFirst && "text-pink-600 dark:text-pink-400",
                  )}
                >
                  <CoinIcon className="size-3.5" />
                  {isFirst ? perImage : extraImageCoin}
                </p>
              </li>
            )
          })}
        </ul>

        {/* 4 枚の合計 */}
        <div className="flex flex-col items-center gap-1 rounded-2xl bg-card px-6 py-5 text-center shadow-sm ring-1 ring-pink-500/30">
          <p className="text-muted-foreground text-xs">{t`4枚の合計`}</p>
          <p className="flex items-center gap-1 text-muted-foreground tabular-nums">
            <CoinIcon className="size-4" />
            <s>{fourImages.regular}</s>
          </p>
          <p className="flex items-center gap-1 font-extrabold text-4xl text-pink-600 tabular-nums dark:text-pink-400">
            <CoinIcon className="size-7" />
            {fourImages.discounted}
          </p>
          <p className="font-bold text-pink-600 text-xs dark:text-pink-400">
            {t`${fourImages.regular - fourImages.discounted}コインお得`}
          </p>
        </div>
      </div>

      {/* 枚数ごとのコイン */}
      <div className="mt-6 grid items-start gap-3 md:grid-cols-[1fr_1fr]">
        <ul className="grid grid-cols-4 gap-2">
          {rows.map((row) => (
            <li
              key={row.count}
              className="rounded-xl border bg-card px-2 py-2 text-center"
            >
              <p className="font-bold text-sm">{t`${row.count}枚`}</p>
              <p className="flex items-center justify-center gap-1 text-xs tabular-nums">
                <CoinIcon className="size-3" />
                {row.regular !== row.discounted && (
                  <s className="text-muted-foreground">{row.regular}</s>
                )}
                <span
                  className={cn(
                    "font-bold",
                    row.regular !== row.discounted &&
                      "text-pink-600 dark:text-pink-400",
                  )}
                >
                  {row.discounted}
                </span>
              </p>
            </li>
          ))}
        </ul>
        <ul className="space-y-1 text-muted-foreground text-xs leading-5">
          <li>
            {t`通常のモデル（1枚${perImage}コイン）の例です。MOSS Image（1枚${MOSS_COIN_COST}コイン）なら4枚で${mossRegular}→${mossDiscounted}コイン。`}
          </li>
          <li>{t`まとめて作れるのはライト以上のプラン（1回4枚まで）です。無料は1回1枚です。`}</li>
          <li>
            {t`高解像度・画像から生成・Gemini・Flux は1枚ずつなので割引はありません。`}
          </li>
        </ul>
      </div>
    </section>
  )
}
