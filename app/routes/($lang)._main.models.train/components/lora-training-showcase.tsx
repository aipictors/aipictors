import { useLingui } from "@lingui/react/macro"
import { ArrowRightIcon, SparklesIcon } from "lucide-react"

const SHOWCASE_BASE = "https://assets.aipictors.com/lora-training/showcase"

/** 学習に使う画像（運営のテスト用 LoRA「Sorane」のオリジナルキャラ画像）。幅 240 の正方形 */
export const LORA_SHOWCASE_TRAIN_IMAGES = [0, 1, 2, 3, 4, 5].map(
  (i) => `${SHOWCASE_BASE}/train-${i}.webp`,
)

const TRAIN_TILTS = [
  "-rotate-6",
  "rotate-3",
  "-rotate-2",
  "rotate-6",
  "rotate-2",
  "-rotate-3",
]

/** 星の位置（%）と遅れ（秒）。transform / opacity だけを動かす */
const SPARKLES = [
  { left: "8%", top: "20%", delay: "0s", dx: "6px", dy: "-14px" },
  { left: "35%", top: "70%", delay: "0.5s", dx: "-8px", dy: "-12px" },
  { left: "55%", top: "15%", delay: "1s", dx: "10px", dy: "-10px" },
  { left: "75%", top: "60%", delay: "1.5s", dx: "-6px", dy: "-16px" },
  { left: "92%", top: "30%", delay: "0.8s", dx: "4px", dy: "-12px" },
]

/**
 * 「この画像たちから → こんな LoRA ができる」の見せ場。学習画像のカード → 学習中のきらきら → 完成した LoRA のモデルページ風カード。
 * 画像は assets.aipictors.com/lora-training/showcase/（運営のテスト用 LoRA の学習画像と、その LoRA で作った画像）
 */
export function LoraTrainingShowcase() {
  const { t } = useLingui()

  return (
    <section
      aria-label={t`学習の例`}
      className="relative overflow-hidden rounded-2xl border border-fuchsia-300/40 bg-linear-to-br from-fuchsia-500/10 via-violet-500/10 to-sky-500/10 p-4 md:p-6"
    >
      <div className="mb-4 flex items-center gap-2">
        <SparklesIcon className="size-5 text-fuchsia-500" />
        <h2 className="bg-linear-to-r from-fuchsia-500 to-violet-500 bg-clip-text font-bold text-transparent text-lg">
          {t`こんな LoRA ができます`}
        </h2>
      </div>

      <div className="flex flex-col items-stretch gap-4 md:flex-row md:items-center md:gap-3">
        {/* 左: 学習に使う画像 */}
        <div className="flex-1">
          <p className="mb-2 font-semibold text-muted-foreground text-xs">
            {t`この画像から`}
          </p>
          <div className="grid grid-cols-3 gap-2">
            {LORA_SHOWCASE_TRAIN_IMAGES.map((src, i) => (
              <img
                key={src}
                src={src}
                width={240}
                height={240}
                loading="lazy"
                decoding="async"
                alt=""
                className={`aspect-square w-full rounded-lg border-2 border-white object-cover shadow-md dark:border-zinc-800 ${TRAIN_TILTS[i]}`}
              />
            ))}
          </div>
        </div>

        {/* 中央: 学習中のきらきら */}
        <div className="relative flex min-h-16 flex-col items-center justify-center gap-1 md:w-28 md:min-h-40">
          {SPARKLES.map((s) => (
            <span
              key={s.left}
              aria-hidden
              className="aip-magic-star motion-safe:animate-[aip-magic-twinkle_2.4s_ease-in-out_infinite] absolute size-3 motion-reduce:opacity-70"
              style={
                {
                  left: s.left,
                  top: s.top,
                  animationDelay: s.delay,
                  "--dx": s.dx,
                  "--dy": s.dy,
                } as React.CSSProperties
              }
            />
          ))}
          <div className="flex size-10 items-center justify-center rounded-full bg-linear-to-br from-fuchsia-500 to-violet-500 text-white shadow-lg md:size-12">
            <ArrowRightIcon className="size-5 rotate-90 md:rotate-0" />
          </div>
          <span className="font-semibold text-fuchsia-600 text-xs dark:text-fuchsia-300">
            {t`学習中…`}
          </span>
        </div>

        {/* 右: 完成した LoRA のモデルページ風カード */}
        <div className="flex-1">
          <p className="mb-2 font-semibold text-muted-foreground text-xs">
            {t`あなただけの LoRA が完成`}
          </p>
          <div className="aip-magic-frame overflow-hidden rounded-xl bg-card p-3 shadow-lg">
            <div className="flex items-center gap-3">
              <img
                src={`${SHOWCASE_BASE}/model-thumb.webp`}
                width={240}
                height={240}
                loading="lazy"
                decoding="async"
                alt=""
                className="size-14 rounded-lg object-cover"
              />
              <div className="min-w-0">
                <p className="truncate font-bold text-sm">Sorane</p>
                <p className="text-muted-foreground text-xs">LoRA</p>
                <p className="truncate font-mono text-fuchsia-600 text-xs dark:text-fuchsia-300">
                  {t`トリガーワード`}: sorane_aip
                </p>
              </div>
            </div>
            <p className="mt-3 mb-1.5 text-muted-foreground text-xs">
              {t`この LoRA で生成した作例`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              {[1, 2].map((n) => (
                <img
                  key={n}
                  src={`${SHOWCASE_BASE}/result-${n}.webp`}
                  width={360}
                  height={526}
                  loading="lazy"
                  decoding="async"
                  alt=""
                  className="aspect-[360/526] w-full rounded-lg object-cover"
                />
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
