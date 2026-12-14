import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"

/**
 * 歩くぴくたーちゃん（SD）。読み込み中・マーケットへの移動中に出す。
 * 絵は Mac のローカルの画像生成（Animagine XL 4.0）で作り背景を抜いた 1 枚（/images/market/pictor-chan-walk.webp）。
 * CSS で弾む・左右に揺れる・影が伸び縮みする・地面が流れる・コインが浮かぶ動きを付ける。
 * 動きを減らす設定の人には止めた絵を出す
 */
const STYLE = `
.pcw-walk{animation:pcw-hop .42s ease-in-out infinite alternate;transform-origin:50% 100%}
.pcw-sway{animation:pcw-sway .84s ease-in-out infinite alternate;transform-origin:50% 100%}
.pcw-shadow{animation:pcw-shadow .42s ease-in-out infinite alternate}
.pcw-ground{background-image:radial-gradient(circle,#cbd5e1 1.2px,transparent 1.6px);background-size:12px 4px;background-repeat:repeat-x;animation:pcw-ground .5s linear infinite}
.pcw-coin{animation:pcw-coin 1.4s ease-in-out infinite}
.pcw-coin2{animation-delay:.5s}
@keyframes pcw-hop{from{transform:translateY(0) scaleY(1)}to{transform:translateY(-6%) scaleY(1.02)}}
@keyframes pcw-sway{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
@keyframes pcw-shadow{from{transform:scaleX(1);opacity:.18}to{transform:scaleX(.8);opacity:.1}}
@keyframes pcw-ground{from{background-position:0 0}to{background-position:-12px 0}}
@keyframes pcw-coin{0%{transform:translateY(0) scale(.8);opacity:0}30%{opacity:1}100%{transform:translateY(-140%) scale(1);opacity:0}}
@media (prefers-reduced-motion:reduce){.pcw-walk,.pcw-sway,.pcw-shadow,.pcw-ground,.pcw-coin{animation:none}}
`

export function PictorChanWalking(props: {
  size?: number
  className?: string
}) {
  const { t } = useLingui()
  const size = props.size ?? 120
  return (
    <span
      role="img"
      aria-label={t`歩いているぴくたーちゃん`}
      className={cn("relative inline-block shrink-0", props.className)}
      style={{ width: size, height: size }}
    >
      <style>{STYLE}</style>
      <span className="pcw-ground absolute inset-x-0 bottom-[3%] h-1" />
      <span className="pcw-shadow absolute bottom-[2%] left-1/2 h-[5%] w-[40%] -translate-x-1/2 rounded-[50%] bg-black" />
      <span className="pcw-coin absolute top-[18%] right-[8%] size-[11%] rounded-full border border-amber-600 bg-amber-300" />
      <span className="pcw-coin pcw-coin2 absolute top-[34%] right-[2%] size-[8%] rounded-full border border-amber-600 bg-amber-300" />
      <span className="pcw-sway absolute inset-x-0 bottom-[4%] flex h-[92%] justify-center">
        <img
          src="/images/market/pictor-chan-walk.webp"
          alt=""
          width={213}
          height={360}
          decoding="async"
          draggable={false}
          className="pcw-walk h-full w-auto select-none"
        />
      </span>
    </span>
  )
}

/** ぴくたーちゃんと「読み込み中…」などの一言（画面のまん中に出す読み込み表示） */
export function MarketLoading(props: {
  label?: string
  size?: number
  className?: string
}) {
  const { t } = useLingui()
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        "flex flex-col items-center justify-center gap-1 py-10 text-center",
        props.className,
      )}
    >
      <PictorChanWalking size={props.size ?? 120} />
      <p className="text-muted-foreground text-sm">
        {props.label ?? t`読み込み中…`}
      </p>
    </div>
  )
}
