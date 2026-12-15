/**
 * 通信が途中で切れたとき（Failed to fetch）に取り直すまでの待ち時間
 */
const RETRY_DELAYS_MS = [500, 1500, 3000]

/**
 * 同じ本文を同時に取りに行くときは 1 回の通信にまとめる（編集画面はエディタと入力欄の両方が読む）。
 * 片方だけ失敗して、エディタは空なのに入力欄には本文がある（またはその逆の）状態を作らないため
 */
const inFlight = new Map<string, Promise<string>>()

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const fetchOnce = async (url: string, delays: readonly number[]) => {
  for (let attempt = 0; ; attempt++) {
    let response: Response
    try {
      response = await fetch(url, { cache: "no-cache" })
    } catch (error) {
      // 接続が切れた（ERR_HTTP2_PROTOCOL_ERROR・ERR_CONNECTION_CLOSED など）。少し待って取り直す
      if (attempt >= delays.length) throw error
      await wait(delays[attempt])
      continue
    }
    if (response.ok) return response.text()
    // 404・500 などのエラーのページを本文として返すと、編集画面でそのまま上書き保存されてしまう
    if (response.status < 500 || attempt >= delays.length) {
      throw new Error(`Failed to fetch markdown: ${response.status}`)
    }
    await wait(delays[attempt])
  }
}

/**
 * 作品の本文（Markdown ファイル）を取得する
 * 本文ファイルは編集のたびに同じ URL へ上書きされ、Cache-Control が付いていない。
 * そのままだとブラウザが Last-Modified から推測した期間だけ古い本文を使い回し、
 * 更新した直後の下書き・編集画面に更新前の本文が出る（そのまま更新すると古い本文で上書きされる）。
 * 毎回 ETag で確かめる（変わっていなければ 304 で済む）。
 * 通信が切れたときは数回取り直し、それでも取れなければ例外にする（空の本文やエラーのページを返さない）
 */
export const fetchMarkdownText = (
  url: string,
  options: { retryDelaysMs?: readonly number[] } = {},
): Promise<string> => {
  const running = inFlight.get(url)
  if (running) return running
  const promise = fetchOnce(url, options.retryDelaysMs ?? RETRY_DELAYS_MS)
  inFlight.set(url, promise)
  const clear = () => {
    if (inFlight.get(url) === promise) inFlight.delete(url)
  }
  promise.then(clear, clear)
  return promise
}
