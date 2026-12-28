import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type {
  GenerationChatErrorCode,
  GenerationChatMessage,
  GenerationChatProposal,
  GenerationChatSessionDetail,
  GenerationChatSessionSummary,
  GenerationChatSourceKind,
  GenerationChatTask,
  GenerationChatUsage,
} from "~/routes/($lang).generation_.chat/types/generation-chat"

type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: GenerationChatErrorCode; usage?: GenerationChatUsage }

const request = async <T>(
  op: string,
  init?: { method?: "GET" | "POST"; body?: unknown; query?: string },
): Promise<ApiResult<T>> => {
  try {
    const headers = await getViewerRequestHeaders({
      includeJsonContentType: init?.method === "POST",
    })
    const response = await fetch(
      `/api/generation/chat/${op}${init?.query ? `?${init.query}` : ""}`,
      {
        method: init?.method ?? "GET",
        headers,
        body: init?.body === undefined ? undefined : JSON.stringify(init.body),
      },
    )
    const json = (await response.json().catch(() => null)) as {
      code?: GenerationChatErrorCode
      data?: T & { usage?: GenerationChatUsage }
    } | null
    if (response.ok && json?.data) return { ok: true, data: json.data }
    const code: GenerationChatErrorCode =
      response.status === 401
        ? "login"
        : (json?.code ?? (response.status === 429 ? "limit" : "failed"))
    return { ok: false, code, usage: json?.data?.usage }
  } catch {
    return { ok: false, code: "failed" }
  }
}

/** 送り直しで同じ発言を 2 回処理しないための id */
const createClientId = () =>
  `c${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`

export type PendingChatMessage = {
  clientId: string
  body: string
  attachment: { kind: GenerationChatSourceKind; nanoid?: string | null } | null
  /** 送れなかった（もう一度送るボタンを出す） */
  error: GenerationChatErrorCode | null
}

export type SendChatMessageInput = {
  text: string
  current: {
    modelId: string | null
    modelName: string
    prompt: string
    loras: string[]
    aspect: string
  }
  source: { kind: GenerationChatSourceKind; prompt: string; nanoid?: string | null }
  maxLoras: number
  canImageToImage: boolean
  canControlNet: boolean
  /** 提案をすぐ生成するか（AI の返事の言い方が変わる） */
  autoGenerate: boolean
}

/**
 * 対話で作るの会話（一覧・中身・送信・生成の結び付け）。
 * 会話を送っても生成はしない。生成は「この内容で生成」から今までの生成の仕組みで頼む
 */
