import { Link } from "@remix-run/react"
import { splitTextByUrls } from "~/utils/split-text-by-urls"

/** Aipictors のページなら、サイト内のパス（/posts/1 など）を返す。それ以外は null */
export const aipictorsPath = (url: string): string | null => {
  try {
    const u = new URL(url)
    if (u.protocol !== "https:" && u.protocol !== "http:") return null
    if (u.hostname !== "aipictors.com" && u.hostname !== "www.aipictors.com")
      return null
    return `${u.pathname}${u.search}${u.hash}`
  } catch {
    return null
  }
}

const linkClass =
  "break-all text-blue-600 underline underline-offset-2 hover:opacity-80 dark:text-blue-400"

/**
 * 文の中の URL を押せるリンクにして出す。改行は親の whitespace-pre-wrap に任せる
 * onlyAipictors: Aipictors のページだけリンクにする（コメント欄など。外のサイトは文字のまま）。
 * Aipictors のページはサイト内で移動し、外のサイトは別のタブで開く
 */
export function LinkifiedText(props: {
  text: string
  onlyAipictors?: boolean
}) {
  return (
    <>
      {splitTextByUrls(props.text).map((part, index) => {
        const path = part.type === "url" ? aipictorsPath(part.value) : null
        if (path)
          return (
            // biome-ignore lint/suspicious/noArrayIndexKey: 文の中の位置
            <Link key={index} to={path} className={linkClass}>
              {part.value}
            </Link>
          )
        if (part.type === "url" && !props.onlyAipictors)
          return (
            <a
              // 同じ文の中の位置で区別する（並び替えはしない）
              // biome-ignore lint/suspicious/noArrayIndexKey: 文の中の位置
              key={index}
              href={part.value}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className={linkClass}
            >
              {part.value}
            </a>
          )
        // biome-ignore lint/suspicious/noArrayIndexKey: 文の中の位置
        return <span key={index}>{part.value}</span>
      })}
    </>
  )
}
