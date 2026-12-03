import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { ImageIcon, Loader2Icon, Sparkles, TypeIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { ViewerTokenQuery } from "~/routes/($lang).generation._index/utils/generation-submit-queries"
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
  findVideoCost,
  hasActiveVideoTask,
  toVideoAspect,
  toVideoErrorKind,
  VIDEO_DURATIONS,
  VIDEO_HISTORY_LIMIT,
  VIDEO_POLL_MS,
  type VideoMode,
  type VideoQuality,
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

const readImageSize = (dataUrl: string) =>
  new Promise<{ width: number; height: number }>((resolve, reject) => {
    const image = new Image()
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight })
    image.onerror = () => reject(new Error("image"))
    image.src = dataUrl
  })

type Choice<T> = { value: T; label: string; disabled?: boolean; note?: string }

function ChoiceGroup<T extends string | number>(props: {
  label: string
  value: T
  choices: Choice<T>[]
  onChange: (value: T) => void
  testId: string
}) {
  return (
    <fieldset className="flex flex-col gap-1.5" data-testid={props.testId}>
      <legend className="mb-1 font-semibold text-sm">{props.label}</legend>
      <div className="flex flex-wrap gap-2">
        {props.choices.map((choice) => (
          <button
            key={String(choice.value)}
            type="button"
            disabled={choice.disabled}
            aria-pressed={choice.value === props.value}
            onClick={() => props.onChange(choice.value)}
            className={cn(
              "rounded-full border px-4 py-1.5 text-sm transition-colors disabled:cursor-not-allowed disabled:opacity-50",
              choice.value === props.value
                ? "border-transparent bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
                : "bg-background hover:bg-muted",
            )}
          >
            {choice.label}
            {choice.note ? (
              <span className="ml-1 text-xs opacity-80">{choice.note}</span>
            ) : null}
          </button>
        ))}
      </div>
    </fieldset>
  )
}

/**
 * 動画生成（画像から / 文章から、最大 10 秒、有料プラン）
 */
