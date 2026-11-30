import { Marked, type Tokens } from "marked"
import { cn } from "~/lib/utils"

const escapeHtml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")

/**
 * 押せるリンクにしてよい URL（http・https とサイト内のパス）。javascript: などは null
 */
const toSafeHref = (href: string): string | null => {
  const value = href.trim()
  if (/^https?:\/\//i.test(value)) return value
  if (value.startsWith("/") && !value.startsWith("//")) return value
  return null
}

/**
 * 利用者が書いた Markdown 用（モデルの説明など）。
 * - HTML のタグは文字のまま出す（スクリプト・埋め込みを入れさせない）
 * - リンクは http・https とサイト内だけ。別のタブで開き、nofollow ugc を付ける
 * - 画像は読み込まずにリンクにする（外のサーバーへの通信と大きな画像で崩れるのを防ぐ）
 * - 字下げした行をコードの枠にしない（Civitai から取り込んだ説明は字下げが多く、コードとして出ていた）
 * - 改行はそのまま改行にする
 */
const userMarked = new Marked({
  gfm: true,
  breaks: true,
  tokenizer: {
    // 字下げのコード（```で囲んだコードはそのまま使える）
    code() {
      return undefined
    },
  },
  renderer: {
    html({ text }: Tokens.HTML | Tokens.Tag) {
      return escapeHtml(text)
    },
    link({ href, tokens }: Tokens.Link) {
      const label = this.parser.parseInline(tokens)
      const safe = toSafeHref(href)
      if (safe === null) return label
      return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer nofollow ugc">${label}</a>`
    },
    image({ href, text }: Tokens.Image) {
      const safe = toSafeHref(href)
      const label = escapeHtml(text || href)
      if (safe === null) return label
      return `<a href="${escapeHtml(safe)}" target="_blank" rel="noopener noreferrer nofollow ugc">${label}</a>`
    },
  },
})

export const toUserMarkdownHtml = (markdown: string): string =>
  userMarked.parse(markdown, { async: false }) as string

/**
 * 利用者が書いた Markdown を出す（見出しはページの見出しより小さく見せる）
 */
export function UserMarkdown(props: { text: string; className?: string }) {
  return (
    <div
      className={cn(
        "break-words text-sm leading-relaxed",
        "[&_a]:break-all [&_a]:text-blue-600 [&_a]:underline [&_a]:underline-offset-2 hover:[&_a]:opacity-80 dark:[&_a]:text-blue-400",
        "[&_h1]:mt-4 [&_h1]:mb-2 [&_h1]:font-bold [&_h1]:text-base [&_h2]:mt-4 [&_h2]:mb-2 [&_h2]:font-bold [&_h2]:text-base [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-semibold [&_h4]:mt-3 [&_h4]:mb-1 [&_h4]:font-semibold",
        "[&_p]:my-2 [&_ul]:my-2 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:my-2 [&_ol]:list-decimal [&_ol]:pl-5 [&_li]:my-0.5",
        "[&_blockquote]:my-2 [&_blockquote]:border-l-4 [&_blockquote]:pl-3 [&_blockquote]:text-muted-foreground",
        "[&_code]:rounded [&_code]:bg-muted [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-xs [&_pre]:my-2 [&_pre]:overflow-x-auto [&_pre]:rounded-md [&_pre]:bg-muted [&_pre]:p-3 [&_pre_code]:bg-transparent [&_pre_code]:p-0",
        "[&_table]:my-2 [&_table]:block [&_table]:overflow-x-auto [&_td]:border [&_td]:px-2 [&_td]:py-1 [&_th]:border [&_th]:px-2 [&_th]:py-1",
        "[&_hr]:my-4 [&>*:first-child]:mt-0 [&>*:last-child]:mb-0",
        props.className,
      )}
      // biome-ignore lint/security/noDangerouslySetInnerHtml: toUserMarkdownHtml で HTML のタグは文字にし、リンクは http(s) だけにしている
      dangerouslySetInnerHTML={{ __html: toUserMarkdownHtml(props.text) }}
    />
  )
}
