import { describe, expect, test } from "bun:test"
import {
  applySharedStudioScene,
  findSceneDataImages,
  hasDrawingImages,
  normalizeStudioShareTags,
  parseSharedStudioScene,
  replaceSceneDataImages,
  splitStudioShareTags,
  toShareableScene,
  toShareKindsForLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import { createDrawingLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"
import {
  addLayer,
  createBackgroundLayer,
  createEmptyScene,
  createObjectLayer,
  createPersonLayer,
  type StudioPersonLayer,
  type StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const makeScene = (): StudioScene => {
  let scene = createEmptyScene()
  scene = addLayer(scene, createBackgroundLayer({ name: "背景" }))
  scene = addLayer(scene, createObjectLayer({ name: "机", objectId: "desk" }))
  const person = {
    ...createPersonLayer({ name: "人物", characterId: "doll" }),
    character: {
      tags: "1girl",
      gender: "girl" as const,
      imageUrl: "https://private.example.com/a.webp",
    },
  }
  return addLayer(scene, person)
}

describe("toShareableScene", () => {
  test("シーン丸ごとは生成履歴の画像を外す", () => {
    const shared = toShareableScene(makeScene(), "SCENE")
    const person = shared?.layers.find(
      (l) => l.kind === "person",
    ) as StudioPersonLayer
    expect(shared?.layers).toHaveLength(3)
    expect(person.character?.imageUrl).toBeNull()
    expect(shared?.selectedId).toBeNull()
  })

  test("ポーズは体型・キャラを外したレイヤー 1 つ", () => {
    const scene = makeScene()
    const person = scene.layers.find(
      (l) => l.kind === "person",
    ) as StudioPersonLayer
    const withBody = {
      ...scene,
      layers: scene.layers.map((l) =>
        l.id === person.id ? { ...person, body: { headSize: 1 } as never } : l,
      ),
    }
    const shared = toShareableScene(withBody, "POSE", person.id)
    const layer = shared?.layers[0] as StudioPersonLayer
    expect(shared?.layers).toHaveLength(1)
    expect(layer.body).toBeUndefined()
    expect(layer.character).toBeNull()
    expect(layer.pose).toEqual(person.pose)
    // 種類が合わないものは作らない
    expect(toShareableScene(scene, "OBJECT", person.id)).toBeNull()
  })

  test("レイヤーごとに選べる種類", () => {
    const scene = makeScene()
    expect(scene.layers.map((l) => toShareKindsForLayer(l))).toEqual([
      ["POSE", "PERSON"],
      ["OBJECT"],
      ["DRAWING"],
    ])
  })
})

describe("parseSharedStudioScene", () => {
  test("知らない素材・プリセットを外す", () => {
    const scene = makeScene()
    const json = JSON.stringify({
      ...scene,
      presetId: "space",
      layers: [
        ...scene.layers,
        { ...createObjectLayer({ name: "?", objectId: "spaceship" }) },
        { ...createPersonLayer({ name: "?" }), characterId: "unknown" },
      ],
    })
    const parsed = parseSharedStudioScene(json)
    expect(parsed?.layers).toHaveLength(3)
    expect(parsed?.presetId).toBeNull()
    expect(parseSharedStudioScene("{")).toBeNull()
    expect(parseSharedStudioScene(JSON.stringify({ version: 2 }))).toBeNull()
  })
})

describe("applySharedStudioScene", () => {
  test("置き換え・追加（背景は 1 枚・ID は新しく）", () => {
    const current = makeScene()
    const shared = makeScene()
    expect(
      applySharedStudioScene(current, shared, "replace").scene.layers,
    ).toEqual(shared.layers)
    const { scene, skipped } = applySharedStudioScene(current, shared, "append")
    expect(scene.layers).toHaveLength(5)
    expect(skipped).toBe(1)
    expect(new Set(scene.layers.map((l) => l.id)).size).toBe(5)
    expect(scene.layers.filter((l) => l.kind === "background")).toHaveLength(1)
  })

  test("人数の上限を超えて足さない", () => {
    let current = createEmptyScene()
    for (let i = 0; i < 5; i++)
      current = addLayer(current, createPersonLayer({ name: `p${i}` }))
    const { scene, skipped } = applySharedStudioScene(
      current,
      makeScene(),
      "append",
    )
    expect(scene.layers.filter((l) => l.kind === "person")).toHaveLength(5)
    expect(skipped).toBe(1)
  })

  test("選んでいる人物にポーズだけ当てる", () => {
    const current = makeScene()
    const target = current.layers.find(
      (l) => l.kind === "person",
    ) as StudioPersonLayer
    const source = {
      ...createPersonLayer({ name: "x" }),
      pose: { ...target.pose, marker: 1 } as never,
    }
    const shared = { ...createEmptyScene(), layers: [source] }
    const result = applySharedStudioScene(
      { ...current, selectedId: target.id },
      shared,
      "pose",
    )
    const applied = result.scene.layers.find(
      (l) => l.id === target.id,
    ) as StudioPersonLayer
    expect(applied.pose).toEqual(source.pose)
    expect(applied.name).toBe(target.name)
    // 人物を選んでいなければ何もしない
    expect(
      applySharedStudioScene({ ...current, selectedId: null }, shared, "pose")
        .scene,
    ).toEqual({
      ...current,
      selectedId: null,
    })
  })
})

test("タグを揃える", () => {
  expect(
    normalizeStudioShareTags(
      splitStudioShareTags("#教室、 ＰＯＳＥ, pose  座り"),
    ),
  ).toEqual(["教室", "pose", "座り"])
  expect(
    normalizeStudioShareTags(Array.from({ length: 12 }, (_, i) => `t${i}`)),
  ).toHaveLength(10)
})

test("背景の data URL をアップロードした URL に置き換える", () => {
  let scene = createEmptyScene()
  scene = addLayer(scene, {
    ...createBackgroundLayer({ name: "背景" }),
    imageDataUrl: "data:image/jpeg;base64,AAAA",
  })
  expect(findSceneDataImages(scene)).toEqual(["data:image/jpeg;base64,AAAA"])
  const replaced = replaceSceneDataImages(
    scene,
    new Map([
      ["data:image/jpeg;base64,AAAA", "https://files.aipictors.com/a.jpg"],
    ]),
  )
  expect(findSceneDataImages(replaced)).toEqual([])
})

describe("drawing images are not shared", () => {
  test("SCENE の共有から写真を外す", () => {
    const layer = {
      ...createDrawingLayer({ name: "d", camera: null }),
      images: [
        {
          id: "i1",
          x: 0.5,
          y: 0.5,
          width: 0.3,
          ratio: 1,
          rotation: 0,
          opacity: 1,
        },
      ],
    }
    const scene = { ...makeScene(), layers: [layer] }
    expect(hasDrawingImages(scene)).toBe(true)
    const shared = toShareableScene(scene, "SCENE")
    expect(shared && hasDrawingImages(shared)).toBe(false)
  })
})
