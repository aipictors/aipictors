import type { SVGProps } from "react"

/**
 * 背景を透過のアイコン（市松模様の四角と切り取り線）
 */
export function GenerationCutoutIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <rect x="3" y="3" width="18" height="18" rx="3" strokeDasharray="3 2.5" />
      <rect
        x="7"
        y="7"
        width="4"
        height="4"
        fill="currentColor"
        stroke="none"
      />
      <rect
        x="13"
        y="13"
        width="4"
        height="4"
        fill="currentColor"
        stroke="none"
      />
      <path d="M13 7h4v4" opacity="0.45" />
      <path d="M7 13v4h4" opacity="0.45" />
    </svg>
  )
}
