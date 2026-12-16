import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext, useEffect, useMemo, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import type { GenerationChatTask } from "~/routes/($lang).generation_.chat/types/generation-chat"
import { findBatchSiblings } from "~/routes/($lang).generation_.chat/utils/chat-result-siblings"

const GenerationChatResultFragment = graphql(
  `fragment GenerationChatResult on ImageGenerationResultNode @_unmask {
    id
    nanoid
    status
    imageUrl
    thumbnailUrl
    prompt
    seed
    width
    height
    model {
      id
    }
  }`,
)

const GenerationChatResultsQuery = graphql(
  `query GenerationChatResults($nanoids: [String!]!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: $limit, where: { nanoids: $nanoids }) {
        ...GenerationChatResult
      }
    }
  }`,
  [GenerationChatResultFragment],
)

/** 1 回の依頼で何枚も作ると、2 枚目からは別の nanoid になる。最近の結果から同じ依頼の分を探す */
const GenerationChatRecentResultsQuery = graphql(
  `query GenerationChatRecentResults($limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: $limit) {
        ...GenerationChatResult
      }
    }
  }`,
  [GenerationChatResultFragment],
)

export type GenerationChatResult = {
  nanoid: string
  status: string
  imageUrl: string | null
  thumbnailUrl: string | null
  prompt: string
  seed: number
  width: number
  height: number
  modelId: string | null
}

/** 結果を待つ長さ（これより古い依頼は取り直さない） */
const WAIT_MS = 8 * 60 * 1000
const POLL_MS = 4000

/**
 * 会話から頼んだ生成の結果（生成履歴の画像をそのまま使う。画像は会話に保存しない）
 */
export function useGenerationChatResults(props: {
  tasks: GenerationChatTask[]
  /** 1 回の依頼で何枚も作ったときの残りを、会話に結び付ける */
  onSiblingsFound: (input: {
    nanoids: string[]
    messageId: number | null
    kind: string
  }) => void
}) {
  const authContext = useContext(AuthContext)
  const [now, setNow] = useState(() => Date.now())

  const nanoids = useMemo(
    () => props.tasks.map((task) => task.nanoid).slice(-100),
    [props.tasks],
  )

  const { data, refetch } = useQuery(GenerationChatResultsQuery, {
    skip: !authContext.isLoggedIn || nanoids.length === 0,
    variables: { nanoids, limit: Math.min(100, nanoids.length + 4) },
    fetchPolicy: "cache-and-network",
  })

  const results = useMemo(() => {
    const map = new Map<string, GenerationChatResult>()
    for (const item of data?.viewer?.imageGenerationResults ?? []) {
      if (!item.nanoid) continue
      map.set(item.nanoid, {
        nanoid: item.nanoid,
        status: String(item.status),
        imageUrl: item.imageUrl ?? null,
        thumbnailUrl: item.thumbnailUrl ?? null,
        prompt: item.prompt,
        seed: item.seed,
        width: item.width,
        height: item.height,
        modelId: item.model?.id ?? null,
      })
    }
    return map
  }, [data])

  const waitingTasks = props.tasks.filter((task) => {
    const result = results.get(task.nanoid)
    const isFinished =
      result !== undefined &&
      (result.status === "DONE" ||
        result.status === "ERROR" ||
        result.status === "CANCELED")
    return !isFinished && now - task.createdAt * 1000 < WAIT_MS
  })
  const isWaiting = waitingTasks.length > 0

  // 最近頼んだものがある間は、同じ依頼の 2 枚目以降も探す
  const recentTasks = props.tasks.filter(
    (task) => now - task.createdAt * 1000 < WAIT_MS,
  )
  const { data: recentData, refetch: refetchRecent } = useQuery(
    GenerationChatRecentResultsQuery,
    {
      skip: !authContext.isLoggedIn || recentTasks.length === 0,
      variables: { limit: 24 },
      fetchPolicy: "cache-and-network",
    },
  )

  useEffect(() => {
    if (!isWaiting && recentTasks.length === 0) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
      if (isWaiting) void refetch()
      if (recentTasks.length > 0) void refetchRecent()
    }, POLL_MS)
    return () => window.clearInterval(timer)
  }, [isWaiting, recentTasks.length, refetch, refetchRecent])

  // 生成を頼んだすぐ後（ほかの画面から知らせが来たとき）にも取り直す
  useEffect(() => {
    const onRequested = () => {
      setNow(Date.now())
      void refetch()
    }
    // 途中経過で GPU の生成が終わったと分かったら、すぐ結果を取り直す
    window.addEventListener("generation:task-requested", onRequested)
    window.addEventListener("generation:task-completed", onRequested)
    return () => {
      window.removeEventListener("generation:task-requested", onRequested)
      window.removeEventListener("generation:task-completed", onRequested)
    }
  }, [refetch])

  const reportedRef = useRef(new Set<string>())
  useEffect(() => {
    const recent = (recentData?.viewer?.imageGenerationResults ?? []).map(
      (item) => ({
        nanoid: item.nanoid ?? "",
        prompt: item.prompt,
        seed: item.seed,
        modelId: item.model?.id ?? null,
      }),
    )
    if (recent.length === 0) return
    const known = new Set(props.tasks.map((task) => task.nanoid))
    for (const task of recentTasks) {
      const main = results.get(task.nanoid)
      if (main === undefined || main.status !== "DONE") continue
      const siblings = findBatchSiblings({
        main: {
          nanoid: main.nanoid,
          prompt: main.prompt,
          seed: main.seed,
          modelId: main.modelId,
        },
        recent,
        known,
      }).filter((nanoid) => !reportedRef.current.has(nanoid))
      if (siblings.length === 0) continue
      for (const nanoid of siblings) reportedRef.current.add(nanoid)
      props.onSiblingsFound({
        nanoids: siblings,
        messageId: task.messageId,
        kind: task.kind,
      })
    }
  }, [recentData, results])

  return { results, isWaiting, now }
}
