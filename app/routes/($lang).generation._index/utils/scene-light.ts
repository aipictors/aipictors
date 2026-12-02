/**
 * 光源（3D スタジオ・「3Dで構図」で共通）。座標は Y が上、長さはメートル。
 * 生成には、光源から照明のプロンプトを組み立てて足す（ユーザーのプロンプトは変えない）
 */

export type SceneLightKind = "sun" | "spot" | "point" | "ambient"

export type SceneLightVector = { x: number; y: number; z: number }

export type SceneLight = {
  kind: SceneLightKind
  /** #rrggbb（普通の光は白） */
  color: string
  /** 0〜2（1 が普通） */
  intensity: number
  /** 光源の位置（環境光は使わない） */
  position: SceneLightVector
  /** 向く先（太陽・スポットの向き） */
  target: SceneLightVector
}

export const sceneLightKinds: SceneLightKind[] = [
  "sun",
  "spot",
  "point",
  "ambient",
]

/** 光源の上限（影を出すのは強い 2 本まで） */
export const maxSceneLights = 4
export const maxShadowLights = 2

export type SceneLightColorPreset = {
  id: string
  color: string
  /** プロンプトのタグ（普通の白は無し） */
  tag: string
}

export const sceneLightColorPresets: SceneLightColorPreset[] = [
  { id: "white", color: "#ffffff", tag: "" },
  { id: "sunset", color: "#ff9a4d", tag: "warm sunset lighting, orange light" },
  {
    id: "moon",
    color: "#9db8ff",
    tag: "cold moonlight, blue lighting, cool color tone, blue shadows",
  },
  { id: "pink", color: "#ff3fa4", tag: "neon pink light" },
  {
    id: "blue",
    color: "#2fa8ff",
    tag: "neon blue light, blue glow, cool color tone",
  },
  { id: "candle", color: "#ffc766", tag: "candlelight, warm yellow light" },
  { id: "green", color: "#59ff9c", tag: "green light" },
  { id: "purple", color: "#a974ff", tag: "purple light" },
]

export const defaultLightColor = "#ffffff"