export function useGenerationChat(props: { initialSessionId: string | null }) {
  const authContext = useContext(AuthContext)
  const [usage, setUsage] = useState<GenerationChatUsage | null>(null)
  const [sessions, setSessions] = useState<GenerationChatSessionSummary[]>([])
  const [nextBefore, setNextBefore] = useState<number | null>(null)
  const [isSessionsLoading, setIsSessionsLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(
    props.initialSessionId,
  )
  const [messages, setMessages] = useState<GenerationChatMessage[]>([])
  const [tasks, setTasks] = useState<GenerationChatTask[]>([])
  const [lastProposal, setLastProposal] =
    useState<GenerationChatProposal | null>(null)
  const [pending, setPending] = useState<PendingChatMessage | null>(null)
  const [isSending, setIsSending] = useState(false)
  const [isSessionLoading, setIsSessionLoading] = useState(false)
  const [sessionError, setSessionError] =
    useState<GenerationChatErrorCode | null>(null)
  const sendingRef = useRef(false)
  const lastInputRef = useRef<SendChatMessageInput | null>(null)

  const loadUsage = useCallback(async () => {
    const result = await request<GenerationChatUsage>("usage")
    if (result.ok) setUsage(result.data)
    return result
  }, [])

  const loadSessions = useCallback(async (before: number | null = null) => {
    setIsSessionsLoading(true)
    const result = await request<{
      sessions: GenerationChatSessionSummary[]
      nextBefore: number | null
    }>("sessions", { query: before ? `before=${before}` : "" })
    setIsSessionsLoading(false)
    if (!result.ok) return
    setSessions((previous) =>
      before ? [...previous, ...result.data.sessions] : result.data.sessions,
    )
    setNextBefore(result.data.nextBefore)
  }, [])

  const openSession = useCallback(async (id: string | null) => {
    setSessionId(id)
    setPending(null)
    setSessionError(null)
    if (id === null) {
      setMessages([])
      setTasks([])
      setLastProposal(null)
      return
    }
    setIsSessionLoading(true)
    const result = await request<GenerationChatSessionDetail>("session", {
      query: `id=${encodeURIComponent(id)}`,
    })
    setIsSessionLoading(false)
    if (!result.ok) {
      setSessionError(result.code)
      setMessages([])
      setTasks([])
      setLastProposal(null)
      return
    }
    setMessages(result.data.messages)
    setTasks(result.data.tasks)
    setLastProposal(result.data.session.lastProposal)
  }, [])

  useEffect(() => {
    if (!authContext.isLoggedIn) return
    void loadUsage()
    void loadSessions()
    if (props.initialSessionId) void openSession(props.initialSessionId)
  }, [authContext.isLoggedIn])

  const send = useCallback(
    async (input: SendChatMessageInput, retryClientId?: string) => {
      if (sendingRef.current) return false
      const text = input.text.trim()
      if (text === "") return false
      sendingRef.current = true
      setIsSending(true)
      lastInputRef.current = input
      const clientId = retryClientId ?? createClientId()
      const attachment =
        input.source.kind === "none"
          ? null
          : { kind: input.source.kind, nanoid: input.source.nanoid ?? null }
      setPending({ clientId, body: text, attachment, error: null })
      const result = await request<{
        session: { id: string; title: string }
        userMessage: GenerationChatMessage
        reply: GenerationChatMessage
        usage: GenerationChatUsage
      }>("message", {
        method: "POST",
        body: {
          sessionId: sessionId ?? undefined,
          text,
          clientId,
          current: input.current,
          source: input.source,
          maxLoras: input.maxLoras,
          canImageToImage: input.canImageToImage,
          canControlNet: input.canControlNet,
          autoGenerate: input.autoGenerate,
        },
      })
      sendingRef.current = false
      setIsSending(false)
      if (!result.ok) {
        if (result.usage) setUsage((u) => (u ? { ...u, ...result.usage } : u))
        setPending({ clientId, body: text, attachment, error: result.code })
        return false
      }
      const data = result.data
      setPending(null)
      setUsage((u) =>
        u ? { ...u, ...data.usage } : { ...data.usage, enabled: true, maxText: 500 },
      )
      setMessages((previous) => [
        ...previous.filter((m) => m.id !== data.userMessage.id && m.id !== data.reply.id),
        { ...data.userMessage, attachment },
        data.reply,
      ])
      if (data.reply.proposal) setLastProposal(data.reply.proposal)
      if (sessionId === null) {
        setSessionId(data.session.id)
        setSessions((previous) => [
          {
            id: data.session.id,
            title: data.session.title,
            messageCount: 2,
            createdAt: data.reply.createdAt,
            updatedAt: data.reply.createdAt,
          },
          ...previous.filter((s) => s.id !== data.session.id),
        ])
      } else {
        setSessions((previous) => {
          const current = previous.find((s) => s.id === data.session.id)
          if (!current) return previous
          return [
            { ...current, updatedAt: data.reply.createdAt },
            ...previous.filter((s) => s.id !== data.session.id),
          ]
        })
      }
      return true
    },
    [sessionId],
  )

  /** 送れなかった発言を同じ id で送り直す（サーバーが受け取っていたら前の答えが返る） */
  const retry = useCallback(async () => {
    if (pending === null || lastInputRef.current === null) return false
    return send(lastInputRef.current, pending.clientId)
  }, [pending, send])

  const dismissPending = useCallback(() => setPending(null), [])

  /** 会話から頼んだ生成を結び付ける（同じ nanoid は 1 回だけ） */
  const attachTasks = useCallback(
    async (input: {
      nanoids: string[]
      messageId: number | null
      kind: string
      settings: Record<string, unknown>
    }) => {
      if (sessionId === null || input.nanoids.length === 0) return
      const now = Math.floor(Date.now() / 1000)
      setTasks((previous) => [
        ...previous,
        ...input.nanoids
          .filter((nanoid) => !previous.some((t) => t.nanoid === nanoid))
          .map((nanoid) => ({
            nanoid,
            messageId: input.messageId,
            kind: input.kind,
            settings: input.settings,
            createdAt: now,
          })),
      ])
      await request("tasks", {
        method: "POST",
        body: { sessionId, ...input },
      })
    },
    [sessionId],
  )

  const deleteSession = useCallback(
    async (id: string) => {
      const result = await request("delete", {
        method: "POST",
        body: { sessionId: id },
      })
      if (!result.ok) return false
      setSessions((previous) => previous.filter((s) => s.id !== id))
      if (id === sessionId) await openSession(null)
      return true
    },
    [sessionId, openSession],
  )

  const renameSession = useCallback(async (id: string, title: string) => {
    const result = await request("rename", {
      method: "POST",
      body: { sessionId: id, title },
    })
    if (!result.ok) return false
    setSessions((previous) =>
      previous.map((s) => (s.id === id ? { ...s, title } : s)),
    )
    return true
  }, [])

  return {
    usage,
    sessions,
    nextBefore,
    isSessionsLoading,
    sessionId,
    messages,
    tasks,
    lastProposal,
    pending,
    isSending,
    isSessionLoading,
    sessionError,
    loadSessions,
    openSession,
    send,
    retry,
    dismissPending,
    attachTasks,
    deleteSession,
    renameSession,
  }
}
