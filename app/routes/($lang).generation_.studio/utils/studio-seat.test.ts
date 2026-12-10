import { describe, expect, test } from "bun:test"
import {
  createStandingPose,
  posePresets,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import {
  createSceneFromPreset,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import { createStandardBody } from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applySeatedFit,
  findNearestSeat,
  fitSeatedPerson,
  hasLegShapeWords,
  hasLegSpreadWords,
  widenSeatedLegs,
  isSeatedLegsClosed,
  limitSeatedLegSpread,
  measureSeatedLegSpread,
  snapSeatedPerson,
  studioSeatSpecs,
} from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  createObjectLayer,
  createPersonLayer,
  type StudioObjectLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const person = (height = 1.6): StudioPersonLayer =>
  createPersonLayer({
    name: "p",
    position: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pose: createStandingPose(),
    characterId: "doll",
    height,
    body: createStandardBody(),
    gender: "girl",
  })

const object = (
  objectId: string,
  x: number,
  z: number,
  rotationY = 0,
): StudioObjectLayer =>
  createObjectLayer({
    name: objectId,
    objectId,
    position: { x, y: 0, z },
    rotationY,
    prompt: "",
  })

describe("座る人物の合わせ込み", () => {
  test("標準の人形は椅子の座面に太ももが乗り、足は浮かない", () => {
    const fit = fitSeatedPerson(person(), object("chair", 1, -2))
    expect(fit).not.toBeNull()
    if (fit === null) return
    expect(fit.thighPitch).toBeGreaterThan(80)
    expect(fit.thighPitch).toBeLessThan(95)
    expect(fit.y).toBe(0)
  })

  test("家具の向きと人物の向きが同じで、腰が背もたれの前に来る", () => {
    const fit = fitSeatedPerson(person(), object("chair", 0, 0, 180))
    expect(fit?.yaw).toBe(180)
    // 向き 180° の椅子は背もたれが +z 側。人物の腰はその手前（-z 側）
    expect(fit?.z ?? 1).toBeLessThan(0.1)
    const front = fitSeatedPerson(person(), object("chair", 0, 0, 0))
    expect(front?.z ?? -1).toBeGreaterThan(-0.1)
  })

  test("脚が短い子どもは座面が高いので、足を浮かせて腰を合わせる", () => {
    const fit = fitSeatedPerson(person(1.0), object("chair", 0, 0))
    expect(fit?.y ?? 0).toBeGreaterThan(0.05)
  })

  test("ベッドは背もたれが無く、前の縁に膝が出るように座る", () => {
    const bed = object("bed", 0, 0)
    const fit = fitSeatedPerson(person(), bed)
    expect(fit?.z ?? 9).toBeLessThan(studioSeatSpecs.bed.frontZ)
    expect(fit?.z ?? -9).toBeGreaterThan(0)
  })

  test("座れない家具には合わせない", () => {
    expect(fitSeatedPerson(person(), object("desk", 0, 0))).toBeNull()
  })

  test("近くの座れる家具に吸い付く（遠いときはそのまま）", () => {
    const chair = object("chair", 0.2, 0.1)
    const near = snapSeatedPerson(person(), [chair])
    expect(near.transform.position.z).not.toBe(0)
    const far = person()
    far.transform.position.x = 3
    expect(findNearestSeat(far, [chair])).toBeNull()
    expect(snapSeatedPerson(far, [chair])).toBe(far)
  })

  test("適用すると両脚の角度が揃い、すねは垂直（膝の曲げ = 太ももの角度）", () => {
    const seated = applySeatedFit(
      person(),
      fitSeatedPerson(person(), object("sofa", 0, 0)) ?? {
        x: 0,
        y: 0,
        z: 0,
        yaw: 0,
        thighPitch: 88,
        lean: 0,
      },
    )
    expect(seated.pose.rightUpperLeg.pitch).toBe(seated.pose.leftUpperLeg.pitch)
    expect(seated.pose.rightLowerLeg.pitch).toBeCloseTo(
      -seated.pose.rightUpperLeg.pitch,
    )
  })
})

describe("プリセットの座る人物", () => {
  test("sitOn のある人物は、その家具の上に座る", () => {
    for (const preset of studioScenePresets) {
      for (const item of preset.people) {
        if (item.sitOn === undefined) continue
        const target = preset.objects[item.sitOn]
        expect(target).toBeDefined()
        expect(target.objectId in studioSeatSpecs).toBe(true)
        const scene = createSceneFromPreset(preset, (d) => String(d.id))
        const people = scene.layers.filter((layer) => layer.kind === "person")
        expect(people.length).toBeGreaterThan(0)
        const first = people[0]
        if (first.kind !== "person") continue
        expect(first.pose.rightUpperLeg.pitch).toBeGreaterThan(60)
        expect(first.transform.rotation.y).toBe(target.rotationY ?? 0)
      }
    }
  })
})

describe("座るときの脚の開き", () => {
  const chair = posePresets.find((preset) => preset.id === "chair")?.pose
  const wide = () => {
    const pose = structuredClone(chair ?? createStandingPose())
    for (const side of ["right", "left"] as const) {
      pose[`${side}UpperLeg`] = { ...pose[`${side}UpperLeg`], roll: 60 }
    }
    return pose
  }

  test("プリセットの座るは閉じている・ももを大きく外へ開いた形は開いている", () => {
    expect(chair).toBeDefined()
    expect(isSeatedLegsClosed(chair ?? createStandingPose(), "girl")).toBe(true)
    expect(measureSeatedLegSpread(wide()).knee).toBeGreaterThan(0.6)
    expect(isSeatedLegsClosed(wide(), "girl")).toBe(false)
    expect(isSeatedLegsClosed(wide(), "boy")).toBe(false)
  })

  test("ももの外開きを上限まで丸める（女性 3°・男性 10°）", () => {
    const p = { ...person(), pose: wide() }
    const girl = limitSeatedLegSpread(p, "girl")
    const boy = limitSeatedLegSpread(p, "boy")
    expect(girl.pose.rightUpperLeg.roll).toBe(3)
    expect(girl.pose.leftUpperLeg.roll).toBe(3)
    expect(boy.pose.rightUpperLeg.roll).toBe(10)
    expect(isSeatedLegsClosed(girl.pose, "girl")).toBe(true)
    expect(p.pose.rightUpperLeg.roll).toBe(60)
  })

  test("脚の形を文章で指定していれば見分ける", () => {
    for (const text of [
      "脚を広げて座る",
      "あぐらをかく",
      "足を組んで座る",
      "legs spread wide",
      "sitting cross-legged",
      "ガニ股",
    ]) {
      expect(hasLegShapeWords(text)).toBe(true)
    }
    for (const text of [
      "椅子に座っている人",
      "カフェの椅子に座る女の子",
      "sitting on a chair",
    ]) {
      expect(hasLegShapeWords(text)).toBe(false)
    }
  })

  test("脚を広げる指定は広げる・組む指定は広げない", () => {
    expect(hasLegSpreadWords("脚を広げて座る")).toBe(true)
    expect(hasLegSpreadWords("sitting with legs spread wide")).toBe(true)
    expect(hasLegSpreadWords("足を組んで座る")).toBe(false)
    expect(hasLegSpreadWords("椅子に座る")).toBe(false)
    const p = { ...person(), pose: chair ?? createStandingPose() }
    const wider = widenSeatedLegs(p)
    expect(wider.pose.rightUpperLeg.roll).toBe(24)
    expect(wider.pose.leftUpperLeg.roll).toBe(24)
    expect(isSeatedLegsClosed(wider.pose, "boy")).toBe(false)
  })
})
