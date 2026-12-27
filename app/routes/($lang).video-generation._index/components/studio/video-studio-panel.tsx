import { useLingui } from "@lingui/react/macro"
import {
  ArrowLeftIcon,
  DownloadIcon,
  FilmIcon,
  FolderIcon,
  ImagesIcon,
  Loader2Icon,
  PlusIcon,
  SendIcon,
  Trash2Icon,
  WandSparklesIcon,
} from "lucide-react"
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { LazyPurchasePremiumCoinsDialog } from "~/routes/($lang).settings.points/components/lazy-purchase-premium-coins-dialog"
import { StudioCharacters } from "~/routes/($lang).video-generation._index/components/studio/studio-characters"
import {
  type CharacterSources,
  StudioNewForm,
  type StudioNewInput,
  StudioSteps,
} from "~/routes/($lang).video-generation._index/components/studio/studio-new-form"
import { StudioProgress } from "~/routes/($lang).video-generation._index/components/studio/studio-progress"
import {
  StudioSceneCard,
  type StudioScenePatch,
} from "~/routes/($lang).video-generation._index/components/studio/studio-scene-card"
import {
  frameKeyOf,
  useStudioKeyframes,
} from "~/routes/($lang).video-generation._index/hooks/use-studio-keyframes"
import { toVideoPostPath } from "~/routes/($lang).video-generation._index/utils/video-generation-utils"
import {
  etaMinutes,
  isStudioBusy,
  midIdOf,
  STUDIO_MAX_MIDS,
  type StudioFrameKind,
  type StudioProject,
  type StudioProjectSummary,
  type StudioScene,
  type StudioUsage,
  studioRequest,
  usesEndFrame,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"
import {
  findStudioModel,
  randomStudioSeed,
  studioKeyframeCoins,
  studioSceneSeed,
} from "~/routes/($lang).video-generation._index/utils/video-studio-keyframe"
import { progressFromProject } from "~/routes/($lang).video-generation._index/utils/video-studio-progress"

const POLL_MS = 5000

/** 購入（ストアのページへ移る）から戻ったあとに続ける操作 */
type StudioResumeAction = "drawAll" | "render" | "keyframes"
const RESUME_KEY = "aipictors.videoStudio.resume"

const writeResume = (value: { id: string; action: StudioResumeAction }) => {
  try {
    window.sessionStorage.setItem(
      RESUME_KEY,
      JSON.stringify({ ...value, at: Date.now() }),
    )
  } catch {
    // 覚えられないときは、戻ってからもう一度押してもらう
  }
}

const readResume = (): { id: string; action: StudioResumeAction } | null => {
  try {
    const value = JSON.parse(
      window.sessionStorage.getItem(RESUME_KEY) ?? "null",
    )
    // 古い控え（30 分より前）は使わない
    if (!value || Date.now() - Number(value.at ?? 0) > 30 * 60 * 1000)
      return null
    return value
  } catch {
    return null
  }
}

const clearResume = () => {
  try {
    window.sessionStorage.removeItem(RESUME_KEY)
  } catch {
    // 何もしない
  }
}

type Props = {
  /** 「動画」「ストーリー」の切り替え（上に出す） */
  tabs: React.ReactNode
  /** 登場人物の登録の元にできる履歴の画像と、アップロード（動画の画面から渡す） */
  characterSources?: CharacterSources
}

const toAspectRatio = (aspect: string) => aspect.replace(":", " / ")

/**
 * 動画生成の「ストーリー」: テーマ → 脚本 → シーンごとの絵 → シーンごとの動画 → つなげて 1 本の長い動画
 */
export function VideoStudioPanel(props: Props) {
  const { t, i18n } = useLingui()
  const auth = useContext(AuthContext)
  const coin = useCoinBalance()
  const [usage, setUsage] = useState<StudioUsage | null>(null)
  const [projects, setProjects] = useState<StudioProjectSummary[]>([])
  const [project, setProject] = useState<StudioProject | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [title, setTitle] = useState("")
  const [isCoinDialogOpen, setIsCoinDialogOpen] = useState(false)
  // 購入画面に出す不足分（プレミアムコイン）
  const [purchaseAmount, setPurchaseAmount] = useState<number | undefined>(
    undefined,
  )

  const errorMessage = useCallback(
    (result: { code: string; message: string | null }) =>
      result.code === "login"
        ? t`ログインしてください`
        : (result.message ??
          t`うまくいきませんでした。少し待ってからもう一度お試しください`),
    [t],
  )

  const loadList = useCallback(async () => {
    const result = await studioRequest<StudioProjectSummary[]>("projects")
    if (result.ok) setProjects(result.data)
  }, [])

  useEffect(() => {
    void studioRequest<StudioUsage>("usage").then((result) => {
      if (result.ok) setUsage(result.data)
    })
    if (!auth.isLoggedIn) return
    void loadList()
    // URL の ?story=<id> で開く
    const id = new URLSearchParams(window.location.search).get("story")
    if (id) setOpenId(id)
  }, [auth.isLoggedIn, loadList])

  const open = (id: string | null) => {
    setOpenId(id)
    setProject(null)
    const url = new URL(window.location.href)
    if (id) url.searchParams.set("story", id)
    else url.searchParams.delete("story")
    window.history.replaceState(window.history.state, "", url)
    if (!id) void loadList()
  }

  const reload = useCallback(async (id: string) => {
    const result = await studioRequest<StudioProject>("project", {
      query: `id=${id}`,
    })
    if (result.ok) setProject(result.data)
    return result
  }, [])

  useEffect(() => {
    if (!openId) return
    void reload(openId).then((result) => {
      if (!result.ok) {
        toast(t`作品を開けませんでした`)
        setOpenId(null)
      }
    })
  }, [openId, reload, t])

  useEffect(() => {
    if (project) setTitle(project.title)
  }, [project?.nanoid, project?.title])

  // 動画を作っている・結合しているあいだは取り直す
  const isRendering =
    project !== null &&
    (isStudioBusy(project) ||
      project.scenes.some((scene) =>
        ["wait", "generating"].includes(scene.video?.status ?? ""),
      ))
  useEffect(() => {
    if (!project || !isRendering) return
    const id = setInterval(() => {
      void reload(project.nanoid).then((result) => {
        if (
          result.ok &&
          result.data.status === "done" &&
          project.status !== "done"
        ) {
          toast(t`長い動画ができました`)
          coin.refresh()
        }
      })
    }, POLL_MS)
    return () => clearInterval(id)
  }, [project, isRendering, reload, t, coin])

  /** API を呼んで、返ってきた作品で画面を更新する */
  const run = async (
    key: string,
    op: string,
    body: Record<string, unknown>,
  ): Promise<boolean> => {
    if (!project) return false
    setBusy(key)
    try {
      const result = await studioRequest<StudioProject>(op, {
        body: { id: project.nanoid, ...body },
      })
      if (result.ok) {
        setProject(result.data)
        return true
      }
      if (result.code === "VIDEO_COIN_SHORTAGE") openPurchase(undefined, null)
      toast(errorMessage(result))
      return false
    } finally {
      setBusy(null)
    }
  }

  const keyframes = useStudioKeyframes({
    project,
    onDone: async (sceneId, image, kind) => {
      if (!project) return
      const result = await studioRequest<StudioProject>("image", {
        body: {
          id: project.nanoid,
          sceneId,
          kind: kind.startsWith("mid:") ? "mid" : kind,
          midId: midIdOf(kind),
          imageUrl: image.url,
          imageNanoid: image.nanoid,
        },
      })
      if (!result.ok) throw new Error(result.code)
      setProject(result.data)
      // 高品質: 最初の絵ができたら、続けてその絵から最後の絵を描く
      if (
        kind === "start" &&
        usesEndFrame(result.data) &&
        keyframesRef.current?.canEndFrame
      ) {
        const index = result.data.scenes.findIndex((s) => s.id === sceneId)
        const scene = result.data.scenes[index]
        if (scene) {
          keyframesRef.current?.generate(
            scene,
            studioSceneSeed(result.data.seed, index) + 1,
            "end",
            image.url,
          )
        }
      }
    },
  })

  const keyframesRef = useRef(keyframes)
  keyframesRef.current = keyframes
  /** その絵を作っている（順番待ち・生成中） */
  const isFrameBusy = (sceneId: string, kind: StudioFrameKind) => {
    const key = frameKeyOf(sceneId, kind)
    return (
      keyframes.pending[key] !== undefined || keyframes.queued[key] === true
    )
  }

  const imageCoins = useMemo(() => {
    if (!project || !keyframes.model) return null
    return studioKeyframeCoins({
      model: keyframes.model,
      genre: project.settings.genre,
      aspect: project.settings.aspect,
    })
  }, [project, keyframes.model])

  const create = async (input: StudioNewInput) => {
    if (!auth.isLoggedIn) {
      toast(t`ログインしてください`)
      return
    }
    setIsCreating(true)
    try {
      // 音楽ダンス動画: 先に曲のファイルを置いて、その URL で作る
      let music = null
      if (input.dance && input.musicFile) {
        const dataBase64 = await fileToBase64(input.musicFile)
        const uploaded = await studioRequest<{ url: string }>("music", {
          body: {
            contentType: input.musicFile.type || "audio/mpeg",
            dataBase64,
          },
        })
        if (!uploaded.ok) {
          toast(errorMessage(uploaded))
          return
        }
        music = {
          url: uploaded.data.url,
          name: input.musicFile.name,
          bpm: input.bpm,
          durationSec: input.musicDurationSec,
        }
      }
      const {
        musicFile: _file,
        bpm: _bpm,
        musicDurationSec: _sec,
        ...rest
      } = input
      const result = await studioRequest<StudioProject>("create", {
        body: { ...rest, ...(music ? { music } : {}) },
      })
      if (!result.ok) {
        toast(errorMessage(result))
        return
      }
      setUsage((prev) =>
        prev ? { ...prev, llmUsedToday: (prev.llmUsedToday ?? 0) + 1 } : prev,
      )
      open(result.data.nanoid)
      setProject(result.data)
    } finally {
      setIsCreating(false)
    }
  }

  const saveScenes = (scenes: StudioScene[]) =>
    run("save", "update", {
      scenes: scenes.map((scene) => ({
        id: scene.id,
        summary: scene.summary,
        cast: scene.cast,
        imageTags: scene.imageTags,
        endImageTags: scene.endImageTags,
        speaker: scene.speaker,
        motion: scene.motion,
        line: scene.line,
        motionMode: scene.motionMode,
        location: scene.location,
        items: scene.items,
        midFrames: scene.midFrames.map((mid) => ({
          id: mid.id,
          t: mid.t,
          tags: mid.tags,
        })),
      })),
    })

  const saveScene = async (sceneId: string, patch: StudioScenePatch) => {
    if (!project) return
    await saveScenes(
      project.scenes.map((scene) =>
        scene.id === sceneId ? { ...scene, ...patch } : scene,
      ),
    )
  }

  const addScene = async () => {
    if (!project || !usage) return
    if (project.scenes.length >= usage.maxScenes) return
    const last = project.scenes[project.scenes.length - 1]
    await saveScenes([
      ...project.scenes,
      {
        ...(last ?? ({} as StudioScene)),
        id: "",
        summary: t`新しいシーン`,
        motion: "",
        line: "",
        image: null,
        endImage: null,
        midFrames: [],
        video: null,
        needsVideo: false,
      },
    ])
  }

  /** 中割りを 1 枚足す（いちばん空いている時刻に）。堅実のままなら ぬるぬる にする（堅実は中割りを使わない） */
  const addMid = async (scene: StudioScene) => {
    if (scene.midFrames.length >= STUDIO_MAX_MIDS) return
    const points = [0, ...scene.midFrames.map((mid) => mid.t), 1]
    let best = { gap: 0, t: 0.5 }
    for (let i = 1; i < points.length; i++) {
      const gap = points[i] - points[i - 1]
      if (gap > best.gap) best = { gap, t: (points[i] + points[i - 1]) / 2 }
    }
    await saveScene(scene.id, {
      motionMode: scene.motionMode === "steady" ? "smooth" : scene.motionMode,
      midFrames: [
        ...scene.midFrames,
        {
          id: "",
          t: Math.round(best.t * 100) / 100,
          tags: "",
          prompt: "",
          image: null,
        },
      ],
    })
  }

  /** 生成履歴から選んだ絵をコマに付ける */
  const pickFrame = async (
    scene: StudioScene,
    kind: StudioFrameKind,
    image: { url: string; nanoid: string | null },
  ) => {
    if (!project) return
    await run(`pick:${scene.id}`, "image", {
      sceneId: scene.id,
      kind: kind === "start" ? "start" : kind === "end" ? "end" : "mid",
      midId: midIdOf(kind),
      source: "pick",
      imageUrl: image.url,
      imageNanoid: image.nanoid,
    })
  }

  /** 最初の絵（高品質は、できたら最後の絵も続けて描く）か、最後の絵だけを描く */
  const draw = (
    scene: StudioScene,
    redraw: boolean,
    kind: StudioFrameKind = "start",
  ) => {
    if (!project) return
    const index = project.scenes.findIndex((s) => s.id === scene.id)
    const offset =
      kind === "end"
        ? 1
        : kind === "start"
          ? 0
          : 2 + scene.midFrames.findIndex((mid) => `mid:${mid.id}` === kind)
    const seed = redraw
      ? randomStudioSeed()
      : studioSceneSeed(project.seed, index) + offset
    if (kind !== "start") {
      // 最後の絵・中割りは最初の絵から描き直す
      if (scene.image) keyframes.generate(scene, seed, kind, scene.image.url)
      return
    }
    keyframes.generate(scene, seed)
  }

  const freeBalance = coin.balance?.freeCoinsBalance ?? null
  const premiumBalance = coin.balance?.premiumCoinsBalance ?? null

  /** 不足分の購入画面を出す。買ったあと（戻ってきたあと）に続ける操作を控える */
  const openPurchase = (
    amount: number | undefined,
    action: StudioResumeAction | null,
  ) => {
    if (project && action) writeResume({ id: project.nanoid, action })
    setPurchaseAmount(
      amount !== undefined && amount > 0 ? Math.ceil(amount) : undefined,
    )
    setIsCoinDialogOpen(true)
  }

  /** まだ作っていない絵の枚数（高品質は最後の絵も数える。最初の絵がまだなら最後の絵もあとで要る） */
  const countMissingFrames = () => {
    if (!project) return 0
    // 最後の絵は画像からの生成（サブスク会員）を使えるときだけ。使えなければ最初の絵だけから動かす
    const withEnd = usesEndFrame(project) && keyframes.canEndFrame
    let count = 0
    for (const scene of project.scenes) {
      if (!scene.image && !isFrameBusy(scene.id, "start"))
        count += withEnd ? 2 : 1
      else if (
        withEnd &&
        !scene.endImage &&
        !isFrameBusy(scene.id, "end") &&
        !isFrameBusy(scene.id, "start")
      )
        count += 1
    }
    return count
  }

  /** まだ絵がないシーンの絵を順番待ちに入れる（最後の絵は最初の絵ができたあとに自動で入る） */
  const queueMissingImages = () => {
    if (!project) return
    // 最後の絵は画像からの生成（サブスク会員）を使えるときだけ。使えなければ最初の絵だけから動かす
    const withEnd = usesEndFrame(project) && keyframes.canEndFrame
    for (const [index, scene] of project.scenes.entries()) {
      if (isFrameBusy(scene.id, "start")) continue
      if (!scene.image) {
        keyframes.generate(scene, studioSceneSeed(project.seed, index))
      } else if (withEnd && !scene.endImage && !isFrameBusy(scene.id, "end")) {
        keyframes.generate(
          scene,
          studioSceneSeed(project.seed, index) + 1,
          "end",
          scene.image.url,
        )
      }
    }
  }

  /** 絵の不足コイン（絵はフリーコインから先に使い、足りない分はプレミアムコイン） */
  const imageShortage = (count: number) => {
    if (imageCoins === null || freeBalance === null || premiumBalance === null)
      return 0
    return Math.max(0, imageCoins * count - freeBalance - premiumBalance)
  }

  const drawAll = () => {
    if (!project) return
    const shortage = imageShortage(countMissingFrames())
    if (shortage > 0) {
      openPurchase(shortage, "drawAll")
      return
    }
    queueMissingImages()
  }

  /** 全部の絵を描き直す（登場人物の見た目を直したあとなど。Seed は作品で決まったまま＋ずらす） */
  const redrawAll = () => {
    if (!project) return
    const perScene = usesEndFrame(project) && keyframes.canEndFrame ? 2 : 1
    const count =
      project.scenes.filter((scene) => !isFrameBusy(scene.id, "start")).length *
      perScene
    const shortage = imageShortage(count)
    if (shortage > 0) {
      openPurchase(shortage, null)
      return
    }
    for (const scene of project.scenes) {
      if (isFrameBusy(scene.id, "start")) continue
      keyframes.generate(scene, randomStudioSeed())
    }
  }

  const render = async (sceneIds?: string[]) => {
    if (!project) return
    // サブスクの毎月の無料で作れるシーンの分は引く（作るときも API が先に無料を使う）
    // シーンをつなげる作品は、選んだシーン以降を全部作り直す（前の続きから作るため）
    const redoCount = project.settings.seamless
      ? project.scenes.length -
        Math.min(
          ...(sceneIds ?? [])
            .map((id) => project.scenes.findIndex((scene) => scene.id === id))
            .filter((index) => index >= 0),
          project.cost.redrawFrom ?? project.scenes.length,
        )
      : (sceneIds?.length ?? 0)
    const coins = sceneIds
      ? Math.max(0, redoCount - (project.cost.freeScenes ?? 0)) *
        project.cost.perScene
      : project.cost.pending
    if (premiumBalance !== null && premiumBalance < coins) {
      openPurchase(coins - premiumBalance, sceneIds ? null : "render")
      return
    }
    const ok = await run("render", "render", sceneIds ? { sceneIds } : {})
    if (ok) {
      coin.refresh()
      toast(t`動画を作り始めました。できたシーンから順に表示されます`)
    }
  }

  // 購入から戻ってきた・購入画面を閉じたあと、残高が足りていれば控えた操作を続ける
  const balanceKey = `${freeBalance}:${premiumBalance}`
  useEffect(() => {
    if (
      !project ||
      freeBalance === null ||
      premiumBalance === null ||
      isCoinDialogOpen
    )
      return
    const resume = readResume()
    if (!resume || resume.id !== project.nanoid) return
    clearResume()
    if (resume.action === "drawAll") drawAll()
    if (resume.action === "render") void render()
    if (resume.action === "keyframes") keyframes.resume()
    // 残高・作品が変わったときだけ見る
  }, [project?.nanoid, balanceKey, isCoinDialogOpen])

  const remove = async () => {
    if (!project) return
    if (
      !window.confirm(
        t`この作品を削除しますか？（作った動画も見られなくなります）`,
      )
    )
      return
    const ok = await run("delete", "delete", {})
    if (ok) open(null)
  }

  if (usage && !usage.enabled) {
    return (
      <div className="flex flex-col gap-4 py-3">
        {props.tabs}
        <p className="rounded-2xl border bg-card p-6 text-center text-muted-foreground text-sm">
          {t`ストーリーから長い動画を作る機能は準備中です`}
        </p>
      </div>
    )
  }

  // ---- 作品を開いていない: 新しく作る + これまでの作品 ----
  if (!openId || !project) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 py-3 pb-24">
        {props.tabs}
        {openId && !project ? (
          <div className="flex justify-center py-16">
            <Loader2Icon className="size-8 animate-spin text-muted-foreground" />
          </div>
        ) : usage ? (
          <StudioNewForm
            usage={usage}
            isSubmitting={isCreating}
            imageCoinsFor={(genre, aspect) => {
              const model = findStudioModel(genre, keyframes.models)
              return model
                ? studioKeyframeCoins({ model, genre, aspect })
                : null
            }}
            onSubmit={(input) => void create(input)}
            characterSources={props.characterSources}
            aside={
              <div
                id="studio-projects"
                className="flex scroll-mt-24 flex-col gap-2 border-t pt-4"
              >
                <p className="flex items-center gap-1.5 font-bold">
                  <FolderIcon className="size-4 text-violet-600" />
                  {t`マイプロジェクト`}
                </p>
                {projects.length === 0 ? (
                  <p className="rounded-2xl border border-dashed p-6 text-center text-muted-foreground text-sm">
                    {t`まだありません`}
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                    {projects.map((item) => (
                      <button
                        key={item.nanoid}
                        type="button"
                        onClick={() => open(item.nanoid)}
                        className="overflow-hidden rounded-xl border bg-card text-left transition-colors hover:border-violet-400"
                      >
                        <div className="aspect-video bg-muted">
                          {item.thumbUrl && (
                            <img
                              src={item.thumbUrl}
                              alt=""
                              className="size-full object-cover"
                              loading="lazy"
                            />
                          )}
                        </div>
                        <div className="p-2">
                          <p className="line-clamp-1 font-semibold text-sm">
                            {item.title}
                          </p>
                          <p className="text-muted-foreground text-xs">
                            {item.status === "done"
                              ? t`完成`
                              : item.status === "draft"
                                ? t`編集中`
                                : t`作成中`}
                            {` ・ ${item.sceneCount}`}
                            {t`シーン`}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            }
          />
        ) : (
          <div className="flex justify-center py-16">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
    )
  }

  // ---- 作品 ----
  const locked = isStudioBusy(project)
  // 最後の絵は画像からの生成（サブスク会員）を使えるときだけ。使えなければ最初の絵だけから動かす
  const withEnd = usesEndFrame(project) && keyframes.canEndFrame
  const drawingCount = project.scenes.reduce(
    (sum, scene) =>
      sum +
      (isFrameBusy(scene.id, "start") ? 1 : 0) +
      (isFrameBusy(scene.id, "end") ? 1 : 0),
    0,
  )
  // 絵が揃っていないシーン（高品質は最後の絵も要る）
  const missingImages = project.scenes.filter(
    (scene) => !scene.image || (withEnd && !scene.endImage),
  ).length
  const toDraw = countMissingFrames()
  // これから要るコイン（絵 = フリー→プレミアム、動画 = プレミアムだけ）
  const imageNeed =
    imageCoins === null ? 0 : imageCoins * (toDraw + drawingCount)
  // サブスクの毎月の無料で作れるシーンの分は引く
  // シーンをつなげる作品は、作り直すシーン以降が全部要る
  const seamlessFrom = project.settings.seamless
    ? (project.cost.redrawFrom ??
      project.scenes.findIndex(
        (scene) =>
          !(scene.video?.status === "done" && !scene.video.stale) &&
          !["wait", "generating"].includes(scene.video?.status ?? ""),
      ))
    : -1
  const videoNeed =
    project.cost.perScene *
    Math.max(
      0,
      (project.settings.seamless
        ? seamlessFrom < 0
          ? 0
          : project.scenes.length - seamlessFrom
        : project.scenes.filter(
            (scene) =>
              !(scene.video?.status === "done" && !scene.video.stale) &&
              !["wait", "generating"].includes(scene.video?.status ?? ""),
          ).length) - (project.cost.freeScenes ?? 0),
    )
  const progressView = progressFromProject(project, {
    isDrawing: drawingCount > 0,
  })
  const renderEtaMin =
    (project.estimate?.renderSec ?? 0) > 0
      ? etaMinutes(project.estimate?.renderSec ?? 0)
      : null
  const premiumNeed = videoNeed + Math.max(0, imageNeed - (freeBalance ?? 0))
  const totalShortage =
    premiumBalance === null ? 0 : Math.max(0, premiumNeed - premiumBalance)
  const allVideosDone =
    project.scenes.length > 0 &&
    project.scenes.every(
      (scene) => scene.video?.status === "done" && !scene.video.stale,
    )
  const doneCount = project.scenes.filter(
    (scene) => scene.video?.status === "done" && !scene.video.stale,
  ).length
  const step =
    project.resultUrl && project.status === "done"
      ? 4
      : doneCount > 0 || isRendering
        ? 3
        : missingImages === 0
          ? 2
          : 1

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 py-3 pb-24">
      {props.tabs}

      <div className="flex flex-wrap items-center gap-2">
        <Button variant="ghost" size="sm" onClick={() => open(null)}>
          <ArrowLeftIcon className="mr-1 size-4" />
          {t`一覧`}
        </Button>
        <Input
          value={title}
          maxLength={60}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => {
            if (title.trim() && title !== project.title)
              void run("save", "update", { title })
          }}
          className="h-9 max-w-sm font-bold"
          aria-label={t`題名`}
        />
        <span className="text-muted-foreground text-xs">
          {project.scenes.length}
          {t`シーン`} ・ {project.settings.aspect} ・{" "}
          {project.settings.engine === "h3"
            ? project.settings.h3Model === "dasiwa"
              ? t`Studio（DaSiWa）`
              : project.settings.h3Model === "singularity"
                ? t`Studio（Singularity）`
                : t`Studio（MiniMax H3）`
            : project.settings.quality === "pro"
              ? t`従来モデル・高品質`
              : t`従来モデル・お手軽`}
          {project.settings.nsfw ? " ・ NSFW" : ""}
          {project.settings.dance && project.music
            ? ` ・ ${t`ダンス`} ${project.music.bpm}BPM`
            : ""}
        </span>
        <Button
          variant="ghost"
          size="sm"
          className="ml-auto text-muted-foreground"
          onClick={() => void remove()}
          disabled={locked}
        >
          <Trash2Icon className="mr-1 size-4" />
          {t`削除`}
        </Button>
      </div>

      {/* 手順（01 脚本 › 02 シーン › 03 動画。完成したら全部にチェック） */}
      <StudioSteps current={step} />

      {project.resultUrl && (
        <div className="flex flex-col gap-2 rounded-2xl border bg-card p-3">
          <video
            src={project.resultUrl}
            poster={project.thumbUrl ?? undefined}
            controls
            playsInline
            preload="metadata"
            className="max-h-[70vh] w-full rounded-xl bg-black object-contain"
            data-testid="studio-result"
          >
            <track kind="captions" />
          </video>
          <div className="flex flex-wrap gap-2">
            <Button
              asChild
              className="bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white"
            >
              <Link to={toVideoPostPath(project.resultUrl)}>
                <SendIcon className="mr-1 size-4" />
                {t`作品として投稿`}
              </Link>
            </Button>
            <Button asChild variant="outline">
              <a
                href={project.resultUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
              >
                <DownloadIcon className="mr-1 size-4" />
                {t`ダウンロード`}
              </a>
            </Button>
            {project.durationSec !== null && (
              <span className="self-center text-muted-foreground text-xs">
                {t`${Math.round(project.durationSec)}秒`}
              </span>
            )}
            {project.status !== "done" && (
              <span className="self-center text-amber-600 text-xs">
                {t`シーンを直したので、つなぎ直すと新しい動画になります`}
              </span>
            )}
          </div>
        </div>
      )}

      {project.error && (
        <p className="rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-destructive text-sm">
          {project.error}
        </p>
      )}

      <StudioCharacters
        characters={project.characters}
        disabled={locked || busy !== null}
        redraw={
          project.scenes.some((scene) => scene.image)
            ? {
                count: project.scenes.length,
                coins:
                  imageCoins === null
                    ? null
                    : imageCoins * project.scenes.length,
              }
            : null
        }
        onSave={(characters) => run("save", "update", { characters })}
        onRedrawAll={redrawAll}
      />

      {keyframes.blocked && (
        <div
          className="flex flex-col gap-2 rounded-xl border border-amber-400/60 bg-amber-50 p-3 text-sm dark:bg-amber-950/30"
          data-testid="studio-blocked"
        >
          <p className="font-semibold">
            {keyframes.blocked.kind === "coins"
              ? t`コインが足りないため、絵の作成を一時停止しています`
              : keyframes.blocked.kind === "freeOnly"
                ? t`「生成にプレミアムコインを使わない」設定のため、絵の作成を一時停止しています`
                : t`絵の作成を一時停止しています`}
          </p>
          <p className="text-muted-foreground text-xs">
            {keyframes.blocked.message}
          </p>
          <p className="text-muted-foreground text-xs">
            {t`作りかけの順番待ちはそのまま残っています。直したら「続きから作る」で再開します。`}
          </p>
          <div className="flex flex-wrap gap-2">
            {keyframes.blocked.kind === "coins" && (
              <Button
                size="sm"
                onClick={() =>
                  openPurchase(
                    Math.max(imageShortage(drawingCount), imageCoins ?? 0),
                    "keyframes",
                  )
                }
              >
                {t`コインを買って続ける`}
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={keyframes.resume}>
              {t`続きから作る`}
            </Button>
            <Button size="sm" variant="ghost" onClick={keyframes.clearQueue}>
              {t`作るのをやめる`}
            </Button>
          </div>
        </div>
      )}

      {!locked && (imageNeed > 0 || videoNeed > 0) && (
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl border bg-muted/40 px-3 py-2 text-xs"
          data-testid="studio-cost"
        >
          <span>
            {t`これから: 絵 ${imageNeed} コイン ＋ 動画 ${videoNeed} プレミアムコイン`}
          </span>
          {freeBalance !== null && premiumBalance !== null && (
            <span className="text-muted-foreground">
              {t`手持ち: フリー ${freeBalance}・プレミアム ${premiumBalance}`}
            </span>
          )}
          {totalShortage > 0 ? (
            <Button
              size="sm"
              variant="outline"
              className="h-7"
              onClick={() => openPurchase(totalShortage, null)}
            >
              {t`足りない ${totalShortage} プレミアムコインを先に買う`}
            </Button>
          ) : (
            <span className="text-emerald-600">{t`最後まで作れます`}</span>
          )}
        </div>
      )}

      {project.notice && (
        <p
          className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-amber-900 text-xs dark:bg-amber-950/40 dark:text-amber-100"
          data-testid="studio-notice"
        >
          {project.notice}
        </p>
      )}

      {/* 進み具合（動画・つなぎを作っている間は必ず出す） */}
      {progressView && <StudioProgress view={progressView} />}

      {/* 次にすること */}
      <div className="sticky top-14 z-20 flex flex-wrap items-center gap-2 rounded-2xl border bg-background/95 p-3 shadow-sm backdrop-blur">
        {locked ? (
          <p className="flex items-center gap-2 text-sm">
            <Loader2Icon className="size-4 animate-spin" />
            {project.status === "rendering"
              ? t`動画を作っています（${doneCount}/${project.scenes.length}）`
              : t`シーンをつなげています…`}
          </p>
        ) : missingImages > 0 ? (
          <>
            <Button
              onClick={drawAll}
              disabled={toDraw === 0 || !keyframes.model}
              data-testid="studio-draw-all"
            >
              <ImagesIcon className="mr-1 size-4" />
              {drawingCount > 0 && toDraw === 0
                ? t`絵を作っています（あと ${drawingCount} 枚）`
                : t`絵をまとめて作る（${toDraw} 枚）`}
              {imageCoins !== null && toDraw > 0 && (
                <span className="ml-1 opacity-80">{t`${imageCoins * toDraw} コイン`}</span>
              )}
            </Button>
            <p className="text-muted-foreground text-xs">
              {t`絵を確かめて、気に入らないシーンは描き直してから動画にします`}
            </p>
          </>
        ) : project.cost.pending > 0 || (project.cost.freeScenes ?? 0) > 0 ? (
          <>
            <Button
              className="bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white"
              onClick={() => void render()}
              disabled={busy !== null || drawingCount > 0}
              data-testid="studio-render"
            >
              <WandSparklesIcon className="mr-1 size-4" />
              {project.cost.pending > 0
                ? t`動画にする（${project.cost.pending} プレミアムコイン）`
                : t`動画にする（今月の無料）`}
            </Button>
            {renderEtaMin !== null && (
              <p
                className="text-muted-foreground text-xs"
                data-testid="studio-render-eta"
              >
                {project.settings.seamless
                  ? t`完成まで目安 約${renderEtaMin}分（シーンをつなげるぶん長め）`
                  : t`完成まで目安 約${renderEtaMin}分`}
              </p>
            )}
            {(project.cost.freeScenes ?? 0) > 0 && (
              <p className="font-semibold text-emerald-700 text-xs dark:text-emerald-300">
                {t`サブスクの無料: ${project.cost.freeScenes} シーン分は無料（今月あと ${project.cost.freeSecLeft ?? 0} 秒）`}
              </p>
            )}
            <p className="text-muted-foreground text-xs">
              {premiumBalance !== null &&
                t`残り ${premiumBalance} プレミアムコイン`}
            </p>
          </>
        ) : allVideosDone ? (
          <>
            <Button
              onClick={() =>
                void run("concat", "concat", {
                  transition: project.settings.transition,
                })
              }
              disabled={
                busy !== null ||
                (project.status === "done" && project.resultUrl !== null)
              }
              data-testid="studio-concat"
            >
              <FilmIcon className="mr-1 size-4" />
              {project.status === "done"
                ? t`完成しています`
                : t`つなげて1本にする（無料）`}
            </Button>
            <select
              value={project.settings.transition}
              onChange={(event) =>
                void run("concat", "concat", { transition: event.target.value })
              }
              className="h-9 rounded-md border bg-background px-2 text-sm"
              aria-label={t`シーンのつなぎ`}
            >
              <option value="fade">{t`フェードでつなぐ`}</option>
              <option value="cut">{t`カットでつなぐ`}</option>
            </select>
          </>
        ) : null}
      </div>

      <div
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        data-testid="studio-scenes"
      >
        {project.scenes.map((scene, index) => (
          <StudioSceneCard
            key={scene.id}
            index={index}
            scene={scene}
            characters={project.characters}
            locations={project.locations ?? []}
            items={project.items ?? []}
            aspectRatio={toAspectRatio(project.settings.aspect)}
            isDrawing={isFrameBusy(scene.id, "start")}
            isDrawingEnd={isFrameBusy(scene.id, "end")}
            isFrameBusy={(kind) => isFrameBusy(scene.id, kind)}
            usesEndFrame={withEnd}
            usesModes={project.settings.engine === "h3" && withEnd}
            drawError={
              keyframes.errors[scene.id] ??
              keyframes.errors[frameKeyOf(scene.id, "end")] ??
              null
            }
            isLocked={locked}
            isBusy={busy !== null}
            canRemove={project.scenes.length > 1}
            imageCoins={imageCoins}
            videoCoins={project.cost.perScene}
            redoCount={
              project.settings.seamless
                ? project.scenes.length -
                  Math.min(index, project.cost.redrawFrom ?? index)
                : 1
            }
            onSave={(patch) => saveScene(scene.id, patch)}
            onDraw={(redraw) => draw(scene, redraw)}
            onDrawEnd={(redraw) => draw(scene, redraw, "end")}
            onDrawFrame={(kind, redraw) => draw(scene, redraw, kind)}
            onPickFrame={(kind, image) => void pickFrame(scene, kind, image)}
            onAddMid={() => void addMid(scene)}
            onRewrite={async (instruction) => {
              await run(`rewrite:${scene.id}`, "rewrite", {
                sceneId: scene.id,
                instruction,
              })
            }}
            onRerender={() => void render([scene.id])}
            onRemove={() =>
              void saveScenes(project.scenes.filter((s) => s.id !== scene.id))
            }
          />
        ))}
        {usage && project.scenes.length < usage.maxScenes && !locked && (
          <button
            type="button"
            onClick={() => void addScene()}
            className="flex min-h-40 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed text-muted-foreground text-sm hover:border-violet-400 hover:text-foreground"
          >
            <PlusIcon className="size-5" />
            {t`シーンを足す`}
          </button>
        )}
      </div>

      <p className="text-muted-foreground text-xs">
        {t`作成日 ${new Date(project.createdAt * 1000).toLocaleDateString(i18n.locale)}・動画は全年齢向けの内容だけ作れます`}
      </p>

      <LazyPurchasePremiumCoinsDialog
        currentBalance={premiumBalance ?? 0}
        open={isCoinDialogOpen}
        onOpenChange={(value) => {
          setIsCoinDialogOpen(value)
          // 閉じたら残高を取り直す（足りていれば控えた操作が続く）
          if (!value) coin.refresh()
        }}
        initialCoinAmount={purchaseAmount}
        successPath={`/video-generation?story=${project.nanoid}`}
        cancelPath={`/video-generation?story=${project.nanoid}`}
        hideTrigger
      />
    </div>
  )
}

/** ファイルを base64 にする（曲のアップロード） */
const fileToBase64 = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () =>
      resolve(String(reader.result).replace(/^data:[^,]*,/, ""))
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
