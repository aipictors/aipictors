import { useLingui } from "@lingui/react/macro"
import { ArrowUpIcon, Loader2Icon } from "lucide-react"
import { useCallback, useRef, useState } from "react"
import { GradientBlueButton } from "~/components/button/gradient-blue-button"
import { CoinIcon } from "~/components/coin-icon"
import { Skeleton } from "~/components/ui/skeleton"
import { cn } from "~/lib/utils"

const formatCoinAmount = (value: number) => {
  return value.toLocaleString()
}

type Props = {
  isLoading: boolean
  isDisabled: boolean
  isCoinSummaryLoading?: boolean
  requestCoinCost: number
  /** 割引なしの額。requestCoinCost より大きいとき（2 枚目以降の割引）は取り消し線で並べる */
  regularCoinCost?: number
  ownedCoinCount: number
  buttonActionCaption: string
  /** ボタンの見た目の上書き（スマホのアプリと同じ大きな丸いボタン） */
  className?: string
  onClick(): void | Promise<void>
  compact?: boolean
}

/**
 * 連打で同じ依頼が二重に飛ばないよう、送信が終わってから押せるようになるまでの間
 */
const CLICK_COOLDOWN_MS = 600

export function GenerationSubmitButton(props: Props) {
  const { t } = useLingui()

  const [isSending, setIsSending] = useState(false)

  const isSendingRef = useRef(false)

  /**
   * ボタンクリック時の処理（送信中は押せない）
   */
  const handleClick = useCallback(async () => {
    if (isSendingRef.current) return
    isSendingRef.current = true
    setIsSending(true)
    try {
      await props.onClick()
    } finally {
      setTimeout(() => {
        isSendingRef.current = false
        setIsSending(false)
      }, CLICK_COOLDOWN_MS)
    }
  }, [props.onClick])

  const isBusy = props.isLoading || isSending

  return (
    // プロンプト欄の送信ボタン・ショートカットから押せるように印をつける
    <div data-generation-submit className="contents">
      <GradientBlueButton
        onClick={handleClick}
        className={cn(
          props.compact
            ? "size-10 min-w-10 rounded-full p-0"
            : "h-11 w-full min-w-0 md:h-12",
          props.className,
        )}
        size={"lg"}
        disabled={isBusy || props.isDisabled}
        isNoBackground={true}
      >
        <div className="flex h-full min-w-0 items-center justify-center gap-2 whitespace-nowrap px-1">
          {isBusy ? (
            <>
              <Loader2Icon className="size-4 shrink-0 animate-spin" />
              {!props.compact && (
                <span className="text-sm md:text-base">{t`送信中…`}</span>
              )}
            </>
          ) : props.compact ? (
            <ArrowUpIcon className="size-4" />
          ) : (
            <>
              <span className="min-w-0 truncate font-semibold text-[15px] md:text-lg">
                {props.buttonActionCaption}
              </span>
              <span className="flex shrink-0 items-center gap-1 rounded-full bg-white/20 px-1.5 py-0.5 text-xs tabular-nums max-[359px]:hidden sm:px-2 md:text-sm">
                <CoinIcon className="size-3.5 shrink-0 md:size-4" />
                {(props.regularCoinCost ?? 0) > props.requestCoinCost && (
                  <s className="opacity-60">
                    {formatCoinAmount(props.regularCoinCost ?? 0)}
                  </s>
                )}
                <span>{formatCoinAmount(props.requestCoinCost)}</span>
                {/* スマホは残高を上の行に出しているので、使う枚数だけにして文言の幅を空ける */}
                <span className="hidden items-center gap-1 sm:flex">
                  <span className="opacity-70">/</span>
                  {props.isCoinSummaryLoading ? (
                    <Skeleton className="h-3.5 w-8 rounded-sm bg-white/40" />
                  ) : (
                    <span className="opacity-90">
                      {formatCoinAmount(props.ownedCoinCount)}
                    </span>
                  )}
                </span>
              </span>
            </>
          )}
        </div>
      </GradientBlueButton>
    </div>
  )
}
