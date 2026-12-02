/**
 * ポーズ用のアイコン: 片手を上げて片ひざを曲げた人のシルエット（lucide と同じ線の太さ・大きさ）
 */
export function StudioPoseIcon(props: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={props.className}
      aria-hidden="true"
    >
      <circle cx="10" cy="4" r="2" />
      <path d="M10 7.5 11 14" />
      <path d="M10.4 9 16.5 4" />
      <path d="M10.4 9 4.5 11.5" />
      <path d="M11 14 7.5 21" />
      <path d="M11 14 16.5 14.5 15 21" />
    </svg>
  )
}
