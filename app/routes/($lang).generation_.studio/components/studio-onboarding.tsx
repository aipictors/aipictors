import { useLingui } from "@lingui/react/macro"
import { SparklesIcon, UserRoundPlusIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { useLocalStorage } from "usehooks-ts"
import { cn } from "~/lib/utils"

/**
 * 初めて開いたときの 3 ステップの案内（キャラを置く → ポーズを選ぶ → 生成）。閉じたら二度と出さない
 */
export function StudioOnboarding(props: { isCompact?: boolean }) {
  const { t } = useLingui()
  const [isDone, setIsDone] = useLocalStorage(
    "generation-studio-onboarded",
    false,
  )
  const [step, setStep] = useState(0)
  if (isDone) return null

  const steps = [
    {
      icon: <UserRoundPlusIcon className="size-7" />,
      title: t`1. キャラを置く`,
      text: props.isCompact
        ? t`下の「キャラ」からデッサン人形を選ぶと、その場に置かれます`
        : t`左の「キャラ」からデッサン人形を選ぶと、その場に置かれます`,
    },
    {
      icon: <span className="text-2xl">🧍</span>,
      title: t`2. ポーズを選ぶ`,
      text: t`置いた人をタップすると、ポーズ・手・表情のプリセットが出ます。頭の上の吹き出しに見た目を書けます`,
    },
    {
      icon: <SparklesIcon className="size-7" />,
      title: t`3. 生成する`,
      text: t`「この構図で生成」を押すと、このポーズと構図で絵ができます。迷ったら「おまかせ」も`,
    },
  ]
  const current = steps[step]

  return (
    <div
      className="absolute inset-0 z-30 flex items-center justify-center bg-black/40 p-4"
      data-testid="studio-onboarding"
    >
      <div className="relative w-full max-w-sm rounded-2xl bg-background p-5 shadow-2xl">
        <button
          type="button"
          onClick={() => setIsDone(true)}
          className="absolute top-3 right-3 rounded-full p-1 text-muted-foreground hover:bg-muted"
          aria-label={t`閉じる`}
        >
          <XIcon className="size-4" />
        </button>
        <div className="flex items-center gap-1.5">
          {steps.map((item, index) => (
            <span
              key={item.title}
              className={cn(
                "h-1.5 flex-1 rounded-full",
                index <= step ? "bg-fuchsia-500" : "bg-muted",
              )}
            />
          ))}
        </div>
        <div className="mt-5 flex flex-col items-center gap-3 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-fuchsia-500/15 text-fuchsia-600">
            {current.icon}
          </span>
          <h2 className="font-bold text-lg">{current.title}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {current.text}
          </p>
        </div>
        <div className="mt-6 flex gap-2">
          <button
            type="button"
            onClick={() => setIsDone(true)}
            className="h-10 flex-1 rounded-full border text-sm hover:bg-muted"
          >
            {t`スキップ`}
          </button>
          <button
            type="button"
            onClick={() =>
              step < steps.length - 1 ? setStep(step + 1) : setIsDone(true)
            }
            className="h-10 flex-1 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 font-semibold text-sm text-white"
          >
            {step < steps.length - 1 ? t`次へ` : t`はじめる`}
          </button>
        </div>
      </div>
    </div>
  )
}
