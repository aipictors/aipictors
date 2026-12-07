/** 最初の HTML の描画にだけ小説・コラムの本文の HTML を渡すキー（app/lib/ssr-only-data.tsx） */
export const WORK_MARKDOWN_SSR_KEY = "work-markdown"

/** 本文の HTML を包む要素の class（components/work-markdown-view.tsx の tiptap の editorProps と同じ） */
export const WORK_MARKDOWN_PROSE_CLASS_NAME =
  "prose dark:prose-invert max-w-full min-h-[150px] w-full border-none bg-transparent px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-hidden disabled:cursor-not-allowed disabled:opacity-50 overflow-auto"

/**
 * サーバーが描いた本文の HTML を包む要素の HTML。tiptap が読み込まれると入れる CSS（.ProseMirror の折り返しの指定）は
 * 読み込まれる前にはないので、同じ指定を style に書く（無いと折り返しが変わり、入れ替えたときに高さがずれる）
 */
export const toWorkMarkdownServerHtml = (html: string) =>
  `<div class="tiptap ProseMirror ${WORK_MARKDOWN_PROSE_CLASS_NAME}" style="position:relative;word-wrap:break-word;white-space:pre-wrap;white-space:break-spaces;font-variant-ligatures:none;font-feature-settings:'liga' 0">${html}</div>`
