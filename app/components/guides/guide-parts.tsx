import { useLingui } from "@lingui/react/macro"
import { ClockIcon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import {
  findGuideImage,
  toGuideImageSources,
} from "~/lib/guides/guide-showcase"
import type { GuideCategory } from "~/lib/guides/guide-summaries"
import type { GuideCard } from "~/lib/guides/guide-types"
import { cn } from "~/lib/utils"

/** 記事のカテゴリの名前 */
export function useGuideCategoryLabel() {
  const { t } = useLingui()
  return (category: GuideCategory) => {
    switch (category) {
      case "basics":
        return t`基本`
      case "technique":
        return t`テクニック`
      case "aipictors":
        return t`Aipictorsの使い方`
    }
  }
}

/** カテゴリと読む時間の目安 */
export function GuideMeta(props: {
  category: GuideCategory
  readingMinutes: number
  className?: string
}) {
  const { t } = useLingui()
  const categoryLabel = useGuideCategoryLabel()
  const minutes = props.readingMinutes
  return (
    <span
      className={cn(
        "flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs",
        props.className,
      )}
    >
      <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-foreground/80">
        {categoryLabel(props.category)}
      </span>
      <span className="inline-flex items-center gap-1">
        <ClockIcon className="size-3.5" aria-hidden />
        {t`${minutes}分で読めます`}
      </span>
    </span>
  )
}

/**
 * 作例の画像。幅と高さを指定して読み込み中にずれない（CLS）ようにする。画像がまだ無い id は何も出さない
 */
export function GuideImage(props: {
  id: string
  alt: string
  sizes: string
  className?: string
  priority?: boolean
}) {
  const image = findGuideImage(props.id)
  if (!image) return null
  const { src, srcSet } = toGuideImageSources(image)
  return (
    <img
      src={src}
      srcSet={srcSet}
      sizes={props.sizes}
      width={image.width}
      height={image.height}
      alt={props.alt}
      loading={props.priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={props.priority ? "high" : undefined}
      className={cn("h-auto w-full bg-muted object-cover", props.className)}
    />
  )
}

/** 一覧・関連記事のカード（カバー画像・カテゴリ・読む時間・タイトル・説明） */
export function GuideCardLink(props: { guide: GuideCard; sizes: string }) {
  const { guide } = props
  return (
    <Link
      to={`/guides/${guide.slug}`}
      lang={guide.locale}
      className="group flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-foreground/30"
    >
      <span className="block aspect-[16/9] overflow-hidden bg-muted">
        <GuideImage
          id={guide.cover}
          alt=""
          sizes={props.sizes}
          className="h-full transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </span>
      <span className="flex flex-1 flex-col gap-2 p-4">
        <GuideMeta
          category={guide.category}
          readingMinutes={guide.readingMinutes}
        />
        <span className="font-semibold leading-snug">{guide.title}</span>
        <span className="text-muted-foreground text-sm leading-relaxed">
          {guide.description}
        </span>
      </span>
    </Link>
  )
}
