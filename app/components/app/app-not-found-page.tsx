import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { SearchIcon } from "lucide-react"
import { lazy, Suspense, useState } from "react"
import { AppStatusPageShell } from "~/components/app/app-status-page-shell"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import {
  BIRTHDAY_LINE,
  getDailyLineIndex,
  isPictorChanBirthday,
  NOT_FOUND_LINES,
} from "~/utils/pictor-chan-lines"

/** 隠しゲーム（404 の数字を押すと出る）。押されるまで何も読み込まない */
const PictorRunOverlay = lazy(
  () => import("~/components/pictor-run/pictor-run-overlay"),
)

const POPULAR_TAGS: readonly { tag: string; label: MessageDescriptor }[] = [
  { tag: "女の子", label: msg`女の子` },
  { tag: "猫", label: msg`猫` },
  { tag: "風景", label: msg`風景` },
  { tag: "ファンタジー", label: msg`ファンタジー` },
  { tag: "制服", label: msg`制服` },
  { tag: "着物", label: msg`着物` },
  { tag: "メイド", label: msg`メイド` },
  { tag: "ドラゴン", label: msg`ドラゴン` },
]

type Props = Readonly<{
  /** root の ErrorBoundary から出すとき */
  standalone?: boolean
}>

/**
 * 404 ページ（迷子になったぴくたーちゃんが検索や人気の場所へ案内する）
 */
export function AppNotFoundPage(props: Props): React.ReactNode {
  const { t: tl, i18n } = useLingui()
  const { pathname } = useLocation()
  const prefix = toLocalePathPrefix(getPathLocale(pathname))

  const [lines] = useState(() => {
    const now = new Date()
    if (isPictorChanBirthday(now)) return [BIRTHDAY_LINE, ...NOT_FOUND_LINES]
    const start = getDailyLineIndex(NOT_FOUND_LINES.length, now)
    return [...NOT_FOUND_LINES.slice(start), ...NOT_FOUND_LINES.slice(0, start)]
  })
  const [lineIndex, setLineIndex] = useState(0)
  const line = lines[lineIndex % lines.length]
  const [isGameOpen, setIsGameOpen] = useState(false)

  const places = [
    { href: "/rankings", label: tl`ランキング` },
    { href: "/new-works", label: tl`新着作品` },
    {
      href: "/archive",
      label: tl({ message: `過去の名作`, context: "Past masterpieces" }),
    },
    {
      href: "/themes",
      label: tl({ message: `今日のお題`, context: "Daily themes" }),
    },
  ]

  return (
    <AppStatusPageShell homePath={prefix || "/"} standalone={props.standalone}>
      <div className="flex w-full flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-6">
        <button
          type="button"
          style={{ background: "transparent", border: 0 }}
          className="hover:-translate-y-1 shrink-0 cursor-pointer rounded-2xl p-1 transition-transform duration-200 motion-reduce:transform-none"
          aria-label={tl`ぴくたーちゃんに話しかける`}
          onClick={() => setLineIndex((index) => index + 1)}
        >
          <img
            src="/images/pictor-chan/run.webp"
            alt=""
            width={160}
            height={316}
            fetchPriority="high"
            className="aspect-160/316 h-40 w-auto sm:h-52"
            style={{ maxHeight: 208, width: "auto" }}
          />
        </button>
        <div className="flex min-w-0 flex-col items-center gap-3 text-center sm:items-start sm:text-left">
          {/* 見た目はただの数字。押すと隠しゲームが始まる */}
          <button
            type="button"
            style={{ border: 0, padding: 0, cursor: "default" }}
            className="bg-linear-to-r from-orange-500 via-sky-500 to-emerald-500 bg-clip-text font-black text-5xl text-transparent tracking-tight md:text-6xl"
            aria-label={tl`404（ぴくたーちゃんと遊ぶ）`}
            onClick={() => setIsGameOpen(true)}
          >
            404
          </button>
          <h1 className="font-bold text-xl md:text-2xl">
            {tl`ページが見つかりません`}
          </h1>
          {/* 日付で変わるので、配信時と日をまたいでも食い違いとして扱わない */}
          <p
            className="flex min-h-16 items-center rounded-2xl bg-muted px-4 py-2 text-left text-sm leading-relaxed sm:rounded-tl-sm"
            aria-live="polite"
            suppressHydrationWarning
          >
            {i18n._(line)}
          </p>
        </div>
      </div>

      <form
        action={`${prefix}/search`}
        method="get"
        className="flex w-full max-w-xl items-center gap-2"
      >
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">{tl`作品を検索`}</span>
          <SearchIcon
            aria-hidden="true"
            className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground"
          />
          <input
            type="search"
            name="q"
            enterKeyHint="search"
            placeholder={tl`作品やタグを検索`}
            className="h-11 w-full rounded-full border bg-background pr-4 pl-9 text-base outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
          />
        </label>
        <button
          type="submit"
          className="h-11 shrink-0 cursor-pointer rounded-full bg-clear-bright-blue px-5 font-medium text-sm text-white transition-opacity hover:opacity-90"
        >
          {tl`検索`}
        </button>
      </form>

      <nav
        aria-label={tl`人気の場所`}
        className="grid w-full max-w-xl grid-cols-2 gap-2 sm:grid-cols-4"
      >
        {places.map((place) => (
          <a
            key={place.href}
            href={`${prefix}${place.href}`}
            className="motion-safe:hover:-translate-y-0.5 flex min-h-11 items-center justify-center rounded-xl border px-2 py-2 text-center font-medium text-sm transition-colors hover:bg-accent motion-safe:transition-transform"
          >
            {place.label}
          </a>
        ))}
      </nav>

      <section className="w-full max-w-xl space-y-2">
        <h2 className="text-center font-semibold text-muted-foreground text-sm">
          {tl`人気のタグ`}
        </h2>
        <ul className="flex flex-wrap justify-center gap-1.5">
          {POPULAR_TAGS.map(({ tag, label }) => (
            <li key={tag}>
              <a
                href={`${prefix}/tags/${encodeURIComponent(tag)}`}
                className="inline-flex min-h-9 items-center rounded-full bg-muted px-3 text-sm transition-colors hover:bg-accent"
              >
                {`#${i18n._(label)}`}
              </a>
            </li>
          ))}
        </ul>
      </section>

      <a
        href={prefix || "/"}
        className="inline-flex min-h-11 items-center justify-center rounded-full border px-8 font-medium text-sm transition-colors hover:bg-accent"
      >
        {tl`トップページへ戻る`}
      </a>
      {isGameOpen && (
        <Suspense fallback={null}>
          <PictorRunOverlay onClose={() => setIsGameOpen(false)} />
        </Suspense>
      )}
    </AppStatusPageShell>
  )
}
