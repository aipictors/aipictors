import { useLingui } from "@lingui/react/macro"
import {
  Clapperboard,
  type LucideIcon,
  MessagesSquare,
  PenLine,
  PersonStanding,
  Sparkles,
} from "lucide-react"
import { useGenerationChatEnabled } from "~/hooks/use-generation-chat-enabled"
import { useVideoGenerationEnabled } from "~/hooks/use-video-generation-enabled"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

type Mode = "chat" | "text" | "studio" | "video"

type Props = {
  /** いま開いている画面 */
  current: Mode
  isCompact?: boolean
  /**
   * card: サムネ付きのカードを横に並べる（下の入力欄と同じ横幅いっぱい。PC は説明も出す）
   * pill: 3Dスタジオの上のバーのような狭い場所用の、丸い小さな切り替え
   */
  layout?: "card" | "pill"
  className?: string
}

type Item = {
  mode: Mode
  to: string
  label: string
  shortLabel: string
  caption: string
  /** 説明の下にもう 1 行の注記（PC だけ） */
  note?: string
  icon: LucideIcon
  /** アイコンの下地のグラデーション（3 つで色を分けて見分けやすくする） */
  tone: string
  testId: { current: string; link: string }
}

/**
 * 「テキストから生成 ／ 構図から生成（3Dスタジオ）／ 動画」の切り替え。
 * 生成画面・かんたん入口・3Dスタジオ・動画生成のどれからも、ほかへ行き来できる。
 * 文字だけだと違いが伝わりにくいので、それぞれ色分けしたアイコンを付ける
 */
