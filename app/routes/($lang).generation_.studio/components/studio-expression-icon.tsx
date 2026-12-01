import type { StudioFaceIcon } from "~/routes/($lang).generation_.studio/utils/studio-character-words"

type Props = {
  icon: StudioFaceIcon
  className?: string
}

const stroke = {
  stroke: "#3b2a2a",
  strokeWidth: 2.2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  fill: "none",
}

/** 片目（x は目の中心） */
function Eye(props: {
  x: number
  kind: StudioFaceIcon["eyes"]
  isLeft: boolean
}) {
  const { x } = props
  const y = 18
  switch (props.kind) {
    case "smile":
      return (
        <path
          d={`M${x - 3.5} ${y + 1} Q${x} ${y - 3.5} ${x + 3.5} ${y + 1}`}
          {...stroke}
        />
      )
    case "closed":
      return (
        <path
          d={`M${x - 3.5} ${y} Q${x} ${y + 3} ${x + 3.5} ${y}`}
          {...stroke}
        />
      )
    case "wink":
      return props.isLeft ? (
        <path
          d={`M${x - 3.5} ${y + 1} Q${x} ${y - 3.5} ${x + 3.5} ${y + 1}`}
          {...stroke}
        />
      ) : (
        <ellipse cx={x} cy={y} rx={2.2} ry={3} fill="#3b2a2a" />
      )
    case "half":
      return (
        <>
          <path
            d={`M${x - 3.8} ${y - 0.5} L${x + 3.8} ${y - 0.5}`}
            {...stroke}
          />
          <ellipse cx={x} cy={y + 1.2} rx={2} ry={1.5} fill="#3b2a2a" />
        </>
      )
    case "wide":
      return <circle cx={x} cy={y} r={3.2} {...stroke} strokeWidth={1.8} />
    case "angry":
      return (
        <>
          <path
            d={
              props.isLeft
                ? `M${x - 4} ${y - 5} L${x + 3} ${y - 2.5}`
                : `M${x + 4} ${y - 5} L${x - 3} ${y - 2.5}`
            }
            {...stroke}
          />
          <ellipse cx={x} cy={y + 1} rx={2} ry={2.4} fill="#3b2a2a" />
        </>
      )
    case "sad":
      return (
        <>
          <path
            d={
              props.isLeft
                ? `M${x - 4} ${y - 3} L${x + 3} ${y - 5.5}`
                : `M${x + 4} ${y - 3} L${x - 3} ${y - 5.5}`
            }
            {...stroke}
          />
          <ellipse cx={x} cy={y + 1} rx={2} ry={2.6} fill="#3b2a2a" />
        </>
      )
    default:
      return <ellipse cx={x} cy={y} rx={2.2} ry={3} fill="#3b2a2a" />
  }
}

function Mouth(props: { kind: StudioFaceIcon["mouth"] }) {
  switch (props.kind) {
    case "smile":
      return <path d="M14 26 Q20 32 26 26" {...stroke} />
    case "open":
      return <ellipse cx={20} cy={28} rx={3} ry={3.6} fill="#3b2a2a" />
    case "flat":
      return <path d="M16 28 L24 28" {...stroke} />
    case "frown":
      return <path d="M15 30 Q20 25 25 30" {...stroke} />
    case "tongue":
      return (
        <>
          <path d="M14 26 Q20 31 26 26" {...stroke} />
          <path
            d="M18 28.5 Q20 33 22 28.5"
            fill="#f2788a"
            stroke="#3b2a2a"
            strokeWidth={1.4}
          />
        </>
      )
    case "wave":
      return <path d="M15 28 Q17.5 26 20 28 Q22.5 30 25 28" {...stroke} />
    default:
      return <path d="M18 28 L22 28" {...stroke} />
  }
}

/**
 * 表情のアイコン（おすすめ表情のチップに付ける小さな顔）
 */
export function StudioExpressionIcon(props: Props) {
  const { icon } = props
  return (
    <svg viewBox="0 0 40 40" className={props.className} aria-hidden="true">
      <circle
        cx={20}
        cy={21}
        r={17}
        fill="#ffe3cf"
        stroke="#e8b89a"
        strokeWidth={1.5}
      />
      {icon.blush && (
        <>
          <ellipse
            cx={10.5}
            cy={24}
            rx={3.5}
            ry={2}
            fill="#ff9aa8"
            opacity={0.8}
          />
          <ellipse
            cx={29.5}
            cy={24}
            rx={3.5}
            ry={2}
            fill="#ff9aa8"
            opacity={0.8}
          />
        </>
      )}
      <Eye x={13.5} kind={icon.eyes} isLeft />
      <Eye x={26.5} kind={icon.eyes} isLeft={false} />
      <Mouth kind={icon.mouth} />
      {icon.tears && (
        <>
          <path d="M11 21 Q9 26 11 28 Q13 26 11 21" fill="#7cc4ff" />
          <path d="M29 21 Q27 26 29 28 Q31 26 29 21" fill="#7cc4ff" />
        </>
      )}
      {icon.sweat && (
        <path d="M32 9 Q29.5 14 32 15.5 Q34.5 14 32 9" fill="#7cc4ff" />
      )}
    </svg>
  )
}
