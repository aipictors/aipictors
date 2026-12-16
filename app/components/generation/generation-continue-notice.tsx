import { useLingui } from "@lingui/react/macro"
import { BellRingIcon, CheckIcon, Loader2Icon } from "lucide-react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { useWebPushRegistration } from "~/hooks/use-web-push-registration"
import { cn } from "~/lib/utils"

type Props = {
  className?: string
  /** 1 行に収めた小さい表示（チャットの入力欄の近くなど） */
  compact?: boolean
}

/**
 * 「この画面を閉じても生成は続きます」の案内と、生成が終わったらブラウザに通知する設定
 * 通知に対応していない（iPhone のブラウザなど）・ログインしていない・ブロックされているときは案内の 1 文だけ
 */
export function GenerationContinueNotice(props: Props) {
  const { t } = useLingui()
  const push = useWebPushRegistration()

  const canAsk =
    !push.isChecking &&
    push.isLoggedIn &&
    (push.status === "off" || push.status === "other-browser")
  const isEnabled = !push.isChecking && push.isLoggedIn && push.status === "on"

  const enable = async () => {
    const result = await push.register("enable")
    if (result === "denied") {
      toast(t`ブラウザで通知が許可されませんでした。`)
    } else if (result === "error") {
      toast(t`設定できませんでした。時間をおいてもう一度お試しください。`)
    } else {
      toast(t`生成が終わったら通知でお知らせします。`)
    }
  }

  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground",
        props.compact ? "text-[11px]" : "text-xs",
        props.className,
      )}
    >
      <span>{t`この画面を閉じても生成は続きます。`}</span>
      {canAsk && (
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className={cn(
            "gap-1",
            props.compact ? "h-6 px-2 text-[11px]" : "h-7",
          )}
          onClick={enable}
          disabled={push.busy !== null}
        >
          {push.busy === "enable" ? (
            <Loader2Icon className="size-3 animate-spin" />
          ) : (
            <BellRingIcon className="size-3" />
          )}
          {t`終わったら通知する`}
        </Button>
      )}
      {isEnabled && (
        <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
          <CheckIcon className="size-3" />
          {t`終わったら通知でお知らせします`}
        </span>
      )}
    </div>
  )
}
