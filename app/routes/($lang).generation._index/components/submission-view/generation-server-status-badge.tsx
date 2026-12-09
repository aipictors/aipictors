import { useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { cn } from "~/lib/utils"

type ServerStatus = {
  total: number
  working: number
  normalWaiting: number | null
  priorityWaiting: number | null
  checkedAt: string
}

/** 取り直す間隔（API 側は 20 秒キャッシュ） */
const REFRESH_INTERVAL_MS = 30_000

/** API のキャッシュより新しい値は来ないので、この間はタブに戻っても・付け直しても取り直さない */
const MIN_REFETCH_GAP_MS = 20_000

/** 画面の中で置き場所が替わって付け直しても、前回の値をすぐ出して取り直しを省く */
let lastStatus: ServerStatus | null = null
let lastRequestedAt = 0
/** 取りに行っている途中の分。同じ画面に印が 2 つ出るとき（PC・スマホの枠）は、あとの方も同じ結果を待つ */
let pendingStatus: Promise<ServerStatus | null> | null = null

const fetchServerStatus = (): Promise<ServerStatus | null> => {
  if (pendingStatus) return pendingStatus
  lastRequestedAt = Date.now()
  pendingStatus = fetch("/api/generation/status")
    .then(async (response) => {
      if (!response.ok) return null
      const body = (await response.json()) as { data: ServerStatus | null }
      if (body.data) lastStatus = body.data
      return body.data
    })
    // 取れなければ前回の表示のまま
    .catch(() => null)
    .finally(() => {
      pendingStatus = null
    })
  return pendingStatus
}

type Level = "stopped" | "partial" | "busy" | "normal" | "free"

/**
 * 混み具合の判定（1 台あたりの待ち件数で見る）
 */
function toLevel(status: ServerStatus): Level {
  if (status.working === 0) return "stopped"
  if (status.working < status.total) return "partial"
  const waitingPerServer = (status.normalWaiting ?? 0) / status.working
  if (waitingPerServer >= 15) return "busy"
  if (waitingPerServer >= 5) return "normal"
  return "free"
}

const dotClassNames: Record<Level, string> = {
  stopped: "bg-red-500",
  partial: "bg-amber-500",
  busy: "bg-orange-500",
  normal: "bg-yellow-400",
  free: "bg-emerald-500",
}

/**
 * 生成サーバーの稼働状況・混み具合（タップで詳しく）
 */
export function GenerationServerStatusBadge(props: { className?: string }) {
  const { t: tl } = useLingui()

  const [status, setStatus] = useState<ServerStatus | null>(lastStatus)

  useEffect(() => {
    let isCancelled = false
    const load = async () => {
      if (document.visibilityState === "hidden") return
      if (
        pendingStatus === null &&
        Date.now() - lastRequestedAt < MIN_REFETCH_GAP_MS
      ) {
        if (lastStatus !== null) setStatus(lastStatus)
        return
      }
      const value = await fetchServerStatus()
      if (!isCancelled && value) setStatus(value)
    }
    load()
    const intervalId = setInterval(load, REFRESH_INTERVAL_MS)
    document.addEventListener("visibilitychange", load)
    return () => {
      isCancelled = true
      clearInterval(intervalId)
      document.removeEventListener("visibilitychange", load)
    }
  }, [])

  if (status === null) return null

  const level = toLevel(status)
  const { working, total, normalWaiting, priorityWaiting } = status

  const label = {
    stopped: tl`生成停止中`,
    partial: tl`一部停止中`,
    busy: tl`混雑`,
    normal: tl`やや混雑`,
    free: tl`空いています`,
  }[level]

  const checkedTime = new Date(status.checkedAt).toLocaleTimeString("ja-JP", {
    timeZone: "Asia/Tokyo",
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className={cn(
            "flex shrink-0 items-center gap-1.5 rounded-full border border-border/60 bg-background/95 px-3 py-2 font-medium text-[11px] text-foreground/80 leading-none shadow-sm",
            props.className,
          )}
          aria-label={tl`生成サーバーの状況`}
        >
          <span
            className={cn("size-2 shrink-0 rounded-full", dotClassNames[level])}
          />
          {label}
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-72 space-y-2 text-sm">
        <p className="font-semibold">{tl`生成サーバーの状況`}</p>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1">
          <dt className="text-muted-foreground">{tl`稼働中のサーバー`}</dt>
          <dd>{tl`${working} / ${total}台`}</dd>
          {status.normalWaiting !== null && (
            <>
              <dt className="text-muted-foreground">{tl`順番待ち（通常）`}</dt>
              <dd>{tl`${normalWaiting}件`}</dd>
            </>
          )}
          {status.priorityWaiting !== null && (
            <>
              <dt className="text-muted-foreground">{tl`順番待ち（優先）`}</dt>
              <dd>{tl`${priorityWaiting}件`}</dd>
            </>
          )}
        </dl>
        {status.working < status.total && (
          <p className="text-muted-foreground text-xs leading-5">
            {tl`一部のサーバーが再起動中か調整中のため、いつもより時間がかかることがあります。`}
          </p>
        )}
        <p className="text-muted-foreground text-xs">
          {tl`${checkedTime} 時点・30秒ごとに更新`}
        </p>
      </PopoverContent>
    </Popover>
  )
}