const hexToRgb = (hex: string): [number, number, number] => {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  const n = m ? Number.parseInt(m[1], 16) : 0xffffff
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

const toHsv = (hex: string): { h: number; s: number; v: number } => {
  const [r, g, b] = hexToRgb(hex).map((value) => value / 255)
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = max - min
  let h = 0
  if (d > 0) {
    if (max === r) h = ((g - b) / d + 6) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h *= 60
  }
  return { h, s: max === 0 ? 0 : d / max, v: max }
}

/** 色の大まかな分類（UI の名前と、プロンプトのタグに使う） */
export type SceneLightTone =
  | "white"
  | "sunset"
  | "moon"
  | "pink"
  | "blue"
  | "candle"
  | "red"
  | "green"
  | "purple"

export const findLightTone = (hex: string): SceneLightTone => {
  const { h, s } = toHsv(hex)
  if (s < 0.18) return "white"
  if (h < 14 || h >= 340) return s > 0.7 && h >= 340 ? "pink" : "red"
  if (h < 38) return "sunset"
  if (h < 62) return "candle"
  if (h < 165) return "green"
  if (h < 205) return "blue"
  if (h < 250) return s > 0.7 ? "blue" : "moon"
  if (h < 290) return "purple"
  return "pink"
}

const toneTags: Record<SceneLightTone, string> = {
  white: "",
  sunset: "warm sunset lighting, orange light",
  moon: "cold moonlight, blue lighting, cool color tone, blue shadows",
  pink: "neon pink light",
  blue: "neon blue light, blue glow, cool color tone",
  candle: "candlelight, warm yellow light",
  red: "red light",
  green: "green light",
  purple: "purple light",
}

/** 光の向き（撮影するカメラから見て） */
export type SceneLightDirection =
  | "front"
  | "left"
  | "right"
  | "back"
  | "top"
  | "bottom"

export type SceneLightSummary = {
  direction: SceneLightDirection | null
  tone: SceneLightTone
  /** weak=やわらかい / normal / strong=強め */
  strength: "weak" | "normal" | "strong"
  kind: SceneLightKind
}

/**
 * 光が人物の中心に当たる向きを、カメラから見た向き（前・左・右・逆光・上・下）にする
 * @param cameraAzimuth カメラの水平の角度（度。0 で +Z 側から見る）
 * @param subject 光を当てる中心（人物のあたり）
 */
export const findLightDirection = (
  light: SceneLight,
  cameraAzimuth: number,
  subject: SceneLightVector,
): SceneLightDirection => {
  const a = (cameraAzimuth * Math.PI) / 180
  const vx = light.position.x - subject.x
  const vy = light.position.y - subject.y
  const vz = light.position.z - subject.z
  const horizontal = Math.hypot(vx, vz)
  const elevation = (Math.atan2(vy, horizontal) * 180) / Math.PI
  if (elevation > 58) return "top"
  if (elevation < -20) return "bottom"
  // カメラの右向き = (cos a, 0, -sin a)、カメラ側 = (sin a, 0, cos a)
  const right = vx * Math.cos(a) - vz * Math.sin(a)
  const toward = vx * Math.sin(a) + vz * Math.cos(a)
  const angle = (Math.atan2(right, toward) * 180) / Math.PI
  const abs = Math.abs(angle)
  if (abs < 28) return "front"
  if (abs > 125) return "back"
  return angle > 0 ? "right" : "left"
}

const directionTags: Record<SceneLightDirection, string> = {
  front: "front lighting",
  left: "sidelighting, light from the left, shadow on the right side",
  right: "sidelighting, light from the right, shadow on the left side",
  back: "backlighting, rim light, from behind the subject",
  top: "top light, overhead lighting, shadow under the chin",
  bottom: "light from below, underlighting",
}

const fillDirectionTags: Record<SceneLightDirection, string> = {
  front: "soft fill light from the front",
  left: "fill light from the left",
  right: "fill light from the right",
  back: "rim light",
  top: "top light",
  bottom: "bounce light from below",
}

export const findLightStrength = (
  intensity: number,
): SceneLightSummary["strength"] =>
  intensity >= 1.35 ? "strong" : intensity <= 0.6 ? "weak" : "normal"

const isDirectional = (light: SceneLight) => light.kind !== "ambient"

/** 主光源（環境光でない中でいちばん強い光） */
const findMainLight = (lights: SceneLight[]) =>
  lights.filter(isDirectional).sort((a, b) => b.intensity - a.intensity)[0] ??
  null

export type SceneLightingPrompt = {
  /** 生成のプロンプトに足すタグ（無ければ空） */
  tags: string[]
  /** 画面に見せる要約のもと（主光源。環境光だけなら direction は null） */
  main: SceneLightSummary | null
  /** 主光源のほかの光の数 */
  extraCount: number
}

/**
 * 光源から照明のプロンプトを作る（光源が 1 つも無ければ空）
 */
export const toLightingPrompt = (
  lights: SceneLight[],
  cameraAzimuth: number,
  subject: SceneLightVector,
): SceneLightingPrompt => {
  if (lights.length === 0) return { tags: [], main: null, extraCount: 0 }
  const main = findMainLight(lights)
  const tags: string[] = []
  if (main === null) {
    const ambient = lights[0]
    const tone = findLightTone(ambient.color)
    const strength = findLightStrength(ambient.intensity)
    if (toneTags[tone] !== "") tags.push(toneTags[tone])
    tags.push(
      strength === "weak"
        ? "dim lighting, low key"
        : "soft lighting, flat lighting, ambient light",
    )
    return {
      tags,
      main: { direction: null, tone, strength, kind: "ambient" },
      extraCount: lights.length - 1,
    }
  }
  const direction = findLightDirection(main, cameraAzimuth, subject)
  const tone = findLightTone(main.color)
  const strength = findLightStrength(main.intensity)
  if (main.kind === "spot") tags.push("spotlight")
  if (main.kind === "point") tags.push("light source nearby")
  tags.push(directionTags[direction])
  if (toneTags[tone] !== "") tags.push(toneTags[tone])
  if (strength === "strong") {
    tags.push("dramatic lighting, strong shadows, high contrast")
  } else if (strength === "weak") {
    tags.push("soft lighting, low contrast, dim")
  } else {
    tags.push("cinematic lighting")
  }
  const others = lights.filter((light) => light !== main)
  const mainTone = tone
  for (const other of others.slice(0, 3)) {
    if (other.kind === "ambient") {
      if (other.intensity > 0.9) tags.push("soft ambient light")
      continue
    }
    const otherDirection = findLightDirection(other, cameraAzimuth, subject)
    const otherTone = findLightTone(other.color)
    const phrase = fillDirectionTags[otherDirection]
    tags.push(
      otherTone !== "white" && otherTone !== mainTone
        ? `${toneTags[otherTone].split(",")[0]}, ${phrase}`
        : phrase,
    )
    if (otherTone !== "white" && otherTone !== mainTone) {
      tags.push("colorful lighting")
    }
  }
  const unique = [...new Set(tags.flatMap((tag) => tag.split(", ")))]
  return {
    tags: unique,
    main: { direction, tone, strength, kind: main.kind },
    extraCount: others.length,
  }
}

const clamp = (value: number, min: number, max: number) =>
  Math.max(min, Math.min(max, value))

/** 新しい光源の初期値（左上の斜め前から人物の中心へ） */
export const createDefaultLight = (kind: SceneLightKind): SceneLight => {
  const target = { x: 0, y: 0.9, z: 0 }
  switch (kind) {
    case "spot":
      return {
        kind,
        color: defaultLightColor,
        intensity: 1.2,
        position: { x: 1.5, y: 2.4, z: 1.8 },
        target,
      }
    case "point":
      return {
        kind,
        color: defaultLightColor,
        intensity: 1,
        position: { x: -1.2, y: 1.8, z: 1.2 },
        target,
      }
    case "ambient":
      return {
        kind,
        color: defaultLightColor,
        intensity: 0.6,
        position: { x: 0, y: 3, z: 0 },
        target,
      }
    default:
      return {
        kind: "sun",
        color: defaultLightColor,
        intensity: 1,
        position: { x: -1.8, y: 2.6, z: 2.2 },
        target,
      }
  }
}

/** 保存データを読むときに値を整える */
export const normalizeLight = (value: unknown): SceneLight | null => {
  if (typeof value !== "object" || value === null) return null
  const v = value as Partial<SceneLight>
  if (!sceneLightKinds.includes(v.kind as SceneLightKind)) return null
  const vec = (input: unknown, fallback: SceneLightVector) => {
    const p = input as Partial<SceneLightVector> | undefined
    return {
      x: Number.isFinite(p?.x) ? clamp(p?.x as number, -50, 50) : fallback.x,
      y: Number.isFinite(p?.y) ? clamp(p?.y as number, -50, 50) : fallback.y,
      z: Number.isFinite(p?.z) ? clamp(p?.z as number, -50, 50) : fallback.z,
    }
  }
  const base = createDefaultLight(v.kind as SceneLightKind)
  return {
    kind: v.kind as SceneLightKind,
    color: /^#[0-9a-f]{6}$/i.test(v.color ?? "")
      ? (v.color as string)
      : base.color,
    intensity: Number.isFinite(v.intensity)
      ? clamp(v.intensity as number, 0, 2)
      : base.intensity,
    position: vec(v.position, base.position),
    target: vec(v.target, base.target),
  }
}

export const lightDirections: SceneLightDirection[] = [
  "front",
  "left",
  "right",
  "back",
  "top",
  "bottom",
]

/** 見本の画像にある色（光の見本の窓） */
export type SceneLightSampleTone = "white" | "sunset" | "moon" | "pink" | "blue"

export const lightSampleTones: SceneLightSampleTone[] = [
  "white",
  "sunset",
  "moon",
  "pink",
  "blue",
]

/** 見本にない色は近い見本に寄せる */
export const toSampleTone = (tone: SceneLightTone): SceneLightSampleTone => {
  switch (tone) {
    case "candle":
      return "sunset"
    case "red":
    case "purple":
      return "pink"
    case "green":
      return "blue"
    default:
      return tone
  }
}

/** 見本の画像の URL（WebP 512px） */
export const toLightSampleUrl = (
  direction: SceneLightDirection,
  tone: SceneLightSampleTone,
) => `https://assets.aipictors.com/studio-lights/${direction}-${tone}.webp`

/** 見本の色（見本の窓で色を選んだとき光源に入れる色） */
export const sampleToneColor = (tone: SceneLightSampleTone): string =>
  sceneLightColorPresets.find((preset) => preset.id === tone)?.color ??
  defaultLightColor

const directionAngles: Record<SceneLightDirection, number> = {
  front: 0,
  left: -62,
  right: 62,
  back: 158,
  top: 0,
  bottom: 0,
}

/**
 * 光の向き（前・左・右・逆光・上・下）になる位置（今の距離・高さはなるべく残す）
 */
export const toDirectionPosition = (
  direction: SceneLightDirection,
  light: SceneLight,
  cameraAzimuth: number,
  subject: SceneLightVector,
): SceneLightVector => {
  const a = (cameraAzimuth * Math.PI) / 180
  const dx = light.position.x - subject.x
  const dz = light.position.z - subject.z
  const reach = clamp(Math.hypot(dx, dz), 1.4, 5)
  let horizontal = reach
  let y = subject.y + clamp(light.position.y - subject.y, 0.4, 2.2)
  if (direction === "top") {
    horizontal = 0.35
    y = subject.y + 3
  } else if (direction === "bottom") {
    horizontal = 1.2
    y = Math.max(0.05, subject.y - 0.85)
  }
  const theta = (directionAngles[direction] * Math.PI) / 180
  const right = Math.sin(theta) * horizontal
  const toward = Math.cos(theta) * horizontal
  return {
    x: subject.x + right * Math.cos(a) + toward * Math.sin(a),
    y,
    z: subject.z - right * Math.sin(a) + toward * Math.cos(a),
  }
}

/**
 * プロンプトの照明のタグを入れ替える（前に足した分だけ消す。ユーザーが書いた同じタグは残して重ねない）
 * @returns prompt と、今回足したタグ（次の入れ替えで消す分）
 */
export const replaceLightingTags = (
  prompt: string,
  previous: string[],
  tags: string[],
): { prompt: string; added: string[] } => {
  const drop = new Set(previous.map((tag) => tag.trim().toLowerCase()))
  const parts = prompt.split(",")
  const kept = parts
    .filter((part) => !drop.has(part.trim().toLowerCase()))
    .map((part) => part.trim())
    .filter((part) => part !== "")
  const present = new Set(kept.map((part) => part.toLowerCase()))
  const added = tags.filter((tag) => !present.has(tag.toLowerCase()))
  const base = kept.join(", ")
  if (added.length === 0) return { prompt: base, added }
  return {
    prompt: base === "" ? added.join(", ") : `${base}, ${added.join(", ")}`,
    added,
  }
}
