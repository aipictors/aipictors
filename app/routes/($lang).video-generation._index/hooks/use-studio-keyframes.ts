import { useApolloClient, useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useCallback, useEffect, useRef, useState } from "react"
import {
  findStudioModel,
  toStudioKeyframeInput,
} from "~/routes/($lang).video-generation._index/utils/video-studio-keyframe"
import type {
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
/** これより長く結果が出なければ失敗として、もう一度押せるようにする */
const GIVE_UP_MS = 10 * 60 * 1000

type Pending = { taskNanoid: string; startedAt: number }
type QueueItem = { sceneId: string; imagePrompt: string; seed: number }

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

  /** シーンの絵を頼む（seed を変えると別の絵になる）。順番待ちに入れる */
  const generate = useCallback(
    (scene: StudioScene, seed: number): KeyframeError | null => {
      if (!props.project) return "failed"
      if (!model) return "model"
      setErrors((prev) => {
        const { [scene.id]: _, ...rest } = prev
        return rest
      })
      setQueue((prev) => [
        ...prev.filter((item) => item.sceneId !== scene.id),
        { sceneId: scene.id, imagePrompt: scene.imagePrompt, seed },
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
      try {
        const result = await createTask({
          variables: {
            // サイズの種類・生成の種類はサーバーの enum。値は toStudioKeyframeInput で決めている
            input: toStudioKeyframeInput({
              model: chosen,
              genre: project.settings.genre,
              aspect: project.settings.aspect,
              imagePrompt: item.imagePrompt,
              seed: item.seed,
            }) as never,
          },
        })
        const nanoid = result.data?.createImageGenerationTask?.nanoid
        if (!nanoid) throw new Error("no nanoid")
        update((prev) => ({
          ...prev,
          [item.sceneId]: { taskNanoid: nanoid, startedAt: Date.now() },
        }))
        return "sent" as const
      } catch (error) {
        const message = String((error as Error)?.message ?? "")
        if (/同時生成数/.test(message)) return "busy" as const
        const kind = toKeyframeError(message)
        if (kind === "failed") {
          setErrors((prev) => ({ ...prev, [item.sceneId]: kind }))
        } else {
          // コイン・設定・本人確認は直せば続けられるので、順番待ちは残して止める
          setBlocked({ kind, message: message.replace(/^.*?Error:\s*/, "") })
        }
        return kind
      }
    },
    [createTask, update],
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
      for (const [sceneId, p] of entries) {
        const found = results.find((r) => r.nanoid === p.taskNanoid)
        if (found?.status === "DONE" && found.imageUrl) {
          update((prev) => {
            const { [sceneId]: _, ...rest } = prev
            return rest
          })
          await onDoneRef
            .current(sceneId, { url: found.imageUrl, nanoid: p.taskNanoid })
            .catch(() => {
              setErrors((prev) => ({ ...prev, [sceneId]: "failed" }))
            })
          continue
        }
        const failed = found?.status === "ERROR" || found?.status === "CANCELED"
        if (failed || Date.now() - p.startedAt > GIVE_UP_MS) {
          update((prev) => {
            const { [sceneId]: _, ...rest } = prev
            return rest
          })
          setErrors((prev) => ({
            ...prev,
            [sceneId]: failed ? "failed" : "timeout",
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

  const queued = Object.fromEntries(queue.map((item) => [item.sceneId, true]))
  return {
    models,
    model,
    pending,
    queued,
    errors,
    blocked,
    generate,
    resume,
    clearQueue,
  }
}
