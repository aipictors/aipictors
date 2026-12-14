/**
 * みんなのモデルのダウンロード用の短時間リンク（署名つき）
 * ブラウザの移動（<a> / location）には Authorization ヘッダーを付けられないので、
 * ログイン済みの POST でリンクを作り、リンク（60 秒だけ有効）の GET でファイルを返す
 */

const encoder = new TextEncoder()

const toBase64Url = (bytes: ArrayBuffer) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes)))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "")

const sign = async (secret: string, payload: string) => {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(`user-model-download:${secret}`),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  )
  return toBase64Url(await crypto.subtle.sign("HMAC", key, encoder.encode(payload)))
}

export const DOWNLOAD_LINK_SECONDS = 60

type Claims = { id: string; userId: string; r18: boolean; exp: number }

const payloadOf = (claims: Claims) =>
  `${claims.id}.${claims.userId}.${claims.r18 ? 1 : 0}.${claims.exp}`

export async function createDownloadToken(
  secret: string,
  claims: Omit<Claims, "exp">,
  nowSec = Math.floor(Date.now() / 1000),
) {
  const full = { ...claims, exp: nowSec + DOWNLOAD_LINK_SECONDS }
  const payload = payloadOf(full)
  return `${toBase64Url(encoder.encode(payload).buffer as ArrayBuffer)}.${await sign(secret, payload)}`
}

/** 署名と期限を確かめて中身を返す（不正・期限切れは null） */
export async function verifyDownloadToken(
  secret: string,
  token: string,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<Claims | null> {
  const [encoded, signature] = token.split(".")
  if (!encoded || !signature) return null
  let payload: string
  try {
    const padded = encoded.replace(/-/g, "+").replace(/_/g, "/")
    payload = atob(padded + "=".repeat((4 - (padded.length % 4)) % 4))
  } catch {
    return null
  }
  const expected = await sign(secret, payload)
  if (expected.length !== signature.length) return null
  let diff = 0
  for (let i = 0; i < expected.length; i++) {
    diff |= expected.charCodeAt(i) ^ signature.charCodeAt(i)
  }
  if (diff !== 0) return null
  const [id, userId, r18, exp] = payload.split(".")
  const expSec = Number(exp)
  if (!id || !userId || !Number.isFinite(expSec) || expSec < nowSec) return null
  return { id, userId, r18: r18 === "1", exp: expSec }
}
