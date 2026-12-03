import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { cn } from "~/lib/utils"
import type { UserAvatarFramePresentation } from "~/utils/user-avatar-frame"

type UserProfileAvatarProps = {
  alt: string
  frame?: UserAvatarFramePresentation | null
  src?: string
  /** アイコンの画像を動かす（Aipictors+ の特典） */
  isIconAnimated?: boolean
  size?: "sm" | "md" | "lg" | "auto"
}

export function UserProfileAvatar({
  alt,
  frame,
  src,
  isIconAnimated,
  size = "md",
}: UserProfileAvatarProps) {
  const getSize = (size: "sm" | "md" | "lg" | "auto") => {
    switch (size) {
      case "sm":
        return "size-16"
      case "md":
        return "size-20"
      case "lg":
        return "size-32"
      case "auto":
        return "size-20 md:h-32 md:w-32"
      default:
        return "size-20"
    }
  }

  return (
    <UserAvatarWithFrame
      alt={alt}
      frame={frame}
      isDecorationAnimated
      isIconAnimated={isIconAnimated}
      sizeClassName={cn(getSize(size))}
      src={src}
    />
  )
}
