// node scripts/studio/pair-fits-to-ts.mjs <fits.json> : 最適化の結果から studio-pair-fits.ts を作る
import { readFileSync, writeFileSync } from "node:fs"
const fits = JSON.parse(readFileSync(process.argv[2], "utf8"))
const r1 = (n) => Math.round(n * 10) / 10
const r3 = (n) => Math.round(n * 200) / 200
const role = (v) => ({
  x: r3(v.x), z: r3(v.z), y: r3(v.y), yaw: r1(v.yaw),
  joints: Object.fromEntries(Object.entries(v.joints).map(([j, a]) => [j, { pitch: r1(a.pitch), roll: r1(a.roll), yaw: r1(a.yaw) }])),
})
const out = {}
for (const [id, combos] of Object.entries(fits)) {
  out[id] = {}
  for (const [c, f] of Object.entries(combos)) out[id][c] = { a: role(f.A), b: role(f.B) }
}
const body = `import type { JointRotation } from "~/routes/($lang).generation._index/utils/scene-3d"

/**
 * ペアポーズの合わせ込み（scripts/studio/pair-fits-to-ts.mjs で作る。計測は studio-pair-contacts.ts の定義）。
 * 役 A・役 B の体型（g = 女性、b = 男性）の組ごとに、位置・向き・関節を、接触・食い込み・接地が範囲に入るよう数値で決めた値。
 * 位置は女性 1.6m・男性 1.75m の身長のときの値（ほかの身長は 2 人の身長の和で拡大・縮小する）
 */
export type StudioPairFitRole = {
  x: number
  z: number
  y: number
  yaw: number
  joints: Record<string, JointRotation>
}

export type StudioPairFit = { a: StudioPairFitRole; b: StudioPairFitRole }

export const studioPairFits: Record<string, Record<string, StudioPairFit>> = ${JSON.stringify(out, null, 1).replace(/\n\s+/g, " ")}
`
writeFileSync("app/routes/($lang).generation_.studio/utils/studio-pair-fits.ts", body)
console.log("DONE", Object.keys(out).length)
