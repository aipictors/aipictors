import type { ReactNode } from "react"
import { cn } from "~/lib/utils"

type Props = {
  /** 背景を透過して生成した画像か（そうでなければ children をそのまま出す） */
  enabled: boolean
  width: number
  height: number
  children: ReactNode
}

/**
 * 背景を透過した画像を、画像の大きさぴったりの市松模様の上に出す。
 * 正方形の枠に収める一覧で、縦長・横長の余白まで市松模様にならないよう、画像の縦横比の枠を作る
 */
export function GenerationTransparencyFrame(props: Props) {
  if (!props.enabled || props.width <= 0 || props.height <= 0) {
    return <>{props.children}</>
  }

  return (
    <div className="flex size-full items-center justify-center">
      <div
        className={cn(
          "generation-checker relative max-h-full max-w-full",
          props.width >= props.height ? "w-full" : "h-full",
        )}
        style={{ aspectRatio: `${props.width} / ${props.height}` }}
      >
        {props.children}
      </div>
    </div>
  )
}
