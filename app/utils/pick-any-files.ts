/** 拡張子から形式を決める（投稿で受け付けるものだけ） */
const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  gif: "image/gif",
  webp: "image/webp",
  bmp: "image/bmp",
  mp4: "video/mp4",
}

const SUPPORTED_MIME_TYPES = new Set(Object.values(MIME_BY_EXTENSION))

/**
 * 投稿に使えるファイルだけを返す。
 * ドライブやファイル管理アプリは形式を空や application/octet-stream で渡すことがあるので、拡張子から補う
 */
export const toSupportedFiles = (files: File[]): File[] =>
  files.flatMap((file) => {
    if (SUPPORTED_MIME_TYPES.has(file.type)) return [file]
    if (file.type !== "" && file.type !== "application/octet-stream") return []
    const extension = file.name.split(".").pop()?.toLowerCase() ?? ""
    const type = MIME_BY_EXTENSION[extension]
    if (type === undefined) return []
    return [
      new File([file], file.name, { type, lastModified: file.lastModified }),
    ]
  })

/**
 * 端末のファイル選択の画面を開く（ドライブ・ダウンロード・ファイル管理アプリなどから選べる）。
 * accept に画像や動画だけを書くと、Android の Chrome は写真選択の画面しか出さないので、accept は付けない
 */
export const pickAnyFiles = (onPick: (files: File[]) => void) => {
  const input = document.createElement("input")
  input.type = "file"
  input.multiple = true
  input.onchange = () => {
    const files = Array.from(input.files ?? [])
    if (files.length > 0) onPick(files)
  }
  input.click()
}
