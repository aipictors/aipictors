/**
 * 手・足のポーズの回転を書き出す（Blender で人形の手足を撮って確かめる用。three.js と同じ式）
 *
 *   bun --preload ./scripts/test/lingui-macro.ts scripts/studio/hand-pose-dump.ts <rest.json> <poses.json> <out.json>
 * rest.json: { names, parents, rest }（GLB のボーン）、poses.json: [{ name, hands, ... }]（hands は StudioHands の一部）
 */
import { readFileSync, writeFileSync } from "node:fs"
import { Vector3 } from "three"
import {
  createHandPose,
  normalizeHands,
  type StudioHandPresetId,
  toAnkleRotation,
  toFingerRotations,
  toToeRotations,
  toWristRotation,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"

const [restPath, posesPath, outPath] = process.argv.slice(2)
const rest = JSON.parse(readFileSync(restPath, "utf8")) as {
  names: string[]
  parents: number[]
  rest: number[][]
}
const poses = JSON.parse(readFileSync(posesPath, "utf8")) as {
  name: string
  hands: unknown
  [key: string]: unknown
}[]

// studio-doll.client.ts と同じ: 指のボーンの向き = 最初の子の位置 - 自分の位置
const directions = new Map<string, Vector3>()
rest.names.forEach((name, i) => {
  if (
    !/(Thumb|Index|Middle|Ring|Little)(Metacarpal|Proximal|Intermediate|Distal)$/.test(
      name,
    )
  )
    return
  const child = rest.parents.findIndex((p) => p === i)
  if (child < 0) return
  directions.set(
    name,
    new Vector3(...rest.rest[child])
      .sub(new Vector3(...rest.rest[i]))
      .normalize(),
  )
})

const out = poses.map((pose) => {
  // { left: { preset: "ok" } } のようにプリセットの名前だけなら、そのプリセットの形を丸ごと使う
  const input = { ...(pose.hands as Record<string, Record<string, unknown>>) }
  for (const side of ["left", "right"]) {
    const hand = input[side]
    if (hand?.preset && hand.curl === undefined)
      input[side] = {
        ...createHandPose(hand.preset as StudioHandPresetId),
        ...hand,
      }
  }
  const hands = normalizeHands(input)
  const rot: Record<string, number[]> = {}
  for (const [name, q] of toFingerRotations(hands, directions))
    rot[name] = q.toArray()
  for (const [name, q] of toToeRotations(hands)) rot[name] = q.toArray()
  rot.leftHand = toWristRotation("left", hands.left.wrist).toArray()
  rot.rightHand = toWristRotation("right", hands.right.wrist).toArray()
  rot.leftFoot = toAnkleRotation("left", hands.leftAnkle).toArray()
  rot.rightFoot = toAnkleRotation("right", hands.rightAnkle).toArray()
  const { hands: _, ...rest } = pose
  return { ...rest, rot }
})
writeFileSync(outPath, JSON.stringify(out))
console.log("DONE", out.length)
