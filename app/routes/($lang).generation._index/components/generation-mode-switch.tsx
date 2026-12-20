import { useLingui } from "@lingui/react/macro"
import {
  Box,
  CheckIcon,
  ChevronDownIcon,
  Clapperboard,
  HistoryIcon,
  ImageIcon,
  type LucideIcon,
  MessageSquareMore,
  MessagesSquare,
  PenLine,
  PersonStanding,
  Sparkles,
} from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { useGenerationChatEnabled } from "~/hooks/use-generation-chat-enabled"
import { useVideoGenerationEnabled } from "~/hooks/use-video-generation-enabled"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

export type GenerationMode = "chat" | "text" | "studio" | "video"
type Mode = GenerationMode

type Props = {
  /** いま開いている画面 */
  current: Mode
  isCompact?: boolean
  /**
   * card: サムネ付きのカードを横に並べる（下の入力欄と同じ横幅いっぱい。PC は説明も出す）
   * pill: 3Dスタジオの上のバーのような狭い場所用の、丸い小さな切り替え
   * dropdown: 「対話生成 ▾」の丸いボタンから選ぶ（スマホの共通ヘッダーの下・狭いバー用）
   * rail: PC の左の縦のメニュー（動画・イラスト・3D構図・対話生成・履歴）
   */
  layout?: "card" | "pill" | "dropdown" | "rail"
  /** rail の「履歴」の行き先（その画面の生成履歴。無い画面は画像生成の履歴へ） */
  historyHref?: string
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
  /** 共通ヘッダー（dropdown・rail）での名前とアイコン */
  menuLabel: string
  railLabel: string
  menuIcon: LucideIcon
  railIcon: LucideIcon
  /** 共通ヘッダーのアイコンの色 */
  menuTone: string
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
      menuLabel: t`対話生成`,
      railLabel: t`対話生成`,
      menuIcon: MessageSquareMore,
      railIcon: Sparkles,
      menuTone: "text-violet-600 dark:text-violet-300",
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
      menuLabel: t`テキスト生成`,
      railLabel: t`イラスト`,
      menuIcon: PenLine,
      railIcon: ImageIcon,
      menuTone: "text-violet-600 dark:text-violet-300",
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
      menuLabel: t`3D構図生成`,
      railLabel: t`3D構図`,
      menuIcon: Box,
      railIcon: Box,
      menuTone: "text-sky-600 dark:text-sky-300",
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
      menuLabel: t`動画生成`,
      railLabel: t`動画`,
      menuIcon: Clapperboard,
      railIcon: Clapperboard,
      menuTone: "text-orange-500 dark:text-orange-300",
      tone: "from-amber-400 to-rose-500",
      testId: { current: "mode-video", link: "mode-to-video" },
    },
  ]
  const visible = items.filter(
    (item) =>
      (item.mode !== "video" || videoEnabled || props.current === "video") &&
      (item.mode !== "chat" || chatEnabled || props.current === "chat"),
  )

  if (layout === "dropdown") {
    return (
      <ModeDropdown
        items={visible}
        current={props.current}
        className={props.className}
      />
    )
  }

  if (layout === "rail") {
    // デザインの並び（動画・イラスト・3D構図・対話生成）
    const order: Mode[] = ["video", "text", "studio", "chat"]
    const railItems = order
      .map((mode) => visible.find((item) => item.mode === mode))
      .filter((item): item is Item => item !== undefined)
    return (
      <nav
        aria-label={t`生成のしかた`}
        className={cn(
          "flex w-[72px] flex-col items-center gap-1 py-3",
          props.className,
        )}
        data-testid="generation-mode-switch"
      >
        {railItems.map((item) => {
          const isCurrent = item.mode === props.current
          const Icon = item.railIcon
          const inner = (
            <>
              <span
                className={cn(
                  "flex size-11 items-center justify-center rounded-2xl transition-colors",
                  isCurrent
                    ? "bg-violet-100 text-violet-700 shadow-sm dark:bg-violet-900/60 dark:text-violet-100"
                    : "text-muted-foreground group-hover:bg-muted group-hover:text-foreground",
                )}
              >
                <Icon className="size-5" strokeWidth={2} />
              </span>
              <span
                className={cn(
                  "w-full truncate text-center text-[11px] leading-tight",
                  isCurrent
                    ? "font-bold text-violet-700 dark:text-violet-200"
                    : "text-muted-foreground",
                )}
              >
                {item.railLabel}
              </span>
            </>
          )
          const className =
            "group flex w-full flex-col items-center gap-1 rounded-xl py-1.5"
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
        <span aria-hidden className="my-2 h-px w-10 bg-border" />
        <a
          href={props.historyHref ?? "#generation-history"}
          className="group flex w-full flex-col items-center gap-1 rounded-xl py-1.5"
        >
          <span className="flex size-11 items-center justify-center rounded-2xl text-muted-foreground transition-colors group-hover:bg-muted group-hover:text-foreground">
            <HistoryIcon className="size-5" strokeWidth={2} />
          </span>
          <span className="text-[11px] text-muted-foreground leading-tight">{t`履歴`}</span>
        </a>
      </nav>
    )
  }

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

/**
 * 「対話生成 ▾」の丸いボタン。押すと 4 つの生成のしかたが出て、今の画面にチェックが付く
 */
function ModeDropdown(props: {
  items: Item[]
  current: Mode
  className?: string
}) {
  const { t } = useLingui()
  const navigate = useNavigate()
  const current =
    props.items.find((item) => item.mode === props.current) ?? props.items[0]
  if (!current) return null
  const CurrentIcon = current.menuIcon
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t`生成のしかた`}
          className={cn(
            "flex h-12 items-center gap-2.5 rounded-full border border-violet-100 bg-violet-50/80 pr-4 pl-4 font-bold text-base shadow-sm transition-colors hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/50",
            props.className,
          )}
          data-testid="generation-mode-switch"
        >
          <CurrentIcon
            className={cn("size-5", current.menuTone)}
            strokeWidth={2}
          />
          <span className="truncate">{current.menuLabel}</span>
          <ChevronDownIcon className="ml-3 size-4 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        sideOffset={6}
        className="w-60 rounded-2xl p-2"
      >
        {props.items.map((item) => {
          const Icon = item.menuIcon
          const isCurrent = item.mode === props.current
          return (
            <DropdownMenuItem
              key={item.mode}
              onSelect={() => {
                if (!isCurrent) navigate(item.to)
              }}
              className={cn(
                "gap-3 rounded-xl px-3 py-2.5 font-semibold text-sm",
                isCurrent && "bg-violet-50 dark:bg-violet-950/60",
              )}
              data-testid={isCurrent ? item.testId.current : item.testId.link}
            >
              <Icon className={cn("size-5", item.menuTone)} strokeWidth={2} />
              <span className="flex-1">{item.menuLabel}</span>
              {isCurrent && <CheckIcon className="size-4 text-violet-600" />}
            </DropdownMenuItem>
          )
        })}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
