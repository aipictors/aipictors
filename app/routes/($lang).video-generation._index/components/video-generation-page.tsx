import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import {
  HourglassIcon,
  Loader2Icon,
  ShieldCheckIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { ViewerTokenQuery } from "~/routes/($lang).generation._index/utils/generation-submit-queries"
import { LazyPurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import {
  VideoImageStage,
  type VideoStageImage,
} from "~/routes/($lang).video-generation._index/components/video-image-stage"
import { VideoModeTabs } from "~/routes/($lang).video-generation._index/components/video-mode-tabs"
import { VideoPricePanel } from "~/routes/($lang).video-generation._index/components/video-price-panel"
import { VideoSettings } from "~/routes/($lang).video-generation._index/components/video-settings"
import {
  VideoTaskCard,
  type VideoTaskView,
} from "~/routes/($lang).video-generation._index/components/video-task-card"
import {
  CancelVideoGenerationTaskMutation,
  CreateVideoGenerationTaskMutation,
  DeleteVideoGenerationTaskMutation,
  VideoGenerationConfigQuery,
  VideoGenerationTasksQuery,
} from "~/routes/($lang).video-generation._index/utils/video-generation-queries"
import {
  activeSuspendedUntil,
  DEFAULT_VIDEO_DURATIONS,
  hasActiveVideoTask,
  isActiveVideoStatus,
  isVideoDurationAllowed,
  parseVideoSearch,
  planVideoPrice,
  readStoredVideoMode,
  toVideoAspect,
  toVideoErrorKind,
  VIDEO_CAST_MIN_MS,
  VIDEO_HISTORY_LIMIT,
  VIDEO_POLL_MS,
  type VideoAspect,
  type VideoMode,
  type VideoQuality,
  writeStoredVideoMode,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"
import { uploadPublicImage } from "~/utils/upload-public-image"

const MAX_IMAGE_BYTES = 10 * 1024 * 1024

const readFileAsDataUrl = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })

const readImageSize = (src: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image()
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => reject(new Error("image"))
    image.src = src
  })

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

type PickedImage = VideoStageImage & {
  /** aipictors の画像 URL から開いたとき、その URL（そのまま API に渡す） */
  remoteUrl: string | null
}

/**
 * 動画生成（画像から / 文章から）
 */
