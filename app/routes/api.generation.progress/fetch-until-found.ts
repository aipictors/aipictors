import type { SdProgress } from "./progress-data"

/**
 * 全台に聞き、どれかが「生成中」「順番待ち」と答えたらほかの答えを待たずに返す
 * （タスクは 1 台にしか無い。以前は全台の答え（遅いサーバーは 4 秒）を待ってから返していて、平均 約 1 秒・p95 約 1.9 秒）
 */
export const fetchUntilFound = (
  endpoints: string[],
  fetchOne: (endpoint: string) => Promise<SdProgress | null>,
): Promise<Array<SdProgress | null>> =>
  new Promise((resolve) => {
    const results: Array<SdProgress | null> = endpoints.map(() => null)
    let pending = endpoints.length
    if (pending === 0) {
      resolve(results)
      return
    }
    endpoints.forEach((endpoint, index) => {
      void fetchOne(endpoint)
        .catch(() => null)
        .then((result) => {
          results[index] = result
          pending--
          if (result?.active || result?.queued || pending === 0) {
            resolve(results)
          }
        })
    })
  })
