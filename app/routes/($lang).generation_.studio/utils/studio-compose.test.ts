import { describe, expect, test } from "bun:test"
import {
  computeSkeleton,
  createStandingPose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  createSceneFromBlueprint,
  createStudioComposeCatalog,
  fitStudioCameraToPoints,
  type StudioComposeBlueprint,
  type StudioComposeLibraryPose,
  studioComposePoseNotes,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import { studioPosePresets } from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"
import type {
  StudioObjectLayer,
  StudioPersonLayer,
  StudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const translate = (descriptor: { message?: string; id?: string }) =>
  descriptor.message ?? descriptor.id ?? ""

const blueprint = (
  overrides: Partial<StudioComposeBlueprint> = {},
): StudioComposeBlueprint => ({
  template: "none",
  sceneTags: "",
  sceneJa: "",
  objects: [],
  people: [
    {
      model: "doll",
      gender: "girl",
      pose: "stand",
      x: 0,
      z: 0,
      facing: 0,
      lift: 0,
      sitOn: -1,
      tags: "",
    },
  ],
  camera: { angle: "eye", shot: "full", azimuth: 0, subject: -1 },
  ...overrides,
})

const build = (
  overrides: Partial<StudioComposeBlueprint> = {},
  aspect = 0.75,
) =>
  createSceneFromBlueprint({
    blueprint: blueprint(overrides),
    translate: translate as never,
    aspect,
  })

const peopleOf = (scene: StudioScene) =>
  scene.layers.filter(
    (layer): layer is StudioPersonLayer => layer.kind === "person",
  )

const objectsOf = (scene: StudioScene) =>
  scene.layers.filter(
    (layer): layer is StudioObjectLayer => layer.kind === "object",
  )

const skeletonOf = (person: StudioPersonLayer) =>
  computeSkeleton({
    id: person.id,
    x: person.transform.position.x,
    z: person.transform.position.z,
    yaw: person.transform.rotation.y,
    height: person.height,
    pose: person.pose,
    lift: person.transform.position.y,
  })

/** 点をカメラの画面に写す（0〜1。範囲外は画面の外） */
const project = (scene: StudioScene, aspect: number) => {
  const c = scene.camera
  const deg = Math.PI / 180
  const e = c.elevation * deg
  const a = c.azimuth * deg
  const eye = {
    x: c.target.x + c.distance * Math.cos(e) * Math.sin(a),
    y: c.target.y + c.distance * Math.sin(e),
    z: c.target.z + c.distance * Math.cos(e) * Math.cos(a),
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
  const tanV = Math.tan((c.fov * deg) / 2)
  return (p: { x: number; y: number; z: number }) => {
    const rel = { x: p.x - eye.x, y: p.y - eye.y, z: p.z - eye.z }
    const depth = -(rel.x * back.x + rel.y * back.y + rel.z * back.z)
    const u = rel.x * up.x + rel.y * up.y + rel.z * up.z
    const r = rel.x * right.x + rel.y * right.y + rel.z * right.z
    return {
      x: 0.5 + r / depth / (tanV * aspect) / 2,
      y: 0.5 - u / depth / tanV / 2,
    }
  }
}

describe("createStudioComposeCatalog", () => {
  test("全年齢のポーズにはすべて AI 向けの説明がある（R18 は入れない）", () => {
    const catalog = createStudioComposeCatalog()
    const allAges = studioPosePresets.filter(
      (preset) => preset.rating !== "r18",
    )
    for (const preset of allAges) {
      expect(studioComposePoseNotes[preset.id]).toBeTruthy()
    }
    expect(catalog.poses.map((item) => item.id)).toEqual(
      allAges.map((preset) => preset.id),
    )
    expect(catalog.poses.some((item) => item.id.startsWith("r18"))).toBe(false)
  })

  test("id は API が受け付ける形（英小文字・数字・ハイフン、40 字まで）で、説明は 200 字まで", () => {
    const catalog = createStudioComposeCatalog()
    for (const items of Object.values(catalog)) {
      expect(items.length).toBeGreaterThan(0)
      expect(items.length).toBeLessThanOrEqual(80)
      for (const item of items) {
        expect(item.id).toMatch(/^[a-z0-9][a-z0-9-]{0,39}$/)
        expect(item.note.length).toBeGreaterThan(0)
        expect(item.note.length).toBeLessThanOrEqual(200)
      }
    }
    expect(catalog.templates.map((item) => item.id)).not.toContain("empty")
    expect(catalog.objects.find((item) => item.id === "chair")?.note).toContain(
      "seat",
    )
  })
})

describe("createSceneFromBlueprint", () => {
  test("知らない物は落とし、座る家具の番号は元の並びのまま引ける", () => {
    const { scene } = build({
      objects: [
        {
          id: "piano",
          x: 0,
          y: 0,
          z: 0,
          rotation: 0,
          scale: 1,
          inFrame: false,
        },
        {
          id: "chair",
          x: 0.5,
          y: 0,
          z: -0.5,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "chair",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0,
          sitOn: 1,
          tags: "smile",
        },
      ],
    })
    expect(objectsOf(scene).map((layer) => layer.objectId)).toEqual(["chair"])
    const [person] = peopleOf(scene)
    // 座面の上（椅子の位置の近く）に座る
    expect(Math.abs(person.transform.position.x - 0.5)).toBeLessThan(0.05)
    expect(person.pose.rightUpperLeg.pitch).toBeGreaterThan(60)
    expect(person.prompt).toBe("smile")
  })

  test("範囲外の位置・大きさは丸める", () => {
    const { scene } = build({
      template: "classroom",
      objects: [
        {
          id: "desk",
          x: 30,
          y: -3,
          z: -30,
          rotation: 720,
          scale: 9,
          inFrame: false,
        },
      ],
      people: [
        {
          model: "robot",
          gender: "girl",
          pose: "fly",
          x: -99,
          z: 99,
          facing: 0,
          lift: 0,
          sitOn: 7,
          tags: "",
        },
      ],
    })
    const desk = objectsOf(scene).find(
      (layer) => layer.transform.position.x === 2.4,
    )
    expect(desk?.transform.position).toEqual({ x: 2.4, y: 0, z: -2 })
    expect(desk?.transform.scale.x).toBe(2)
    const [person] = peopleOf(scene)
    expect(person.characterId).toBe("doll")
    expect(person.transform.position.x).toBe(-2.4)
    expect(person.transform.position.z).toBe(1.8)
  })

  test("座るポーズで家具が無ければ床に座る。立ちポーズで家具を指したら座る", () => {
    const floor = build({
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "chair",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0,
          sitOn: -1,
          tags: "",
        },
      ],
    })
    expect(floor.notes.join()).toContain("no seat")
    const sofa = build({
      objects: [
        { id: "sofa", x: 0, y: 0, z: -1, rotation: 0, scale: 1, inFrame: true },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "wave",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0,
          sitOn: 0,
          tags: "",
        },
      ],
    })
    expect(peopleOf(sofa.scene)[0].pose.rightUpperLeg.pitch).toBeGreaterThan(60)
  })

  test("椅子は机の方を向く。背中を見せたいときは机の反対側へ回す", () => {
    const facingCamera = build({
      objects: [
        {
          id: "table-round",
          x: 0,
          y: 0,
          z: 0,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
        // AI が逆向き（180°）に置いた椅子
        {
          id: "chair",
          x: 0,
          y: 0,
          z: -0.6,
          rotation: 180,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "chin-rest",
          x: 0,
          z: -0.6,
          facing: 0,
          lift: 0,
          sitOn: 1,
          tags: "",
        },
      ],
    })
    const chair = objectsOf(facingCamera.scene).find(
      (layer) => layer.objectId === "chair",
    )
    expect(chair?.transform.rotation.y).toBe(0)
    expect(peopleOf(facingCamera.scene)[0].transform.rotation.y).toBe(0)

    const back = build({
      objects: [
        {
          id: "desk",
          x: 0,
          y: 0,
          z: -1.2,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
        {
          id: "chair",
          x: 0,
          y: 0,
          z: -1.8,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "chair",
          x: 0,
          z: -1.8,
          facing: 180,
          lift: 0,
          sitOn: 1,
          tags: "",
        },
      ],
    })
    const backChair = objectsOf(back.scene).find(
      (layer) => layer.objectId === "chair",
    )
    // 机（z -1.2）の手前（z -0.6）に回って、奥を向く
    expect(backChair?.transform.position.z).toBeCloseTo(-0.6, 2)
    expect(Math.abs(backChair?.transform.rotation.y ?? 0)).toBe(180)
  })

  test("椅子と机が重なっていたら、facing の向きで机の手前に出す", () => {
    const { scene } = build({
      objects: [
        {
          id: "desk",
          x: -1.5,
          y: 0,
          z: -1.2,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
        {
          id: "chair",
          x: -1.5,
          y: 0,
          z: -1.2,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "look-back",
          x: -1.5,
          z: -1.2,
          facing: 180,
          lift: 0,
          sitOn: 1,
          tags: "",
        },
      ],
    })
    const chair = objectsOf(scene).find((layer) => layer.objectId === "chair")
    // 背中をカメラへ（椅子は机よりカメラ側）。振り返るので椅子ごと少し（60° まで）ひねって顔をカメラへ
    expect(chair?.transform.position.z).toBeCloseTo(-0.6, 2)
    expect(Math.abs(chair?.transform.rotation.y ?? 0)).toBeGreaterThanOrEqual(
      120,
    )
    const skeleton = skeletonOf(peopleOf(scene)[0])
    expect(skeleton.headForward.z).toBeGreaterThan(0.5)
  })

  test("座って手を振る: 脚は座り、腕は手を振るポーズのまま", () => {
    const { scene } = build({
      objects: [
        { id: "chair", x: 0, y: 0, z: 0, rotation: 0, scale: 1, inFrame: true },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "wave",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0,
          sitOn: 0,
          tags: "",
        },
      ],
    })
    const person = peopleOf(scene)[0]
    expect(person.pose.rightUpperLeg.pitch).toBeGreaterThan(60)
    const wave = studioPosePresets.find((preset) => preset.id === "wave")
    if (wave === undefined) throw new Error("wave")
    expect(person.pose.rightUpperArm).toEqual(wave.pose.rightUpperArm)
  })

  test("岩の上に座る（床のポーズでも、下に物があれば浮かせる）", () => {
    const { scene } = build({
      objects: [
        { id: "rock", x: 0, y: 0, z: 0, rotation: 0, scale: 1, inFrame: true },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "side-sit",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0.5,
          sitOn: -1,
          tags: "",
        },
      ],
    })
    expect(peopleOf(scene)[0].transform.position.y).toBe(0.5)
    const floor = build({
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "side-sit",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0.5,
          sitOn: -1,
          tags: "",
        },
      ],
    })
    expect(peopleOf(floor.scene)[0].transform.position.y).toBe(0)
  })

  test("ソファに 2 人座ると左右に分かれる", () => {
    const { scene } = build({
      objects: [
        { id: "sofa", x: 0, y: 0, z: -1, rotation: 0, scale: 1, inFrame: true },
      ],
      people: [0, 1].map(() => ({
        model: "doll",
        gender: "girl" as const,
        pose: "chair",
        x: 0,
        z: -1,
        facing: 0,
        lift: 0,
        sitOn: 0,
        tags: "",
      })),
    })
    const [a, b] = peopleOf(scene)
    expect(
      Math.abs(a.transform.position.x - b.transform.position.x),
    ).toBeGreaterThan(0.6)
  })

  test("男の子は男性の人形にする", () => {
    const { scene } = build({
      people: [
        {
          model: "doll",
          gender: "boy",
          pose: "stand",
          x: 0,
          z: 0,
          facing: 0,
          lift: 0,
          sitOn: -1,
          tags: "",
        },
      ],
    })
    expect(peopleOf(scene)[0].characterId).toBe("doll-male")
    expect(peopleOf(scene)[0].gender).toBe("boy")
    expect(peopleOf(scene)[0].prompt).toBe("male")
  })

  test("振り返る人は、顔がカメラの方を向く", () => {
    for (const azimuth of [0, 40, -60]) {
      const { scene } = build({
        people: [
          {
            model: "doll",
            gender: "girl",
            pose: "look-back",
            x: 0,
            z: 0,
            facing: 180,
            lift: 0,
            sitOn: -1,
            tags: "",
          },
        ],
        camera: { angle: "eye", shot: "full", azimuth, subject: 0 },
      })
      const skeleton = skeletonOf(peopleOf(scene)[0])
      const rad = (azimuth * Math.PI) / 180
      const toCamera = { x: Math.sin(rad), z: Math.cos(rad) }
      const face =
        skeleton.headForward.x * toCamera.x +
        skeleton.headForward.z * toCamera.z
      const body =
        skeleton.torsoForward.x * toCamera.x +
        skeleton.torsoForward.z * toCamera.z
      expect(face).toBeGreaterThan(0.6)
      // 体（胴）はカメラに対して横〜後ろ向き
      expect(body).toBeLessThan(0.3)
    }
  })

  test("寝ころぶ人はカメラに対して横向き。ベッドの上ならベッドも合わせて上に乗る", () => {
    const { scene } = build({
      template: "bedroom",
      objects: [
        { id: "bed", x: 0, y: 0, z: -1, rotation: 0, scale: 1, inFrame: true },
      ],
      people: [
        {
          model: "doll",
          gender: "girl",
          pose: "lie",
          x: 0,
          z: -1,
          facing: 0,
          lift: 0.45,
          sitOn: 0,
          tags: "",
        },
      ],
    })
    const person = peopleOf(scene)[0]
    expect(Math.abs(person.transform.rotation.y)).toBe(90)
    expect(person.transform.position.y).toBeGreaterThan(0.4)
    const bed = objectsOf(scene).find(
      (layer) => layer.objectId === "bed" && layer.transform.position.z === -1,
    )
    expect(Math.abs(bed?.transform.rotation.y ?? 0)).toBe(90)
    // 体がベッドの長い向きに伸びる（頭と足首の差が x に出る）
    const skeleton = skeletonOf(person)
    expect(
      Math.abs(skeleton.headCenter.x - skeleton.keypoints[10].x),
    ).toBeGreaterThan(1)
  })

  test("人物が重なっていたら離す", () => {
    const { scene } = build({
      people: [0, 1].map(() => ({
        model: "doll",
        gender: "girl" as const,
        pose: "stand",
        x: 0,
        z: 0,
        facing: 0,
        lift: 0,
        sitOn: -1,
        tags: "",
      })),
    })
    const [a, b] = peopleOf(scene)
    expect(
      Math.hypot(
        a.transform.position.x - b.transform.position.x,
        a.transform.position.z - b.transform.position.z,
      ),
    ).toBeGreaterThanOrEqual(0.5)
  })

  test("テンプレートの家具のうち、置いた物・人物と重なるものは外し、壁は残す", () => {
    const { scene } = build({
      template: "classroom",
      sceneTags: "sunset, orange sky",
      sceneJa: "夕方の教室",
      objects: [
        {
          id: "desk",
          x: -1.2,
          y: 0,
          z: -0.25,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
    })
    const desks = objectsOf(scene).filter(
      (layer) =>
        layer.objectId === "desk" &&
        Math.hypot(
          layer.transform.position.x + 1.2,
          layer.transform.position.z + 0.25,
        ) < 0.1,
    )
    expect(desks.length).toBe(1)
    expect(objectsOf(scene).some((layer) => layer.objectId === "window")).toBe(
      true,
    )
    const background = scene.layers.find((layer) => layer.kind === "background")
    expect(background?.prompt).toContain("classroom")
    expect(background?.prompt).toContain("sunset")
    expect(scene.sceneText).toBe("夕方の教室")
    expect(peopleOf(scene).length).toBe(1)
  })

  test("カメラ: 俯瞰・煽り・真上の角度と、映すところに人物が収まる", () => {
    for (const [angle, elevation] of [
      ["eye", 5],
      ["high", 35],
      ["low", -18],
      ["top", 89],
    ] as const) {
      for (const shot of ["full", "knee", "waist", "face"] as const) {
        const aspect = 0.75
        const { scene } = build(
          { camera: { angle, shot, azimuth: 20, subject: 0 } },
          aspect,
        )
        expect(scene.camera.elevation).toBe(elevation)
        const skeleton = skeletonOf(peopleOf(scene)[0])
        const toScreen = project(scene, aspect)
        const head = toScreen(skeleton.headCenter)
        expect(head.x).toBeGreaterThan(0)
        expect(head.x).toBeLessThan(1)
        expect(head.y).toBeGreaterThan(0)
        expect(head.y).toBeLessThan(1)
        if (shot === "full" && angle !== "top") {
          // 全身: 足首も画面に入る
          for (const index of [10, 13]) {
            const ankle = toScreen(skeleton.keypoints[index])
            expect(ankle.y).toBeLessThan(1)
          }
        }
        if (shot === "face" && angle === "eye") {
          // 顔アップ: 足首は画面の外
          expect(toScreen(skeleton.keypoints[10]).y).toBeGreaterThan(1)
        }
      }
    }
  })

  test("fitStudioCameraToPoints: 広い範囲ほど遠くなる", () => {
    const near = fitStudioCameraToPoints({
      points: [
        { x: -0.3, y: 0, z: 0 },
        { x: 0.3, y: 1.6, z: 0 },
      ],
      azimuth: 0,
      elevation: 5,
      fov: 30,
      aspect: 1,
    })
    const far = fitStudioCameraToPoints({
      points: [
        { x: -2, y: 0, z: 0 },
        { x: 2, y: 1.6, z: 0 },
      ],
      azimuth: 0,
      elevation: 5,
      fov: 30,
      aspect: 1,
    })
    expect(far.distance).toBeGreaterThan(near.distance)
    expect(near.target.y).toBeCloseTo(0.8, 1)
  })
})

describe("言及された物が画面に入る", () => {
  const stand = {
    model: "doll",
    gender: "girl" as const,
    pose: "stand",
    x: 0,
    z: 0,
    facing: 0,
    lift: 0,
    sitOn: -1,
    tags: "",
  }

  test("腰上でも足元の小物が入る（ショットを広げる）", () => {
    const { scene, mentionedIds } = build({
      objects: [
        {
          id: "small-plant",
          x: 0.5,
          y: 0,
          z: 0.2,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [stand],
      camera: { angle: "eye", shot: "waist", azimuth: 0, subject: 0 },
    })
    expect(mentionedIds.length).toBe(1)
    const cat = objectsOf(scene).find((layer) => layer.id === mentionedIds[0])
    if (cat === undefined) throw new Error("small-plant")
    const to = project(scene, 0.75)
    const q = to({
      x: cat.transform.position.x,
      y: 0.3,
      z: cat.transform.position.z,
    })
    expect(q.x).toBeGreaterThan(0)
    expect(q.x).toBeLessThan(1)
    expect(q.y).toBeLessThan(1)
  })

  test("遠い物は人物の近くへ寄せる", () => {
    const { scene } = build({
      objects: [
        {
          id: "books",
          x: 2.3,
          y: 0,
          z: -1.5,
          rotation: 0,
          scale: 1,
          inFrame: true,
        },
      ],
      people: [stand],
      camera: { angle: "eye", shot: "waist", azimuth: 0, subject: 0 },
    })
    const books = objectsOf(scene).find((layer) => layer.objectId === "books")
    const p = books?.transform.position
    expect(Math.hypot(p?.x ?? 9, p?.z ?? 9)).toBeLessThan(1.4)
  })
})

describe("向き合う 2 人", () => {
  test("設計図が互いの方を向いているなら、体を相手へ向ける（正面のままにしない）", () => {
    const person = (x: number, facing: number) => ({
      model: "doll",
      gender: "girl" as const,
      pose: "stand",
      x,
      z: 0,
      facing,
      lift: 0,
      sitOn: -1,
      tags: "",
    })
    const { scene } = build({
      people: [person(-0.6, 50), person(0.6, -50)],
    })
    const [a, b] = peopleOf(scene).sort(
      (p, q) => p.transform.position.x - q.transform.position.x,
    )
    // a は右（+90°）の相手へ、b は左（-90°）の相手へ。50° 以内に近づく
    expect(a.transform.rotation.y).toBeGreaterThan(35)
    expect(b.transform.rotation.y).toBeLessThan(-35)
  })
})

describe("足が床から浮かない（ポーズ集のポーズ・浮かせる指定）", () => {
  // 両ももを前へ 90° 上げた形: 腰が一番低く、足が 3cm 浮く
  const legsUp: StudioComposeLibraryPose = {
    id: "lib:test/1",
    pose: {
      ...createStandingPose(),
      rightUpperLeg: { pitch: -90, roll: 0, yaw: 0 },
      leftUpperLeg: { pitch: -90, roll: 0, yaw: 0 },
    },
    liftY: 0,
    isFist: false,
    isSeated: false,
    isLying: false,
    isFloor: false,
  }
  const make = (tags: string, lift: number, libraryPoses = {}) => {
    const base = blueprint()
    return createSceneFromBlueprint({
      blueprint: {
        ...base,
        people: [{ ...base.people[0], tags, lift }],
      },
      translate: translate as never,
      aspect: 0.75,
      libraryPoses,
    })
  }

  test("空中の言葉が無ければ、足が浮くポーズは人物を下げて足を着ける", () => {
    const { scene, notes } = make("smile", 0, { 0: legsUp })
    const [person] = peopleOf(scene)
    expect(person.transform.position.y).toBeLessThan(-0.02)
    expect(person.transform.position.y).toBeGreaterThan(-0.05)
    expect(notes.some((note) => note.includes("lowered"))).toBe(true)
  })

  test("空中の言葉があれば下げない", () => {
    const { scene } = make("jumping, smile", 0, { 0: legsUp })
    expect(peopleOf(scene)[0].transform.position.y).toBe(0)
  })

  test("文章に空中の言葉が無ければ、浮かせる指定（lift）は使わない。あれば浮かせる", () => {
    expect(peopleOf(make("smile", 0.5).scene)[0].transform.position.y).toBe(0)
    expect(
      peopleOf(make("jumping, smile", 0.5).scene)[0].transform.position.y,
    ).toBeCloseTo(0.5, 2)
  })
})
