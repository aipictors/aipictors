import { useLingui } from "@lingui/react/macro"
import { EyeOffIcon } from "lucide-react"

/**
 * 成人向けの動画・ストーリーのサムネイルにかけるぼかし。真ん中に目に斜線のアイコンを出す。
 * 押したときの動き（詳細を開く）は下の要素に任せる
 */
export function VideoBlurOverlay() {
  const { t } = useLingui()
  return (
    <span
      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/10 backdrop-blur-2xl"
      data-testid="video-blur-overlay"
    >
      <EyeOffIcon
        className="size-8 text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]"
        aria-label={t`ぼかし中`}
      />
    </span>
  )
}
