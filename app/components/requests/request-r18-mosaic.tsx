import { EyeOff } from "lucide-react"
import { useState } from "react"
import { cn } from "~/lib/utils"

/**
 * 全年齢のページに出す R18 の画像: サーバーで縮めた全体モザイクの上に、目に斜線のマークを重ねる。
 * src は /api/requests/mosaic の URL（元の画像の URL は渡さない）。読めなければマークだけ出す
 */
export function RequestR18Mosaic(props: { src: string; className?: string }) {
  const [isFailed, setIsFailed] = useState(false)
  return (
    <span
      className={cn(
        "relative block size-full overflow-hidden bg-muted",
        props.className,
      )}
    >
      {!isFailed && (
        <img
          src={props.src}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setIsFailed(true)}
          className="size-full object-cover [image-rendering:pixelated]"
        />
      )}
      <span className="absolute inset-0 flex items-center justify-center bg-black/20">
        <span className="flex size-12 items-center justify-center rounded-full bg-black/60 text-white">
          <EyeOff className="size-6" aria-hidden />
        </span>
      </span>
    </span>
  )
}
