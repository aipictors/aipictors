import { cn } from "~/lib/utils"
import { toResizedImageSrcSet } from "~/utils/resized-image-url"
import {
  isUserAvatarDecoration,
  toUserAvatarDecorationAnimatedUrl,
  toUserAvatarDecorationSrcSet,
  USER_AVATAR_DECORATION_SCALE,
  type UserAvatarFramePresentation,
} from "~/utils/user-avatar-frame"

type Props = {
  alt: string
  src?: string | null
  frame?: UserAvatarFramePresentation | null
  isAnimated?: boolean
  /** アイコンの画像を動かす（動くアイコンは Aipictors+ の特典。プロフィールだけで使う）。ほかは 1 コマ目の静止画 */
  isIconAnimated?: boolean
  /** 装飾を動かす（画像が重いので、プロフィールや枠選びなど 1 つだけ大きく出すところで使う） */
  isDecorationAnimated?: boolean
  frameClassName?: string
  imageClassName?: string
  sizeClassName: string
}

/**
 * sizeClassName（size-10 など）から表示サイズ（px）を出す。sizes="auto" に対応しないブラウザ向け
 */
function toDisplaySize(sizeClassName: string): number {
  const sizes = [
    ...sizeClassName.matchAll(/(?:^|[\s:])(?:size|h|w)-(\d+)\b/g),
  ].map((match) => Number(match[1]) * 4)
  return sizes.length > 0 ? Math.max(...sizes) : 48
}

export function UserAvatarWithFrame(props: Props) {
  const displaySize = toDisplaySize(props.sizeClassName)
  const padding = Math.max(0, props.frame?.borderPadding ?? 3)
  const frameType = props.frame?.frameType ?? "GRADIENT"
  const isAnimated = props.isAnimated ?? true
  const frameAnimationClassName =
    isAnimated && frameType === "ANIMATED_RAINBOW"
      ? "avatar-frame-background-rainbow"
      : isAnimated && frameType === "AURORA"
        ? "avatar-frame-background-aurora"
        : isAnimated && frameType === "PEARL_SHINE"
          ? "avatar-frame-background-pearl"
          : isAnimated && frameType === "STARLIGHT"
            ? "avatar-frame-background-starlight"
            : undefined
  const shouldRenderBackgroundLayer =
    props.frame?.backgroundStyle !== null &&
    props.frame?.backgroundStyle !== undefined
  const showGlossLayer =
    isAnimated &&
    (frameType === "ANIMATED_RAINBOW" ||
      frameType === "AURORA" ||
      frameType === "PEARL_SHINE" ||
      frameType === "STARLIGHT" ||
      frameType === "DECORATED" ||
      frameType === "GRADIENT")

  if (props.frame === null || props.frame === undefined) {
    return (
      <PlainAvatar
        className={props.sizeClassName}
        src={props.src}
        alt={props.alt}
        imageClassName={props.imageClassName}
        displaySize={displaySize}
        animated={props.isIconAnimated}
      />
    )
  }

  // 枠付きは inline-flex。align-top で文字の行の下の余白（アイコンの下の隙間）を作らない
  if (isUserAvatarDecoration(props.frame) && props.frame.overlayImageUrl) {
    return (
      <div
        className={cn(
          "relative inline-flex shrink-0 rounded-full align-top",
          props.sizeClassName,
          props.frameClassName,
        )}
      >
        <PlainAvatar
          className="h-full w-full"
          src={props.src}
          alt={props.alt}
          imageClassName={props.imageClassName}
          displaySize={displaySize}
          animated={props.isIconAnimated}
        />
        <picture>
          {props.isDecorationAnimated && (
            <source
              media="(prefers-reduced-motion: no-preference)"
              srcSet={toUserAvatarDecorationAnimatedUrl(
                props.frame.overlayImageUrl,
              )}
            />
          )}
          <img
            alt=""
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 z-[1] h-[148.4%] w-[148.4%] max-w-none -translate-x-1/2 -translate-y-1/2"
            decoding="async"
            loading="lazy"
            src={props.frame.overlayImageUrl}
            // 元は 384px。表示の大きさに合った小さい版を選ばせる
            srcSet={toUserAvatarDecorationSrcSet(props.frame.overlayImageUrl)}
            sizes={`${Math.ceil(displaySize * USER_AVATAR_DECORATION_SCALE)}px`}
          />
        </picture>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "avatar-frame relative inline-flex shrink-0 rounded-full align-top",
        props.sizeClassName,
        props.frameClassName,
      )}
      style={{
        padding: `${padding}px`,
      }}
    >
      {shouldRenderBackgroundLayer && (
        <span
          aria-hidden
          className={cn("avatar-frame-background", frameAnimationClassName)}
          style={{
            background: props.frame.backgroundStyle ?? undefined,
          }}
        />
      )}
      {showGlossLayer && <span aria-hidden className="avatar-frame-gloss" />}
      {props.frame.overlayImageUrl && (
        <img
          alt=""
          aria-hidden
          className="pointer-events-none absolute inset-0 z-[1] h-full w-full rounded-full object-cover"
          src={props.frame.overlayImageUrl}
        />
      )}
      <PlainAvatar
        className="relative z-[2] h-full w-full border border-background/40 bg-background shadow-[inset_0_0_0_0.5px_rgba(255,255,255,0.32)]"
        src={props.src}
        alt={props.alt}
        imageClassName={props.imageClassName}
        displaySize={displaySize}
        animated={props.isIconAnimated}
      />
    </div>
  )
}

/**
 * アイコン画像（ふつうの img）
 * 一覧で数十個並ぶので、Radix の Avatar（画像ごとに読み込み確認の処理が走り、サーバーの HTML には画像が出ない）は使わない
 */
function PlainAvatar(props: {
  className?: string
  src?: string | null
  alt?: string
  imageClassName?: string
  displaySize: number
  animated?: boolean
}) {
  return (
    <span
      className={cn(
        "relative flex size-10 shrink-0 overflow-hidden rounded-full bg-muted",
        props.className,
      )}
    >
      {props.src && (
        <img
          src={props.src}
          // アイコンの元画像は 240px 前後なので、表示サイズに縮小した版を選ばせる
          srcSet={toResizedImageSrcSet(props.src, {
            minWidth: props.displaySize,
            maxWidth: 240,
            still: !props.animated,
          })}
          sizes={`auto, ${props.displaySize}px`}
          alt={props.alt ?? ""}
          className={cn(
            "aspect-square h-full w-full object-cover",
            props.imageClassName,
          )}
          loading="lazy"
          decoding="async"
          // アイコンは小さく表示するだけなので後回しにする（画面内にあると優先度が上がり、
          // 元画像が 70KB 近いものもあって、作品の画像と回線を取り合っていた）
          fetchPriority="low"
        />
      )}
    </span>
  )
}
