import { Trans, useLingui } from "@lingui/react/macro"
import { CheckIcon, ImageOffIcon, PlayIcon } from "lucide-react"
import { UserModelAuthor } from "~/components/user-models/user-model-author"
import {
  UserModelBaseBadge,
  UserModelKindBadge,
  UserModelRatingBadge,
  UserModelVersionBadge,
} from "~/components/user-models/user-model-badges"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { Link } from "~/lib/app/locale-router"
import { isSensitiveUserModelRating } from "~/lib/user-models/constants"
import { formatCount } from "~/lib/user-models/generation"
import type { UserModel } from "~/lib/user-models/types"
import { cn } from "~/lib/utils"
import { toCivitaiImageSrcSet } from "~/utils/dedupe-model-images"
import {
  toResizedImageSrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"

type Props = {
  model: UserModel
  /**
   * 指定するとリンクではなく選択ボタンとして動作する（生成画面のピッカー）
   */
  onSelect?(model: UserModel): void
  isSelected?: boolean
  className?: string
}

/**
 * みんなのモデルのカード
 */
export function UserModelCard(props: Props) {
  const { t, i18n } = useLingui()
  const { model } = props
  // R-18 / R-18G のサムネイルは、R-18 表示（ログイン中でヘッダーの切り替えが R18）のときだけそのまま出す。
  // 一覧の絞り込みで R-18 を選んだだけ・未ログインのときはぼかす
  const isR18Allowed = useR18Allowed()
  const isBlurred = isSensitiveUserModelRating(model.rating) && !isR18Allowed

  const body = (
    <>
      <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted">
        {model.thumbnailUrl ? (
          <img
            src={toResizedImageUrl(model.thumbnailUrl, 480, {
              generative: true,
            })}
            srcSet={
              toResizedImageSrcSet(model.thumbnailUrl, {
                generative: true,
                minWidth: 240,
                maxWidth: 800,
              }) ?? toCivitaiImageSrcSet(model.thumbnailUrl)
            }
            // 一覧は 2〜6 列（元画像は 1MB 前後のこともあるので縮小版を選ばせる）
            sizes="(min-width: 1280px) 20vw, (min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
            alt={model.name}
            loading="lazy"
            decoding="async"
            draggable={false}
            className={cn(
              "size-full object-cover transition-transform duration-300 group-hover:scale-[1.04]",
              isBlurred && "scale-110 blur-xl",
            )}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageOffIcon className="size-8 opacity-50" />
          </div>
        )}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          <UserModelKindBadge kind={model.kind} />
          <UserModelRatingBadge rating={model.rating} />
          <UserModelVersionBadge model={model} />
        </div>
        <div className="absolute top-2 right-2">
          <UserModelBaseBadge baseModel={model.baseModel} />
        </div>
        {props.isSelected && (
          <div className="absolute inset-0 flex items-center justify-center bg-primary/25">
            <span className="flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lg">
              <CheckIcon className="size-6" />
            </span>
          </div>
        )}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />
        <div className="absolute inset-x-0 bottom-0 space-y-1 p-2.5 text-white">
          <p className="line-clamp-2 font-semibold text-sm leading-snug drop-shadow">
            {model.name}
          </p>
          <div className="flex items-center justify-between gap-2">
            {/* 他の人のモデルは登録者ではなく作者を出す（登録者が作者に見えないように） */}
            {model.sourceCreator ? (
              <span className="min-w-0 truncate text-white/90 text-xs">
                <Trans>作者: {model.sourceCreator}</Trans>
              </span>
            ) : (
              <UserModelAuthor
                userId={model.userId}
                user={model.user}
                className="text-white/90"
              />
            )}
            <span
              className="flex shrink-0 items-center gap-0.5 text-white/90 text-xs"
              title={t`使用回数`}
            >
              <PlayIcon className="size-3 fill-current" />
              {formatCount(model.useCount, i18n.locale)}
            </span>
          </div>
        </div>
      </div>
    </>
  )

  const className = cn(
    "group hover:-translate-y-0.5 relative block overflow-hidden rounded-xl border bg-card text-left shadow-sm transition-all hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary",
    props.isSelected &&
      "ring-2 ring-primary ring-offset-2 ring-offset-background",
    props.className,
  )

  if (props.onSelect) {
    return (
      <button
        type="button"
        className={cn(className, "w-full")}
        onClick={() => props.onSelect?.(model)}
        aria-pressed={props.isSelected}
      >
        {body}
      </button>
    )
  }

  return (
    <Link to={`/models/u/${model.id}`} className={className} prefetch="intent">
      {body}
    </Link>
  )
}

export function UserModelCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <div className="aspect-[3/4] w-full animate-pulse bg-muted" />
    </div>
  )
}