export function GenerationModeSwitch(props: Props) {
  const { t } = useLingui()
  const videoEnabled = useVideoGenerationEnabled()
  // 対話で作る（/generation/chat）は機能フラグが ON のときだけ。止めたら今までの 3 つに戻る
  const chatEnabled = useGenerationChatEnabled()
  const layout = props.layout ?? "card"

  const items: Item[] = [
    {
      mode: "chat",
      to: "/generation/chat",
      label: t`対話で作る`,
      shortLabel: t`対話`,
      caption: t`AIと話しながら作る`,
      note: t`はじめての人におすすめ`,
      icon: MessagesSquare,
      tone: "from-pink-500 to-fuchsia-500",
      testId: { current: "mode-chat", link: "mode-to-chat" },
    },
    {
      mode: "text",
      to: "/generation",
      label: t`テキストから生成`,
      shortLabel: t`テキスト`,
      caption: t`文章から絵を作る`,
      icon: PenLine,
      tone: "from-fuchsia-500 to-violet-500",
      testId: { current: "mode-text", link: "studio-to-text" },
    },
    {
      mode: "studio",
      to: "/generation/studio",
      label: t`構図から生成`,
      shortLabel: t`構図（3D）`,
      caption: t`人形でポーズと構図を決める`,
      note: t`構図はAIでも作れます`,
      icon: PersonStanding,
      tone: "from-sky-500 to-indigo-500",
      testId: { current: "mode-studio", link: "text-to-studio" },
    },
    {
      mode: "video",
      to: "/video-generation",
      label: t`動画生成`,
      shortLabel: t`動画`,
      caption: t`絵や文章から動画を作る`,
      icon: Clapperboard,
      tone: "from-amber-400 to-rose-500",
      testId: { current: "mode-video", link: "mode-to-video" },
    },
  ]
  const visible = items.filter(
    (item) =>
      (item.mode !== "video" || videoEnabled || props.current === "video") &&
      (item.mode !== "chat" || chatEnabled || props.current === "chat"),
  )

  if (layout === "pill") {
    return (
      <nav
        aria-label={t`生成のしかた`}
        className={cn(
          "flex h-9 shrink-0 items-center rounded-full border bg-muted/60 p-1 text-xs",
          props.className,
        )}
        data-testid="generation-mode-switch"
      >
        {visible.map((item) => {
          const isCurrent = item.mode === props.current
          const inner = (
            <>
              <ModeIcon
                item={item}
                // 選んでいるときは丸ごと色付きなので、アイコンの下地は白の半透明にして埋もれないようにする
                className={cn(
                  "size-5 rounded-full",
                  isCurrent && "bg-none bg-white/25 shadow-none ring-white/30",
                )}
                iconClassName="size-3"
              />
              <span className="truncate">{item.shortLabel}</span>
            </>
          )
          const className = cn(
            "flex h-full min-w-0 items-center justify-center gap-1.5 rounded-full pr-3 pl-1 font-semibold transition-colors",
            isCurrent
              ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
              : "text-muted-foreground hover:bg-background hover:text-foreground",
          )
          return isCurrent ? (
            <span
              key={item.mode}
              aria-current="page"
              className={className}
              data-testid={item.testId.current}
            >
              {inner}
            </span>
          ) : (
            <Link
              key={item.mode}
              to={item.to}
              prefetch="intent"
              className={className}
              data-testid={item.testId.link}
            >
              {inner}
            </Link>
          )
        })}
      </nav>
    )
  }

  return (
    <nav
      aria-label={t`生成のしかた`}
      className={cn(
        "grid w-full gap-1 rounded-2xl border bg-muted/50 p-1",
        visible.length === 4
          ? "grid-cols-4"
          : visible.length === 3
            ? "grid-cols-3"
            : "grid-cols-2",
        props.className,
      )}
      data-testid="generation-mode-switch"
    >
      {visible.map((item) => {
        const isCurrent = item.mode === props.current
        const inner = (
          <>
            <ModeIcon
              item={item}
              className={cn(
                "size-8 rounded-lg md:size-10 md:rounded-xl",
                !isCurrent &&
                  "opacity-70 saturate-[.85] group-hover:opacity-100 group-hover:saturate-100",
              )}
              iconClassName="size-4 md:size-5"
            />
            <span className="min-w-0 text-left">
              {/* スマホは長い言語（英語など）でも切れないよう 2 行まで折り返す */}
              <span className="line-clamp-2 block font-semibold text-xs leading-tight md:truncate md:text-sm">
                <span className="md:hidden">{item.shortLabel}</span>
                <span className="hidden md:inline">
                  {props.isCompact ? item.shortLabel : item.label}
                </span>
              </span>
              <span className="hidden truncate text-[11px] text-muted-foreground md:block">
                {item.caption}
              </span>
              {item.note && (
                <span className="hidden items-center gap-0.5 truncate text-[11px] text-violet-600 md:flex dark:text-violet-300">
                  <Sparkles className="size-3 shrink-0" />
                  {item.note}
                </span>
              )}
            </span>
          </>
        )
        const className = cn(
          "group relative flex min-w-0 items-center gap-1.5 rounded-xl p-1 transition-colors md:gap-2.5 md:p-1.5 md:pr-2",
          isCurrent
            ? "bg-background text-foreground shadow-sm ring-2 ring-fuchsia-400/70"
            : "text-muted-foreground hover:bg-background/70 hover:text-foreground",
        )
        return isCurrent ? (
          <span
            key={item.mode}
            aria-current="page"
            className={className}
            data-testid={item.testId.current}
          >
            {inner}
          </span>
        ) : (
          <Link
            key={item.mode}
            to={item.to}
            prefetch="intent"
            className={className}
            data-testid={item.testId.link}
          >
            {inner}
          </Link>
        )
      })}
    </nav>
  )
}

/**
 * 生成のしかたのアイコン（グラデーションの角丸の上に白い線のアイコン）。
 * 以前はイラストのサムネだったが、小さいと何の絵か分からず、3 つの見た目もそろっていなかった
 */
function ModeIcon(props: {
  item: Item
  className?: string
  iconClassName?: string
}) {
  const Icon = props.item.icon
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center bg-gradient-to-br text-white shadow-sm ring-1 ring-black/5 ring-inset transition",
        props.item.tone,
        props.className,
      )}
    >
      <Icon className={props.iconClassName} strokeWidth={2.2} />
    </span>
  )
}
