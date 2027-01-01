import { Container } from "@cloudflare/containers"

/**
 * 作品画像の年齢区分を判定するコンテナ（Dockerfile / app.py）。
 * 公開の URL は持たず、API の Worker から service binding で呼ばれる。
 * 使っていない間は止まり、次の依頼で起動する（モデルの読み込みで十数秒かかる）
 */
export class ImageTagger extends Container {
  defaultPort = 8510
  sleepAfter = "20s"
  envVars = { THREADS: "1" }

  // app.py は PID 1 の Python で SIGTERM を処理しないので、既定の stop() では止まらず 4GB のまま動き続ける
  async onActivityExpired() {
    if (this.ctx.container.running) await this.destroy()
  }

  async fetch(request) {
    await this.startAndWaitForPorts(8510, { portReadyTimeoutMS: 120_000 })
    // 中身をここで読み切ってから返す。呼び出し側が読まずに終えると、ライブラリの処理中の数が減らず、
    // sleepAfter が効かないまま 4GB で何時間も動き続ける（1/1 は 16 時から 8 時間以上）
    const res = await this.containerFetch(
      new Request(request, { signal: AbortSignal.timeout(180_000) }),
      8510,
    )
    const body = await res.arrayBuffer()
    return new Response(body, { status: res.status, headers: res.headers })
  }
}

export default {
  fetch(request, env) {
    const id = env.IMAGE_TAGGER.idFromName("main")
    return env.IMAGE_TAGGER.get(id).fetch(request)
  },
}
