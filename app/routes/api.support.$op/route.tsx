/**
 * POST /api/support/:op
 *
 * お問い合わせ（サポートチャット）。ログイン中の本人を確かめてから aipictors-api の /internal/support を呼ぶ
 * op: thread（今のお問い合わせ）・messages（送る・AI が答える）・escalate（運営に引き継ぐ）・feedback・resolve・unread・report-generation（アプリの生成画像の報告）
 * AI で解決できないものは運営に引き継ぎ、運営が調べてこのチャットで返事する
 */
import type {
  ActionFunctionArgs,
  LoaderFunctionArgs,
} from "@remix-run/cloudflare"
import { verifyViewerFromGraphQL } from "~/lib/server/auth.server"
import {
  getApiBaseUrl,
  getInternalHeaders,
} from "~/lib/server/coins-api.server"
import { getServerEnvValue } from "~/lib/server/env.server"
import { toJsonResponse as toJson } from "~/lib/server/json-response.server"

const OPS = new Set([
  "thread",
  "messages",
  "escalate",
  "feedback",
  "resolve",
  "unread",
  "report-generation",
])

/**
 * AI に渡す「運営からのメッセージ」と「作品への運営の対応」（本人の分だけ）。
 * 運営からのメッセージは定型文で詳細が空のことが多いので、何をしたかの記録と合わせて渡す
 */
async function loadModerationContext(props: {
  graphqlEndpoint: string
  authorization: string
  wpUserId: string | null
}): Promise<string | null> {
  try {
    const headers: Record<string, string> = {
      "content-type": "application/json",
      authorization: props.authorization,
      platform: "web",
    }
    if (props.wpUserId) headers["wp-user-id"] = props.wpUserId
    const response = await fetch(props.graphqlEndpoint, {
      method: "POST",
      headers,
      body: JSON.stringify({
        query: `query SupportModerationContext {
          viewer {
            supportMessages(offset: 0, limit: 10) { id text createdAt isViewer }
            workActionHistories(offset: 0, limit: 20) {
              actionType createdAt summary detail title ratingLabel workUrl isModeratorAction
            }
          }
        }`,
      }),
    })
    if (!response.ok) return null
    const json = (await response.json()) as {
      data?: {
        viewer?: {
          supportMessages?: {
            text: string
            createdAt: number
            isViewer: boolean
          }[]
          workActionHistories?: {
            createdAt: number
            summary: string
            detail: string | null
            title: string | null
            ratingLabel: string | null
            workUrl: string | null
            isModeratorAction: boolean
          }[]
        } | null
      }
    }
    const viewer = json.data?.viewer
    if (!viewer) return null
    const format = (epoch: number) =>
      new Date(epoch * 1000).toLocaleString("ja-JP", { timeZone: "Asia/Tokyo" })
    const lines: string[] = []
    const letters = (viewer.supportMessages ?? []).filter(
      (message) =>
        !message.isViewer && !message.text.startsWith("この度はご登録いただき"),
    )
    if (letters.length > 0) {
      lines.push("運営からのメッセージ（新しい順・最大5件）:")
      for (const letter of letters.slice(0, 5)) {
        lines.push(
          `- ${format(letter.createdAt)}「${letter.text.slice(0, 400)}」`,
        )
      }
    }
    // 操作内容の「ageLimit: 0 -> 3」を、AI にわかる言葉にする
    const RATING_LABELS: Record<string, string> = {
      "0": "全年齢",
      "1": "R-15",
      "2": "R-18",
      "3": "R-18G",
    }
    const readable = (text: string) =>
      text.replace(
        /ageLimit:\s*(\d)\s*->\s*(\d)/g,
        (_, from: string, to: string) =>
          `年齢区分 ${RATING_LABELS[from] ?? from} → ${RATING_LABELS[to] ?? to}`,
      )
    const actions = (viewer.workActionHistories ?? []).filter(
      (action) => action.isModeratorAction,
    )
    if (actions.length > 0) {
      lines.push("作品への運営（モデレーター）の対応（新しい順・最大10件）:")
      for (const action of actions.slice(0, 10)) {
        lines.push(
          `- ${format(action.createdAt)} 作品「${action.title ?? "（タイトルなし）"}」${action.workUrl ? ` https://www.aipictors.com${action.workUrl}` : ""}: ${action.summary}${action.detail ? `（${readable(action.detail).slice(0, 200)}）` : ""}${action.ratingLabel ? ` 今の年齢区分: ${action.ratingLabel}` : ""}`,
        )
      }
    }
    return lines.length > 0 ? lines.join("\n").slice(0, 6000) : null
  } catch {
    return null
  }
}

// ログインしていない人（ゲスト）が使える op。生成画像の報告はログインが必要
const GUEST_OPS = new Set([
  "thread",
  "messages",
  "escalate",
  "feedback",
  "resolve",
  "unread",
])

const GUEST_ID_PATTERN = /^[a-f0-9]{32}$/
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** 回線の目印（生の IP は API に送らない。SHA-256 の先頭 16 桁） */
async function hashClientIp(request: Request): Promise<string | undefined> {
  const ip = request.headers.get("cf-connecting-ip")
  if (!ip) return undefined
  const data = new TextEncoder().encode(`aipictors-support-guest:${ip}`)
  const digest = await crypto.subtle.digest("SHA-256", data)
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 16)
}

