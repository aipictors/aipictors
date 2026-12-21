import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/** 動画生成の登場人物（プリセット）。サーバー（aipictors-api の lib/video-characters.ts）の返す形 */
export type VideoCharacter = {
  id: string
  name: string
  /** 登録のときに自分の置き場へコピーした画像（履歴を消しても残る） */
  imageUrl: string
  /** 見た目の説明（日本語）。ストーリーの登場人物欄に入る */
  description: string
  descriptionEn: string
  /** G / R15 / R18 / R18G。参照画像として使えるのは G・R15 */
  rating: string
  createdAt: string
}

/** 1 本の動画に付けられる人数（サーバーと同じ） */
export const VIDEO_CHARACTERS_PER_VIDEO = 4

/** 人物の画像を参照して作るときの 1 秒あたりのコイン（標準 20 より高い。サーバーの VIDEO_COINS_PER_SEC_REF と合わせる） */
export const VIDEO_CHARACTER_COINS_PER_SEC = 30

type Result<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string | null }

const request = async <T>(
  op: string,
  body?: Record<string, unknown>,
): Promise<Result<T>> => {
  try {
    const isPost = body !== undefined
    const headers = await getViewerRequestHeaders({
      includeJsonContentType: isPost,
    })
    const response = await fetch(`/api/video-characters/${op}`, {
      method: isPost ? "POST" : "GET",
      headers,
      body: isPost ? JSON.stringify(body) : undefined,
    })
    const json = (await response.json().catch(() => null)) as {
      error?: string | null
      code?: string
      data?: T
    } | null
    if (response.ok && json?.data !== undefined && json.data !== null) {
      return { ok: true, data: json.data }
    }
    return {
      ok: false,
      code: response.status === 401 ? "login" : (json?.code ?? "FAILED"),
      message: json?.error ?? null,
    }
  } catch {
    return { ok: false, code: "FAILED", message: null }
  }
}

export const listVideoCharacters = () => request<VideoCharacter[]>("list")

export const createVideoCharacter = (props: {
  name: string
  imageUrl: string
}) => request<VideoCharacter>("create", props)

export const updateVideoCharacter = (props: {
  id: string
  name?: string
  description?: string
}) => request<VideoCharacter>("update", props)

export const deleteVideoCharacter = (id: string) =>
  request<{ deleted: boolean }>("delete", { id })

/** 人物つきで動画を依頼する（返りは普通の動画生成の依頼と同じ） */
export const generateVideoWithCharacters = (input: Record<string, unknown>) =>
  request<{ nanoid: string; costCoins: number }>("generate", input)

/** ストーリーの「登場人物」欄に入れる 1 行（名前: 見た目の説明） */
export const toCharacterLine = (character: VideoCharacter) =>
  character.description
    ? `${character.name} ${character.description}`
    : character.name

/** 本人の成人向けの動画の nanoid（履歴のサムネイルをぼかす用） */
export const listNsfwVideoIds = () => request<string[]>("nsfw-ids")
