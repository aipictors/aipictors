import { cn } from "~/lib/utils"

type Props = {
  rating?: string | null
  className?: string
}

/**
 * 小説・コラムの表紙の左上に出す年齢制限の目印（R-15・R-18G のときだけ）
 * 文章の作品は表紙だけでは中身の年齢制限が分からず、開いてから気づくことがあるため
 */
export function TextWorkRatingChip(props: Props): React.ReactNode {
  if (props.rating !== "R15" && props.rating !== "R18G") {
    return null
  }

  return (
    <span
      className={cn(
        "pointer-events-none absolute top-1 left-1 z-10 rounded-full px-1.5 py-0.5 font-bold text-[10px] text-white leading-none shadow-sm",
        props.rating === "R15" ? "bg-amber-500/90" : "bg-rose-700/90",
        props.className,
      )}
    >
      {props.rating === "R15" ? "R-15" : "R-18G"}
    </span>
  )
}
