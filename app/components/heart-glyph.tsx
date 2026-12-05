/**
 * ハート（lucide-react の Heart と同じ形）。
 * 作品カードのいいねボタン・いいね数に毎回同じ図形を書くと、トップの HTML だけで 約 150KB（352 個）になっていた。
 * 図形は root の <HeartGlyphSprite /> に 1 回だけ置き、各カードは <use> で参照する（見た目は Heart と同じ）
 */
export const HEART_GLYPH_ID = "aip-heart"

/** lucide-react 0.562 の heart と同じ path */
const HEART_PATH =
  "M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"

/**
 * root の body に 1 回だけ置く。display:none にすると参照先が描かれないブラウザがあるので、大きさ 0 で置く
 */
export function HeartGlyphSprite() {
  return (
    <svg
      aria-hidden="true"
      width="0"
      height="0"
      style={{ position: "absolute", width: 0, height: 0, overflow: "hidden" }}
    >
      <symbol id={HEART_GLYPH_ID} viewBox="0 0 24 24">
        <path d={HEART_PATH} strokeLinecap="round" strokeLinejoin="round" />
      </symbol>
    </svg>
  )
}

/**
 * Heart の代わり。色・線は Heart と同じ既定（塗りなし・currentColor・太さ 2）で、className の fill-* / text-* も効く
 */
export function HeartGlyph(props: {
  size?: number
  className?: string
  fill?: string
  stroke?: string
  strokeWidth?: number
}) {
  const size = props.size ?? 24
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={props.fill ?? "none"}
      stroke={props.stroke ?? "currentColor"}
      strokeWidth={props.strokeWidth ?? 2}
      className={props.className}
      aria-hidden="true"
    >
      <use href={`#${HEART_GLYPH_ID}`} />
    </svg>
  )
}
