import type { ActionFunctionArgs } from "@remix-run/cloudflare"
import { zipSync } from "fflate"
import {
  fetchImageBytes,
  ImageFetchError,
} from "~/lib/server/safe-image-fetch.server"
import { requireViewer } from "~/lib/server/viewer-api-route.server"

const MAX_URLS = 20
const MAX_TOTAL_BYTES = 60 * 1024 * 1024

function pad2(n: number) {
  return String(n).padStart(2, "0")
}

function formatTimestamp(date: Date) {
  return (
    date.getFullYear() +
    pad2(date.getMonth() + 1) +
    pad2(date.getDate()) +
    pad2(date.getHours()) +
    pad2(date.getMinutes()) +
    pad2(date.getSeconds())
  )
}

function getExtFromContentType(contentType: string): "png" | "jpg" | "webp" {
  const lower = contentType.toLowerCase()
  if (lower.includes("image/webp")) return "webp"
  if (lower.includes("image/jpeg") || lower.includes("image/jpg")) return "jpg"
  return "png"
}

type Payload = {
  urls: string[]
  name?: string
}

export async function action({ request, context }: ActionFunctionArgs) {
  // 画面からは呼んでいない（ZIP はブラウザ内で作る）。ログインした人だけ使える
  const viewer = await requireViewer(request, context)
  if (viewer instanceof Response) {
    return viewer
  }

  const form = await request.formData()
  const raw = form.get("payload")

  if (typeof raw !== "string" || raw.length === 0) {
    return new Response("Missing payload", { status: 400 })
  }

  let payload: Payload
  try {
    payload = JSON.parse(raw) as Payload
  } catch {
    return new Response("Invalid payload", { status: 400 })
  }

  if (!Array.isArray(payload.urls) || payload.urls.length === 0) {
    return new Response("No urls", { status: 400 })
  }

  // Basic limits to avoid abuse.
  if (payload.urls.length > MAX_URLS) {
    return new Response("Too many urls", { status: 400 })
  }

  const entries: Record<string, Uint8Array> = {}
  let totalBytes = 0

  for (let index = 0; index < payload.urls.length; index++) {
    const rawUrl = payload.urls[index]
    let url: URL

    try {
      url = new URL(rawUrl)
    } catch {
      return new Response("Invalid url", { status: 400 })
    }

    let fetched: Awaited<ReturnType<typeof fetchImageBytes>>
    try {
      fetched = await fetchImageBytes(url, MAX_TOTAL_BYTES - totalBytes)
    } catch (error) {
      if (error instanceof ImageFetchError) {
        return new Response(error.message, { status: error.status })
      }
      return new Response("Failed to fetch upstream", { status: 502 })
    }
    totalBytes += fetched.bytes.byteLength
    const contentType = fetched.contentType

    const ext = getExtFromContentType(contentType)
    const base =
      url.pathname.split("/").filter(Boolean).at(-1) ?? `image-${index + 1}`
    const safeBase = base.replace(/[\\/]/g, "_")
    const fileName = safeBase.includes(".") ? safeBase : `${safeBase}.${ext}`

    // Ensure unique names.
    const unique = entries[fileName] ? `${index + 1}_${fileName}` : fileName

    entries[unique] = fetched.bytes
  }

  const zipData = zipSync(entries, { level: 0 })
  // fflate's typings may use ArrayBufferLike; copy into a standard Uint8Array (ArrayBuffer-backed)
  const safeZipData = new Uint8Array(zipData)

  const now = new Date()
  const baseName = (payload.name ?? "images").replace(/[\\/]/g, "_")
  const zipName = `${baseName}_${formatTimestamp(now)}.zip`

  return new Response(safeZipData, {
    status: 200,
    headers: {
      "Content-Type": "application/zip",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(zipName)}`,
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  })
}

export default function Route() {
  return null
}
