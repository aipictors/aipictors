/** 選んだファイルを読み込み切るまで待つ時間（クラウドにしかない動画は端末に落とすのに時間がかかる） */
const MATERIALIZE_TIMEOUT_MS = 90_000

/**
 * 選んだファイルを、いったん全部読み込んでから手元のファイルとして作り直す。
 *
 * Android の写真選択（サムネイルが並ぶ画面）から選んだ動画は、端末が形式を変えながら渡したり
 * （HEVC → H.264 の自動変換）、クラウドにしかない動画をあとから読み込んだりするため、
 * ファイルの大きさと実際に読めるデータが食い違い、送信が途中で止まることがあった。
 * 先に読み切って中身を固定すれば、送る量と大きさがそろい、読めないファイルも選んだ時点で分かる
 */
export const materializePickedFile = async (file: File): Promise<File> => {
  const buffer = await Promise.race([
    file.arrayBuffer(),
    new Promise<never>((_, reject) =>
      setTimeout(
        () => reject(new Error("materialize-timeout")),
        MATERIALIZE_TIMEOUT_MS,
      ),
    ),
  ])
  if (buffer.byteLength === 0) {
    throw new Error("materialize-empty")
  }
  return new File([buffer], file.name || "video.mp4", {
    type: file.type || "video/mp4",
    lastModified: file.lastModified,
  })
}
