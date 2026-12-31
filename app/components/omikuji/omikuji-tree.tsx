import { useLingui } from "@lingui/react/macro"
import {
  OMIKUJI_FORTUNES,
  OMIKUJI_IMAGE_ORIGIN,
  type OmikujiDraw,
  toOmikujiFortuneId,
} from "~/components/omikuji/omikuji-fortunes"

/** おみくじの木。これまでの結果を、新しい順に枝に結ぶ */
export function OmikujiTree(props: { draws: OmikujiDraw[] }) {
  const { t, i18n } = useLingui()

  return (
    <section className="overflow-hidden rounded-3xl border bg-card">
      <div className="relative">
        <img
          src={`${OMIKUJI_IMAGE_ORIGIN}/tree.webp`}
          alt=""
          loading="lazy"
          width={1216}
          height={832}
          className="aspect-[2/1] w-full object-cover"
        />
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent p-4 pt-12 text-white">
          <h2 className="font-bold text-lg">{t`おみくじの木`}</h2>
          <p className="text-sm">{t`引いたくじは、ここに結ばれていきます。`}</p>
        </div>
      </div>
      {props.draws.length > 0 && (
        <ul className="grid grid-cols-4 gap-2 p-4 sm:grid-cols-7">
          {props.draws.map((draw) => {
            const fortune = OMIKUJI_FORTUNES[toOmikujiFortuneId(draw.fortune)]
            const drawNumber = draw.drawNumber
            return (
              <li
                key={draw.day}
                className="flex flex-col items-center gap-1 rounded-lg border border-red-700/30 bg-[#fffaf0] py-2 text-stone-800"
              >
                <span className="text-[11px]">{t`${drawNumber}日目`}</span>
                <span className="font-black text-red-700">
                  {i18n._(fortune.name)}
                </span>
                <span className="text-[10px] text-stone-500">
                  {draw.day.slice(5).replace("-", "/")}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
