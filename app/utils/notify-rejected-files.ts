import { msg } from "@lingui/core/macro"
import type { FileRejection } from "react-dropzone-esm"
import { toast } from "sonner"
import { formatFileSize } from "~/utils/file-size"
import type { I18n } from "@lingui/core"

/**
 * 選択・ドロップで受け付けなかったファイルの理由を伝える
 * ドロップゾーンの maxSize や accept で弾いたファイルは onDrop に来ないので、何も起きないように見えていた
 */
export const notifyRejectedFiles = (
  fileRejections: FileRejection[],
  i18n: I18n,
  maxSizeBytes: number,
): void => {
  for (const rejection of fileRejections) {
    const name = rejection.file.name
    const codes = rejection.errors.map((error) => error.code)
    if (codes.includes("file-too-large")) {
      const size = formatFileSize(rejection.file.size)
      const max = formatFileSize(maxSizeBytes)
      toast.error(
        i18n._(
          msg`「${name}」は${size}あり、${max}を超えているため追加できません。ビットレートや解像度を下げて${max}以下にしてください`,
        ),
      )
      continue
    }
    if (codes.includes("file-invalid-type")) {
      toast.error(
        i18n._(msg`「${name}」はこの形式に対応していないため追加できません`),
      )
      continue
    }
    if (codes.includes("too-many-files")) {
      toast.error(i18n._(msg`一度に選べる数を超えています`))
      return
    }
    toast.error(i18n._(msg`「${name}」を追加できませんでした`))
  }
}
