/**
 * 「AIで構図」の確認用: 例文ごとに Gemini（gemini-3.1-flash-lite）で設計図を作り、シーンにして映り方を測る。
 * 使い方: OUT=<dir> [REUSE=1] bun test ./scripts/studio/compose-20.eval.ts   （REUSE=1 は作った設計図を使い回す）
 * 環境: GEMINI_API_KEY（~/.config/aipictors/gemini-2026-11-16.env）、ASSETS_V2 = 素材の manifest のフォルダ（既定 ~/Documents/aipictors-studio-assets/objects-v2/out/v2）
 * 本物の「AIで構図」の API と同じ prompt（api-studio-compose.ts はその写し）。1 回 1 円未満
 */
import { test } from "bun:test"
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { homedir } from "node:os"
import { join } from "node:path"
import { computeSkeleton } from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  createSceneFromBlueprint,
  createStudioComposeCatalog,
  isStudioObjectInFrame,
  type StudioComposeBlueprint,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import {
  selectStudioComposeLibrary,
  toStudioComposeLibraryNote,
  type StudioComposeLibraryItem,
} from "~/routes/($lang).generation_.studio/utils/studio-compose-library"
import { registerStudioLibraryEntries } from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import type {
  StudioObjectLayer,
  StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const assetsDir =
  process.env.ASSETS_V2 ??
  join(homedir(), "Documents/aipictors-studio-assets/objects-v2/out/v2")
const apiModule = join(
  homedir(),
  "Documents/aipictors-studio-assets/compose-20/api-studio-compose.ts",
)
const { generateStudioComposeBlueprint } = (await import(apiModule)) as {
  generateStudioComposeBlueprint: (
    props: Record<string, unknown>,
  ) => Promise<{ blueprint: StudioComposeBlueprint }>
}

export const examples: { id: string; text: string }[] = [
  { id: "01-cat", text: "窓辺の椅子に座って、膝の上の猫を撫でている女の子" },
  { id: "02-umbrella", text: "雨の日、傘をさして歩く制服の女の子" },
  { id: "03-kotatsu", text: "こたつに入ってみかんを食べる女の子" },
  { id: "04-zoo", text: "動物園でキリンを見上げる女の子と男の子" },
  { id: "05-top", text: "真上から見下ろした、床に寝転んでいる女の子" },
  { id: "06-lookback", text: "教室の席に座って、後ろを振り返る制服の女の子" },
  { id: "07-talk", text: "公園のベンチで向かい合って話す二人の女の子" },
  { id: "08-dog", text: "犬と散歩する男の子" },
  { id: "09-class", text: "教室で黒板の前に立つ先生と、席に座る生徒" },
  { id: "10-sakura", text: "桜の木の下でお花見をする二人の女の子" },
  { id: "11-bicycle", text: "自転車に乗って坂を下る女の子" },
  {
    id: "12-vending",
    text: "自動販売機の前でジュースを買う男の子（腰から上）",
  },
  {
    id: "13-cafe",
    text: "カフェのカウンターでコーヒーを飲む女性、バストアップ",
  },
  { id: "14-bed", text: "ベッドで眠る女の子と、枕元の目覚まし時計" },
  { id: "15-swing", text: "公園でブランコに乗る女の子" },
  { id: "16-office", text: "オフィスでパソコンを使う男性と、後ろのコピー機" },
  { id: "17-kitchen", text: "キッチンで料理をする女の子、冷蔵庫の前、上半身" },
  { id: "18-chibi", text: "ちびキャラの女の子と、かわいいブロック風の犬" },
  { id: "19-snowman", text: "雪だるまの横で手を振る女の子、顔アップ" },
  { id: "20-handshake", text: "向かい合って握手する二人のビジネスマン" },
]

const read = (name: string) =>
  JSON.parse(readFileSync(join(assetsDir, name), "utf8"))
const categories = Object.keys(read("index.json").categories)
for (const category of categories)
  registerStudioLibraryEntries(read(`${category}.json`))
const compose: StudioComposeLibraryItem[] = read("compose.json")

const key = readFileSync(
  join(homedir(), ".config/aipictors/gemini-2026-11-16.env"),
  "utf8",
)
  .match(/GEMINI_API_KEY=(.*)/)?.[1]
  ?.trim()
  .replace(/^["']|["']$/g, "")
const outDir = process.env.OUT ?? "/tmp/compose-20"
const reuse = process.env.REUSE === "1"
mkdirSync(outDir, { recursive: true })
const aspect = 0.75
const translate = ((d: { message?: string; id?: string }) =>
  d.message ?? d.id ?? "") as never
const deg = Math.PI / 180

const project = (camera: {
  azimuth: number
  elevation: number
  distance: number
  fov: number
  target: { x: number; y: number; z: number }
}) => {
  const e = camera.elevation * deg
  const a = camera.azimuth * deg
  const eye = {
    x: camera.target.x + camera.distance * Math.cos(e) * Math.sin(a),
    y: camera.target.y + camera.distance * Math.sin(e),
    z: camera.target.z + camera.distance * Math.cos(e) * Math.cos(a),
  }
  const back = {
    x: Math.cos(e) * Math.sin(a),
    y: Math.sin(e),
    z: Math.cos(e) * Math.cos(a),
  }
  const right = { x: Math.cos(a), y: 0, z: -Math.sin(a) }
  const up = {
    x: back.y * right.z - back.z * right.y,
    y: back.z * right.x - back.x * right.z,
    z: back.x * right.y - back.y * right.x,
  }
  const tanV = Math.tan((camera.fov * deg) / 2)
  return (p: { x: number; y: number; z: number }) => {
    const rel = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z }
    const depth = -(rel.x * back.x + rel.y * back.y + rel.z * back.z)
    const u = rel.x * up.x + rel.y * up.y + rel.z * up.z
    const r = rel.x * right.x + rel.y * right.y + rel.z * right.z
    return {
      x: 0.5 + r / depth / (tanV * aspect) / 2,
      y: 0.5 - u / depth / tanV / 2,
      depth,
    }
  }
}

test("compose 20", async () => {
  const rows: Record<string, unknown>[] = []
  for (const example of examples) {
    const file = join(outDir, `${example.id}.blueprint.json`)
    let blueprint: StudioComposeBlueprint
    if (reuse && existsSync(file))
      blueprint = JSON.parse(readFileSync(file, "utf8"))
    else {
      const catalog = createStudioComposeCatalog()
      const library = selectStudioComposeLibrary(example.text, compose)
      catalog.objects = [
        ...catalog.objects,
        ...library.map((item) => ({
          id: item.id,
          note: toStudioComposeLibraryNote(item),
        })),
      ]
      try {
        blueprint = (
          await generateStudioComposeBlueprint({
            apiKey: key,
            catalog,
            text: example.text,
            aspect,
          })
        ).blueprint
      } catch (error) {
        rows.push({ id: example.id, error: String(error).slice(0, 120) })
        continue
      }
      writeFileSync(file, JSON.stringify(blueprint))
    }
    const { scene, notes, mentionedIds } = createSceneFromBlueprint({
      blueprint,
      translate,
      aspect,
    })
    const to = project(scene.camera)
    const objects = scene.layers.filter(
      (l): l is StudioObjectLayer => l.kind === "object",
    )
    const people = scene.layers.filter(
      (l): l is StudioPersonLayer => l.kind === "person",
    )
    const mentioned = objects.filter((o) => mentionedIds.includes(o.id))
    const out: string[] = []
    const tallest = Math.max(...people.map((person) => person.height))
    for (const o of mentioned) {
      if (!isStudioObjectInFrame(scene.camera, aspect, o, tallest))
        out.push(
          `${o.objectId}@${o.transform.position.x},${o.transform.position.z}`,
        )
    }
    const faces: number[] = []
    const back = {
      x: Math.sin(scene.camera.azimuth * deg),
      z: Math.cos(scene.camera.azimuth * deg),
    }
    for (const person of people) {
      const sk = computeSkeleton({
        id: person.id,
        x: person.transform.position.x,
        z: person.transform.position.z,
        yaw: person.transform.rotation.y,
        height: person.height,
        pose: person.pose,
        lift: person.transform.position.y,
      })
      faces.push(
        Math.round(
          Math.acos(
            Math.max(
              -1,
              Math.min(
                1,
                sk.headForward.x * back.x + sk.headForward.z * back.z,
              ),
            ),
          ) / deg,
        ),
      )
    }
    // 2 人のとき、互いの方を向いている角度のずれ（0 = まっすぐ相手へ。体の向き）
    const pair: number[] = []
    if (people.length === 2) {
      for (const [from, to] of [
        [people[0], people[1]],
        [people[1], people[0]],
      ]) {
        const yaw = from.transform.rotation.y * deg
        const dx = to.transform.position.x - from.transform.position.x
        const dz = to.transform.position.z - from.transform.position.z
        const dot =
          (Math.sin(yaw) * dx + Math.cos(yaw) * dz) / (Math.hypot(dx, dz) || 1)
        pair.push(Math.round(Math.acos(Math.max(-1, Math.min(1, dot))) / deg))
      }
    }
    rows.push({
      id: example.id,
      pairFacing: pair.join(",") || "-",
      shot: blueprint.camera.shot,
      angle: blueprint.camera.angle,
      objects: blueprint.objects.map((o) => o.id).join(","),
      outOfFrame: out.join(",") || "-",
      faceToCamera: faces.join(","),
      elevation: scene.camera.elevation,
      dist: scene.camera.distance,
      notes: notes.slice(0, 3).join("; "),
    })
  }
  writeFileSync(join(outDir, "report.json"), JSON.stringify(rows, null, 1))
  for (const row of rows) console.log(Object.values(row).join(" | "))
}, 900000)
