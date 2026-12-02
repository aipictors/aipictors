/**
 * 下書きの書き込みを、少し待ってから最新の 1 件だけ書く。
 *
 * 画像を何枚もまとめて選ぶと 1 枚足すたびに一覧が変わり、そのたびに全部の画像（元の解像度の data URL）を
 * IndexedDB に書いていた。書き込みを待たずに重ねていたので、20 枚なら 210 枚分の書き込みが同時に走り、
 * iPhone の Safari ではメモリが足りずにページが勝手に読み込み直されて、選んだ画像が途中までしか入らなかった。
 * - schedule は delayMs 待ち、その間に来た新しい内容で置き換える
 * - 書いている最中に来た内容は、書き終わってから最新の 1 件だけ書く（同時に 2 件書かない）
 * - payload が null のときは消す（保存と削除の順番が入れ替わらないよう同じ列で扱う）
 */
export function createLatestDraftWriter<T>(
  write: (payload: T | null) => Promise<void>,
  delayMs: number,
) {
  let pending: { payload: T | null } | null = null
  let timer: ReturnType<typeof setTimeout> | null = null
  let running: Promise<void> | null = null

  const run = async () => {
    timer = null
    if (running) {
      // 書き終わったときにもう一度呼ばれる
      return
    }
    while (pending) {
      const { payload } = pending
      pending = null
      running = write(payload).catch(() => {})
      await running
      running = null
    }
  }

  return {
    schedule(payload: T | null) {
      pending = { payload }
      if (timer) clearTimeout(timer)
      timer = setTimeout(() => void run(), delayMs)
    },
    /** まだ書いていない内容を捨てる（投稿を始めたあとに古い下書きを書き戻さないように） */
    cancel() {
      if (timer) clearTimeout(timer)
      timer = null
      pending = null
    },
    /** 待たずに書く（ページを離れるときなど） */
    flush() {
      if (timer) clearTimeout(timer)
      return run()
    },
  }
}
