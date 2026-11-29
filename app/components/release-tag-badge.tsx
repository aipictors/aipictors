import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { Badge } from "~/components/ui/badge"
import { Bug, RefreshCw, Wrench } from "lucide-react"
import { useContentText } from "~/hooks/use-content-text"
import { cn } from "~/lib/utils"
import type { FeaturedReleaseTag } from "~/utils/micro-cms-release"

type Props = {
  tag?: string | null
  className?: string
}

/** お知らせの CMS のタグのうち、表示の文がわかっているもの */
const RELEASE_TAG_LABELS: Record<string, MessageDescriptor> = {
  アップデート: msg`アップデート`,
  不具合対応: msg`不具合対応`,
  メンテナンス: msg`メンテナンス`,
  お知らせ: msg({ message: `お知らせ`, context: "News" }),
}

const getReleaseTagMeta = (tag?: string | null) => {
  switch (tag) {
    case "アップデート":
      return {
        label: RELEASE_TAG_LABELS[tag],
        icon: RefreshCw,
        className:
          "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-300",
      }
    case "不具合対応":
      return {
        label: RELEASE_TAG_LABELS[tag],
        icon: Bug,
        className:
          "border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-300",
      }
    case "メンテナンス":
      return {
        label: RELEASE_TAG_LABELS[tag],
        icon: Wrench,
        className:
          "border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-900 dark:bg-sky-950 dark:text-sky-300",
      }
    default:
      return null
  }
}

export function ReleaseTagBadge(props: Props) {
  const t = useContentText()
  const { i18n } = useLingui()
  const meta = getReleaseTagMeta(props.tag)

  if (!meta) {
    if (!props.tag) return null

    const knownLabel = RELEASE_TAG_LABELS[props.tag]

    return (
      <Badge variant="secondary" className={props.className}>
        {knownLabel
          ? i18n._(knownLabel)
          : // CMS で足したタグ
            t.text(props.tag) || i18n._(RELEASE_TAG_LABELS.お知らせ)}
      </Badge>
    )
  }

  const Icon = meta.icon

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1",
        meta.className,
        props.className,
      )}
    >
      <Icon className="h-3.5 w-3.5" />
      <span>{i18n._(meta.label)}</span>
    </Badge>
  )
}
