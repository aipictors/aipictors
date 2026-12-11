/**
 * サーバーからの fetch に時間切れを付ける（相手が応答しないと Worker がずっと待つため）。
 * init に signal があればそちらを優先する
 */
export const fetchWithTimeout = (
  input: string | URL | Request,
  init: RequestInit = {},
  timeoutMs = 25_000,
): Promise<Response> =>
  fetch(input, {
    ...init,
    signal: init.signal ?? AbortSignal.timeout(timeoutMs),
  })
