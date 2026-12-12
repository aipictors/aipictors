import { useLingui } from "@lingui/react/macro"
import { EyeIcon, ImageIcon, ImagesIcon, LayoutGridIcon, ListIcon } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

export type AlbumViewMode = "grid" | "list"

const STORAGE_KEY = "aipictors.albumListViewMode"
const CHANGE_EVENT = "aipictors:album-list-view-mode-change"

const readMode = (): AlbumViewMode => {
  try {
    return localStorage.getItem(STORAGE_KEY) === "list" ? "list" : "grid"
  } catch {
    return "grid"
  }
}

/**
 * シリーズ一覧の表示（サムネ / リスト）。選んだ表示は端末ごとに覚える
 */
export function useAlbumViewMode(): [AlbumViewMode, (mode: AlbumViewMode) => void] {
  // サーバーの描画と合わせるため、最初は grid にして、読み込み後に保存した値へ切り替える
  const [mode, setMode] = useState<AlbumViewMode>("grid")

  useEffect(() => {
    setMode(readMode())
    const onChange = () => setMode(readMode())
    window.addEventListener(CHANGE_EVENT, onChange)
    return () => window.removeEventListener(CHANGE_EVENT, onChange)
  }, [])

  const save = useCallback((next: AlbumViewMode) => {
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      // 保存できなくても、このページでは切り替わる
    }
    setMode(next)
    window.dispatchEvent(new Event(CHANGE_EVENT))
  }, [])

  return [mode, save]
}

type ToggleProps = {
  mode: AlbumViewMode
  onChange: (mode: AlbumViewMode) => void
}

/**
 * 「サムネ / リスト」の切り替え
 */
export function AlbumViewModeToggle(props: ToggleProps) {
  const { t } = useLingui()
  const items = [
    { value: "grid" as const, label: t`サムネ`, Icon: LayoutGridIcon },
    { value: "list" as const, label: t`リスト`, Icon: ListIcon },
  ]
  return (
    <div
      role="group"
      aria-label={t`表示の切り替え`}
      className="inline-flex shrink-0 items-center rounded-full border bg-card p-0.5"
    >
      {items.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          aria-pressed={props.mode === value}
          onClick={() => props.onChange(value)}
          className={cn(
            "inline-flex min-h-8 items-center gap-1 rounded-full px-3 font-medium text-xs transition-colors",
            props.mode === value
              ? "bg-primary text-primary-foreground"
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          <Icon className="size-3.5" />
          {label}
        </button>
      ))}
    </div>
  )
}

type RowProps = {
  to: string
  title: string
  description?: string | null
  thumbnailUrl?: string | null
  worksCount?: number | null
  /** シリーズのページの閲覧数 */
  viewsCount?: number | null
  /** シリーズ内の作品の閲覧数の合計 */
  worksViewsCount?: number | null
  /** 右端に出す操作（メニューなど） */
  trailing?: React.ReactNode
}

/**
 * リスト表示の 1 行。サムネイルを左、題名・説明・作品数・閲覧数を右に並べる
 */
export function AlbumListRow(props: RowProps): React.ReactNode {
  const { t } = useLingui()
  const description = props.description?.trim() ?? ""
  return (
    <li className="flex items-stretch gap-3 overflow-hidden rounded-xl border bg-card p-2.5 transition-shadow hover:shadow-md sm:gap-4">
      <Link
        to={props.to}
        className="block w-28 shrink-0 self-start sm:w-44"
        tabIndex={-1}
        aria-hidden
      >
        {props.thumbnailUrl ? (
          <img
            src={props.thumbnailUrl}
            alt=""
            loading="lazy"
            decoding="async"
            className="aspect-[4/3] w-full rounded-lg bg-muted object-cover"
          />
        ) : (
          <div className="flex aspect-[4/3] w-full items-center justify-center rounded-lg bg-muted text-muted-foreground">
            <ImageIcon className="size-6" />
          </div>
        )}
      </Link>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Link
          to={props.to}
          className="line-clamp-2 break-all font-semibold text-sm leading-snug hover:underline sm:text-base"
        >
          {props.title}
        </Link>
        {description.length > 0 && (
          <p className="line-clamp-3 whitespace-pre-line break-words text-muted-foreground text-xs leading-relaxed sm:text-sm">
            {description}
          </p>
        )}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-0.5 pt-1 text-muted-foreground text-xs tabular-nums">
          {typeof props.worksCount === "number" && (
            <span className="inline-flex items-center gap-1">
              <ImagesIcon className="size-3.5" />
              {t`${props.worksCount.toLocaleString()}作品`}
            </span>
          )}
          {typeof props.viewsCount === "number" && (
            <span className="inline-flex items-center gap-1">
              <EyeIcon className="size-3.5" />
              {t`${props.viewsCount.toLocaleString()}回閲覧`}
            </span>
          )}
          {typeof props.worksViewsCount === "number" && (
            <span>{t`作品の閲覧 計${props.worksViewsCount.toLocaleString()}回`}</span>
          )}
        </div>
      </div>
      {props.trailing}
    </li>
  )
}
