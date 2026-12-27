import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import {
  EyeOffIcon,
  HourglassIcon,
  Loader2Icon,
  ShieldCheckIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ResizablePanelWithMemory } from "~/components/resizable-panel-with-memory"
import { Button } from "~/components/ui/button"
import { ResizableHandle, ResizablePanelGroup } from "~/components/ui/resizable"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { GenerationThumbnailColumnsButtons } from "~/routes/($lang).generation._index/components/task-view/generation-thumbnail-columns-buttons"
import { ViewerTokenQuery } from "~/routes/($lang).generation._index/utils/generation-submit-queries"
import { openPostPage } from "~/routes/($lang).generation._index/utils/open-post-page"
import {
  columnsToThumbnailSize,
  thumbnailSizeToColumns,
} from "~/routes/($lang).generation._index/utils/thumbnail-columns"
import { LazyPurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import { StoryHistoryCard } from "~/routes/($lang).video-generation._index/components/studio/story-history-card"
import { VideoStudioPanel } from "~/routes/($lang).video-generation._index/components/studio/video-studio-panel"
import { VideoCharacterField } from "~/routes/($lang).video-generation._index/components/video-character-field"
import type { VideoStageImage } from "~/routes/($lang).video-generation._index/components/video-image-stage"
import { VideoModeTabs } from "~/routes/($lang).video-generation._index/components/video-mode-tabs"
import { VideoPricePanel } from "~/routes/($lang).video-generation._index/components/video-price-panel"
import { VideoPromptBox } from "~/routes/($lang).video-generation._index/components/video-prompt-box"
import {
  type VideoContentMode,
  type VideoEngine,
  type VideoH3Model,
  VideoSettings,
  withH3Model,
} from "~/routes/($lang).video-generation._index/components/video-settings"
import {
  VideoTaskCard,
  type VideoTaskView,
} from "~/routes/($lang).video-generation._index/components/video-task-card"
import { VideoTaskDetailDialog } from "~/routes/($lang).video-generation._index/components/video-task-detail-dialog"
import {
  generateVideoWithCharacters,
  listNsfwVideoIds,
  listVideoCharacters,
  VIDEO_CHARACTER_COINS_PER_SEC,
  type VideoCharacter,
} from "~/routes/($lang).video-generation._index/utils/video-characters-api"
import { encodeVideoGenerationInfo } from "~/routes/($lang).video-generation._index/utils/video-generation-info"
import {
  CancelVideoGenerationTaskMutation,
  CreateVideoGenerationTaskMutation,
  DeleteVideoGenerationTaskMutation,
  VideoGenerationConfigQuery,
  VideoGenerationTasksQuery,
} from "~/routes/($lang).video-generation._index/utils/video-generation-queries"
import {
  activeSuspendedUntil,
  applyVideoTaste,
  DEFAULT_VIDEO_DURATIONS,
  filterVideoTasks,
  formatVideoTaskTime,
  hasActiveVideoTask,
  isActiveVideoStatus,
  isVideoDurationAllowed,
  parseVideoSearch,
  planVideoPrice,
  readStoredVideoHistoryColumns,
  splitVideoTaste,
  toVideoAspect,
  toVideoErrorKind,
  toVideoPostPath,
  toVideoReuse,
  VIDEO_ASPECT_OPTIONS,
  VIDEO_CAST_MIN_MS,
  VIDEO_HISTORY_LIMIT,
  VIDEO_POLL_MS,
  type VideoAspect,
  type VideoHistoryFilter,
  type VideoMode,
  type VideoQuality,
  type VideoTaste,
  writeStoredVideoHistoryColumns,
} from "~/routes/($lang).video-generation._index/utils/video-generation-utils"
import {
  type StudioProjectSummary,
  type StudioUsage,
  studioRequest,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"
import { uploadPublicImage } from "~/utils/upload-public-image"

const STORY_STORAGE_KEY = "aipictors.videoGeneration.story"
const ENGINE_STORAGE_KEY = "aipictors.videoGeneration.engine"
const H3_MODEL_STORAGE_KEY = "aipictors.videoGeneration.h3Model"
const TASTE_STORAGE_KEY = "aipictors.videoGeneration.taste"
// 履歴の成人向けのサムネイルをぼかすか（既定はぼかす。"off" で外す）
const BLUR_STORAGE_KEY = "aipictors.videoGeneration.historyBlur"
// 内容（自動・全年齢向け・NSFW）を覚える。古い NSFW のスイッチ（"1"）は NSFW として引き継ぐ
const CONTENT_STORAGE_KEY = "aipictors.videoGeneration.contentMode"
const NSFW_STORAGE_KEY = "aipictors.videoGeneration.nsfw"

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

  // 「ストーリー」（長い動画）を開いているか。使える人だけ切り替えに出す
  const [isStory, setIsStory] = useState(false)
  const [isStoryEnabled, setIsStoryEnabled] = useState(false)
  // 画像から・文章から は 1 つの画面。画像を付ければ画像から、付けなければ文章から作る
  const [prompt, setPrompt] = useState("")
  // テイスト（アニメ・セミリアル・リアル。指定しないこともできる。選んだものは覚える）
  const [taste, setTasteState] = useState<VideoTaste>("none")
  // 登場人物（登録した人物のプリセット。選んだ人物の id）
  const [characters, setCharacters] = useState<VideoCharacter[]>([])
  const [characterIds, setCharacterIds] = useState<string[]>([])
  // 履歴のぼかし（成人向けの動画・ストーリーのサムネイル）
  const [isHistoryBlurred, setIsHistoryBlurredState] = useState(true)
  const [nsfwIds, setNsfwIds] = useState<Set<string>>(new Set())
  const [durationSec, setDurationSec] = useState<number>(5)
  const [quality, setQuality] = useState<VideoQuality>("NORMAL")
  // 動画のエンジン（標準は Studio = MiniMax H3。従来モデルも選べる。選んだものは覚える）
  const [engine, setEngineState] = useState<VideoEngine>("h3")
  // Studio の本体（標準 / DaSiWa）。選んだものは覚える
  const [h3Model, setH3ModelState] = useState<VideoH3Model>("singularity")
  // 内容: auto = 全年齢向けで作り、R18 などと判断されたら自動で NSFW（Studio）/ allages = 成人向けにしない / nsfw = 成人向け（Studio だけ）
  const [contentMode, setContentModeState] = useState<VideoContentMode>("auto")
  const [aspect, setAspect] = useState<VideoAspect>("LANDSCAPE")
  const [wantsFree, setWantsFree] = useState(true)
  const [image, setImage] = useState<PickedImage | null>(null)
  const [isImageLoading, setIsImageLoading] = useState(false)
  const mode: VideoMode = image !== null || isImageLoading ? "I2V" : "T2V"
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [isCasting, setIsCasting] = useState(false)
  const [isCoinDialogOpen, setIsCoinDialogOpen] = useState(false)
  const [busyNanoid, setBusyNanoid] = useState<string | null>(null)
  const [previews, setPreviews] = useState<Record<string, string>>({})
  const [justCompleted, setJustCompleted] = useState<Record<string, true>>({})
  // 履歴の絞り込み（STORY = ストーリーで作った作品だけ）
  const [historyFilter, setHistoryFilter] = useState<
    VideoHistoryFilter | "STORY"
  >("ALL")
  // ストーリーで作った作品（生成履歴にも並べる）
  const [stories, setStories] = useState<StudioProjectSummary[]>([])
  // ストーリーの画面の「作る」「履歴」
  const [storyTab, setStoryTab] = useState<"create" | "history">("create")
  // 履歴から作品を開いたときに、ストーリーの画面を開き直す（URL の ?story= で開く）
  const [storyPanelKey, setStoryPanelKey] = useState(0)
  const [openNanoid, setOpenNanoid] = useState<string | null>(null)
  const [isTouch, setIsTouch] = useState(false)
  const [isDesktop, setIsDesktop] = useState(false)
  // スマホは「作る」「履歴」を切り替えて見る（縦に長いフォームの下まで送らなくても履歴が見られる）
  const [mobileTab, setMobileTab] = useState<"create" | "history">("create")
  const [historyColumns, setHistoryColumnsState] = useState(4)
  // スマホで画面に入っている完成済みの動画（最後に入ったものを動かす）
  const [visibleNanoids, setVisibleNanoids] = useState<string[]>([])
  const historyRef = useRef<HTMLElement>(null)
  const formRef = useRef<HTMLDivElement>(null)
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

  useEffect(() => {
    void studioRequest<StudioUsage>("usage").then((result) => {
      setIsStoryEnabled(result.ok && result.data.enabled)
    })
    const search = new URLSearchParams(window.location.search)
    let stored = false
    try {
      stored = window.localStorage.getItem(STORY_STORAGE_KEY) === "1"
    } catch {
      // 覚えられない環境では毎回「画像から」などで開く
    }
    if (
      search.has("story") ||
      search.get("mode") === "story" ||
      (stored && !search.has("imageUrl") && !search.has("mode"))
    ) {
      setIsStory(true)
    }
  }, [auth.isLoggedIn])

  const loadStories = useCallback(async () => {
    const result = await studioRequest<StudioProjectSummary[]>("projects")
    if (result.ok) setStories(result.data)
  }, [])

  useEffect(() => {
    if (!auth.isLoggedIn || !isStoryEnabled) return
    void loadStories()
  }, [auth.isLoggedIn, isStoryEnabled, loadStories])

  // 履歴を開いたら、ストーリーの作品を取り直す（作成中の作品の進み具合）
  useEffect(() => {
    if (!auth.isLoggedIn || !isStoryEnabled) return
    if (storyTab === "history" || mobileTab === "history") void loadStories()
  }, [auth.isLoggedIn, isStoryEnabled, storyTab, mobileTab, loadStories])

  /**
   * 履歴のストーリーの作品を開く（シーン・コマを見て、作り直し・差し替え・修正ができる画面）
   */
  const openStory = (nanoid: string) => {
    const url = new URL(window.location.href)
    url.searchParams.set("story", nanoid)
    window.history.replaceState(window.history.state, "", url)
    onStoryChange(true)
    setStoryTab("create")
    setStoryPanelKey((key) => key + 1)
    window.scrollTo({ top: 0 })
  }

  const onStoryChange = (next: boolean) => {
    setIsStory(next)
    try {
      if (next) window.localStorage.setItem(STORY_STORAGE_KEY, "1")
      else window.localStorage.removeItem(STORY_STORAGE_KEY)
    } catch {
      // 覚えないだけ
    }
  }

  // 最後に使ったモード・URL の ?mode= / ?imageUrl= で開く（hydration のあとで決める）
  useEffect(() => {
    const parsed = parseVideoSearch(window.location.search)
    // 作品ページの参照生成: 同じプロンプト・長さ・画質・縦横を入れる
    if (parsed.prompt) setPrompt(parsed.prompt)
    if (parsed.durationSec !== null) setDurationSec(parsed.durationSec)
    if (parsed.quality !== null) setQuality(parsed.quality)
    if (parsed.aspect !== null) setAspect(parsed.aspect)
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

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(TASTE_STORAGE_KEY)
      if (saved === "anime" || saved === "semireal" || saved === "real")
        setTasteState(saved)
    } catch {
      // 指定しないまま
    }
  }, [])

  useEffect(() => {
    if (!auth.isLoggedIn) return
    void listVideoCharacters().then((result) => {
      if (result.ok) setCharacters(result.data)
    })
  }, [auth.isLoggedIn])

  useEffect(() => {
    try {
      if (window.localStorage.getItem(BLUR_STORAGE_KEY) === "off")
        setIsHistoryBlurredState(false)
    } catch {
      // ぼかしたまま
    }
  }, [])

  const setIsHistoryBlurred = (next: boolean) => {
    setIsHistoryBlurredState(next)
    try {
      if (next) window.localStorage.removeItem(BLUR_STORAGE_KEY)
      else window.localStorage.setItem(BLUR_STORAGE_KEY, "off")
    } catch {
      // 覚えないだけ
    }
  }

  // 成人向けの動画の nanoid（履歴が変わったら取り直す。依頼のあとで NSFW に切り替わるものもある）
  const nsfwKey = tasks.map((task) => `${task.nanoid}:${task.status}`).join(",")
  useEffect(() => {
    if (!auth.isLoggedIn || nsfwKey === "") return
    void listNsfwVideoIds().then((result) => {
      if (result.ok) setNsfwIds(new Set(result.data))
    })
  }, [auth.isLoggedIn, nsfwKey])

  const setTaste = (next: VideoTaste) => {
    setTasteState(next)
    try {
      if (next === "none") window.localStorage.removeItem(TASTE_STORAGE_KEY)
      else window.localStorage.setItem(TASTE_STORAGE_KEY, next)
    } catch {
      // 覚えないだけ
    }
  }

  const onCharacterIdsChange = (ids: string[]) => {
    setCharacterIds(ids)
    // 人物の画像を参照するときは標準画質（720p）まで
    if (ids.length > 0) setQuality("NORMAL")
  }

  const setH3Model = (next: VideoH3Model) => {
    setH3ModelState(next)
    try {
      if (next !== "singularity")
        window.localStorage.setItem(H3_MODEL_STORAGE_KEY, next)
      else window.localStorage.removeItem(H3_MODEL_STORAGE_KEY)
    } catch {
      // 覚えないだけ
    }
  }

  const setEngine = (next: VideoEngine) => {
    setEngineState(next)
    try {
      window.localStorage.setItem(ENGINE_STORAGE_KEY, next)
    } catch {
      // 覚えないだけ
    }
  }

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(CONTENT_STORAGE_KEY)
      if (saved === "allages" || saved === "nsfw") setContentModeState(saved)
      else if (window.localStorage.getItem(NSFW_STORAGE_KEY) === "1")
        setContentModeState("nsfw")
    } catch {
      // 自動のまま
    }
  }, [])

  /** 内容の切り替え。確認の画面は出さない（NSFW を選ぶことが、注釈への同意） */
  const setContentMode = (next: VideoContentMode) => {
    setContentModeState(next)
    if (next === "nsfw") setQuality("NORMAL")
    try {
      if (next === "auto") window.localStorage.removeItem(CONTENT_STORAGE_KEY)
      else window.localStorage.setItem(CONTENT_STORAGE_KEY, next)
      window.localStorage.removeItem(NSFW_STORAGE_KEY)
    } catch {
      // 覚えないだけ
    }
  }

  useEffect(() => {
    try {
      if (window.localStorage.getItem(ENGINE_STORAGE_KEY) === "grok") {
        setEngineState("grok")
      }
      // 選んだ本体を戻す（何も選んでいなければ既定の Singularity）
      const savedH3Model = window.localStorage.getItem(H3_MODEL_STORAGE_KEY)
      if (savedH3Model === "dasiwa" || savedH3Model === "official") {
        setH3ModelState(savedH3Model)
      }
    } catch {
      // 標準のまま
    }
  }, [])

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

  // NSFW は 画像から・文章から それぞれ使えるときだけ（標準画質・Studio・無料枠なし）
  const nsfwAllowed =
    mode === "I2V"
      ? config?.nsfwAvailable === true
      : config?.nsfwT2vAvailable === true
  const isNsfw = contentMode === "nsfw" && nsfwAllowed
  // 人物の画像を参照して作るとき（成人向けの人物・NSFW では説明の文章を足すだけ）は、無料枠なしで 1 秒 30 コイン
  const selectedCharacters = characterIds
    .map((id) => characters.find((character) => character.id === id))
    .filter((character): character is VideoCharacter => Boolean(character))
  const hasAdultCharacter = selectedCharacters.some(
    (character) => character.rating !== "G" && character.rating !== "R15",
  )
  const usesCharacterImages =
    selectedCharacters.length > 0 && !isNsfw && !hasAdultCharacter
  const plan = config
    ? usesCharacterImages
      ? {
          isFree: false,
          coins: VIDEO_CHARACTER_COINS_PER_SEC * durationSec,
          notFreeReason: "none" as const,
        }
      : planVideoPrice(
          config,
          selectedCharacters.length > 0 ? "NORMAL" : quality,
          durationSec,
          wantsFree && !isNsfw && selectedCharacters.length === 0,
        )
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

  // 人物の登録の元にできる履歴の画像（動画の元画像・ストーリーのサムネイル）
  const videoImageUrls = [
    ...new Set(
      tasks
        .flatMap((task) => [task.startImageUrl, task.thumbUrl])
        .filter((url): url is string => Boolean(url)),
    ),
  ]
  const storyImageUrls = stories
    .map((story) => story.thumbUrl)
    .filter((url): url is string => Boolean(url))

  /** 人物の登録用にファイルを Aipictors に置く（URL を返す） */
  const uploadCharacterImage = async (file: File) => {
    const token = tokenData?.viewer?.token
    if (!token) return null
    if (file.size > MAX_IMAGE_BYTES) {
      toast(t`画像は10MB以下にしてください`)
      return null
    }
    try {
      return await uploadPublicImage(await readFileAsDataUrl(file), token)
    } catch {
      return null
    }
  }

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
          contentMode === "allages" && nsfwAllowed
            ? t`全年齢向けでは性的な内容は作れません。内容を「自動」か「NSFW」にしてください`
            : isNsfw || nsfwAllowed
              ? t`登場人物は成人だけにしてください。子どもを思わせる内容や同意のない内容は作れません`
              : t`性的な内容は動画にできません。全年齢向けの内容にしてください`,
        )
      case "image":
        return toast(t`この画像は使えません。別の画像でお試しください`)
      default:
        return toast(fallback)
    }
  }

  const hasInput = image !== null || prompt.trim().length > 0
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
    const casting = false
    try {
      let startImageUrl: string | null = null
      if (mode === "I2V" && image) {
        startImageUrl =
          image.remoteUrl ?? (await uploadPublicImage(image.src, token ?? ""))
      }
      const input = {
        mode,
        quality,
        durationSec,
        aspect,
        prompt: applyVideoTaste(prompt, taste),
        startImageUrl,
        useFreeSlot: isNsfw
          ? false
          : plan?.notFreeReason === null
            ? wantsFree
            : undefined,
        // 内容を「全年齢向け」にしたときは、engine の後ろに ":allages" を付ける（api が成人向けに切り替えないようにする）
        // Studio の本体が既定（Singularity）以外のときは ":dasiwa" / ":official" も付ける（"h3:dasiwa:allages"）
        engine: `${withH3Model(isNsfw ? "h3" : config?.h3Available ? engine : "grok", h3Model)}${
          contentMode === "allages" && nsfwAllowed ? ":allages" : ""
        }`,
        nsfw: isNsfw ? true : undefined,
      }
      let createdNanoid: string | null = null
      if (characterIds.length > 0) {
        // 登場人物つきは、GraphQL の入力に項目を足さずに済ませるため、直接 API に依頼する（返りは同じ依頼）
        const apiAspect =
          VIDEO_ASPECT_OPTIONS.find((option) => option.value === aspect)
            ?.label ?? "16:9"
        const result = await generateVideoWithCharacters({
          ...input,
          mode: mode.toLowerCase(),
          quality: input.quality.toLowerCase(),
          aspect: apiAspect,
          characterIds,
        })
        if (!result.ok) {
          showError(
            result.code,
            result.message ?? t`動画の生成を始められませんでした`,
          )
          return
        }
        createdNanoid = result.data.nanoid
      } else {
        const result = await createTask({ variables: { input } })
        if (result.errors?.length) {
          showError(
            result.errors[0]?.extensions?.code,
            t`動画の生成を始められませんでした`,
          )
          return
        }
        createdNanoid = result.data?.createVideoGenerationTask?.nanoid ?? null
      }
      // 受付が早くても、魔法の演出は最後まで見せる
      if (casting) {
        await sleep(Math.max(0, VIDEO_CAST_MIN_MS - (Date.now() - startedAt)))
      }
      if (createdNanoid && mode === "I2V" && image) {
        const nanoid = createdNanoid
        setPreviews((current) => ({ ...current, [nanoid]: image.src }))
      }
      toast(t`動画の生成を受け付けました`)
      await Promise.all([refetchTasks(), refetchConfig()])
      coin.refresh()
      setMobileTab("history")
      requestAnimationFrame(() =>
        historyRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      )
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

  // マウスのない端末では、画面に入った動画を押さなくても動かす（動きを減らす設定のときは動かさない）
  useEffect(() => {
    const coarse = window.matchMedia("(hover: none) and (pointer: coarse)")
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)")
    const update = () => setIsTouch(coarse.matches && !reduce.matches)
    update()
    coarse.addEventListener("change", update)
    return () => coarse.removeEventListener("change", update)
  }, [])

  // PC（md 以上）は 2 カラム。列数は PC・スマホで別に覚える
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)")
    const update = () => {
      setIsDesktop(query.matches)
      setHistoryColumnsState(
        readStoredVideoHistoryColumns(query.matches ? "pc" : "sp") ??
          (query.matches ? 4 : 2),
      )
    }
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])

  const setHistoryColumns = (columns: number) => {
    setHistoryColumnsState(columns)
    writeStoredVideoHistoryColumns(isDesktop ? "pc" : "sp", columns)
  }

  const onVisibleChange = useCallback((nanoid: string, visible: boolean) => {
    setVisibleNanoids((current) => {
      const rest = current.filter((id) => id !== nanoid)
      return visible ? [...rest, nanoid] : rest
    })
  }, [])

  const onCopyPrompt = async (task: VideoTaskView) => {
    try {
      await navigator.clipboard.writeText(task.prompt)
      toast(t`プロンプトをコピーしました`)
    } catch {
      toast(t`コピーできませんでした`)
    }
  }

  const onPost = (task: VideoTaskView) => {
    if (!task.resultUrl) return
    // プロンプト・参照画像・設定も投稿画面へ渡して、作品の生成情報に残す
    openPostPage(
      toVideoPostPath(
        task.resultUrl,
        encodeVideoGenerationInfo({
          mode: task.mode,
          prompt: task.prompt,
          durationSec: task.durationSec,
          aspect: task.aspect,
          quality: task.quality,
          referenceImageUrl:
            task.mode === "I2V" ? (task.startImageUrl ?? null) : null,
        }),
      ),
    )
  }

  /** 履歴の内容をフォームに入れる（画像からは元画像も読み込む） */
  const onReuse = (task: VideoTaskView, withImage = true) => {
    const reuse = toVideoReuse(task, { withImage })
    setOpenNanoid(null)
    onStoryChange(false)
    // 履歴のプロンプトには、足したテイストが入っている。入れ直すときは分けて、二重に足さない
    const split = splitVideoTaste(reuse.prompt)
    setPrompt(split.prompt)
    setTasteState(split.taste)
    if (reuse.mode !== "I2V") {
      setImage(null)
      setAspect(reuse.aspect)
    }
    setQuality(reuse.quality)
    setDurationSec(reuse.durationSec)
    if (reuse.mode === "I2V") {
      if (reuse.imageUrl) {
        const remoteUrl = reuse.imageUrl
        setIsImageLoading(true)
        readImageSize(remoteUrl)
          .then((size) => {
            setImage({ src: remoteUrl, remoteUrl, ...size })
            setAspect(toVideoAspect(size.width, size.height))
          })
          .catch(() => toast(t`元の画像を読み込めませんでした`))
          .finally(() => setIsImageLoading(false))
      } else if (!withImage) {
        setImage(null)
      }
    }
    toast(
      reuse.mode === "I2V" && !reuse.imageUrl
        ? t`指示と設定を入れました。画像を選んでください`
        : t`同じ内容を入れました。必要なら変えて作れます`,
    )
    setMobileTab("create")
    // スマホはタブを切り替えた後の描画を待ってから送る
    requestAnimationFrame(() =>
      formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }),
    )
  }

  /**
   * 自動で NSFW にできなかった動画（無料枠・高画質で R18 の画像など）を、NSFW モードで作り直す。
   * 同じ内容をフォームに入れて NSFW をオンにするまで。押して作るのは本人
   */
  const onRetryNsfw = (task: VideoTaskView) => {
    // 画質などを戻す onReuse のあとに NSFW（標準画質）へ切り替える
    onReuse(task, true)
    setContentMode("nsfw")
  }

  /**
   * 水着など、Studio の全年齢向けなら作れる画像で止まった動画を、全年齢向け（Studio）で作り直す。
   * 同じ内容をフォームに入れて、内容を「全年齢向け」・Studio（標準画質・無料枠なし）にするまで。押して作るのは本人
   */
  const onRetryAllAges = (task: VideoTaskView) => {
    onReuse(task, true)
    setContentMode("allages")
    setEngine("h3")
    setQuality("NORMAL")
    setWantsFree(false)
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
  const hasBothModes =
    tasks.some((task) => task.mode === "I2V") &&
    tasks.some((task) => task.mode === "T2V")
  const hasStories = stories.length > 0
  // 絞り込みは種類が 2 つ以上あるときだけ出す。片方だけになったら外す（空の一覧にしない）
  const showHistoryFilter = hasBothModes || (hasStories && tasks.length > 0)
  const effectiveFilter = showHistoryFilter ? historyFilter : "ALL"
  const visibleTasks =
    effectiveFilter === "STORY"
      ? []
      : filterVideoTasks(
          tasks,
          hasBothModes ? (effectiveFilter as VideoHistoryFilter) : "ALL",
        )
  const visibleStories =
    effectiveFilter === "ALL" || effectiveFilter === "STORY" ? stories : []
  // 動画とストーリーの作品を、作った日時の新しい順に並べる
  const historyItems = [
    ...visibleTasks.map((task) => ({
      kind: "task" as const,
      key: task.nanoid,
      createdAt: task.createdAt,
      task,
    })),
    ...visibleStories.map((story) => ({
      kind: "story" as const,
      key: `story-${story.nanoid}`,
      createdAt: story.createdAt,
      story,
    })),
  ].sort((a, b) => b.createdAt - a.createdAt)
  const historyFilters: {
    value: VideoHistoryFilter | "STORY"
    label: string
  }[] = [
    { value: "ALL", label: t`すべて` },
    ...(hasBothModes
      ? ([
          { value: "I2V", label: t`画像から` },
          { value: "T2V", label: t`文章から` },
        ] as const)
      : []),
    ...(hasStories ? [{ value: "STORY" as const, label: t`ストーリー` }] : []),
  ]
  const openIndex = visibleTasks.findIndex((task) => task.nanoid === openNanoid)
  const openTask = openIndex >= 0 ? (visibleTasks[openIndex] ?? null) : null
  const activeCount = tasks.filter((task) =>
    isActiveVideoStatus(task.status),
  ).length
  const autoPlayNanoid = visibleNanoids[visibleNanoids.length - 1] ?? null
  // 日時の表示は描画ごとの現在時刻でよい（今日かどうかの目安）
  const nowMs = Date.now()

  const header = (
    <header className="flex flex-col gap-0.5">
      <h1 className="font-bold text-lg">{t`動画生成`}</h1>
      <p className="text-muted-foreground text-xs">
        {t`画像や文章から、音つきの動画を作れます。`}
      </p>
    </header>
  )

  const suspendedNotice = suspendedUntil !== null && (
    <div
      className="rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
      data-testid="video-suspended"
    >
      {t`動画生成は${new Date(suspendedUntil * 1000).toLocaleString(i18n.locale)}まで停止しています。全年齢向けではない内容の依頼が続いたためです。`}
    </div>
  )

  const submitArea = (
    <div className="flex flex-col gap-2">
      {queueLength > 0 && (
        <div
          className="flex items-center justify-center gap-2 rounded-xl border border-fuchsia-300 bg-fuchsia-50 px-3 py-1.5 font-bold text-fuchsia-700 text-xs dark:border-fuchsia-800 dark:bg-fuchsia-950/40 dark:text-fuchsia-200"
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
        className="h-12 w-full bg-gradient-to-r from-fuchsia-500 via-violet-500 to-sky-500 text-base text-white hover:opacity-90"
      >
        {isSubmitting ? (
          <Loader2Icon className="mr-2 size-5 animate-spin" />
        ) : (
          <WandSparklesIcon className="mr-2 size-5" />
        )}
        {isSubmitting ? t`受け付けています…` : t`動画を生成`}
      </Button>
      {isDailyLimit && (
        <p className="text-destructive text-xs">
          {t`今日の動画生成の上限に達しました`}
        </p>
      )}
    </div>
  )

  const form = (
    <div className="flex flex-col gap-4">
      <div ref={formRef} className="-mb-4 scroll-mt-32 md:scroll-mt-4" />
      {isStoryEnabled && (
        <VideoModeTabs
          isStory={false}
          onSelectVideo={() => {}}
          onSelectStory={() => onStoryChange(true)}
          disabled={isSubmitting}
        />
      )}

      <div className="flex flex-col gap-2" ref={stageRef}>
        <label htmlFor="video-prompt" className="font-semibold text-sm">
          {t`プロンプト`}
        </label>
        <VideoPromptBox
          image={image}
          isLoading={isImageLoading}
          disabled={isSubmitting}
          onPickFile={(file) => void onPickFile(file)}
          onClear={() => setImage(null)}
          prompt={prompt}
          onPromptChange={setPrompt}
          placeholder={
            image
              ? t`動きの指示（任意）。例: 髪が風でゆれる、カメラがゆっくり近づく`
              : t`例: 夕焼けの海辺を歩く猫。左の「画像」から、参照する画像を付けることもできます`
          }
        />
        {mode === "T2V" && (
          <div className="flex flex-col gap-1.5" data-testid="video-examples">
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

      <VideoCharacterField
        characters={characters}
        onCharactersChange={setCharacters}
        selectedIds={characterIds}
        onSelectedIdsChange={onCharacterIdsChange}
        videoImageUrls={videoImageUrls}
        storyImageUrls={storyImageUrls}
        uploadImage={uploadCharacterImage}
        disabled={isSubmitting}
        note={
          usesCharacterImages
            ? t`人物の画像を参照して、従来モデルで作ります（標準画質・無料枠なし・1秒${VIDEO_CHARACTER_COINS_PER_SEC}コイン）。プロンプトに名前を書くと、その人物として動きます`
            : t`成人向けでは画像そのものを使えないので、登録した見た目の説明を指示に足して作ります。プロンプトに名前を書くと、その人物として動きます`
        }
      />

      <VideoSettings
        isImageMode={mode === "I2V"}
        aspect={aspect}
        onAspectChange={setAspect}
        durationSec={durationSec}
        onDurationChange={setDurationSec}
        durations={durations}
        quality={quality}
        onQualityChange={(next) => {
          // NSFW は標準画質だけ
          if (next === "PRO" && isNsfw) {
            toast(t`NSFW の動画は標準画質だけです`)
            return
          }
          if (next === "PRO" && characterIds.length > 0) {
            toast(t`登場人物を使うときは標準画質です`)
            return
          }
          setQuality(next)
        }}
        maxSecPro={maxSecPro}
        taste={{ value: taste, onChange: setTaste }}
        content={
          nsfwAllowed ? { value: contentMode, onChange: setContentMode } : null
        }
        engine={
          config?.h3Available && !isNsfw && characterIds.length === 0
            ? {
                value: engine,
                onChange: setEngine,
                applies: mode === "I2V" && quality === "NORMAL",
              }
            : null
        }
        h3Model={
          // Studio で作るときだけ（NSFW はいつも Studio。登場人物つきは従来モデル）
          config?.h3Available &&
          characterIds.length === 0 &&
          (isNsfw ||
            (engine === "h3" && mode === "I2V" && quality === "NORMAL"))
            ? { value: h3Model, onChange: setH3Model }
            : null
        }
      />

      {plan !== null && config !== null && (
        <VideoPricePanel
          plan={plan}
          freeLeft={isNsfw ? 0 : config.freeLeftThisMonth}
          freeSlotMaxSec={config.freeSlotMaxSec}
          wantsFree={wantsFree && !isNsfw}
          onWantsFreeChange={setWantsFree}
          balance={premiumBalance}
          isBalanceLoading={coin.isLoading && premiumBalance === null}
          onBuyCoins={() => setIsCoinDialogOpen(true)}
        />
      )}

      <div className="flex flex-col gap-1 text-muted-foreground text-xs">
        <p className="flex items-center gap-1.5">
          <ShieldCheckIcon className="size-4 shrink-0" />
          {t`全年齢向けの画像・内容だけ動画にできます`}
        </p>
        <p>{t`ふつう1分ほどで完成します。完成したらこの画面でお知らせします`}</p>
        {config !== null && config.perDay > 0 && (
          <p>{t`今日 ${config.usedToday} / ${config.perDay} 本`}</p>
        )}
      </div>
    </div>
  )

  const history = (
    <section
      ref={historyRef}
      id="generation-history"
      className="flex min-h-0 scroll-mt-32 flex-col md:scroll-mt-0"
      data-testid="video-history"
    >
      <div className="sticky top-[6.5rem] z-10 flex flex-wrap items-center gap-2 bg-background/95 py-2 backdrop-blur md:top-0 md:pt-0.5">
        <h2 className="mr-auto font-semibold">
          {t`生成履歴`}
          {historyItems.length > 0 && (
            <span className="ml-1.5 font-normal text-muted-foreground text-sm">
              {historyItems.length}
            </span>
          )}
        </h2>
        {showHistoryFilter && (
          <div
            className="flex gap-0.5 rounded-full bg-muted p-0.5"
            role="tablist"
            aria-label={t`履歴の絞り込み`}
          >
            {historyFilters.map((option) => (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={effectiveFilter === option.value}
                onClick={() => setHistoryFilter(option.value)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs transition-colors",
                  effectiveFilter === option.value
                    ? "bg-background font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
        {historyItems.length > 0 && (
          <div
            className="flex items-center gap-0.5 rounded-full bg-muted p-0.5"
            role="group"
            aria-label={t`成人向けのサムネイルのぼかし`}
            title={t`成人向け（NSFW）の動画のサムネイルをぼかします`}
            data-testid="video-history-blur"
          >
            <EyeOffIcon className="ml-1.5 size-3.5 text-muted-foreground" />
            {(
              [
                { value: true, label: t`ぼかし` },
                { value: false, label: t`オフ` },
              ] as const
            ).map((option) => (
              <button
                key={String(option.value)}
                type="button"
                aria-pressed={isHistoryBlurred === option.value}
                onClick={() => setIsHistoryBlurred(option.value)}
                className={cn(
                  "rounded-full px-2.5 py-1 text-xs transition-colors",
                  isHistoryBlurred === option.value
                    ? "bg-background font-semibold shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {option.label}
              </button>
            ))}
          </div>
        )}
        {tasks.length > 0 && (
          <GenerationThumbnailColumnsButtons
            thumbnailSize={columnsToThumbnailSize(historyColumns)}
            setThumbnailSize={(size) =>
              setHistoryColumns(thumbnailSizeToColumns(size))
            }
          />
        )}
      </div>
      {historyItems.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-10 text-center text-muted-foreground text-sm">
          <WandSparklesIcon className="size-8 opacity-50" />
          <p>{t`まだ動画はありません。`}</p>
          <p className="text-xs">{t`作った動画はここに並びます`}</p>
        </div>
      ) : (
        <div
          className="grid gap-1.5 sm:gap-2"
          style={{
            gridTemplateColumns: `repeat(${historyColumns}, minmax(0, 1fr))`,
          }}
        >
          {historyItems.map((item) =>
            item.kind === "story" ? (
              <StoryHistoryCard
                key={item.key}
                project={item.story}
                isBlurred={
                  isHistoryBlurred && item.story.settings?.nsfw === true
                }
                timeLabel={formatVideoTaskTime(
                  item.story.createdAt,
                  nowMs,
                  i18n.locale,
                )}
                onOpen={openStory}
              />
            ) : (
              <VideoTaskCard
                key={item.task.nanoid}
                task={item.task}
                isBlurred={isHistoryBlurred && nsfwIds.has(item.task.nanoid)}
                previewSrc={previews[item.task.nanoid]}
                justCompleted={justCompleted[item.task.nanoid] === true}
                isAutoPlaying={isTouch && autoPlayNanoid === item.task.nanoid}
                onVisibleChange={isTouch ? onVisibleChange : undefined}
                timeLabel={formatVideoTaskTime(
                  item.task.createdAt,
                  nowMs,
                  i18n.locale,
                )}
                isBusy={busyNanoid === item.task.nanoid}
                onOpen={setOpenNanoid}
                onReuse={(reused) => onReuse(reused)}
                onRetryNsfw={
                  config?.nsfwAvailable === true ? onRetryNsfw : undefined
                }
                onRetryAllAges={
                  config?.h3Available === true ? onRetryAllAges : undefined
                }
                onPost={onPost}
                onCopyPrompt={(copied) => void onCopyPrompt(copied)}
                onCancel={onCancel}
                onDelete={onDelete}
              />
            ),
          )}
        </div>
      )}
    </section>
  )

  // ストーリーの画面も上に「作る」「履歴」を並べる。履歴は動画とストーリーの作品をまとめて出す
  const storyTabs = (
    <div
      className="sticky top-14 z-20 mt-3 grid grid-cols-2 gap-1 rounded-full border bg-background/95 p-1 shadow-sm backdrop-blur md:static md:mx-auto md:w-80"
      role="tablist"
      aria-label={t`ストーリー`}
    >
      {(
        [
          { value: "create", label: t`作る` },
          {
            value: "history",
            label: t`履歴 ${tasks.length + stories.length}`,
          },
        ] as const
      ).map((tab) => (
        <button
          key={tab.value}
          type="button"
          role="tab"
          aria-selected={storyTab === tab.value}
          onClick={() => setStoryTab(tab.value)}
          className={cn(
            "rounded-full py-2 font-semibold text-sm transition-colors",
            storyTab === tab.value
              ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
              : "text-muted-foreground",
          )}
          data-testid={`story-tab-${tab.value}`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  )

  if (isStory && isStoryEnabled) {
    return (
      <>
        {storyTabs}
        {storyTab === "create" ? (
          <VideoStudioPanel
            key={storyPanelKey}
            characterSources={{
              videoImageUrls,
              storyImageUrls,
              uploadImage: uploadCharacterImage,
            }}
            tabs={
              <VideoModeTabs
                isStory={true}
                onSelectVideo={() => onStoryChange(false)}
                onSelectStory={() => {}}
              />
            }
          />
        ) : (
          <div className="py-3 pb-24">{history}</div>
        )}
        <VideoTaskDetailDialog
          task={openTask}
          timeLabel={
            openTask
              ? new Date(openTask.createdAt * 1000).toLocaleString(i18n.locale)
              : ""
          }
          onClose={() => setOpenNanoid(null)}
          onPrev={
            openIndex > 0
              ? () => setOpenNanoid(visibleTasks[openIndex - 1]?.nanoid ?? null)
              : null
          }
          onNext={
            openIndex >= 0 && openIndex < visibleTasks.length - 1
              ? () => setOpenNanoid(visibleTasks[openIndex + 1]?.nanoid ?? null)
              : null
          }
          onReuse={onReuse}
          onRetryNsfw={config?.nsfwAvailable === true ? onRetryNsfw : undefined}
          onRetryAllAges={
            config?.h3Available === true ? onRetryAllAges : undefined
          }
          onPost={onPost}
          onCopyPrompt={(item) => void onCopyPrompt(item)}
          onDelete={(nanoid) => {
            setOpenNanoid(null)
            void onDelete(nanoid)
          }}
        />
      </>
    )
  }

  return (
    <>
      {isDesktop ? (
        // PC: 左に生成フォーム、右に履歴。境目をドラッグして幅を変えられる（幅は覚える）
        <div className="flex h-[calc(100dvh-7.25rem)] min-h-[480px] flex-col gap-2 pt-3 pb-3">
          {suspendedNotice}
          <ResizablePanelGroup
            direction="horizontal"
            className="min-h-0 flex-1"
          >
            <ResizablePanelWithMemory
              id="video-generation-form-column"
              defaultSize={36}
              minSize={24}
              className="flex min-w-[340px] flex-col"
            >
              <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-2xl border bg-card">
                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                  <div className="flex flex-col gap-4">
                    {header}
                    {form}
                  </div>
                </div>
                {/* 生成ボタンは下に固定（設定を下まで見なくても押せる） */}
                <div className="border-t bg-card/95 p-3 backdrop-blur">
                  {submitArea}
                </div>
              </div>
            </ResizablePanelWithMemory>
            <ResizableHandle
              withHandle
              className="mx-2 after:w-6 data-[panel-group-direction=vertical]:after:h-6"
            />
            <ResizablePanelWithMemory
              id="video-generation-history-column"
              defaultSize={64}
              minSize={30}
              className="flex min-w-[280px] flex-col"
            >
              <div className="min-h-0 flex-1 overflow-y-auto pr-1">
                {history}
              </div>
            </ResizablePanelWithMemory>
          </ResizablePanelGroup>
        </div>
      ) : (
        // スマホ: 「作る」「履歴」のタブで切り替える
        <div className="flex flex-col gap-3 py-3 pb-24">
          {suspendedNotice}
          <div
            className="sticky top-14 z-20 grid grid-cols-2 gap-1 rounded-full border bg-background/95 p-1 shadow-sm backdrop-blur"
            role="tablist"
            aria-label={t`動画生成`}
          >
            {(
              [
                { value: "create", label: t`作る` },
                {
                  value: "history",
                  label:
                    activeCount > 0
                      ? t`履歴（生成中 ${activeCount}）`
                      : t`履歴 ${tasks.length + stories.length}`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={mobileTab === tab.value}
                onClick={() => setMobileTab(tab.value)}
                className={cn(
                  "rounded-full py-2 font-semibold text-sm transition-colors",
                  mobileTab === tab.value
                    ? "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow"
                    : "text-muted-foreground",
                )}
                data-testid={`video-mobile-tab-${tab.value}`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          {mobileTab === "create" ? (
            <div className="flex flex-col gap-4 rounded-2xl border bg-card p-3">
              {form}
              {submitArea}
            </div>
          ) : (
            history
          )}
        </div>
      )}

      <VideoTaskDetailDialog
        task={openTask}
        timeLabel={
          openTask
            ? new Date(openTask.createdAt * 1000).toLocaleString(i18n.locale)
            : ""
        }
        onClose={() => setOpenNanoid(null)}
        onPrev={
          openIndex > 0
            ? () => setOpenNanoid(visibleTasks[openIndex - 1]?.nanoid ?? null)
            : null
        }
        onNext={
          openIndex >= 0 && openIndex < visibleTasks.length - 1
            ? () => setOpenNanoid(visibleTasks[openIndex + 1]?.nanoid ?? null)
            : null
        }
        onReuse={onReuse}
        onRetryNsfw={config?.nsfwAvailable === true ? onRetryNsfw : undefined}
        onRetryAllAges={
          config?.h3Available === true ? onRetryAllAges : undefined
        }
        onPost={onPost}
        onCopyPrompt={(item) => void onCopyPrompt(item)}
        onDelete={(nanoid) => {
          setOpenNanoid(null)
          void onDelete(nanoid)
        }}
      />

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
    </>
  )
}
