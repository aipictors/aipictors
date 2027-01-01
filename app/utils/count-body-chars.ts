/**
 * 本文の文字数（空白・改行・改ページの印・空行の印・画像を除く）。
 * 入力欄の文字数表示と、投稿時の「本文は50000文字以内」のチェックで同じ数え方を使う
 * （チェックだけ Markdown 全体の長さで数えると、表示が上限以内でも投稿できなくなる）
 */
export const countBodyChars = (text: string) => {
  return text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/&nbsp;/g, "")
    .replace(/[［[]\s*改ページ\s*[］\]]/g, "")
    .replace(/\s/g, "").length
}
