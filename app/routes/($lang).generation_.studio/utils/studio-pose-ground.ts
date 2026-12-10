import { computeSkeleton } from "~/routes/($lang).generation._index/utils/scene-3d"
import type { Pose } from "~/routes/($lang).generation._index/utils/scene-3d"
import type { StudioComposeBlueprint } from "~/routes/($lang).generation_.studio/utils/studio-compose"

/**
 * ポーズ集のポーズが「地面に立っている」ように見えるか。
 * モーキャプの空中のコマ（走りの浮いている瞬間・ダイブ・つま先立ちで飛び出す形）は、浮きの数値（liftY）が 0 でも
 * 人形を床に着けると、つま先だけ着いた「飛んでいる絵」になる。形から見分ける
 */

export type StudioPoseGround = {
  /** 一番低い足の、体の一番低い点からの高さ（m）。手・頭のほうが低いと正になる（足が床から浮く） */
  gapMin: number
  /** 高いほうの足の高さ（m） */
  gapMax: number
  /** 床に着いている足の「足首がつま先より高い量」の最大値（m）。大きいほどつま先立ち */
  contactHeel: number
  /** 腰の真下（床の上）から、着いている足までの距離（m） */
  offset: number
}

/** 足を床に着けて測る（身長 1.6m の人形、向きは関係ない） */
export const measureStudioPoseGround = (pose: Pose): StudioPoseGround => {
  const skeleton = computeSkeleton({
    id: "ground",
    x: 0,
    z: 0,
    yaw: 0,
    height: 1.6,
    pose,
  })
  const k = skeleton.keypoints
  const all = [
    ...k,
    skeleton.pelvis,
    skeleton.rightHandTip,
    skeleton.leftHandTip,
    skeleton.rightToe,
    skeleton.leftToe,
  ]
  const low = Math.min(...all.map((point) => point.y))
  const feet = [
    { ankle: k[10], toe: skeleton.rightToe },
    { ankle: k[13], toe: skeleton.leftToe },
  ].map(({ ankle, toe }) => ({
    height: Math.min(ankle.y, toe.y) - low,
    heel: ankle.y - toe.y,
    x: (ankle.x + toe.x) / 2,
    z: (ankle.z + toe.z) / 2,
  }))
  const gapMin = Math.min(feet[0].height, feet[1].height)
  const gapMax = Math.max(feet[0].height, feet[1].height)
  const contact = feet.filter((foot) => foot.height < gapMin + 0.03)
  const cx = contact.reduce((sum, foot) => sum + foot.x, 0) / contact.length
  const cz = contact.reduce((sum, foot) => sum + foot.z, 0) / contact.length
  return {
    gapMin,
    gapMax,
    contactHeel: Math.max(...contact.map((foot) => foot.heel)),
    offset: Math.hypot(skeleton.pelvis.x - cx, skeleton.pelvis.z - cz),
  }
}

/** 手や頭が床に着いていて足が浮くとき、この高さまでなら人物を下げて足を着ける（それ以上は別のポーズにする） */
export const studioPoseLowerMax = 0.1

/**
 * 床に立って見えるか（つま先立ちで体が前に倒れた「飛び出す」形や、片足を高く上げて浮いた形は除く）
 * 空中の文章が無い人物（立つ・歩く・走る）に使う
 */
export const isStudioPoseGrounded = (ground: StudioPoseGround) =>
  ground.gapMin <= studioPoseLowerMax &&
  ground.contactHeel <= 0.1 &&
  (ground.gapMax - ground.gapMin <= 0.12 ||
    (ground.contactHeel <= 0.08 &&
      ground.offset <= 0.22 &&
      ground.gapMax - ground.gapMin <= 0.3))

/**
 * 文章（人物の説明タグ・ポーズの説明タグ、人物が 1 人ならシーンの文章）に、空中の動きの言葉があるか。
 * 無ければ、ジャンプ・浮遊・逆立ちなどのポーズは選ばず、人物は床に着ける
 */
const airborneWords = new RegExp(
  [
    "ジャンプ|跳ぶ|跳ね|跳び|跳躍|飛ぶ|飛んで|飛び[上込出跳]|飛べ|飛翔|飛行中|空を飛",
    "浮く|浮い|浮か|浮遊|浮上|空中|宙|落ちる|落ちて|落ち[そ込]|落下|墜落|転ぶ|倒れ",
    "逆立ち|倒立|逆さ|側転|宙返り|バク転|ダイブ|飛び降り|ふわふわ|ふわっと|ケンケン|泳ぐ|泳い|無重力|宇宙",
    "\\b(jump(s|ed|ing)?|leap(s|ing)?|leapt|hop(s|ping)?|fly(ing)?|flies|flew|float(s|ing)?|levitat\\w*|hover(s|ing)?)\\b",
    "\\b(mid-?air|airborne|in the air|falling|fall(s)? down|handstand|headstand|cartwheel|somersault|backflip|frontflip|upside[- ]down|diving|dive|dives|soaring|skydiv\\w*|swim(s|ming)?|weightless|zero gravity)\\b",
  ].join("|"),
  "i",
)

/** 空中の動きを言葉にしているか（ポーズ集の言葉の名前を調べるときにも使う） */
export const hasAirborneWords = (text: string) => airborneWords.test(text)

/** 文章に空中の言葉が無いとき、候補から外すポーズの動作の言葉・体の形の言葉（日本語・英語・タグ・別名の全体） */
const airborneTermWords =
  /ジャンプ|空中|逆さ|アクロバット|ケンケン|ブレイクダンス|倒れる|スキップ|足を高く上げる|\b(jump\w*|midair|upside-down|handstand|acrobat\w*|breakdance|falling|hopping|skipping|high kick)\b/i

export const isAirborneTerm = (word: readonly string[] | undefined) =>
  word !== undefined && airborneTermWords.test(word.join(" "))

/**
 * この人物が空中の動き（ジャンプ・浮遊・逆立ちなど）か。人物とポーズの説明タグに言葉があるとき。
 * 人物が 1 人なら、シーンの文章（「空を飛ぶ」）も見る（何人かのときは誰のことか分からないので見ない）
 */
export const isComposePersonAirborne = (
  blueprint: StudioComposeBlueprint,
  index: number,
) => {
  const item = blueprint.people?.[index]
  if (item === undefined) return false
  const own = `${item.tags ?? ""} ${item.poseTags ?? ""}`
  if (hasAirborneWords(own)) return true
  return (
    (blueprint.people ?? []).length === 1 &&
    hasAirborneWords(`${blueprint.sceneJa ?? ""} ${blueprint.sceneTags ?? ""}`)
  )
}
