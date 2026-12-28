import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import {
  CoinsIcon,
  HistoryIcon,
  RotateCwIcon,
  SlidersHorizontalIcon,
  XIcon,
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
import { useLocalStorage, useMediaQuery } from "usehooks-ts"
import text from "~/assets/terms.md?raw"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Button } from "~/components/ui/button"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { GenerationConfigView } from "~/routes/($lang).generation._index/components/config-view/generation-config-view"
import { GenerationStylesSection } from "~/routes/($lang).generation._index/components/config-view/generation-styles-section"
import { GenerationModeSwitch } from "~/routes/($lang).generation._index/components/generation-mode-switch"
import { GenerationSettingsPanel } from "~/routes/($lang).generation._index/components/generation-view/generation-settings-panel"
import { GenerationSubmissionView } from "~/routes/($lang).generation._index/components/submission-view/generation-submit-view"
import { GenerationTaskListView } from "~/routes/($lang).generation._index/components/task-view/generation-task-list-view"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationRequestCoinCost } from "~/routes/($lang).generation._index/hooks/use-generation-request-coin-cost"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import { createBase64FromImageURL } from "~/routes/($lang).generation._index/utils/create-base64-from-image-url"
import { useGenerationCoinSummaryValue } from "~/routes/($lang).generation._index/utils/generation-coin-store"
import {
  ChatAssistantAvatar,
  type ChatAssistantState,
} from "~/routes/($lang).generation_.chat/components/chat-assistant-avatar"
import {
  ChatComposer,
  type ChatComposerSource,
} from "~/routes/($lang).generation_.chat/components/chat-composer"
import { ChatProposalCard } from "~/routes/($lang).generation_.chat/components/chat-proposal-card"
import { ChatQueueLine } from "~/routes/($lang).generation_.chat/components/chat-queue-line"
import { ChatResultGrid } from "~/routes/($lang).generation_.chat/components/chat-result-grid"
import { ChatSessionList } from "~/routes/($lang).generation_.chat/components/chat-session-list"
import { useApplyChatPlan } from "~/routes/($lang).generation_.chat/hooks/use-apply-chat-plan"
import { useGenerationChat } from "~/routes/($lang).generation_.chat/hooks/use-generation-chat"
import {
  type GenerationChatResult,
  useGenerationChatResults,
} from "~/routes/($lang).generation_.chat/hooks/use-generation-chat-results"
import { useVisualViewportInset } from "~/routes/($lang).generation_.chat/hooks/use-visual-viewport-inset"
import type {
  GenerationChatErrorCode,
  GenerationChatMessage,
  GenerationChatProposal,
  GenerationChatSourceKind,
} from "~/routes/($lang).generation_.chat/types/generation-chat"
import {
  buildChatGenerationPlan,
  estimateChatPlanCoins,
  findChatKeepModel,
  isStableDiffusionModel,
  toChatAspect,
} from "~/routes/($lang).generation_.chat/utils/chat-generation-plan"
import { readChatSourceImage } from "~/routes/($lang).generation_.chat/utils/chat-source-image"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

/** 発言に添えた元の画像（線画・ラフ・画像は端末の中だけ。生成結果は nanoid で生成履歴から読み直せる） */
type ChatSource = {
  kind: Exclude<GenerationChatSourceKind, "none">
  /** 生成に送る画像（生成結果はまだ読んでいなければ null） */
  dataUrl: string | null
  thumbnail: string
  aspectRatio: number | null
  /** 生成結果のとき */
  nanoid: string | null
  imageUrl: string | null
  prompt: string
}

type PendingSubmit = {
  promptText: string
  hasI2i: boolean
  hasControlNet: boolean
}

/**
 * 対話で作る（/generation/chat）。
 * - PC: 左に会話の履歴、真ん中に会話と生成結果、右に生成の設定（生成画面と同じもの）
 * - スマホ: 会話が主役。入力欄は下に固定、設定は下から出るシート、履歴は横から出るシート
 * 送った発言への返事に提案があれば、今までの生成ボタンと同じ処理（コイン・プラン・規約の確認）を通してそのまま作る。「もう一度生成」も同じ処理。
 * 入力欄の「送ったらすぐ生成」をオフにすると、提案の「この内容で生成」を押すまで作らない
 */