export function VideoGenerationPage() {
  const { t, i18n } = useLingui()
  const auth = useContext(AuthContext)

  const [mode, setMode] = useState<VideoMode>("I2V")
  const [promptI2V, setPromptI2V] = useState("")
  const [promptT2V, setPromptT2V] = useState("")
  const [durationSec, setDurationSec] = useState<number>(5)
  const [quality, setQuality] = useState<VideoQuality>("NORMAL")
  const [aspect, setAspect] = useState<VideoAspect>("LANDSCAPE")
  const [wantsFree, setWantsFree] = useState(true)
  const [image, setImage] = useState<PickedImage | null>(null)
  const [isImageLoading, setIsImageLoading] = useState(false)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCasting, setIsCasting] = useState(false)
  const [isCoinDialogOpen, setIsCoinDialogOpen] = useState(false)
  const [busyNanoid, setBusyNanoid] = useState<string | null>(null)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [justCompleted, setJustCompleted] = useState<Record<string, true>>({})
  const historyRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const seenStatuses = useRef<Map<string, string> | null>(null)

  const skip = !auth.isLoggedIn
  const { data: configData, refetch: refetchConfig } = useQuery(
    VideoGenerationConfigQuery,
    { skip, fetchPolicy: "cache-and-network", errorPolicy: "all" },
  )
  const { data: tokenData } = useQuery(ViewerTokenQuery, { skip })
  const { data: tasksData, refetch: refetchTasks } = useQuery(
    VideoGenerationTasksQuery,
    {
      skip,
      variables: { limit: VIDEO_HISTORY_LIMIT, offset: 0 },
      fetchPolicy: "cache-and-network",
      errorPolicy: "all",
    },
  )
  const coin = useCoinBalance()

  const [createTask] = useMutation(CreateVideoGenerationTaskMutation)
  const [cancelTask] = useMutation(CancelVideoGenerationTaskMutation)
  const [deleteTask] = useMutation(DeleteVideoGenerationTaskMutation)

  const config = configData?.videoGenerationConfig ?? null
  const tasks: VideoTaskView[] = tasksData?.videoGenerationTasks ?? []
  const active = hasActiveVideoTask(tasks)

  // 最後に使ったモード・URL の ?mode= / ?imageUrl= で開く（hydration のあとで決める）
  useEffect(() => {
    const parsed = parseVideoSearch(window.location.search)
    setMode(parsed.mode ?? readStoredVideoMode() ?? "I2V")
    if (!parsed.imageUrl) return
    const remoteUrl = parsed.imageUrl
    setIsImageLoading(true)
    readImageSize(remoteUrl)
      .then((size) => {
        setImage({ src: remoteUrl, remoteUrl, ...size })
        setAspect(toVideoAspect(size.width, size.height))
      })
      .catch(() => toast(t`画像を読み込めませんでした`))
      .finally(() => setIsImageLoading(false))
  }, [t])

  const onModeChange = (next: VideoMode) => {
    setMode(next)
    writeStoredVideoMode(next)
  }

  // 実行中の動画があるあいだだけ履歴を取り直す
  useEffect(() => {
    if (skip || !active) return
    const id = setInterval(() => {
      void refetchTasks()
    }, VIDEO_POLL_MS)
    return () => clearInterval(id)
  }, [skip, active, refetchTasks])

  // 生成中 → 完成・失敗に変わったらお知らせする（最初に読み込んだ分は知らせない）
  useEffect(() => {
    if (tasksData === undefined) return
    const list = tasksData.videoGenerationTasks
    const previous = seenStatuses.current
    const next = new Map(list.map((task) => [task.nanoid, task.status]))
    seenStatuses.current = next
    if (previous === null) return
    let finished = false
    for (const task of list) {
      const before = previous.get(task.nanoid)
      if (!before || !isActiveVideoStatus(before as VideoTaskView["status"])) {
        continue
      }
      if (task.status === "DONE") {
        finished = true
        toast(t`動画ができました`)
        setJustCompleted((current) => ({ ...current, [task.nanoid]: true }))
      } else if (task.status === "ERROR") {
        finished = true
        toast(task.error || t`生成に失敗しました。コインは返却されます。`)
      }
    }
    if (finished) {
      void refetchConfig()
      coin.refresh()
    }
  }, [tasksData, refetchConfig, coin.refresh, t])

  const durations = config?.durations ?? DEFAULT_VIDEO_DURATIONS
  const maxSecPro = config?.maxSecPro ?? 10

  // 高画質で選べない長さが残らないようにする
  useEffect(() => {
    if (isVideoDurationAllowed({ maxSecPro }, quality, durationSec)) return
    const allowed = durations.filter((sec) =>
      isVideoDurationAllowed({ maxSecPro }, quality, sec),
    )
    setDurationSec(allowed[allowed.length - 1] ?? 5)
  }, [maxSecPro, quality, durationSec, durations])

  const plan = config
    ? planVideoPrice(config, quality, durationSec, wantsFree)
    : null
  const premiumBalance = coin.balance?.premiumCoinsBalance ?? null
  const shortage =
    plan !== null &&
    !plan.isFree &&
    plan.coins !== null &&
    premiumBalance !== null &&
    premiumBalance < plan.coins

  const suspendedUntil = activeSuspendedUntil(
    config?.suspendedUntil,
    // 期限はサーバー時刻の目安でよいので、描画ごとの現在時刻で比べる
    Date.now(),
  )
  const isDailyLimit =
    config !== null && config.perDay > 0 && config.usedToday >= config.perDay

  const prompt = mode === "I2V" ? promptI2V : promptT2V
  const setPrompt = mode === "I2V" ? setPromptI2V : setPromptT2V

  const examples = [
    t`桜並木を走る女の子`,
    t`雨の夜の街を歩く猫`,
    t`夕焼けの海辺で踊る少女`,
    t`宇宙を泳ぐクジラ`,
    t`森で光るホタルと少年`,
    t`雪の街を駆ける犬`,
  ]

  const onPickFile = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast(t`画像ファイルを選んでください`)
      return
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast(t`画像は10MB以下にしてください`)
      return
    }
    setIsImageLoading(true)
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const size = await readImageSize(dataUrl)
      setImage({ src: dataUrl, remoteUrl: null, ...size })
      setAspect(toVideoAspect(size.width, size.height))
    } catch {
      toast(t`画像を読み込めませんでした`)
    } finally {
      setIsImageLoading(false)
    }
  }

  const showError = (code: unknown, fallback: string) => {
    switch (toVideoErrorKind(code)) {
      case "disabled":
        return toast(t`動画生成は準備中です`)
      case "daily":
        return toast(t`今日の動画生成の上限に達しました`)
      case "pending":
        return toast(
          t`順番待ちの動画が多すぎます。完成してからもう一度お試しください`,
        )
      case "coin":
        setIsCoinDialogOpen(true)
        return toast(t`プレミアムコインが足りません`)
      case "suspended":
        void refetchConfig()
        return toast(t`いま動画生成は停止中です`)
      case "prompt":
        return toast(
          t`性的な内容は動画にできません。全年齢向けの内容にしてください`,
        )
      case "image":
        return toast(t`この画像は使えません。別の画像でお試しください`)
      default:
        return toast(fallback)
    }
  }

  const hasInput = mode === "T2V" ? promptT2V.trim().length > 0 : image !== null
  const canSubmit =
    !isSubmitting &&
    config?.enabled === true &&
    suspendedUntil === null &&
    !isDailyLimit &&
    hasInput

  const onSubmit = async () => {
    if (!canSubmit) return
    if (shortage) {
      setIsCoinDialogOpen(true)
      return
    }
    const token = tokenData?.viewer?.token
    if (mode === "I2V" && image && !image.remoteUrl && !token) {
      toast(t`認証エラーが発生しました。ログインし直してください。`)
      return
    }
    setIsSubmitting(true)
    const startedAt = Date.now()
    const casting = mode === "I2V"
    if (casting) {
      setIsCasting(true)
      // スマホでは生成ボタンの上に画像があるので、演出が見える位置へ戻す
      stageRef.current?.scrollIntoView({ behavior: "smooth", block: "center" })
    }
    try {
      let startImageUrl: string | null = null
      if (mode === "I2V" && image) {
        startImageUrl =
          image.remoteUrl ?? (await uploadPublicImage(image.src, token ?? ""))
      }
      const result = await createTask({
        variables: {
          input: {
            mode,
            quality,
            durationSec,
            aspect,
            prompt: prompt.trim(),
            startImageUrl,
            useFreeSlot: plan?.notFreeReason === null ? wantsFree : undefined,
          },
        },
      })
      if (result.errors?.length) {
        showError(
          result.errors[0]?.extensions?.code,
          t`動画の生成を始められませんでした`,
        )
        return
      }
      // 受付が早くても、魔法の演出は最後まで見せる
      if (casting) {
        await sleep(Math.max(0, VIDEO_CAST_MIN_MS - (Date.now() - startedAt)))
      }
      const created = result.data?.createVideoGenerationTask
      if (created && mode === "I2V" && image) {
        setPreviews((current) => ({ ...current, [created.nanoid]: image.src }))
      }
      toast(t`動画の生成を受け付けました`)
      await Promise.all([refetchTasks(), refetchConfig()])
      coin.refresh()
      historyRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
    } catch (error) {
      const code = (
        error as { graphQLErrors?: { extensions?: { code?: unknown } }[] }
      ).graphQLErrors?.[0]?.extensions?.code
      showError(code, t`動画の生成を始められませんでした`)
    } finally {
      setIsCasting(false)
      setIsSubmitting(false)
    }
  }

  const onCancel = async (nanoid: string) => {
    setBusyNanoid(nanoid)
    try {
      await cancelTask({ variables: { input: { nanoid } } })
      await Promise.all([refetchTasks(), refetchConfig()])
      coin.refresh()
    } catch {
      toast(t`キャンセルできませんでした`)
    } finally {
      setBusyNanoid(null)
    }
  }

  const onDelete = async (nanoid: string) => {
    setBusyNanoid(nanoid)
    try {
      await deleteTask({ variables: { input: { nanoid } } })
      await refetchTasks()
    } catch {
      toast(t`削除できませんでした`)
    } finally {
      setBusyNanoid(null)
    }
  }

  if (auth.isLoading) {
    return (
      <div className="flex justify-center p-16">
        <Loader2Icon className="size-6 animate-spin" />
      </div>
    )
  }

  if (!auth.isLoggedIn) {
    return (
      <div
        className="mx-auto max-w-xl p-8 text-center"
        data-testid="video-login"
      >
        <p className="mb-4">{t`動画生成を使うにはログインしてください。`}</p>
        <Button asChild>
          <Link to="/login">{t`ログイン`}</Link>
        </Button>
      </div>
    )
  }

  if (config !== null && !config.enabled) {
    return (
      <div
        className="mx-auto max-w-xl p-8 text-center"
        data-testid="video-coming-soon"
      >
        <h1 className="mb-2 font-bold text-xl">{t`動画生成`}</h1>
        <p className="text-muted-foreground">{t`動画生成は準備中です。もうしばらくお待ちください。`}</p>
      </div>
    )
  }

  const queueLength = config?.queueLength ?? 0

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-5 py-4">
      <header>
        <h1 className="font-bold text-xl">{t`動画生成`}</h1>
        <p className="text-muted-foreground text-sm">
          {t`画像や文章から、音つきの動画を作れます。`}
        </p>
      </header>

      {suspendedUntil !== null && (
        <div
          className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm"
          data-testid="video-suspended"
        >
          {t`動画生成は${new Date(suspendedUntil * 1000).toLocaleString(i18n.locale)}まで停止しています。全年齢向けではない内容の依頼が続いたためです。`}
        </div>
      )}

      <VideoModeTabs
        value={mode}
        onChange={onModeChange}
        disabled={isSubmitting}
      />

      <section className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <div className="flex flex-col gap-4 rounded-2xl border p-4">
          {mode === "I2V" && (
            <div ref={stageRef}>
              <VideoImageStage
                image={image}
                isLoading={isImageLoading}
                isCasting={isCasting}
                onPickFile={(file) => void onPickFile(file)}
                onClear={() => setImage(null)}
              />
            </div>
          )}

          <div className="flex flex-col gap-2">
            <label htmlFor="video-prompt" className="font-semibold text-sm">
              {mode === "I2V" ? t`動きの指示（任意）` : t`プロンプト`}
            </label>
            <Textarea
              id="video-prompt"
              value={prompt}
              maxLength={1000}
              rows={mode === "I2V" ? 3 : 5}
              onChange={(event) => setPrompt(event.target.value)}
              placeholder={
                mode === "I2V"
                  ? t`例: 髪が風でゆれる、カメラがゆっくり近づく`
                  : t`例: 夕焼けの海辺を歩く猫、アニメ調`
              }
            />
            {mode === "T2V" && (
              <div
                className="flex flex-col gap-1.5"
                data-testid="video-examples"
              >
                <span className="text-muted-foreground text-xs">{t`例文`}</span>
                <div className="flex flex-wrap gap-2">
                  {examples.map((example) => (
                    <button
                      key={example}
                      type="button"
                      onClick={() => setPrompt(example)}
                      className="rounded-full border bg-background px-3 py-1 text-xs transition-colors hover:border-fuchsia-400 hover:bg-fuchsia-50 dark:hover:bg-fuchsia-950/40"
                    >
                      {example}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border p-4">
          <VideoSettings
            isImageMode={mode === "I2V"}
            aspect={aspect}
            onAspectChange={setAspect}
            durationSec={durationSec}
            onDurationChange={setDurationSec}
            durations={durations}
            quality={quality}
            onQualityChange={setQuality}
            maxSecPro={maxSecPro}
          />

          {plan !== null && config !== null && (
            <VideoPricePanel
              plan={plan}
              freeLeft={config.freeLeftThisMonth}
              freeSlotMaxSec={config.freeSlotMaxSec}
              wantsFree={wantsFree}
              onWantsFreeChange={setWantsFree}
              balance={premiumBalance}
              isBalanceLoading={coin.isLoading && premiumBalance === null}
              onBuyCoins={() => setIsCoinDialogOpen(true)}
            />
          )}

          {queueLength > 0 && (
            <div
              className="flex items-center justify-center gap-2 rounded-xl border border-fuchsia-300 bg-fuchsia-50 px-3 py-2 font-bold text-fuchsia-700 text-sm dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200"
              data-testid="video-queue"
            >
              <HourglassIcon className="size-4" />
              {t`順番待ち ${queueLength}本`}
            </div>
          )}

          <Button
            size="lg"
            disabled={!canSubmit}
            onClick={onSubmit}
            data-testid="video-submit"
            className={cn(
              "h-12 text-base",
              mode === "I2V" &&
                "bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-500 text-white hover:opacity-90",
            )}
          >
            {isSubmitting ? (
              <Loader2Icon className="mr-2 size-5 animate-spin" />
            ) : (
              mode === "I2V" && <WandSparklesIcon className="mr-2 size-5" />
            )}
            {isSubmitting
              ? t`受け付けています…`
              : mode === "I2V"
                ? t`魔法をかける（動画にする）`
                : t`動画を生成`}
          </Button>

          {isDailyLimit && (
            <p className="text-destructive text-xs">
              {t`今日の動画生成の上限に達しました`}
            </p>
          )}

          <div className="flex flex-col gap-1 text-muted-foreground text-xs">
            <p className="flex items-center gap-1.5">
              <ShieldCheckIcon className="size-4 shrink-0" />
              {t`全年齢向けの画像・内容だけ動画にできます`}
            </p>
            <p>{t`ふつう1分ほどで完成します`}</p>
            <p>{t`完成したらこの画面でお知らせします`}</p>
            {config !== null && config.perDay > 0 && (
              <p>{t`今日 ${config.usedToday} / ${config.perDay} 本`}</p>
            )}
          </div>
        </div>
      </section>

      <section ref={historyRef} className="flex flex-col gap-3">
        <h2 className="font-semibold">{t`生成履歴`}</h2>
        {tasks.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {t`まだ動画はありません。`}
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tasks.map((task) => (
              <VideoTaskCard
                key={task.nanoid}
                task={task}
                previewSrc={previews[task.nanoid]}
                justCompleted={justCompleted[task.nanoid] === true}
                isBusy={busyNanoid === task.nanoid}
                onCancel={onCancel}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </section>

      <LazyPurchasePremiumCoinsDialog
        currentBalance={premiumBalance ?? 0}
        open={isCoinDialogOpen}
        onOpenChange={(open) => {
          setIsCoinDialogOpen(open)
          if (!open) coin.refresh()
        }}
        initialCoinAmount={
          shortage && plan?.coins != null && premiumBalance !== null
            ? plan.coins - premiumBalance
            : undefined
        }
        successPath="/video-generation"
        cancelPath="/video-generation"
        hideTrigger
      />
    </div>
  )
}
