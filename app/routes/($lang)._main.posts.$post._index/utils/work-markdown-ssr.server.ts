import MarkdownIt from "markdown-it"
import { isPageBreakText } from "~/components/book-reader/prepare-book-html"
import { keepMarkdownIndent } from "~/utils/keep-markdown-indent"
import { repairMarkdownHardBreaks } from "~/utils/repair-markdown-hard-breaks"

/** 本文ファイルの置き場所（ほかの URL は取りに行かない） */
const MARKDOWN_ORIGIN = "https://text-files.aipictors.com/"

/** これより大きい本文は最初の HTML に入れない（ページが重くなりすぎないように） */
const MAX_MARKDOWN_BYTES = 400_000

const FETCH_TIMEOUT_MS = 3000

/**
 * 作品ページの本文（tiptap + tiptap-markdown）と同じ見た目の HTML を markdown-it で作る。
 * tiptap-markdown と同じく breaks・linkify なし。ただし本文中の HTML は文字のまま出す（html: false。
 * tiptap は読み込むときに許した要素だけに直すが、ここでは直さずに入れることになるため）
 */
const markdown = new MarkdownIt({ html: false, breaks: false, linkify: false })
// ProseMirror は読み込むときに段落の中の改行を空白 1 つにする。tiptap の本文は white-space: break-spaces なので、
// 改行のまま入れると折り返しが変わって高さがずれる
markdown.renderer.rules.softbreak = () => " "
markdown.renderer.rules.hardbreak = () => "<br>"

export function renderWorkMarkdownHtml(md: string): string {
  const html = markdown.render(keepMarkdownIndent(repairMarkdownHardBreaks(md)))
  return (
    html
      // 要素の間の改行も空白として出てしまう（white-space: break-spaces）ので消す。コードの中の改行は残す
      .replace(/(<\/(?:p|h[1-6]|li|ul|ol|blockquote|pre)>|<hr>|<(?:ul|ol|blockquote)[^>]*>)\n/g, "$1")
      // ProseMirror は挿絵・改行で終わる段落の最後に印を足し、その分 1 行高くなるので同じものを足す
      // （印の CSS は tiptap が読み込まれてから入るので style に書く）
      .replace(
        /(<img [^>]*>)<\/p>/g,
        '$1<img class="ProseMirror-separator" alt="" style="display:inline;border:none;margin:0;width:0;height:0"><br class="ProseMirror-trailingBreak"></p>',
      )
      .replaceAll("<br></p>", '<br><br class="ProseMirror-trailingBreak"></p>')
      // 「[改ページ]」の印だけの段落は出さない（HidePageBreakMarkers と同じ）
      .replace(/<p>([^<]*)<\/p>\n?/g, (whole, text: string) =>
        isPageBreakText(text) ? "" : whole,
      )
      // 箇条書き・番号付き・コードの class は createWorkMarkdownExtensions と同じ
      .replaceAll("<ul>", '<ul class="list-disc pl-4">')
      .replace(/<ol( start="\d+")?>/g, '<ol class="list-decimal pl-4"$1>')
      .replace(
        /<pre><code( class="language-[\w-]+")?>/g,
        '<pre class="bg-gray-800 text-white text-sm p-2 rounded-md"><code$1>',
      )
  )
}

/**
 * 小説・コラムの本文を取って HTML にする（最初の HTML に入れる）。
 * これまで本文はブラウザで読んでから出していたので、表示のあとに本文の分（数百〜数千 px）だけ下が押し下げられ、
 * パソコンの作品ページの表示のずれ（CLS）でいちばん大きい原因だった。取れないときは null（今までどおりブラウザで読む）
 */
export async function fetchSsrWorkMarkdownHtml(work: {
  type?: string | null
  mdUrl?: string | null
}): Promise<string | null> {
  if (work.type !== "NOVEL" && work.type !== "COLUMN") return null
  if (!work.mdUrl?.startsWith(MARKDOWN_ORIGIN)) return null
  try {
    const response = await fetch(work.mdUrl, {
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    })
    if (!response.ok) return null
    const md = await response.text()
    if (md.length === 0 || md.length > MAX_MARKDOWN_BYTES) return null
    return renderWorkMarkdownHtml(md)
  } catch {
    return null
  }
}
