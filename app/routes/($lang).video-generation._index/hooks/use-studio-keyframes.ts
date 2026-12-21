import { useApolloClient, useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  findStudioModel,
  toStudioKeyframeInput,
  STUDIO_MID_FRAME_DENOISE,
} from "~/routes/($lang).video-generation._index/utils/video-studio-keyframe"
import type {
  StudioFrameKind,
  StudioProject,
  StudioScene,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

const StudioImageModelsQuery = graphql(
  `query StudioImageModels {
    imageModels {
      id
      name
      type
    }
  }`,
)

const CreateStudioKeyframeMutation = graphql(
  `mutation CreateStudioKeyframe($input: CreateImageGenerationTaskInput!) {
    createImageGenerationTask(input: $input) {
      id
      nanoid
    }
  }`,
)

const StudioKeyframeResultsQuery = graphql(
  `query StudioKeyframeResults($nanoids: [String!]!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: $limit, where: { nanoids: $nanoids }) {
        id
        nanoid
        status
        imageUrl
      }
    }
  }`,
)

const POLL_MS = 4000
/** 画像からの生成を使えなかった（最後の絵を作らない）ことを覚えるキー */
const NO_END_FRAME_KEY = "aipictors.videoStudio.noEndFrame"
/** これより長く結果が出なければ失敗として、もう一度押せるようにする */
const GIVE_UP_MS = 10 * 60 * 1000

type Pending = { taskNanoid: string; startedAt: number }
/** key = シーンの id（最初の絵）か「id:end」（最後の絵） */
type QueueItem = {
  key: string
  imagePrompt: string
  seed: number
  /** 最後の絵・中割りは最初の絵から描き直す */
  sourceImageUrl: string | null
  /** 描き直しの強さ（中割りは最後の絵より弱くして、最初の絵との間の姿にする） */
  denoise?: number
}

/** 絵の順番待ち・待ちの key（最初の絵 = シーンの id、最後の絵 = id:end） */
export const frameKeyOf = (sceneId: string, kind: StudioFrameKind) =>
  kind === "start" ? sceneId : `${sceneId}:${kind}`

/** key = 「id」「id:end」「id:mid:<中割りの id>」 */
const parseFrameKey = (
  key: string,
): { sceneId: string; kind: StudioFrameKind } => {
  const at = key.indexOf(":")
  if (at < 0) return { sceneId: key, kind: "start" }
  return {
    sceneId: key.slice(0, at),
    kind: key.slice(at + 1) as StudioFrameKind,
  }
}

const storageKey = (projectId: string) =>
  `aipictors.videoStudio.keyframes.${projectId}`

const readPending = (projectId: string): Record<string, Pending> => {
  try {
    const value = JSON.parse(
      window.localStorage.getItem(storageKey(projectId)) ?? "{}",
    )
    return value && typeof value === "object" ? value : {}
  } catch {
    return {}
  }
}

const writePending = (projectId: string, value: Record<string, Pending>) => {
  try {
    if (Object.keys(value).length === 0)
      window.localStorage.removeItem(storageKey(projectId))
    else
      window.localStorage.setItem(storageKey(projectId), JSON.stringify(value))
  } catch {
    // 保存できない環境では、画面を閉じると待ちが消えるだけ
  }
}

/**
 * 絵を作れなかった理由。coins = コイン不足・端末の無料の上限（プレミアムコインで続けられる）、
 * freeOnly = 「生成にプレミアムコインを使わない」設定でフリーコインが足りない、verify = 本人確認が要る
 */
export type KeyframeError =
  | "model"
  | "coins"
  | "freeOnly"
  | "verify"
  | "failed"
  | "timeout"

/** 画像生成の断りの文から理由を決める（サーバーの文言に合わせる） */
export const toKeyframeError = (message: string): KeyframeError => {
  if (/プレミアムコインを使わない|フリーコインが足りません/.test(message))
    return "freeOnly"
  if (/本人確認|お試し生成/.test(message)) return "verify"
  if (/コイン|coin|足り|1つの端末|別のアカウントで無料/i.test(message))
    return "coins"
  return "failed"
}

/**
 * シーンの絵を今までの画像生成で作り、できたらシーンに結び付ける（onDone）。
 * 頼んだ依頼は端末に控え、画面を開き直しても続きから待つ
 */
export function useStudioKeyframes(props: {
  project: StudioProject | null
  onDone: (
    sceneId: string,
    image: { url: string; nanoid: string },
    kind: StudioFrameKind,
  ) => Promise<void>
}) {
  const client = useApolloClient()
  const projectId = props.project?.nanoid ?? null
  const [pending, setPending] = useState<Record<string, Pending>>({})
  const [errors, setErrors] = useState<Record<string, KeyframeError>>({})
  // 断られたときのサーバーの文（画面にそのまま出す）
  const [blocked, setBlocked] = useState<{
    kind: KeyframeError
    message: string
  } | null>(null)
  const [canEndFrame, setCanEndFrame] = useState(true)
  /** 「画像からの生成はサブスク会員だけ」で断られた回数（続けて 2 回で最後の絵をやめる） */
  const i2iRefusals = useRef(0)
  useEffect(() => {
    // 以前は 1 回断られただけで 1 日覚えていた（プランの確認が一時的に失敗しただけでも最後の絵が出なくなった）ので消す
    try {
      window.localStorage.removeItem(NO_END_FRAME_KEY)
      window.localStorage.removeItem(`${NO_END_FRAME_KEY}.at`)
    } catch {
      // 消せなくても使わない
    }
  }, [])
  /** 最後の絵・中割り（画像からの生成）を、この画面を開いている間だけやめる */
  const markNoEndFrame = useCallback(() => {
    setCanEndFrame(false)
    setQueue((prev) => prev.filter((item) => item.sourceImageUrl === null))
  }, [])
  const onDoneRef = useRef(props.onDone)
  onDoneRef.current = props.onDone

  const { data: modelsData } = useQuery(StudioImageModelsQuery, {
    fetchPolicy: "cache-first",
  })
  const [createTask] = useMutation(CreateStudioKeyframeMutation)
  const models = modelsData?.imageModels ?? []
  const model = props.project
    ? findStudioModel(props.project.settings.genre, models)
    : null

  useEffect(() => {
    setPending(projectId ? readPending(projectId) : {})
    setErrors({})
  }, [projectId])

  const update = useCallback(
    (next: (prev: Record<string, Pending>) => Record<string, Pending>) => {
      setPending((prev) => {
        const value = next(prev)
        if (projectId) writePending(projectId, value)
        return value
      })
    },
    [projectId],
  )

  /**
   * 頼む順番待ち。画像生成はプランごとに同時に進められる依頼の数が決まっている（無料は 1）ので、
   * 1 件ずつ送り、「同時生成数の上限」で断られたら、待っている依頼が終わるか少したってから送り直す
   */
  const [queue, setQueue] = useState<QueueItem[]>([])
  // 送っている途中か（state にすると effect が張り直されて途中の処理と食い違うので ref）
  const sendingRef = useRef(false)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    setQueue([])
    setBlocked(null)
  }, [projectId])

  /**
   * シーンの絵を頼む（seed を変えると別の絵になる）。順番待ちに入れる。
   * kind = "end" は最後の絵: 最初の絵（sourceImageUrl）から描き直す
   */
  const generate = useCallback(
    (
      scene: StudioScene,
      seed: number,
      kind: StudioFrameKind = "start",
      sourceImageUrl: string | null = null,
    ): KeyframeError | null => {
      if (!props.project) return "failed"
      if (!model) return "model"
      const key = frameKeyOf(scene.id, kind)
      setErrors((prev) => {
        const { [key]: _, ...rest } = prev
        return rest
      })
      const mid = kind.startsWith("mid:")
        ? scene.midFrames.find((m) => `mid:${m.id}` === kind)
        : null
      setQueue((prev) => [
        ...prev.filter((item) => item.key !== key),
        {
          key,
          imagePrompt:
            kind === "end"
              ? scene.endImagePrompt
              : mid
                ? mid.prompt
                : scene.imagePrompt,
          seed,
          sourceImageUrl: kind === "start" ? null : sourceImageUrl,
          denoise: mid ? STUDIO_MID_FRAME_DENOISE : undefined,
        },
      ])
      return null
    },
    [model, props.project],
  )

  const pendingCount = Object.keys(pending).length
  const send = useCallback(
    async (
      item: QueueItem,
      project: StudioProject,
      chosen: { id: string; name: string; type: string },
    ) => {
      const request = (sourceImageUrl: string | null) =>
        createTask({
          variables: {
            // サイズの種類・生成の種類はサーバーの enum。値は toStudioKeyframeInput で決めている
            input: toStudioKeyframeInput({
              model: chosen,
              genre: project.settings.genre,
              aspect: project.settings.aspect,
              imagePrompt: item.imagePrompt,
              seed: item.seed,
              sourceImageUrl,
              denoise: item.denoise,
              nsfw: project.settings.nsfw === true,
            }) as never,
          },
        })
      try {
        const result = await request(item.sourceImageUrl)
        const nanoid = result.data?.createImageGenerationTask?.nanoid
        if (!nanoid) throw new Error("no nanoid")
        if (item.sourceImageUrl) i2iRefusals.current = 0
        update((prev) => ({
          ...prev,
          [item.key]: { taskNanoid: nanoid, startedAt: Date.now() },
        }))
        return "sent" as const
      } catch (error) {
        const message = String((error as Error)?.message ?? "")
        if (/同時生成数/.test(message)) return "busy" as const
        // 画像からの生成（img2img）はサブスク会員だけ。文章から描くと構図が変わり、動画が途中でカメラを切り替えるので、
        // 最後の絵は作らず最初の絵だけから動かす（以降の最後の絵の依頼もやめる）
        if (item.sourceImageUrl && /i2i|画像修正|画像から/i.test(message)) {
          // プランの確認が一時的に失敗しても同じ文で断られるので、1 回目は少したってから送り直す
          i2iRefusals.current += 1
          if (i2iRefusals.current < 2) return "busy" as const
          markNoEndFrame()
          return "skipped" as const
        }
        const kind = toKeyframeError(message)
        if (kind === "failed") {
          setErrors((prev) => ({ ...prev, [item.key]: kind }))
        } else {
          // コイン・設定・本人確認は直せば続けられるので、順番待ちは残して止める
          setBlocked({ kind, message: message.replace(/^.*?Error:\s*/, "") })
        }
        return kind
      }
    },
    [createTask, update, markNoEndFrame],
  )

  // 順番待ちの先頭を送る。断られたら、待っている依頼が終わるか少したってから送り直す
  useEffect(() => {
    const project = props.project
    const item = queue[0]
    if (!project || !model || !item || sendingRef.current || blocked) return
    sendingRef.current = true
    void send(item, project, model).then((outcome) => {
      if (outcome === "busy") {
        setTimeout(
          () => {
            sendingRef.current = false
            setTick((value) => value + 1)
          },
          pendingCount > 0 ? 4000 : 8000,
        )
        return
      }
      sendingRef.current = false
      // 止めた（コイン・設定・本人確認）ときは順番待ちに残して、resume で続きから送る
      if (outcome === "sent" || outcome === "failed") {
        setQueue((prev) => prev.filter((queued) => queued !== item))
      }
    })
    // pendingCount・tick が変わったら、断られた依頼を送り直す
  }, [queue, model, props.project, send, pendingCount, tick, blocked])

  /** コインを足した・設定を直したあと、止めた順番待ちを続きから送る */
  const resume = useCallback(() => {
    setBlocked(null)
    setTick((value) => value + 1)
  }, [])

  /** 止めた順番待ちを取り消す */
  const clearQueue = useCallback(() => {
    setBlocked(null)
    setQueue([])
  }, [])

  // 待っている依頼の結果を取りに行く
  const pendingKey = Object.values(pending)
    .map((p) => p.taskNanoid)
    .sort()
    .join(",")
  useEffect(() => {
    if (pendingKey === "") return
    let stopped = false
    const tick = async () => {
      const entries = Object.entries(pending)
      const nanoids = entries.map(([, p]) => p.taskNanoid)
      const result = await client
        .query({
          query: StudioKeyframeResultsQuery,
          variables: { nanoids, limit: nanoids.length + 4 },
          fetchPolicy: "network-only",
        })
        .catch(() => null)
      if (stopped || !result) return
      const results = result.data?.viewer?.imageGenerationResults ?? []
      for (const [key, p] of entries) {
        const { sceneId, kind } = parseFrameKey(key)
        const found = results.find((r) => r.nanoid === p.taskNanoid)
        if (found?.status === "DONE" && found.imageUrl) {
          update((prev) => {
            const { [key]: _, ...rest } = prev
            return rest
          })
          await onDoneRef
            .current(
              sceneId,
              { url: found.imageUrl, nanoid: p.taskNanoid },
              kind,
            )
            .catch(() => {
              setErrors((prev) => ({ ...prev, [key]: "failed" }))
            })
          continue
        }
        const failed = found?.status === "ERROR" || found?.status === "CANCELED"
        if (failed || Date.now() - p.startedAt > GIVE_UP_MS) {
          update((prev) => {
            const { [key]: _, ...rest } = prev
            return rest
          })
          setErrors((prev) => ({
            ...prev,
            [key]: failed ? "failed" : "timeout",
          }))
        }
      }
    }
    void tick()
    const id = setInterval(() => void tick(), POLL_MS)
    return () => {
      stopped = true
      clearInterval(id)
    }
    // pending の中身が変わったときだけ張り直す（pendingKey）
  }, [pendingKey, client, update])

  const queued: Record<string, boolean> = Object.fromEntries(
    queue.map((item) => [item.key, true]),
  )
  return {
    models,
    model,
    pending,
    queued,
    errors,
    blocked,
    /** 最後の絵を作れるか（画像からの生成を使えるプラン） */
    canEndFrame,
    generate,
    resume,
    clearQueue,
  }
}