export function VideoGenerationPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)

  const [mode, setMode] = useState<VideoMode>("I2V")
  const [prompt, setPrompt] = useState("")
  const [durationSec, setDurationSec] = useState<number>(5)
  const [quality, setQuality] = useState<VideoQuality>("NORMAL")
  const [image, setImage] = useState<{
    dataUrl: string
    width: number
    height: number
  } | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [busyNanoid, setBusyNanoid] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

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

  const [createTask] = useMutation(CreateVideoGenerationTaskMutation)
  const [cancelTask] = useMutation(CancelVideoGenerationTaskMutation)
  const [deleteTask] = useMutation(DeleteVideoGenerationTaskMutation)

  const config = configData?.videoGenerationConfig ?? null
  const tasks: VideoTaskView[] = tasksData?.videoGenerationTasks ?? []
  const active = hasActiveVideoTask(tasks)

  // 実行中の動画があるあいだだけ履歴を取り直す
  useEffect(() => {
    if (skip || !active) return
    const id = setInterval(() => {
      void refetchTasks()
    }, VIDEO_POLL_MS)
    return () => clearInterval(id)
  }, [skip, active, refetchTasks])

  const maxSec = config?.maxSec ?? 0
  const canPro = config?.canUsePro ?? false

  // プランで使えない選択が残らないようにする
  useEffect(() => {
    if (config === null) return
    if (!config.canUsePro && quality === "PRO") setQuality("NORMAL")
    if (durationSec > config.maxSec && config.maxSec > 0) setDurationSec(5)
  }, [config, quality, durationSec])

  const usedToday = config?.usedToday ?? 0
  const perDay = config?.perDay ?? 0
  const cost = config ? findVideoCost(config.costs, quality, durationSec) : null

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
    try {
      const dataUrl = await readFileAsDataUrl(file)
      const size = await readImageSize(dataUrl)
      setImage({ dataUrl, ...size })
    } catch {
      toast(t`画像を読み込めませんでした`)
    }
  }

  const showError = (code: unknown, fallback: string) => {
    switch (toVideoErrorKind(code)) {
      case "disabled":
        return toast(t`動画生成は準備中です`)
      case "plan":
        return toast(t`動画生成はライト以上の有料プランで使えます`)
      case "daily":
        return toast(t`今日の動画生成の上限に達しました`)
      case "pending":
        return toast(
          t`順番待ちの動画が多すぎます。完成してからもう一度お試しください`,
        )
      case "coin":
        return toast(t`コインが足りません`)
      default:
        return toast(fallback)
    }
  }

  const canSubmit =
    !isSubmitting &&
    config?.enabled === true &&
    config.canUse &&
    (mode === "T2V" ? prompt.trim().length > 0 : image !== null)

  const onSubmit = async () => {
    if (!canSubmit) return
    setIsSubmitting(true)
    try {
      let startImageUrl: string | null = null
      if (mode === "I2V" && image) {
        const token = tokenData?.viewer?.token
        if (!token) {
          toast(t`認証エラーが発生しました。ログインし直してください。`)
          return
        }
        startImageUrl = await uploadPublicImage(image.dataUrl, token)
      }
      const result = await createTask({
        variables: {
          input: {
            mode,
            quality,
            durationSec,
            aspect: toVideoAspect(image?.width ?? 16, image?.height ?? 9),
            prompt: prompt.trim(),
            startImageUrl,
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
      toast(t`動画の生成を受け付けました`)
      await Promise.all([refetchTasks(), refetchConfig()])
    } catch (error) {
      const code = (
        error as { graphQLErrors?: { extensions?: { code?: unknown } }[] }
      ).graphQLErrors?.[0]?.extensions?.code
      showError(code, t`動画の生成を始められませんでした`)
    } finally {
      setIsSubmitting(false)
    }
  }

  const onCancel = async (nanoid: string) => {
    setBusyNanoid(nanoid)
    try {
      await cancelTask({ variables: { input: { nanoid } } })
      await Promise.all([refetchTasks(), refetchConfig()])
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

  return (
    <div className="mx-auto flex max-w-5xl flex-col gap-6 py-4">
      <header>
        <h1 className="font-bold text-xl">{t`Aipictors動画生成`}</h1>
        <p className="text-muted-foreground text-sm">
          {t`画像や文章から、最大10秒の動画を作れます（有料プラン限定）。`}
        </p>
      </header>

      {config !== null && !config.canUse && (
        <div
          className="rounded-lg border border-violet-300 bg-violet-50 p-4 text-sm dark:bg-violet-950/30"
          data-testid="video-plan-guide"
        >
          <p className="mb-2">{t`動画生成はライト・スタンダード・プレミアムの有料プランで使えます。`}</p>
          <Button asChild size="sm">
            <Link to="/plus">{t`プランを見る`}</Link>
          </Button>
        </div>
      )}

      <section className="flex flex-col gap-5 rounded-lg border p-4">
        <ChoiceGroup<VideoMode>
          testId="video-mode"
          label={t`作り方`}
          value={mode}
          onChange={setMode}
          choices={[
            { value: "I2V", label: t`画像から` },
            { value: "T2V", label: t`文章から` },
          ]}
        />

        {mode === "I2V" && (
          <div className="flex flex-col gap-2">
            <span className="font-semibold text-sm">{t`最初の画像`}</span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              className="hidden"
              data-testid="video-image-input"
              onChange={(event) => {
                void onPickFile(event.target.files?.[0])
                event.target.value = ""
              }}
            />
            {image ? (
              <div className="flex items-center gap-3">
                <img
                  src={image.dataUrl}
                  alt={t`選んだ画像`}
                  className="max-h-40 rounded-md border"
                />
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setImage(null)}
                >
                  {t`画像を外す`}
                </Button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="flex h-32 flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed text-muted-foreground text-sm hover:bg-muted"
              >
                <ImageIcon className="size-6" />
                {t`画像を選ぶ`}
              </button>
            )}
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
            rows={3}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder={
              mode === "I2V"
                ? t`例: 髪が風でゆれる、カメラがゆっくり近づく`
                : t`例: 夕焼けの海辺を歩く猫、アニメ調`
            }
          />
        </div>

        <ChoiceGroup<number>
          testId="video-duration"
          label={t`長さ`}
          value={durationSec}
          onChange={setDurationSec}
          choices={VIDEO_DURATIONS.map((sec) => ({
            value: sec,
            label: t`${sec}秒`,
            note: sec === 10 ? t`実験的` : undefined,
            disabled: config !== null && sec > maxSec,
          }))}
        />

        <ChoiceGroup<VideoQuality>
          testId="video-quality"
          label={t`画質`}
          value={quality}
          onChange={setQuality}
          choices={[
            { value: "NORMAL", label: t`標準` },
            {
              value: "PRO",
              label: t`高画質`,
              note: t`スタンダード以上`,
              disabled: config !== null && !canPro,
            },
          ]}
        />

        <div className="flex flex-wrap items-center justify-between gap-3 border-t pt-4">
          <div className="text-sm" data-testid="video-cost">
            <p className="font-semibold">
              {cost !== null ? t`${cost}コイン` : t`コイン: -`}
            </p>
            {config !== null && config.canUse && (
              <p className="text-muted-foreground text-xs">
                {t`今日 ${usedToday} / ${perDay} 本`}
              </p>
            )}
          </div>
          <Button
            size="lg"
            disabled={!canSubmit}
            onClick={onSubmit}
            data-testid="video-submit"
          >
            {isSubmitting ? (
              <Loader2Icon className="mr-2 size-4 animate-spin" />
            ) : mode === "I2V" ? (
              <Sparkles className="mr-2 size-4" />
            ) : (
              <TypeIcon className="mr-2 size-4" />
            )}
            {t`動画を生成`}
          </Button>
        </div>
      </section>

      <section className="flex flex-col gap-3">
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
                isBusy={busyNanoid === task.nanoid}
                onCancel={onCancel}
                onDelete={onDelete}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
