import { useLingui } from "@lingui/react/macro"
import { StarIcon } from "lucide-react"
import {
  OMIKUJI_FORTUNES,
  type OmikujiFortuneId,
  toOmikujiImageUrl,
} from "~/components/omikuji/omikuji-fortunes"
import { cn } from "~/lib/utils"

type Props = {
  fortune: OmikujiFortuneId
  drawNumber: number
  /** 付いたコイン。シェアされたページでは出さない */
  coins?: number
  className?: string
}

/** おみくじの結果（ぴくたーちゃんの絵と、縦書きのくじ） */
export function OmikujiResultCard(props: Props) {
  const { t, i18n } = useLingui()
  const fortune = OMIKUJI_FORTUNES[props.fortune]
  const name = i18n._(fortune.name)
  const drawNumber = props.drawNumber
  const coins = props.coins ?? 0
  const lucks = [t`創作運`, t`出会い運`, t`ひらめき運`]

  return (
    <div
      className={cn(
        "overflow-hidden rounded-3xl border-4 border-red-700/80 bg-[#fffaf0] text-stone-800 shadow-xl",
        props.className,
      )}
    >
      <div className="relative">
        <img
          src={toOmikujiImageUrl(props.fortune)}
          alt={t`${name}のぴくたーちゃん`}
          width={1280}
          height={960}
          className="aspect-[4/3] w-full object-cover"
        />
        <div className="absolute top-3 left-3 flex flex-col items-center rounded-lg border-2 border-red-700 bg-[#fffaf0]/95 px-3 py-4 shadow-lg md:px-5 md:py-6">
          <span
            lang="ja"
            className="font-black font-serif text-5xl text-red-700 leading-none [writing-mode:vertical-rl] md:text-7xl"
          >
            {fortune.kanji}
          </span>
        </div>
      </div>
      <div className="space-y-4 p-5 text-center">
        <p className="font-bold text-red-800">
          {t`${drawNumber}日目のおみくじは「${name}」`}
        </p>
        <p className="font-medium leading-relaxed">{i18n._(fortune.message)}</p>
        <dl className="mx-auto grid max-w-sm grid-cols-3 gap-2 text-xs">
          {lucks.map((label, index) => (
            <div key={label} className="rounded-xl bg-red-700/5 p-2">
              <dt className="text-stone-600">{label}</dt>
              <dd
                className="mt-1 flex justify-center text-amber-500"
                aria-label={`${fortune.luck[index]} / 5`}
              >
                {[1, 2, 3, 4, 5].map((star) => (
                  <StarIcon
                    key={star}
                    aria-hidden
                    className={cn(
                      "size-3.5",
                      star <= fortune.luck[index]
                        ? "fill-current"
                        : "opacity-30",
                    )}
                  />
                ))}
              </dd>
            </div>
          ))}
        </dl>
        {coins > 0 && (
          <p className="inline-flex rounded-full bg-amber-400 px-5 py-2 font-black text-stone-900">
            {t`特典 +${coins} フリーコイン`}
          </p>
        )}
      </div>
    </div>
  )
}
