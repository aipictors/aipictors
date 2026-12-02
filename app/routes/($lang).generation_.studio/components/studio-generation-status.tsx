import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { HistoryIcon, Loader2Icon, XIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { useGenerationProgress } from "~/routes/($lang).generation._index/hooks/use-generation-progress"
import { StudioRecentResultsQuery } from "~/routes/($lang).generation_.studio/components/studio-recent-results"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const StudioActiveTasksQuery = graphql(
  `query StudioActiveTasks {
    viewer {
      id
      imageGenerationTasks(offset: 0, limit: 6) {
        id
        nanoid
        status
        count
        imageUrl
      }
    }
  }`,
)

/** 生成を頼んでから、タスクが一覧に出るまで待つ時間 */
const TASK_GRACE_MS = 20_000
/** 生成を頼んでから、この時間を過ぎたら見るのをやめる */
const WATCH_MS = 10 * 60_000

export type StudioGenerationStatus = {
  /** 生成中（順番待ち・準備中も含む） */
  isGenerating: boolean
  /** 0〜100（分からなければ null） */
  percent: number | null
  /** 生成中の文言 */
  label: string
  /** 生成中・順番待ちのタスクの数 */
  activeCount: number
  /** 途中経過の画像 */
  preview: string | null
  /** 生成が終わった時刻（終わったら 1 回だけ値が入る） */
  finishedAt: number | null
}

/**
 * 生成中かどうか・進み具合（生成画面の「生成中」カードと同じ /api/generation/progress を使う）
 * requestedAt は「生成」を押した時刻
 */
export function useStudioGenerationStatus(
  requestedAtProp: number | null,
): StudioGenerationStatus {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [now, setNow] = useState(() => Date.now())
  const [finishedAt, setFinishedAt] = useState<number | null>(null)
  // 生成画面と同じ「生成を頼んだ」イベントでも見始める（ボタンを押した時刻だけに頼らない）
  const [eventRequestedAt, setEventRequestedAt] = useState<number | null>(null)
  useEffect(() => {
    const onRequested = () => setEventRequestedAt(Date.now())
    // 頼んだのにタスクが 1 つも作られなかったとき（コイン不足・エラー）は、待ち表示をすぐ消す
    const onSent = (event: Event) => {
      const detail = (event as CustomEvent<{ count?: number }>).detail
      if (detail?.count === 0) setEventRequestedAt(null)
    }
    window.addEventListener("generation:task-requested", onRequested)
    window.addEventListener("generation:task-sent", onSent)
    return () => {
      window.removeEventListener("generation:task-requested", onRequested)
      window.removeEventListener("generation:task-sent", onSent)
    }
  }, [])
  const requestedAt = Math.max(requestedAtProp ?? 0, eventRequestedAt ?? 0) || null

  const isWatching =
    authContext.isLoggedIn &&
    requestedAt !== null &&
    now - requestedAt < WATCH_MS

  useEffect(() => {
    if (!isWatching) return
    const timer = window.setInterval(() => setNow(Date.now()), 2000)
    return () => window.clearInterval(timer)
  }, [isWatching])

  // 開いた直後にも 1 回取る（生成画面で頼んだ生成中のタスクも拾う）。生成中の間は取り続ける
  const [hasActive, setHasActive] = useState(false)
  const { data } = useQuery(StudioActiveTasksQuery, {
    skip: !authContext.isLoggedIn,
    fetchPolicy: "network-only",
    pollInterval: isWatching || hasActive ? 3000 : 0,
  })

  const activeTasks = (data?.viewer?.imageGenerationTasks ?? []).filter(
    (task) =>
      !task.imageUrl &&
      (task.status === "PENDING" ||
        task.status === "IN_PROGRESS" ||
        task.status === "RESERVED"),
  )
  const activeTask = activeTasks[0] ?? null
  useEffect(() => {
    setHasActive(activeTask !== null)
  }, [activeTask])

  const isWaitingForTask =
    isWatching &&
    activeTask === null &&
    requestedAt !== null &&
    now - requestedAt < TASK_GRACE_MS &&
    finishedAt === null

  const progress = useGenerationProgress(
    activeTask?.nanoid ?? null,
    activeTask !== null,
  )
  const isGenerating = activeTask !== null || isWaitingForTask

  // 生成中から、終わった状態になったら 1 回だけ知らせる
  const wasGeneratingRef = useRef(false)
  useEffect(() => {
    if (isGenerating) {
      wasGeneratingRef.current = true
      return
    }
    if (wasGeneratingRef.current) {
      wasGeneratingRef.current = false
      setFinishedAt(Date.now())
    }
  }, [isGenerating])

  // 次の生成を頼んだら、終わった印を消す
  useEffect(() => {
    if (requestedAt !== null) setFinishedAt(null)
  }, [requestedAt])

  const percent =
    progress?.state === "active" ? Math.round(progress.progress * 100) : null
  const label = (() => {
    if (!isGenerating) return ""
    if (progress?.state === "completed") return t`仕上げ中…`
    if (progress?.state === "active") return t`生成中… ${percent ?? 0}%`
    if (progress?.state === "queued" || progress?.state === "waiting") {
      return progress.queuePosition
        ? t`順番待ち（あと${progress.queuePosition}件）`
        : t`順番待ち…`
    }
    return t`生成中…`
  })()

  return {
    isGenerating,
    activeCount: Math.max(activeTasks.length, isGenerating ? 1 : 0),
    percent,
    label,
    preview: progress?.preview ?? null,
    finishedAt,
  }
}

/**
 * 3D の画面の上に出す、生成中の表示（進み具合・途中経過の絵）
 */
export function StudioProgressBadge(props: {
  status: StudioGenerationStatus
  onOpen?: () => void
}) {
  const { t } = useLingui()
  if (!props.status.isGenerating) return null
  return (
    <button
      type="button"
      onClick={props.onOpen}
      title={t`生成履歴を開く`}
      className="pointer-events-auto flex w-60 max-w-full items-center gap-2 rounded-xl bg-black/75 p-2 text-left text-white shadow-lg"
      role="status"
      aria-live="polite"
      data-testid="studio-progress-badge"
    >
      {props.status.preview ? (
        <img
          src={props.status.preview}
          alt=""
          className="size-12 shrink-0 rounded-lg object-cover"
        />
      ) : (
        <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-white/10">
          <Loader2Icon className="size-5 animate-spin" />
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate font-semibold text-xs">
          {t`生成中 ${props.status.activeCount}件`}・{props.status.label}
        </span>
        <span className="h-1.5 overflow-hidden rounded-full bg-white/20">
          <span
            className={
              props.status.percent === null
                ? "block h-full w-1/3 animate-pulse rounded-full bg-fuchsia-400"
                : "block h-full rounded-full bg-fuchsia-400 transition-[width]"
            }
            style={
              props.status.percent === null
                ? undefined
                : { width: `${Math.max(4, props.status.percent)}%` }
            }
          />
        </span>
      </span>
    </button>
  )
}

/**
 * 生成が終わったときに、結果を目立つところに出す（サムネ・拡大・履歴へ）
 */
export function StudioResultCard(props: {
  finishedAt: number | null
  onOpenHistory: () => void
  onZoom: (url: string) => void
}) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [closedAt, setClosedAt] = useState<number | null>(null)
  const { data, refetch } = useQuery(StudioRecentResultsQuery, {
    skip: !authContext.isLoggedIn || props.finishedAt === null,
    variables: { limit: 12 },
    fetchPolicy: "cache-and-network",
  })
  useEffect(() => {
    if (props.finishedAt !== null) void refetch()
  }, [props.finishedAt, refetch])

  const latest = (data?.viewer?.imageGenerationResults ?? []).find(
    (result) => result.imageUrl !== null,
  )
  if (
    props.finishedAt === null ||
    closedAt === props.finishedAt ||
    latest === undefined
  ) {
    return null
  }
  const url = normalizeGenerativeFileUrl(latest.imageUrl ?? "")
  return (
    <div
      className="absolute right-2 bottom-20 z-20 flex w-56 flex-col gap-1.5 rounded-xl bg-background p-2 shadow-xl ring-1 ring-border"
      data-testid="studio-result-card"
    >
      <div className="flex items-center justify-between">
        <span className="font-semibold text-xs">{t`できました`}</span>
        <button
          type="button"
          onClick={() => setClosedAt(props.finishedAt)}
          aria-label={t`閉じる`}
          className="rounded-full p-0.5 hover:bg-muted"
        >
          <XIcon className="size-3.5" />
        </button>
      </div>
      <button
        type="button"
        onClick={() => props.onZoom(url)}
        className="overflow-hidden rounded-lg bg-muted"
        aria-label={t`この生成結果を拡大して表示`}
      >
        <img
          src={toResizedImageUrl(
            normalizeGenerativeFileUrl(
              latest.thumbnailUrl || latest.imageUrl || "",
            ),
            480,
          )}
          alt=""
          className="aspect-square w-full object-cover"
        />
      </button>
      <button
        type="button"
        onClick={props.onOpenHistory}
        className="flex h-8 items-center justify-center gap-1.5 rounded-md border text-xs hover:bg-muted"
      >
        <HistoryIcon className="size-3.5" />
        {t`生成履歴を見る`}
      </button>
    </div>
  )
}
