import { useLingui } from "@lingui/react/macro"
import {
  BellOffIcon,
  BellRingIcon,
  Loader2Icon,
  MonitorSmartphoneIcon,
  SendIcon,
  ShieldAlertIcon,
} from "lucide-react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { useWebPushRegistration } from "~/hooks/use-web-push-registration"
import { cn } from "~/lib/utils"
import {
  isIosBrowserTab,
  type PushStatus,
} from "~/routes/($lang).settings.push-notification/utils/push-status"

/**
 * ブラウザのPush通知をオン・オフする。今の状態（このブラウザに届くか）を大きく見せる
 */
export function SettingFcmForm() {
  const { t } = useLingui()
  const push = useWebPushRegistration()
  const { status, busy } = push

  if (push.isChecking) {
    return <StatusCard status="checking" />
  }

  if (!push.isLoggedIn) {
    return (
      <p className="text-muted-foreground text-sm">
        {t`Push通知を設定するにはログインしてください。`}
      </p>
    )
  }

  const register = async (kind: "enable" | "test") => {
    const result = await push.register(kind)
    if (result === "denied") {
      toast(t`ブラウザで通知が許可されませんでした。`)
    } else if (result === "error") {
      toast(t`設定できませんでした。時間をおいてもう一度お試しください。`)
    } else {
      toast(
        kind === "enable"
          ? t`このブラウザで通知を受け取る設定をしました。テスト通知が届きます。`
          : t`テスト通知を送りました。数秒たっても届かないときは、下の「通知が届かないとき」をご確認ください。`,
      )
    }
  }

  const disable = async () => {
    if (await push.disable()) {
      toast(t`Push通知をオフにしました。`)
    } else {
      toast(t`オフにできませんでした。時間をおいてもう一度お試しください。`)
    }
  }

  const spinner = (kind: typeof busy) =>
    busy === kind ? <Loader2Icon className="size-4 animate-spin" /> : null

  return (
    <StatusCard status={status}>
      {(status === "off" || status === "other-browser") && (
        <Button
          onClick={() => register("enable")}
          disabled={busy !== null}
          className="w-full gap-2 sm:w-auto"
        >
          {spinner("enable") ?? <BellRingIcon className="size-4" />}
          {status === "off"
            ? t`このブラウザで通知を受け取る`
            : t`このブラウザに切り替える`}
        </Button>
      )}
      {status === "on" && (
        <Button
          onClick={() => register("test")}
          disabled={busy !== null}
          className="w-full gap-2 sm:w-auto"
        >
          {spinner("test") ?? <SendIcon className="size-4" />}
          {t`テスト通知を送る`}
        </Button>
      )}
      {(status === "on" || status === "other-browser") && (
        <Button
          onClick={disable}
          disabled={busy !== null}
          variant="secondary"
          className="w-full gap-2 sm:w-auto"
        >
          {spinner("disable") ?? <BellOffIcon className="size-4" />}
          {t`Push通知をオフにする`}
        </Button>
      )}
    </StatusCard>
  )
}

/**
 * 今の状態を色とアイコンで見せるカード
 */
function StatusCard(props: { status: PushStatus; children?: React.ReactNode }) {
  const { t } = useLingui()

  const isIosTab =
    typeof navigator !== "undefined" &&
    isIosBrowserTab(
      navigator.userAgent,
      typeof window !== "undefined" &&
        window.matchMedia?.("(display-mode: standalone)").matches === true,
    )

  const view = (() => {
    switch (props.status) {
      case "checking":
        return {
          icon: <Loader2Icon className="size-6 animate-spin" />,
          tone: "border-border bg-muted/40 text-muted-foreground",
          title: t`確認しています…`,
          description: null,
        }
      case "on":
        return {
          icon: <BellRingIcon className="size-6" />,
          tone: "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
          title: t`このブラウザに通知が届きます`,
          description: t`サイトを開いていないときや、別のタブを見ているときも届きます。`,
        }
      case "other-browser":
        return {
          icon: <MonitorSmartphoneIcon className="size-6" />,
          tone: "border-amber-500/40 bg-amber-500/10 text-amber-600 dark:text-amber-400",
          title: t`別のブラウザに通知が届く設定です`,
          description: t`通知が届くのは最後に設定したブラウザ1つだけです。このブラウザで受け取るには切り替えてください。`,
        }
      case "off":
        return {
          icon: <BellOffIcon className="size-6" />,
          tone: "border-border bg-muted/40 text-muted-foreground",
          title: t`Push通知はオフです`,
          description: t`ボタンを押してブラウザの確認で「許可」を選ぶと、すぐにテスト通知が届きます。`,
        }
      case "denied":
        return {
          icon: <ShieldAlertIcon className="size-6" />,
          tone: "border-red-500/40 bg-red-500/10 text-red-600 dark:text-red-400",
          title: t`ブラウザで通知がブロックされています`,
          description: t`アドレスバーの左にある鍵（またはサイト情報）のアイコンから「通知」を「許可」に変えて、ページを再読み込みしてください。`,
        }
      case "unsupported":
        return {
          icon: <BellOffIcon className="size-6" />,
          tone: "border-border bg-muted/40 text-muted-foreground",
          title: t`このブラウザではPush通知を使えません`,
          description: isIosTab
            ? t`iPhone・iPadのブラウザには対応していません。`
            : t`パソコンのChrome・Edge・Firefox・Safari、AndroidのChromeなどでお使いください。`,
        }
    }
  })()

  return (
    <div className={cn("space-y-4 rounded-xl border p-4", view.tone)}>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 shrink-0">{view.icon}</div>
        <div className="min-w-0 space-y-1">
          <p className="font-bold text-base text-foreground">{view.title}</p>
          {view.description && (
            <p className="text-muted-foreground text-sm leading-6">
              {view.description}
            </p>
          )}
        </div>
      </div>
      {props.children && (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
          {props.children}
        </div>
      )}
    </div>
  )
}