export async function loader(_props: LoaderFunctionArgs): Promise<Response> {
  return toJson({ error: "Method not allowed", data: null }, 405)
}

async function handleGuest(props: {
  request: Request
  context: ActionFunctionArgs["context"]
  op: string
}): Promise<Response> {
  const input = (await props.request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >
  const guestId = typeof input.guestId === "string" ? input.guestId : ""
  if (!GUEST_ID_PATTERN.test(guestId)) {
    return toJson({ error: "Unauthorized", data: null }, 401)
  }
  const rawEmail =
    typeof input.contactEmail === "string" ? input.contactEmail.trim() : ""
  if (rawEmail && (rawEmail.length > 254 || !EMAIL_PATTERN.test(rawEmail))) {
    return toJson(
      { error: "メールアドレスの形式を確かめてください", data: null },
      400,
    )
  }
  // ゲストの ID・メールアドレス以外は、ログイン中の人と同じく送られてきた値を使わない（プランは無し）
  const body: Record<string, unknown> = {
    ticketId: typeof input.ticketId === "string" ? input.ticketId : undefined,
    body: typeof input.body === "string" ? input.body : undefined,
    escalate: input.escalate === true,
    newTicket: input.newTicket === true,
    messageId:
      typeof input.messageId === "string" ? input.messageId : undefined,
    helpful: input.helpful === true,
    userId: `guest:${guestId}`,
    passType: null,
    contactEmail: rawEmail || undefined,
    guestIpHash: await hashClientIp(props.request),
  }
  const response = await fetch(
    `${getApiBaseUrl(props.context)}/internal/support/${props.op}`,
    {
      method: "POST",
      headers: getInternalHeaders(props.context),
      body: JSON.stringify(body),
    },
  )
  const text = await response.text()
  return new Response(text, {
    status: response.status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })
}

export async function action({
  request,
  context,
  params,
}: ActionFunctionArgs): Promise<Response> {
  const op = params.op ?? ""
  if (!OPS.has(op)) {
    return toJson({ error: "Not found", data: null }, 404)
  }

  const authorization = request.headers.get("authorization")
  // ログインの情報がまったく無いときだけゲストとして扱う（ログイン中の人の情報が壊れているときは今までどおり 401）
  if (!authorization?.startsWith("Bearer ")) {
    if (!GUEST_OPS.has(op)) {
      return toJson({ error: "Unauthorized", data: null }, 401)
    }
    return handleGuest({ request, context, op })
  }

  const graphqlEndpoint = getServerEnvValue(
    context,
    "VITE_GRAPHQL_ENDPOINT_REMIX",
  )
  if (!graphqlEndpoint) {
    return toJson(
      { error: "GraphQL endpoint is not configured", data: null },
      500,
    )
  }

  const viewer = await verifyViewerFromGraphQL({
    graphqlEndpoint,
    authorization,
    wpUserId: request.headers.get("wp-user-id"),
  })
  if (!viewer) {
    return toJson({ error: "Unauthorized", data: null }, 401)
  }

  const input = (await request.json().catch(() => ({}))) as Record<
    string,
    unknown
  >

  // 本人の ID・プラン・メールアドレスはサーバーで決める（送られてきた値は使わない）
  const body: Record<string, unknown> = {
    ticketId: typeof input.ticketId === "string" ? input.ticketId : undefined,
    body: typeof input.body === "string" ? input.body : undefined,
    escalate: input.escalate === true,
    newTicket: input.newTicket === true,
    messageId:
      typeof input.messageId === "string" ? input.messageId : undefined,
    helpful: input.helpful === true,
    userName:
      typeof input.userName === "string"
        ? input.userName.slice(0, 80)
        : undefined,
    // 生成画像の報告（report-generation）
    reason:
      typeof input.reason === "string" ? input.reason.slice(0, 32) : undefined,
    nanoid:
      typeof input.nanoid === "string" ? input.nanoid.slice(0, 64) : undefined,
    imageUrl:
      typeof input.imageUrl === "string"
        ? input.imageUrl.slice(0, 500)
        : undefined,
    detail:
      typeof input.detail === "string"
        ? input.detail.slice(0, 1000)
        : undefined,
    userId: viewer.userId,
    passType: viewer.currentPassType,
    contactEmail: viewer.userEmail ?? undefined,
  }

  if (op === "messages") {
    const extraContext = await loadModerationContext({
      graphqlEndpoint,
      authorization,
      wpUserId: request.headers.get("wp-user-id"),
    })
    if (extraContext) body.extraContext = extraContext
  }

  const response = await fetch(
    `${getApiBaseUrl(context)}/internal/support/${op}`,
    {
      method: "POST",
      headers: getInternalHeaders(context),
      body: JSON.stringify(body),
    },
  )
  const text = await response.text()
  return new Response(text, {
    status: response.status,
    headers: {
      "content-type": "application/json",
      "cache-control": "no-store",
    },
  })
}