export function GenerationChatPage() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const context = useGenerationContext()
  const applyPlan = useApplyChatPlan()
  const coin = useGenerationRequestCoinCost()
  const coinSummary = useGenerationCoinSummaryValue()
  const [searchParams, setSearchParams] = useSearchParams()
  const chat = useGenerationChat({
    initialSessionId: searchParams.get("session"),
  })
  const isDesktop = useMediaQuery("(min-width: 1024px)")
  const isWide = useMediaQuery("(min-width: 1280px)")
  const keyboardInset = useVisualViewportInset()

  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  // 生成履歴（生成画面と同じ一覧）。対話の画面から作った絵の一覧を見られなかった
  const [isResultsOpen, setIsResultsOpen] = useState(false)
  const [historyRating, setHistoryRating] = useState(-1)
  const [historyProtect, setHistoryProtect] = useState(-1)
  const [isHistoryEditMode, setIsHistoryEditMode] = useState(false)
  // 画像生成のトップ（/generation/home）で書きかけた文章（?text=）から始める。送るのは本人が押してから
  const [input, setInput] = useState(
    () => searchParams.get("text")?.slice(0, 500) ?? "",
  )
  // 受け取ったら URL から外す（再読み込みで同じ文章が入り直さないように）
  useEffect(() => {
    if (!searchParams.has("text")) return
    const next = new URLSearchParams(searchParams)
    next.delete("text")
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }, [])
  const [source, setSource] = useState<ChatSource | null>(null)
  /** 提案（AI の発言の id）ごとの元の画像 */
  const [messageSources, setMessageSources] = useState<
    Record<number, ChatSource>
  >({})
  const [generatingMessageId, setGeneratingMessageId] = useState<number | null>(
    null,
  )
  const [pendingSubmit, setPendingSubmit] = useState<PendingSubmit | null>(null)
  const [submitTarget, setSubmitTarget] = useState<HTMLDivElement | null>(null)
  /** 送ったらすぐ生成する（オフなら提案の「この内容で生成」を押すまで作らない。端末ごとに覚える） */
  const [autoGenerate, setAutoGenerate] = useLocalStorage(
    "generation.chat.autoGenerate",
    true,
    { initializeWithValue: false },
  )
  /** 送った発言への返事に提案があれば、そのまま生成する（送ったときの最後の返事・元の画像） */
  const autoGenerateRef = useRef<{
    afterMessageId: number | null
    source: ChatSource | null
  } | null>(null)
  const awaitingRef = useRef<{
    messageId: number | null
    kind: string
    settings: Record<string, unknown>
  } | null>(null)
  const scrollRef = useRef<HTMLDivElement>(null)

  const isLitePlus =
    context.currentPass?.type === "LITE" ||
    context.currentPass?.type === "STANDARD" ||
    context.currentPass?.type === "PREMIUM"
  const maxLoras = Math.min(3, context.availableLoraModelsCount)

  const models = useMemo(
    () =>
      context.imageModels.map((model) => ({
        id: model.id,
        name: model.name,
        displayName: model.displayName ?? model.name,
        type: String(model.type),
      })),
    [context.imageModels],
  )
  const loras = useMemo(
    () =>
      context.imageLoraModels.map((lora) => ({
        name: lora.name,
        triggerWord: lora.triggerWord ?? null,
      })),
    [context.imageLoraModels],
  )
  const keepModel = findChatKeepModel(models, context.config.modelId)

  // URL の ?session= を今の会話に合わせる（再読み込み・共有で同じ会話を開く）
  useEffect(() => {
    const current = searchParams.get("session")
    if ((chat.sessionId ?? null) === current) return
    const next = new URLSearchParams(searchParams)
    if (chat.sessionId) next.set("session", chat.sessionId)
    else next.delete("session")
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }, [chat.sessionId])

  // 新しい発言・結果が来たら下までスクロール
  const scrollToBottom = useCallback((smooth = true) => {
    const element = scrollRef.current
    if (!element) return
    element.scrollTo({
      top: element.scrollHeight,
      behavior: smooth ? "smooth" : "auto",
    })
  }, [])
  useEffect(() => {
    scrollToBottom(chat.messages.length > 2)
  }, [chat.messages.length, chat.pending?.clientId, chat.tasks.length])

  const { results, now } = useGenerationChatResults({
    tasks: chat.tasks,
    onSiblingsFound: (found) => {
      void chat.attachTasks({ ...found, settings: {} })
    },
  })

  // 生成を頼めたら、その nanoid を会話に結び付ける（コイン不足などで止まったときは知らせが来ない）
  useEffect(() => {
    const onSent = (event: Event) => {
      const detail = (event as CustomEvent<{ nanoids?: string[] }>).detail
      const awaiting = awaitingRef.current
      if (!awaiting || !detail?.nanoids || detail.nanoids.length === 0) return
      awaitingRef.current = null
      void chat.attachTasks({
        nanoids: detail.nanoids,
        messageId: awaiting.messageId,
        kind: awaiting.kind,
        settings: awaiting.settings,
      })
    }
    window.addEventListener("generation:task-sent", onSent)
    return () => window.removeEventListener("generation:task-sent", onSent)
  }, [chat.attachTasks])

  // 設定が画面に反映されてから、生成ボタン（生成画面と同じ処理）を押す（3D スタジオと同じやり方）
  useEffect(() => {
    if (pendingSubmit === null) return
    if (context.config.promptText !== pendingSubmit.promptText) return
    if ((context.config.i2iImageBase64 !== "") !== pendingSubmit.hasI2i) return
    const hasControlNet =
      context.config.controlNetImageBase64 !== null &&
      context.config.controlNetImageBase64 !== ""
    if (hasControlNet !== pendingSubmit.hasControlNet) return
    setPendingSubmit(null)
    window.setTimeout(() => {
      const button = submitTarget?.querySelector<HTMLButtonElement>("button")
      if (!button) {
        toast(t`生成ボタンが見つかりません。画面を更新してください。`)
        setGeneratingMessageId(null)
        awaitingRef.current = null
        return
      }
      if (button.disabled) {
        toast(t`いまは生成できません。少し待ってからお試しください。`)
        setGeneratingMessageId(null)
        awaitingRef.current = null
        return
      }
      button.click()
      // コイン・プランの確認のダイアログが出ている間も待てるよう、しばらくしてから「生成中」を外す
      window.setTimeout(() => setGeneratingMessageId(null), 2500)
      window.setTimeout(() => {
        awaitingRef.current = null
      }, 120_000)
    }, 50)
  }, [
    pendingSubmit,
    context.config.promptText,
    context.config.i2iImageBase64,
    context.config.controlNetImageBase64,
    submitTarget,
  ])

  // 反映されないまま 6 秒たったらやめる
  useEffect(() => {
    if (pendingSubmit === null) return
    const timer = window.setTimeout(() => {
      setPendingSubmit(null)
      setGeneratingMessageId(null)
      awaitingRef.current = null
      toast(t`生成の準備ができませんでした。もう一度お試しください。`)
    }, 6000)
    return () => window.clearTimeout(timer)
  }, [pendingSubmit])

  /** 生成結果を元の画像にする */
  const toResultSource = (result: GenerationChatResult): ChatSource => ({
    kind: "result",
    dataUrl: null,
    thumbnail:
      toResizedImageUrl(
        normalizeGenerativeFileUrl(
          result.thumbnailUrl || result.imageUrl || "",
        ),
        160,
      ) ?? "",
    aspectRatio:
      result.width > 0 && result.height > 0
        ? result.width / result.height
        : null,
    nanoid: result.nanoid,
    imageUrl: result.imageUrl,
    prompt: result.prompt,
  })

  /** 提案に使う元の画像（送ったときの画像、なければ発言に残した生成結果） */
  const findMessageSource = (
    message: GenerationChatMessage,
  ): ChatSource | null => {
    const known = messageSources[message.id]
    if (known) return known
    const index = chat.messages.findIndex((m) => m.id === message.id)
    const userMessage = index > 0 ? chat.messages[index - 1] : null
    const nanoid = userMessage?.attachment?.nanoid ?? null
    if (userMessage?.attachment?.kind === "result" && nanoid) {
      const result = results.get(nanoid)
      if (result?.imageUrl) return toResultSource(result)
    }
    return null
  }

  const currentAspect = (() => {
    const size = parseGenerationSize(context.config.sizeType)
    if (!size) return "keep"
    return toChatAspect(size.width / size.height)
  })()

  const sendText = async (
    value: string,
    overrideSource?: ChatSource | null,
  ) => {
    const usedSource = overrideSource === undefined ? source : overrideSource
    // 返事に提案があれば、そのまま生成する（送った時点の最後の返事より新しいものだけ）
    autoGenerateRef.current = autoGenerate
      ? { afterMessageId: lastAssistantIdRef.current, source: usedSource }
      : null
    const ok = await chat.send({
      text: value,
      current: {
        modelId: context.config.modelId,
        modelName: keepModel?.displayName ?? "",
        prompt: chat.lastProposal?.prompt ?? "",
        loras: context.promptLoraModels,
        aspect: currentAspect,
      },
      source: usedSource
        ? {
            kind: usedSource.kind,
            prompt: usedSource.prompt,
            nanoid: usedSource.nanoid,
          }
        : { kind: "none", prompt: "" },
      maxLoras,
      canImageToImage: isLitePlus,
      canControlNet: keepModel !== null && isStableDiffusionModel(keepModel),
      autoGenerate,
    })
    if (ok) setInput("")
    else autoGenerateRef.current = null
    return ok
  }

  // 返事が来たら、その提案に元の画像を覚えておく
  const lastAssistant = [...chat.messages]
    .reverse()
    .find((m) => m.role === "assistant")
  const lastAssistantId = lastAssistant?.id ?? null
  const lastAssistantIdRef = useRef<number | null>(null)
  lastAssistantIdRef.current = lastAssistantId
  const sourceRef = useRef(source)
  sourceRef.current = source
  useEffect(() => {
    if (lastAssistantId === null || sourceRef.current === null) return
    const latest = sourceRef.current
    setMessageSources((previous) =>
      previous[lastAssistantId]
        ? previous
        : { ...previous, [lastAssistantId]: latest },
    )
  }, [lastAssistantId])

  const onAttach = async (kind: "lineart" | "sketch" | "image", file: File) => {
    try {
      const image = await readChatSourceImage(file, kind)
      setSource({
        kind,
        dataUrl: image.dataUrl,
        thumbnail: image.dataUrl,
        aspectRatio: image.aspectRatio,
        nanoid: null,
        imageUrl: null,
        prompt: "",
      })
      if (input.trim() === "") {
        setInput(
          kind === "lineart"
            ? t`この線画に色を塗って`
            : kind === "sketch"
              ? t`このラフをきれいに仕上げて`
              : t`この絵を元に`,
        )
      }
    } catch {
      toast(t`画像を読み込めませんでした（PNG・JPEG・WebP、20MB まで）`)
    }
  }

  const sourceLabel = (value: ChatSource): string => {
    if (value.kind === "lineart") return t`線画（色を塗ります）`
    if (value.kind === "sketch") return t`ラフ（仕上げます）`
    if (value.kind === "image") return t`添付した画像`
    return t`生成した絵（これを元にします）`
  }

  const onGenerate = async (
    message: GenerationChatMessage,
    proposal: GenerationChatProposal,
    sourceOverride?: ChatSource | null,
  ) => {
    if (generatingMessageId !== null || pendingSubmit !== null) return
    const messageSource =
      sourceOverride !== undefined && sourceOverride !== null
        ? sourceOverride
        : findMessageSource(message)
    const plan = buildChatGenerationPlan({
      proposal,
      models,
      loras,
      currentModelId: context.config.modelId,
      currentSizeType: context.config.sizeType,
      maxLoras,
      hasSourceImage: messageSource !== null,
      sourceAspectRatio: messageSource?.aspectRatio ?? null,
    })
    if (typeof plan === "string") {
      toast(
        plan === "needs_image"
          ? t`元の画像が見つかりません。もう一度添付してから送ってください。`
          : t`この内容では生成できません。設定を確かめてください。`,
      )
      return
    }
    setGeneratingMessageId(message.id)
    let sourceImage: string | null = null
    if (plan.reference.kind !== "none" && messageSource) {
      try {
        sourceImage =
          messageSource.dataUrl ??
          (messageSource.imageUrl
            ? await createBase64FromImageURL(
                normalizeGenerativeFileUrl(messageSource.imageUrl),
              )
            : null)
      } catch {
        sourceImage = null
      }
      if (sourceImage === null) {
        setGeneratingMessageId(null)
        toast(t`元の画像を読み込めませんでした。もう一度お試しください。`)
        return
      }
    }
    applyPlan(plan, sourceImage)
    awaitingRef.current = {
      messageId: message.id,
      kind: plan.mode,
      settings: {
        mode: plan.mode,
        modelId: plan.model.id,
        modelName: plan.model.name,
        sizeType: plan.sizeType,
        prompt: plan.promptText,
        negativePrompt: plan.negativePromptText,
        loras: plan.loras,
        reference: plan.reference,
        sourceNanoid: messageSource?.nanoid ?? null,
      },
    }
    setPendingSubmit({
      promptText: plan.promptText,
      hasI2i: plan.reference.kind === "i2i",
      hasControlNet: plan.reference.kind === "controlnet",
    })
  }

  // 返事が来たら、提案をそのまま生成する（指示されたら一旦そのまま作って結果を出す）
  const onGenerateRef = useRef(onGenerate)
  onGenerateRef.current = onGenerate
  useEffect(() => {
    const auto = autoGenerateRef.current
    if (auto === null || lastAssistant === undefined) return
    if (lastAssistant.id === auto.afterMessageId) return
    autoGenerateRef.current = null
    if (lastAssistant.intent !== "propose" || !lastAssistant.proposal) return
    if (!authContext.isLoggedIn) return
    void onGenerateRef.current(
      lastAssistant,
      lastAssistant.proposal,
      auto.source,
    )
  }, [lastAssistant, authContext.isLoggedIn])

  const errorText = (code: GenerationChatErrorCode): string => {
    switch (code) {
      case "login":
        return t`ログインすると話しかけられます`
      case "limit":
        return t`今日の会話の回数の上限です。明日また話しかけてください（設定して作る画面はいつも通り使えます）`
      case "site_limit":
        return t`今日は対話で作るが混み合っています。明日また話しかけてください（設定して作る画面はいつも通り使えます）`
      case "too_fast":
        return t`少し待ってから送ってください`
      case "disabled":
        return t`対話で作るは、いまお休みしています。設定して作る画面をお使いください`
      case "too_long":
        return t`文が長すぎます`
      case "session_full":
        return t`この会話はいっぱいです。新しい会話を始めてください`
      case "not_found":
        return t`会話が見つかりません`
      default:
        return t`うまく返事ができませんでした。もう一度送ってください`
    }
  }

  const assistantState: ChatAssistantState =
    generatingMessageId !== null
      ? "generating"
      : chat.isSending
        ? "thinking"
        : "idle"

  const examples = [
    t`白髪で赤い目の女の子。夜の街、アニメ風`,
    t`猫耳のメイドさんが紅茶をいれているところ`,
    t`夕焼けの海辺で振り返る女の子、やさしい雰囲気`,
    t`桜並木の下を歩く制服の男の子`,
  ]

  const isEnabled = chat.usage?.enabled !== false
  const maxText = chat.usage?.maxText ?? 500
  const quickReplies =
    !chat.isSending && lastAssistant?.quickReplies
      ? lastAssistant.quickReplies
      : []

  const tasksByMessage = useMemo(() => {
    const map = new Map<number | null, typeof chat.tasks>()
    for (const task of chat.tasks) {
      const key = task.messageId
      map.set(key, [...(map.get(key) ?? []), task])
    }
    return map
  }, [chat.tasks])

  // 順番待ちの列は、まだ仕上がっていない生成がある最後のメッセージの下に 1 つだけ出す
  const waitCount = context.userStatus?.imageGenerationWaitCount ?? 0
  const queueMessageId = (() => {
    if (waitCount <= 0) return null
    for (let i = chat.messages.length - 1; i >= 0; i--) {
      const message = chat.messages[i]
      const tasks = tasksByMessage.get(message.id) ?? []
      const isWaiting = tasks.some((task) => {
        const status = results.get(task.nanoid)?.status ?? null
        return (
          status !== "DONE" &&
          status !== "ERROR" &&
          status !== "CANCELED" &&
          now - task.createdAt * 1000 <= 8 * 60 * 1000
        )
      })
      if (isWaiting) return message.id
    }
    return null
  })()

  const toItems = (tasks: typeof chat.tasks) =>
    tasks.map((task) => ({
      nanoid: task.nanoid,
      createdAt: task.createdAt,
      result: results.get(task.nanoid) ?? null,
    }))

  const onUseAsSource = (result: GenerationChatResult) => {
    setSource(toResultSource(result))
    if (input.trim() === "") setInput(t`この絵の`)
    toast(t`この絵を元にします。どう変えたいか送ってください`)
  }

  const onMakeLineart = (result: GenerationChatResult) => {
    const next = toResultSource(result)
    setSource(next)
    void sendText(t`この絵を線画にして`, next)
  }

  const openNewSession = () => {
    void chat.openSession(null)
    setSource(null)
    setInput("")
    setIsHistoryOpen(false)
  }

  const settingsPanel = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 space-y-2 border-b p-3">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold">{t`いまの設定で生成すると`}</span>
          {coinSummary && (
            <span className="text-muted-foreground">
              {t`残り ${coinSummary.totalBalance} コイン`}
            </span>
          )}
        </div>
        <p className="flex items-center gap-1 font-semibold text-lg">
          <CoinsIcon className="size-4 text-amber-500" />
          {t`${coin.requestCoinCost}コイン`}
          <span className="font-normal text-muted-foreground text-xs">
            {t`（${coin.imagesPerRequest}枚・1枚 ${coin.perImageCoinCost}）`}
          </span>
        </p>
        <p className="text-[11px] text-muted-foreground">
          {t`ここで変えた設定（モデル・LoRA・枚数・詳細）は、提案の「この内容で生成」に使われます。プロンプトは会話の提案で決まります`}
        </p>
      </div>
      <div className="min-h-0 flex-1">
        <GenerationSettingsPanel
          model={<GenerationConfigView part="model" />}
          styles={<GenerationStylesSection />}
          settings={<GenerationConfigView part="settings" />}
        />
      </div>
    </div>
  )

  const sessionList = (
    <ChatSessionList
      sessions={chat.sessions}
      currentId={chat.sessionId}
      isLoading={chat.isSessionsLoading}
      hasMore={chat.nextBefore !== null}
      onNew={openNewSession}
      onOpen={(id) => {
        void chat.openSession(id)
        setSource(null)
        setIsHistoryOpen(false)
      }}
      onMore={() => void chat.loadSessions(chat.nextBefore)}
      onOpenResults={() => {
        setIsHistoryOpen(false)
        setIsResultsOpen(true)
      }}
      onDelete={chat.deleteSession}
      onRename={chat.renameSession}
    />
  )

  const renderMessage = (message: GenerationChatMessage, index: number) => {
    if (message.role === "user") {
      return (
        <div key={message.id} className="flex flex-col items-end gap-1">
          {message.attachment && (
            <span className="rounded-full bg-muted px-2 py-0.5 text-[11px] text-muted-foreground">
              {message.attachment.kind === "result"
                ? t`生成した絵を元に`
                : message.attachment.kind === "lineart"
                  ? t`線画を添付`
                  : message.attachment.kind === "sketch"
                    ? t`ラフを添付`
                    : t`画像を添付`}
            </span>
          )}
          <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-gradient-to-br from-fuchsia-500 to-violet-500 px-3.5 py-2 text-sm text-white">
            {message.body}
          </p>
        </div>
      )
    }
    const isLast = index === chat.messages.length - 1
    const messageSource = message.proposal ? findMessageSource(message) : null
    const plan = message.proposal
      ? buildChatGenerationPlan({
          proposal: message.proposal,
          models,
          loras,
          currentModelId: context.config.modelId,
          currentSizeType: context.config.sizeType,
          maxLoras,
          hasSourceImage: messageSource !== null,
          sourceAspectRatio: messageSource?.aspectRatio ?? null,
        })
      : null
    const tasks = tasksByMessage.get(message.id) ?? []
    return (
      <div key={message.id} className="flex items-start gap-2">
        <ChatAssistantAvatar
          state={
            isLast
              ? assistantState === "idle"
                ? "talking"
                : assistantState
              : "idle"
          }
          size="sm"
        />
        <div className="min-w-0 flex-1">
          <p className="w-fit max-w-full whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm">
            {message.body}
          </p>
          {message.proposal && plan !== null && (
            <ChatProposalCard
              proposal={message.proposal}
              plan={plan}
              coins={
                typeof plan === "string"
                  ? null
                  : estimateChatPlanCoins({
                      plan,
                      imagesPerRequest: coin.imagesPerRequest,
                      generationCount: context.config.generationCount,
                      upscaleSize: context.config.upscaleSize,
                      currentSteps: context.config.steps,
                      canImageToImage: isLitePlus,
                    })
              }
              imagesPerRequest={coin.imagesPerRequest}
              generatedCount={tasks.length}
              sourceThumbnail={messageSource?.thumbnail ?? null}
              isGenerating={generatingMessageId === message.id}
              isDisabled={
                !authContext.isLoggedIn ||
                (generatingMessageId !== null &&
                  generatingMessageId !== message.id)
              }
              disabledReason={
                typeof plan !== "string" &&
                plan.reference.kind === "i2i" &&
                !isLitePlus
                  ? t`元の絵を元にした修正（画像から生成）はライト以上のプランで使えます`
                  : null
              }
              onGenerate={() =>
                void onGenerate(
                  message,
                  message.proposal as GenerationChatProposal,
                )
              }
              onOpenSettings={() => setIsSettingsOpen(true)}
            />
          )}
          {queueMessageId === message.id && <ChatQueueLine count={waitCount} />}
          <ChatResultGrid
            items={toItems(tasks)}
            now={now}
            onUseAsSource={onUseAsSource}
            onMakeLineart={onMakeLineart}
          />
        </div>
      </div>
    )
  }

  const greeting = (
    <div className="flex items-start gap-2">
      <ChatAssistantAvatar state={assistantState} size="sm" />
      <div className="min-w-0 flex-1 space-y-3">
        <p className="w-fit max-w-full rounded-2xl rounded-tl-sm bg-muted px-3.5 py-2 text-sm leading-relaxed">
          {t`こんにちは、ぴくたーちゃんです！どんな絵を作りたいか、ふだんの言葉で教えてください。線画やラフを添付すれば色塗り・仕上げもできます`}
        </p>
        {authContext.isLoggedIn ? (
          <div className="flex flex-wrap gap-1.5">
            {examples.map((example) => (
              <button
                key={example}
                type="button"
                disabled={!isEnabled || chat.isSending}
                onClick={() => void sendText(example)}
                className="rounded-full border bg-background px-3 py-1.5 text-left text-xs hover:bg-muted disabled:opacity-50"
              >
                {example}
              </button>
            ))}
          </div>
        ) : (
          <LoginDialogButton
            label={t`ログインして話しかける`}
            isLoading={authContext.isLoading}
          />
        )}
      </div>
    </div>
  )

  const unattachedTasks = tasksByMessage.get(null) ?? []

  return (
    <div
      className="flex h-full flex-col bg-gradient-to-b from-violet-50/60 to-background dark:from-violet-950/20"
      style={{ paddingBottom: keyboardInset }}
      data-testid="generation-chat-page"
    >
      <header className="flex h-12 shrink-0 items-center gap-1 border-b bg-background/80 px-2 backdrop-blur">
        {/* PC は左のメニュー（共通の枠）に履歴がある。スマホは会話の履歴をここから開く */}
        {!isDesktop && (
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="rounded-full p-2 hover:bg-muted"
            aria-label={t`会話の履歴`}
            data-testid="chat-open-history"
          >
            <HistoryIcon className="size-5" />
          </button>
        )}
        <h1 className="flex min-w-0 flex-1 items-center gap-1.5 truncate font-semibold text-sm">
          <span className="sr-only">{t`対話で作る`}</span>
          {/* スマホは生成機能の共通の切り替え（対話生成 ▾）。PC は左のメニューで切り替えるので名前だけ */}
          <GenerationModeSwitch
            current="chat"
            layout="dropdown"
            className="h-9 gap-2 px-3 text-sm md:hidden"
          />
          <span className="hidden px-2 font-bold text-base md:inline">
            {t`対話生成`}
          </span>
          <span className="rounded-full bg-violet-100 px-1.5 py-0.5 font-semibold text-[10px] text-violet-700 dark:bg-violet-950 dark:text-violet-200">
            {t`ベータ`}
          </span>
        </h1>
        {coinSummary && (
          <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-1 text-xs md:hidden">
            <CoinsIcon className="size-3.5 text-amber-500" />
            {coinSummary.totalBalance}
          </span>
        )}
        {(!isDesktop || !isWide) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setIsSettingsOpen((open) => !open)}
            className="gap-1 rounded-full"
            data-testid="chat-open-settings"
          >
            <SlidersHorizontalIcon className="size-4" />
            <span className="hidden sm:inline">{t`生成設定`}</span>
          </Button>
        )}
      </header>

      <div className="flex min-h-0 flex-1">
        {isDesktop && (
          <aside className="w-64 shrink-0 border-r bg-background/60">
            {sessionList}
          </aside>
        )}

        <main className="flex min-w-0 flex-1 flex-col">
          <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-3xl space-y-4 px-3 py-4 md:px-6">
              {!isEnabled && (
                <p className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-amber-900 text-sm dark:bg-amber-950 dark:text-amber-100">
                  {errorText("disabled")}{" "}
                  <Link to="/generation?mode=advanced" className="underline">
                    {t`設定して作る`}
                  </Link>
                </p>
              )}
              {chat.sessionError && (
                <p className="rounded-xl border p-3 text-muted-foreground text-sm">
                  {errorText(chat.sessionError)}
                </p>
              )}
              {chat.isSessionLoading ? (
                <p className="py-8 text-center text-muted-foreground text-sm">
                  {t`読み込んでいます…`}
                </p>
              ) : (
                <>
                  {chat.messages.length === 0 && greeting}
                  {chat.messages.map(renderMessage)}
                  {unattachedTasks.length > 0 && (
                    <ChatResultGrid
                      items={toItems(unattachedTasks)}
                      now={now}
                      onUseAsSource={onUseAsSource}
                      onMakeLineart={onMakeLineart}
                    />
                  )}
                </>
              )}
              {chat.pending && (
                <div className="space-y-2">
                  <div className="flex justify-end">
                    <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl rounded-tr-sm bg-gradient-to-br from-fuchsia-500 to-violet-500 px-3.5 py-2 text-sm text-white opacity-80">
                      {chat.pending.body}
                    </p>
                  </div>
                  {chat.pending.error === null ? (
                    <div className="flex items-center gap-2">
                      <ChatAssistantAvatar state="thinking" size="sm" />
                      <span className="text-muted-foreground text-xs">
                        {t`考え中…`}
                      </span>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-2 text-amber-900 text-xs dark:bg-amber-950 dark:text-amber-100">
                      <span className="flex-1">
                        {errorText(chat.pending.error)}
                      </span>
                      {chat.pending.error === "failed" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 gap-1 rounded-full"
                          onClick={() => void chat.retry()}
                        >
                          <RotateCwIcon className="size-3" />
                          {t`もう一度送る`}
                        </Button>
                      )}
                      {chat.pending.error === "login" && (
                        <LoginDialogButton label={t`ログイン`} />
                      )}
                      <button
                        type="button"
                        onClick={chat.dismissPending}
                        aria-label={t`閉じる`}
                        className="rounded-full p-1 hover:bg-background"
                      >
                        <XIcon className="size-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div
            className={cn(
              "mx-auto w-full max-w-3xl shrink-0 px-3 pt-2 md:px-6",
              "pb-[calc(env(safe-area-inset-bottom)+0.5rem)]",
            )}
          >
            <ChatComposer
              value={input}
              onChange={setInput}
              onSubmit={() => void sendText(input)}
              onAttach={(kind, file) => void onAttach(kind, file)}
              onClearSource={() => setSource(null)}
              source={
                source
                  ? ({
                      kind: source.kind,
                      thumbnail: source.thumbnail,
                      label: sourceLabel(source),
                    } satisfies ChatComposerSource)
                  : null
              }
              quickReplies={quickReplies}
              onQuickReply={(value) => void sendText(value)}
              isSending={chat.isSending}
              isDisabled={!authContext.isLoggedIn || !isEnabled}
              maxText={maxText}
              remaining={chat.usage?.remaining ?? null}
              placeholder={
                authContext.isLoggedIn
                  ? t`作りたい絵や、直したいところを送ってください（例: もっと明るく、背景を夜に）`
                  : t`ログインすると話しかけられます`
              }
              submitOnEnter={isDesktop}
              onFocus={() => window.setTimeout(() => scrollToBottom(), 300)}
              autoGenerate={autoGenerate}
              onAutoGenerateChange={setAutoGenerate}
            />
          </div>
        </main>

        {isDesktop && (isWide || isSettingsOpen) && (
          <aside className="w-[360px] shrink-0 border-l bg-background">
            {settingsPanel}
          </aside>
        )}
      </div>

      {!isDesktop && (
        <>
          <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
            <SheetContent side="left" className="w-[85vw] max-w-xs p-0">
              <SheetHeader className="sr-only">
                <SheetTitle>{t`会話の履歴`}</SheetTitle>
              </SheetHeader>
              {sessionList}
            </SheetContent>
          </Sheet>
          <Sheet open={isSettingsOpen} onOpenChange={setIsSettingsOpen}>
            <SheetContent
              side="bottom"
              className="h-[85dvh] rounded-t-2xl p-0"
              data-testid="chat-settings-sheet"
            >
              <SheetHeader className="border-b px-4 py-3 text-left">
                <SheetTitle className="text-base">{t`生成設定`}</SheetTitle>
              </SheetHeader>
              <div className="h-[calc(85dvh-3.25rem)]">{settingsPanel}</div>
            </SheetContent>
          </Sheet>
        </>
      )}

      <Sheet open={isResultsOpen} onOpenChange={setIsResultsOpen}>
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-2xl"
          data-testid="chat-results-panel"
        >
          <SheetHeader>
            <SheetTitle>{t`生成履歴`}</SheetTitle>
          </SheetHeader>
          {/* 生成画面と同じ履歴（生成中カード・結果・操作）をそのまま使う */}
          {isResultsOpen && (
            <div className="mt-4">
              <GenerationTaskListView
                rating={historyRating}
                protect={historyProtect}
                isEditMode={isHistoryEditMode}
                setRating={setHistoryRating}
                setProtect={setHistoryProtect}
                toggleEditMode={setIsHistoryEditMode}
                currentUserToken={context.config.currentUserToken ?? ""}
              />
            </div>
          )}
        </SheetContent>
      </Sheet>

      {/* 生成ボタン（生成画面と同じ処理）は隠しておき、「この内容で生成」で押す。
          コイン不足・プレミアムコインの確認・プランの案内・利用規約のダイアログはここから出る */}
      <div className="hidden" aria-hidden="true">
        <div ref={setSubmitTarget} />
        <GenerationSubmissionView
          termsText={text}
          isComposerSubmit
          submitButtonTarget={submitTarget}
        />
      </div>
      <span className="sr-only" aria-live="polite">
        {chat.isSending ? t`考え中` : ""}
      </span>
    </div>
  )
}
