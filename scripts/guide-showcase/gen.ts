/**
 * 解説記事の作例の候補 PNG を、本番の生成ポッドの A1111 互換 API で作る
 *   bun scripts/guide-showcase/gen.ts --pod <podId> --out <dir> [--only <id接頭辞>]
 *
 * - ポッドの /sdapi/v1/progress が job_count 0 のときだけ 1 枚ずつ投げる（利用者の生成を待たせない）
 * - モデルの切り替えが少なくなるようにモデルごとにまとめて投げる。切り替え直後の 429（ModelPreparing）は待って投げ直す
 * - 出力は <dir>/<id>_s<seed>.png。できているものは飛ばす
 */
import { existsSync, mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import plan from "./plan.json"
import type { PlanJob } from "./make-plan"

const arg = (name: string) => {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}
const pod = arg("--pod")
const out = arg("--out")
const only = arg("--only")
if (!pod || !out) {
  console.log("usage: bun scripts/guide-showcase/gen.ts --pod <id> --out <dir>")
  process.exit(1)
}
mkdirSync(out, { recursive: true })

const base = `https://${pod}-8000.proxy.runpod.net/sdapi/v1`
const headers = { "Content-Type": "application/json", "User-Agent": "aip-ops/1" }
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const waitIdle = async () => {
  for (let i = 0; i < 1800; i++) {
    try {
      const res = await fetch(`${base}/progress`, { headers })
      const body = (await res.json()) as { state: { job_count: number } }
      if (body.state.job_count === 0) return
    } catch {}
    await sleep(700)
  }
}

const jobs = (plan as PlanJob[])
  .filter((item) => !only || item.id.startsWith(only))
  .sort((a, b) => a.modelFile.localeCompare(b.modelFile))

for (const item of jobs) {
  for (const seed of item.seeds) {
    const path = join(out, `${item.id}_s${seed}.png`)
    if (existsSync(path)) continue
    const payload = {
      prompt: item.prompt,
      negative_prompt: item.negativePrompt,
      width: item.width,
      height: item.height,
      steps: item.steps,
      cfg_scale: item.cfg,
      sampler_name: item.sampler,
      scheduler: item.scheduler,
      seed,
      batch_size: 1,
      override_settings: { sd_model_checkpoint: item.modelFile },
    }
    for (let attempt = 0; attempt < 30; attempt++) {
      await waitIdle()
      const started = Date.now()
      const res = await fetch(`${base}/txt2img`, {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      })
      if (res.status === 429) {
        await sleep(20000)
        continue
      }
      if (!res.ok) {
        console.log(item.id, seed, "HTTP", res.status, (await res.text()).slice(0, 300))
        break
      }
      const body = (await res.json()) as { images: string[] }
      writeFileSync(path, Buffer.from(body.images[0], "base64"))
      console.log(item.id, seed, `${Math.round((Date.now() - started) / 1000)}s`)
      break
    }
  }
}
console.log("done")
