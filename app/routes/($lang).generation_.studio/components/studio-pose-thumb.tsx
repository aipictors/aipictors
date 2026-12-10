import { useMemo } from "react"
import type { Pose } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  computeStudioPoseThumbShape,
  studioPoseThumbBackLimbs,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-thumb-shape"

type Props = {
  pose: Pose
  className?: string
}

/**
 * ポーズのサムネ（人形のシルエットを、その場で SVG に描く）
 */
export function StudioPoseThumb(props: Props) {
  const shape = useMemo(
    () => computeStudioPoseThumbShape(props.pose),
    [props.pose],
  )
  const viewBox = `${shape.box.x} ${shape.box.y} ${shape.box.size} ${shape.box.size}`

  return (
    <svg viewBox={viewBox} className={props.className} aria-hidden="true">
      <g
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      >
        {shape.limbs.map(([name, a, b, width], index) => (
          <line
            key={name}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            strokeWidth={width}
            opacity={index < studioPoseThumbBackLimbs ? 0.55 : 1}
          />
        ))}
      </g>
      <circle
        cx={shape.head.x}
        cy={shape.head.y}
        r={shape.r}
        fill="currentColor"
      />
    </svg>
  )
}
