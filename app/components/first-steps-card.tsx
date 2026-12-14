import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import {
  CheckCircle2Icon,
  ChevronDownIcon,
  ChevronUpIcon,
  CircleIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { useFirstSteps } from "~/hooks/use-first-steps"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { buildLocalePath } from "~/utils/locale-path"
import {
  trackGrowthEvent,
  trackGrowthEventOnce,
} from "~/utils/track-growth-event"

/** 入力中・手続き中のページには出さない */
const HIDDEN_PATH_PATTERN =
  /^\/(?:r\/)?(?:new|settings|support|contact|plus|generation|admin|app|login|market)(?:\/|$)/

const COLLAPSED_KEY = "aip-first-steps-collapsed"

type Props = {
  /** floating: パソコンの画面の右下に重ねる / inline: スマホのホームの上に置く */
  variant: "floating" | "inline"
}

/**
 * 登録したばかりの人への「はじめの一歩」（いいね・フォロー・生成・投稿）。
 * 11 月の登録者は 8 割がその日だけで戻らず、登録の後に次にすることの案内が無かったので置く。
 * 済んだ項目はサーバーの記録で印が付く。閉じたら出さない、全部済んだら出さない、登録から 14 日で出さない
 */
export function FirstStepsCard(props: Props) {
  const { t } = useLingui()
  const { pathname } = useLocation()
  const { status, dismiss } = useFirstSteps()
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    try {
      setIsCollapsed(window.sessionStorage.getItem(COLLAPSED_KEY) === "1")
    } catch {}
  }, [])

  const isHiddenPath = HIDDEN_PATH_PATTERN.test(buildLocalePath("ja", pathname))
  const isVisible = status?.steps !== undefined && !isHiddenPath

  useEffect(() => {
    if (isVisible) trackGrowthEventOnce("first_steps_view", props.variant)
  }, [isVisible, props.variant])

  if (!isVisible || status?.steps === undefined) return null

  const steps = [
    {
      key: "like",
      done: status.steps.like,
      title: t`気に入った作品にいいねする`,
      hint: t`作品の♡を押すと、作者に気持ちが届きます`,
      to: "/ai-rankings",
    },
    {
      key: "follow",
      done: status.steps.follow,
      title: t`好きなクリエイターをフォローする`,
      hint: t`フォローした人の新しい作品がホームに届きます`,
      to: "/ai-rankings",
    },
    {
      key: "generate",
      done: status.steps.generate,
      title: t`無料で画像を生成してみる`,
      hint: t`言葉を入れるだけでAIイラストが作れます`,
      to: "/generation",
    },
    {
      key: "post",
      done: status.steps.post,
      title: t`作品を投稿する`,
      hint: t`投稿するといいねやコメントが届きます`,
      to: "/new/image",
    },
  ] as const
  const doneCount = steps.filter((step) => step.done).length

  const toggleCollapsed = () => {
    const next = !isCollapsed
    setIsCollapsed(next)
    try {
      window.sessionStorage.setItem(COLLAPSED_KEY, next ? "1" : "0")
    } catch {}
  }

  const onDismiss = () => {
    trackGrowthEvent("first_steps_dismiss", props.variant)
    dismiss()
  }

  const header = (
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={props.variant === "floating" ? toggleCollapsed : undefined}
        className={cn(
          "flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left",
          props.variant === "inline" && "cursor-default",
        )}
        aria-expanded={props.variant === "floating" ? !isCollapsed : undefined}
      >
        <span className="font-bold text-sm">{t`はじめの一歩`}</span>
        <span className="rounded-full bg-violet-100 px-2 py-0.5 font-bold text-violet-700 text-xs dark:bg-violet-900/60 dark:text-violet-200">
          {`${doneCount}/${steps.length}`}
        </span>
        {props.variant === "floating" &&
          (isCollapsed ? (
            <ChevronUpIcon className="ml-auto size-4 text-muted-foreground" />
          ) : (
            <ChevronDownIcon className="ml-auto size-4 text-muted-foreground" />
          ))}
      </button>
      <button
        type="button"
        aria-label={t`はじめの一歩の案内を閉じる`}
        onClick={onDismiss}
        className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
      >
        <XIcon className="size-4" />
      </button>
    </div>
  )

  const list = (
    <ol className="space-y-1">
      {steps.map((step) => (
        <li key={step.key}>
          <Link
            to={step.to}
            onClick={() => trackGrowthEvent("first_steps_click", step.key)}
            className={cn(
              "flex min-h-11 items-start gap-2 rounded-md px-2 py-1.5 hover:bg-muted",
              step.done && "opacity-60",
            )}
          >
            {step.done ? (
              <CheckCircle2Icon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
            ) : (
              <CircleIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            )}
            <span className="min-w-0">
              <span
                className={cn(
                  "block font-medium text-sm",
                  step.done && "line-through",
                )}
              >
                {step.title}
              </span>
              {!step.done && (
                <span className="block text-muted-foreground text-xs">
                  {step.hint}
                </span>
              )}
            </span>
          </Link>
        </li>
      ))}
    </ol>
  )

  if (props.variant === "inline") {
    return (
      <div className="rounded-lg border border-violet-300 bg-violet-50/60 px-3 pb-2 md:hidden dark:border-violet-900 dark:bg-violet-950/30">
        {header}
        {list}
      </div>
    )
  }

  return (
    <div className="pointer-events-none fixed right-6 bottom-6 z-40 hidden w-80 md:block">
      <div className="pointer-events-auto rounded-xl border border-violet-300 bg-background/95 px-3 pb-2 shadow-lg shadow-violet-500/10 backdrop-blur motion-safe:animate-[fade-in-up_0.3s_ease-out_both] dark:border-violet-900">
        {header}
        {!isCollapsed && list}
      </div>
    </div>
  )
}
