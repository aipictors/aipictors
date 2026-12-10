/**
 * 確認用: sample.json（ランダム 100 個）のポーズを 5 体ずつ人形に当てたシーン（20 個）を作る。
 * ブラウザでスタジオの localStorage（generation-studio-scene-v1）に入れて開き、撮ってシートにする（sheet.py）
 *
 *   SHEET_SAMPLE=<sample.json> SHEET_OUT=<out.json> bun test scripts/studio-pose-library/make-sheet-scenes.ts
 * （lingui のマクロを読むため bun test の preload で動かす。名前が .test.ts ではないので普段のテストには入らない）
 */
import { test } from "bun:test"
import { readFileSync, writeFileSync } from "node:fs"
import { type Pose, poseJoints } from "~/routes/($lang).generation._index/utils/scene-3d"
import { applyStudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import {
  createEmptyScene,
  createPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Item = {
  id: string
  category: string
  term: string
  mods: string[]
  lift: number
  flags: number
  pose: number[][]
}

const samplePath = process.env.SHEET_SAMPLE ?? ""
const outPath = process.env.SHEET_OUT ?? ""
test("sheet scenes", () => {
const items = JSON.parse(readFileSync(samplePath, "utf8")) as Item[]

const toPose = (rows: number[][]): Pose => {
  const pose = {} as Pose
  poseJoints.forEach((joint, index) => {
    const [pitch, roll, yaw] = rows[index]
    pose[joint] = { pitch, roll, yaw }
  })
  return pose
}

const scenes = []
for (let start = 0; start < items.length; start += 5) {
  const group = items.slice(start, start + 5)
  const scene = createEmptyScene()
  scene.layers = group.map((item, index) => {
    const person = createPersonLayer({
      name: `${start + index + 1}`,
      position: { x: (index - 2) * 1.05, y: 0, z: 0 },
    })
    return applyStudioLibraryPose(person, {
      pose: toPose(item.pose),
      liftY: item.lift,
      isFist: (item.flags & 8) !== 0,
    })
  })
  scene.selectedId = null
  scene.isBubbleHidden = true
  scene.grid = { ...scene.grid, isVisible: false }
  scene.camera = {
    ...scene.camera,
    azimuth: 20,
    elevation: 8,
    distance: 6.4,
    target: { x: 0, y: 0.75, z: 0 },
  }
  scenes.push({ ids: group.map((item) => item.id), labels: group.map((item) => `${item.category}: ${item.term}${item.mods.length ? `・${item.mods.slice(0, 2).join("・")}` : ""}`), scene })
}
writeFileSync(outPath, JSON.stringify(scenes))
console.log(`scenes ${scenes.length}`)
})
