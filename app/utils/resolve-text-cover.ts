import { getBase64FromImageUrl } from "~/utils/get-base64-from-image-url"

/**
 * 本文（Markdown / HTML）の最初の画像の URL（https のみ）
 */
export const findFirstBodyImageUrl = (md: string): string | null => {
  const candidates: { index: number; url: string }[] = []
  const markdown = /!\[[^\]]*\]\(\s*<?(https:\/\/[^\s)>]+)/.exec(md)
  if (markdown) {
    candidates.push({ index: markdown.index, url: markdown[1] })
  }
  const html = /<img\b[^>]*?\ssrc\s*=\s*["'](https:\/\/[^"']+)["']/i.exec(md)
  if (html) {
    candidates.push({ index: html.index, url: html[1] })
  }
  if (candidates.length === 0) {
    return null
  }
  candidates.sort((a, b) => a.index - b.index)
  return candidates[0].url
}

/**
 * タイトルを枠の幅で折り返す（日本語は 1 文字ずつ、英語は単語単位を優先）
 */
export const wrapCoverTitle = (
  title: string,
  measure: (text: string) => number,
  maxWidth: number,
  maxLines: number,
): string[] => {
  const lines: string[] = []
  let current = ""
  for (const char of Array.from(title.trim().replace(/\s+/g, " "))) {
    const next = current + char
    if (current !== "" && measure(next) > maxWidth) {
      lines.push(current.trimEnd())
      current = char === " " ? "" : char
    } else {
      current = next
    }
  }
  if (current.trim() !== "") {
    lines.push(current.trim())
  }
  if (lines.length > maxLines) {
    const cut = lines.slice(0, maxLines)
    cut[maxLines - 1] = `${cut[maxLines - 1].slice(0, -1)}…`
    return cut
  }
  return lines
}

/**
 * タイトル入りの簡単な表紙を作る（本文に画像がないときの代わり）
 */
export const createTitleCover = (title: string): string => {
  const size = 1200
  const canvas = document.createElement("canvas")
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext("2d")
  if (ctx === null) {
    throw new Error("canvas is not available")
  }
  const gradient = ctx.createLinearGradient(0, 0, size, size)
  gradient.addColorStop(0, "#1e293b")
  gradient.addColorStop(1, "#4338ca")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, size, size)
  ctx.fillStyle = "#ffffff"
  ctx.textAlign = "center"
  ctx.textBaseline = "middle"
  const fontSize = 96
  ctx.font = `bold ${fontSize}px sans-serif`
  const lines = wrapCoverTitle(
    title,
    (text) => ctx.measureText(text).width,
    size - 200,
    6,
  )
  const lineHeight = fontSize * 1.4
  const top = size / 2 - ((lines.length - 1) * lineHeight) / 2
  lines.forEach((line, index) => {
    ctx.fillText(line, size / 2, top + index * lineHeight)
  })
  const result = canvas.toDataURL("image/png")
  canvas.width = 0
  canvas.height = 0
  return result
}

export type TextCoverSource = "cover" | "body" | "title"

/**
 * 小説・コラムの表紙にする画像を決める。
 * 1) 入れた表紙 2) 本文の最初の画像 3) タイトル入りの画像（本文の画像を取得できないときも）
 */
export const resolveTextCover = async (props: {
  cover: string | null | undefined
  md: string
  title: string
}): Promise<{ base64: string; source: TextCoverSource }> => {
  if (props.cover) {
    return { base64: props.cover, source: "cover" }
  }
  const bodyImageUrl = findFirstBodyImageUrl(props.md)
  if (bodyImageUrl !== null) {
    try {
      const base64 = await getBase64FromImageUrl(bodyImageUrl, "image/webp")
      return { base64, source: "body" }
    } catch {
      // 取得できなければタイトル入りの画像にする
    }
  }
  return { base64: createTitleCover(props.title), source: "title" }
}
