import {
  createHandPose,
  type StudioFingerBend,
  type StudioFingerName,
  studioBendTypes,
  studioFingerNames,
  type StudioHandPose,
  type StudioHands,
  normalizeHands,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"

export type StudioHandGestureCategory =
  | "basic"
  | "sign"
  | "number"
  | "hold"
  | "gesture"

export const studioHandGestureCategories: {
  id: StudioHandGestureCategory
  ja: string
  en: string
}[] = [
  { id: "basic", ja: "基本", en: "Basic" },
  { id: "sign", ja: "サイン", en: "Signs" },
  { id: "number", ja: "数える", en: "Counting" },
  { id: "hold", ja: "持つ", en: "Holding" },
  { id: "gesture", ja: "しぐさ", en: "Gestures" },
]

/** 手の形 1 つ（指ごとの曲げ・開き・親指の向き）。左右どちらにも当てられる */
export type StudioHandGesture = {
  id: string
  category: StudioHandGestureCategory
  ja: string
  en: string
  /** 指ごとの曲げ（親指 → 小指。0 伸ばす 〜 1 握る） */
  curl: [number, number, number, number, number]
  spread: number
  thumbOpposition: number
  /** 関節の曲がり方。握る形は fist、伸ばす・軽く曲げる形は default */
  bend: "default" | "fist"
  /** 指ごとの関節の曲がり方の上書き */
  bendOverride?: Partial<Record<StudioFingerName, StudioFingerBend>>
  /** 生成のプロンプトに足してよいタグ（無ければ足さない） */
  tag?: string
}

const g = (
  id: string,
  category: StudioHandGestureCategory,
  ja: string,
  en: string,
  curl: StudioHandGesture["curl"],
  spread: number,
  thumbOpposition: number,
  bend: StudioHandGesture["bend"] = "default",
  extra: Pick<StudioHandGesture, "bendOverride" | "tag"> = {},
): StudioHandGesture => ({
  id,
  category,
  ja,
  en,
  curl,
  spread,
  thumbOpposition,
  bend,
  ...extra,
})

export const studioHandGestures: StudioHandGesture[] = [
  // 基本
  g(
    "relax",
    "basic",
    "リラックス",
    "Relaxed",
    [0.3, 0.22, 0.28, 0.34, 0.42],
    0.4,
    0.3,
  ),
  g("open", "basic", "パー", "Open palm", [0, 0, 0, 0, 0], 0.9, 0, "default", {
    tag: "open hand",
  }),
  g("flat", "basic", "そろえて伸ばす", "Flat hand", [0.1, 0, 0, 0, 0], 0, 0.1),
  g("fist", "basic", "グー", "Fist", [1, 1, 1, 1, 1], 0.3, 0.4, "fist", {
    tag: "clenched hand",
  }),
  g(
    "loose-fist",
    "basic",
    "軽く握る",
    "Loose fist",
    [0.55, 0.6, 0.62, 0.65, 0.68],
    0.2,
    0.4,
    "fist",
  ),
  g(
    "claw",
    "basic",
    "かぎ爪",
    "Claw",
    [0.4, 0.55, 0.55, 0.55, 0.55],
    0.8,
    0.2,
    "default",
    { tag: "claw pose" },
  ),
  g(
    "cup",
    "basic",
    "お椀",
    "Cupped hand",
    [0.35, 0.4, 0.4, 0.4, 0.4],
    0.1,
    0.5,
  ),
  g(
    "spread-wide",
    "basic",
    "指を大きく開く",
    "Spread fingers",
    [0, 0, 0, 0, 0],
    1,
    0,
  ),
  g(
    "curl-half",
    "basic",
    "半分握る",
    "Half-closed",
    [0.5, 0.5, 0.5, 0.5, 0.5],
    0.3,
    0.3,
    "fist",
  ),
  // サイン
  g("peace", "sign", "ピース", "Peace sign", [1, 0, 0, 1, 1], 1, 0.55, "fist", {
    tag: "v sign",
  }),
  g("point", "sign", "指さし", "Pointing", [1, 0, 1, 1, 1], 0.35, 0.4, "fist", {
    tag: "pointing",
  }),
  g(
    "point-up",
    "sign",
    "人さし指を立てる",
    "Index up",
    [0.8, 0, 1, 1, 1],
    0.3,
    0.2,
    "fist",
    { tag: "index finger raised" },
  ),
  g("ok", "sign", "OK", "OK sign", [1, 1, 0.1, 0.14, 0.2], 0.75, 1, "default", {
    tag: "ok sign",
  }),
  g(
    "thumbs-up",
    "sign",
    "いいね（親指を立てる）",
    "Thumbs up",
    [0, 1, 1, 1, 1],
    0.2,
    0,
    "fist",
    { tag: "thumbs up" },
  ),
  g(
    "thumbs-down",
    "sign",
    "親指を下げる",
    "Thumbs down",
    [0, 1, 1, 1, 1],
    0.2,
    0,
    "fist",
    { tag: "thumbs down" },
  ),
  g(
    "rock",
    "sign",
    "ロック（コルナ）",
    "Rock on",
    [1, 0, 1, 1, 0],
    0.7,
    0.5,
    "fist",
    { tag: "horns gesture" },
  ),
  g(
    "shaka",
    "sign",
    "シャカ（電話のポーズ）",
    "Shaka",
    [0, 1, 1, 1, 0],
    0.6,
    0,
    "fist",
    { tag: "shaka sign" },
  ),
  g(
    "gun",
    "sign",
    "鉄砲（L字）",
    "Finger gun",
    [0, 0, 1, 1, 1],
    0.4,
    0,
    "fist",
    { tag: "finger gun" },
  ),
  g(
    "pinky",
    "sign",
    "小指を立てる",
    "Pinky up",
    [1, 1, 1, 1, 0],
    0.2,
    0.5,
    "fist",
  ),
  g(
    "middle-up",
    "sign",
    "中指だけ立てる",
    "Middle finger up",
    [1, 1, 0, 1, 1],
    0.2,
    0.5,
    "fist",
  ),
  g(
    "crossed",
    "sign",
    "指を交差（幸運）",
    "Crossed fingers",
    [1, 0.1, 0.45, 1, 1],
    0.1,
    0.5,
    "fist",
    { tag: "crossed fingers" },
  ),
  g(
    "finger-heart",
    "sign",
    "指ハート",
    "Finger heart",
    [0.55, 0.65, 1, 1, 1],
    0.1,
    0.9,
    "fist",
    { tag: "finger heart" },
  ),
  g(
    "heart-half",
    "sign",
    "ハート（片手）",
    "Half heart",
    [0.4, 0.55, 0.55, 0.55, 0.55],
    0.05,
    0.2,
  ),
  g("vulcan", "sign", "バルカン", "Vulcan salute", [0.2, 0, 0, 0, 0], 1, 0.1),
  g(
    "fox",
    "sign",
    "キツネ",
    "Fox shape",
    [0.9, 0.6, 0, 0, 0.5],
    0.5,
    0.9,
    "default",
  ),
  // 数える
  g("one", "number", "1", "One", [1, 0, 1, 1, 1], 0.3, 0.4, "fist"),
  g("two", "number", "2", "Two", [1, 0, 0, 1, 1], 0.8, 0.5, "fist"),
  g("three", "number", "3", "Three", [1, 0, 0, 0, 1], 0.7, 0.5, "fist"),
  g("four", "number", "4", "Four", [1, 0, 0, 0, 0], 0.7, 0.3, "fist"),
  g("five", "number", "5", "Five", [0, 0, 0, 0, 0], 0.9, 0),
  g(
    "three-thumb",
    "number",
    "3（親指・人さし指・中指）",
    "Three with thumb",
    [0, 0, 0, 1, 1],
    0.7,
    0,
    "fist",
  ),
  // 持つ
  g(
    "hold-stick",
    "hold",
    "棒を握る",
    "Grip a rod",
    [0.7, 0.8, 0.8, 0.8, 0.8],
    0.1,
    0.6,
    "fist",
    { tag: "holding" },
  ),
  g(
    "hold-cup",
    "hold",
    "カップを持つ",
    "Hold a cup",
    [0.5, 0.55, 0.65, 0.75, 0.85],
    0.15,
    0.7,
    "default",
    { tag: "holding cup" },
  ),
  g(
    "hold-handle",
    "hold",
    "取っ手をつまむ",
    "Pinch a handle",
    [0.6, 0.7, 0.7, 0.75, 0.8],
    0.1,
    0.8,
  ),
  g(
    "hold-pen",
    "hold",
    "ペンを持つ",
    "Hold a pen",
    [0.5, 0.55, 0.65, 0.9, 0.95],
    0.05,
    0.9,
    "default",
    { tag: "holding pen" },
  ),
  g(
    "hold-ball",
    "hold",
    "ボールをつかむ",
    "Hold a ball",
    [0.4, 0.5, 0.5, 0.5, 0.5],
    0.7,
    0.5,
    "default",
    { tag: "holding ball" },
  ),
  g(
    "hold-phone",
    "hold",
    "スマホを持つ",
    "Hold a phone",
    [0.35, 0.35, 0.55, 0.6, 0.65],
    0.15,
    0.4,
    "default",
    { tag: "holding phone" },
  ),
  g(
    "hold-card",
    "hold",
    "カードをつまむ",
    "Hold a card",
    [0.45, 0.45, 0.9, 0.95, 1],
    0.05,
    0.9,
    "default",
  ),
  g(
    "hold-flower",
    "hold",
    "花の茎をつまむ",
    "Hold a stem",
    [0.55, 0.6, 0.7, 0.8, 0.85],
    0.05,
    0.9,
    "default",
    { tag: "holding flower" },
  ),
  g(
    "hold-bag",
    "hold",
    "かばんの持ち手",
    "Hold a strap",
    [0.6, 0.85, 0.9, 0.9, 0.9],
    0.05,
    0.4,
    "fist",
  ),
  g(
    "hold-sword",
    "hold",
    "剣の柄を握る",
    "Grip a sword hilt",
    [0.8, 0.9, 0.95, 0.95, 0.95],
    0.05,
    0.6,
    "fist",
    { tag: "holding sword" },
  ),
  g(
    "hold-chopsticks",
    "hold",
    "箸を持つ",
    "Hold chopsticks",
    [0.5, 0.35, 0.35, 0.9, 0.95],
    0.2,
    0.9,
    "default",
  ),
  // しぐさ
  g(
    "stop",
    "gesture",
    "ストップ",
    "Stop",
    [0.1, 0, 0, 0, 0],
    0.05,
    0.1,
    "default",
    { tag: "palm out" },
  ),
  g(
    "beckon",
    "gesture",
    "おいでおいで",
    "Beckon",
    [0.3, 0.55, 0.55, 0.55, 0.55],
    0.1,
    0.3,
  ),
  g("shush", "gesture", "しーっ", "Shush", [1, 0, 1, 1, 1], 0.1, 0.4, "fist"),
  g(
    "pinch",
    "gesture",
    "つまむ",
    "Pinch",
    [0.7, 0.7, 0.2, 0.25, 0.3],
    0.4,
    1,
    "default",
  ),
  g(
    "flick",
    "gesture",
    "デコピン",
    "Flick",
    [0.9, 0.95, 0.1, 0.9, 0.95],
    0.2,
    0.8,
    "fist",
  ),
  g(
    "cheek-rest",
    "gesture",
    "頬に添える",
    "Rest on cheek",
    [0.2, 0.2, 0.25, 0.3, 0.35],
    0.15,
    0.3,
  ),
  g("salute", "gesture", "敬礼", "Salute", [0.1, 0, 0, 0, 0], 0, 0.1),
  g(
    "praying",
    "gesture",
    "合掌",
    "Hands together",
    [0.05, 0, 0, 0, 0],
    0,
    0.05,
  ),
  g("wave", "gesture", "手を振る", "Wave", [0.1, 0, 0, 0, 0], 0.7, 0),
  g(
    "catch",
    "gesture",
    "受け止める",
    "Catch",
    [0.2, 0.3, 0.3, 0.3, 0.3],
    0.5,
    0.3,
  ),
]

export const findHandGesture = (id: string): StudioHandGesture | undefined =>
  studioHandGestures.find((item) => item.id === id)

/** 手の形を StudioHandPose にする（手首は手の元のまま） */
export const applyHandGesture = (
  hand: StudioHandPose,
  gesture: StudioHandGesture,
): StudioHandPose => {
  const base = createHandPose("relax")
  const bend = Object.fromEntries(
    studioFingerNames.map((name) => [
      name,
      [
        ...(gesture.bendOverride?.[name] ??
          studioBendTypes[gesture.bend][name]),
      ],
    ]),
  ) as StudioHandPose["bend"]
  return {
    ...base,
    preset: "custom",
    curl: {
      thumb: gesture.curl[0],
      index: gesture.curl[1],
      middle: gesture.curl[2],
      ring: gesture.curl[3],
      little: gesture.curl[4],
    },
    spread: gesture.spread,
    thumbOpposition: gesture.thumbOpposition,
    bend,
    wrist: hand.wrist,
  }
}

export type StudioHandSide = "left" | "right" | "both"

/** 手の形を左右（または両手）に当てる */
export const applyHandGestureToHands = (
  value: StudioHands | undefined,
  gesture: StudioHandGesture,
  side: StudioHandSide,
): StudioHands => {
  const hands = normalizeHands(value)
  return {
    ...hands,
    ...(side === "left" || side === "both"
      ? { left: applyHandGesture(hands.left, gesture) }
      : {}),
    ...(side === "right" || side === "both"
      ? { right: applyHandGesture(hands.right, gesture) }
      : {}),
  }
}

/** サムネ用: 手の絵の指 1 本（付け根から先への点。0〜100 の座標で、上が指先） */
export type StudioHandGlyphFinger = {
  name: StudioFingerName
  points: [number, number][]
}

const fingerBase: Record<
  StudioFingerName,
  { x: number; angle: number; length: number }
> = {
  thumb: { x: 24, angle: -52, length: 30 },
  index: { x: 37, angle: -8, length: 38 },
  middle: { x: 50, angle: 0, length: 42 },
  ring: { x: 63, angle: 8, length: 38 },
  little: { x: 76, angle: 16, length: 30 },
}

/**
 * 手の形の簡単な絵（正面から見た指の線）を作る。握る指は短く（手前へ曲がるので縮んで見える）、
 * 開きは指の向きを扇状に広げる
 */
export const toHandGlyph = (
  gesture: StudioHandGesture,
): StudioHandGlyphFinger[] =>
  studioFingerNames.map((name, index) => {
    const base = fingerBase[name]
    const curl = gesture.curl[index]
    const fan = (index - 2) * 11 * gesture.spread
    const angle =
      ((base.angle * (name === "thumb" ? 1 : 0.4) + fan) * Math.PI) / 180
    const start: [number, number] = [base.x, name === "thumb" ? 70 : 58]
    const points: [number, number][] = [start]
    let [x, y] = start
    const lengths = [0.45, 0.32, 0.23]
    for (const part of lengths) {
      // 曲がるほど縦の長さが縮む
      const foreshorten = Math.max(0.15, 1 - curl * 0.85)
      x += Math.sin(angle) * base.length * part
      y -= Math.cos(angle) * base.length * part * foreshorten
      points.push([Math.round(x * 10) / 10, Math.round(y * 10) / 10])
    }
    return { name, points }
  })
