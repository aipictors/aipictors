/**
 * 対話で作る（/generation/chat）の API の形（aipictors-api の lib/generation-chat.ts と同じ）
 */

export type GenerationChatMode =
  | "text"
  | "variation"
  | "edit_image"
  | "lineart_to_image"
  | "sketch_to_image"
  | "image_to_lineart"

export type GenerationChatAspect = "keep" | "square" | "portrait" | "landscape"

export type GenerationChatProposal = {
  mode: GenerationChatMode
  title: string
  /** 英語のタグ（品質タグ・LoRA は含まない） */
  prompt: string
  negativePrompt: string
  /** "keep" は今のモデルのまま */
  modelId: string
  loras: { name: string; weight: number }[]
  aspect: GenerationChatAspect
  /** 画像から生成のときの変える強さ（0.2〜0.85） */
  strength: number
  changes: string[]
  /** 成人向け（R18）の絵か（ネガティブの nsfw を外して作る。古い答えには無い） */
  nsfw?: boolean
}

/** 発言に添えた画像の種類（中身はサーバーに残さない） */
export type GenerationChatSourceKind =
  | "none"
  | "lineart"
  | "sketch"
  | "image"
  | "result"

export type GenerationChatMessage = {
  id: number
  role: "user" | "assistant"
  body: string
  clientId?: string | null
  intent?: "chat" | "ask" | "propose" | null
  quickReplies?: string[]
  proposal?: GenerationChatProposal | null
  attachment?: { kind: GenerationChatSourceKind; nanoid?: string | null } | null
  createdAt: number
}

export type GenerationChatSessionSummary = {
  id: string
  title: string
  messageCount: number
  createdAt: number
  updatedAt: number
}

export type GenerationChatTask = {
  nanoid: string
  messageId: number | null
  kind: string
  settings: Record<string, unknown> | null
  createdAt: number
}

export type GenerationChatUsage = {
  enabled: boolean
  limit: number
  used: number
  remaining: number
  planType: string | null
  maxText: number
}

export type GenerationChatSessionDetail = {
  session: GenerationChatSessionSummary & {
    lastProposal: GenerationChatProposal | null
  }
  messages: GenerationChatMessage[]
  tasks: GenerationChatTask[]
}

export type GenerationChatErrorCode =
  | "login"
  | "limit"
  | "site_limit"
  | "too_fast"
  | "disabled"
  | "too_long"
  | "empty"
  | "session_full"
  | "not_found"
  | "failed"
