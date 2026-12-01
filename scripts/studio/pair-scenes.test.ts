// PAIR_OUT=<out.json> bun test scripts/studio/pair-scenes.test.ts : 全ペア × 入れ替え × 体型 のシーンを書き出す（計測用）
import { test } from "bun:test"
import { writeFileSync } from "node:fs"
import {
  applyPairPreset,
  studioPairPresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  addLayer,
  createEmptyScene,
  createPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { pairBodyGroups, pairContactSpecs, pairTolerance } from "~/routes/($lang).generation_.studio/utils/studio-pair-contacts"
import { studioDollHeights } from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"

const combos: Record<string, ["girl" | "boy", "girl" | "boy"]> = {
  fm: ["girl", "boy"],
  ff: ["girl", "girl"],
  mm: ["boy", "boy"],
}
const make = (n: number, g: "girl" | "boy") =>
  createPersonLayer({
    name: `人物 ${n}`,
    characterId: g === "boy" ? "doll-male" : "doll",
    gender: g,
    height: g === "boy" ? studioDollHeights["doll-male"] : studioDollHeights.doll,
  })
test("write scenes", () => {
const out: { key: string; scene: unknown }[] = []
for (const preset of studioPairPresets) {
  for (const [combo, [ga, gb]] of Object.entries(combos)) {
    for (const swap of [false, true]) {
      let scene = createEmptyScene()
      const a = make(1, ga)
      const b = make(2, gb)
      scene = addLayer(addLayer(scene, a), b)
      const r = applyPairPreset(scene, preset.id, {}, { swap, firstId: a.id })
      out.push({ key: `${preset.id}|${combo}|${swap ? "swap" : "norm"}`, scene: r.scene })
    }
  }
}
if (process.env.PAIR_OUT) {
  writeFileSync(process.env.PAIR_OUT, JSON.stringify(out))
  writeFileSync(process.env.PAIR_OUT.replace(/\.json$/, "-contacts.json"), JSON.stringify({ groups: pairBodyGroups, specs: pairContactSpecs, tolerance: pairTolerance }))
}
})
