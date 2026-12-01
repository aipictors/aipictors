import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  createStandingPose,
  type JointRotation,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import { studioDollHeights } from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applyHandPreset,
  createDefaultHands,
  type StudioHandPresetId,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import { studioPairFits } from "~/routes/($lang).generation_.studio/utils/studio-pair-fits"
import {
  addLayer,
  countPeople,
  createPersonLayer,
  type StudioPersonLayer,
  type StudioScene,
  updateLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

/** ペアポーズの片方の人物（相対位置・向き・姿勢） */
export type StudioPairRole = {
  pose: Pose
  hands?: { left?: StudioHandPresetId; right?: StudioHandPresetId }
  /** 組の中心からの位置（m。x は右、z は手前） */
  x: number
  z: number
  /** 床からの高さ（m） */
  y?: number
  /** 向き（度。0 で手前＝カメラ側を向く。+90 で右を向く） */
  yaw: number
  /** 新しく足すときの人形（無ければ女性。男性は doll-male） */
  gender?: "girl" | "boy"
  /** その人物の割り当てプロンプトに足す言葉 */
  tags: string
}

export type StudioPairPreset = {
  id: string
  label: MessageDescriptor
  /** 役の名前（役 A・役 B。サムネの下に出す） */
  roles: [MessageDescriptor, MessageDescriptor]
  rating: "all" | "r18"
  a: StudioPairRole
  b: StudioPairRole
}

const rot = (pitch = 0, roll = 0, yaw = 0): JointRotation => ({
  pitch,
  yaw,
  roll,
})

const preset = (changes: Partial<Pose>): Pose => ({
  ...createStandingPose(),
  ...changes,
})

/**
 * 人物 2 人のポーズ。1 つ選ぶと 2 人をそれぞれの姿勢・位置・向きにする。
 * 向きは度（+90 で画面の右を向く）。2 人の距離は人形の大きさ（女性 1.6m・男性 1.75m）に合わせてある
 */
export const studioPairPresets: StudioPairPreset[] = [
  {
    id: "hold-hands",
    rating: "all",
    label: msg`手をつなぐ`,
    roles: [msg`左の人`, msg`右の人`],
    a: {
      x: -0.34,
      z: 0,
      yaw: 12,
      tags: "holding hands",
      pose: preset({
        head: rot(0, 0, 12),
        leftUpperArm: rot(6, 24),
        leftLowerArm: rot(8),
        rightUpperArm: rot(0, 8),
      }),
    },
    b: {
      x: 0.34,
      z: 0,
      yaw: -12,
      gender: "boy",
      tags: "holding hands",
      pose: preset({
        head: rot(0, 0, -12),
        rightUpperArm: rot(6, 24),
        rightLowerArm: rot(8),
        leftUpperArm: rot(0, 8),
      }),
    },
  },
  {
    id: "hug",
    rating: "all",
    label: msg`ハグ`,
    roles: [msg`左の人`, msg`右の人`],
    a: {
      x: -0.22,
      z: 0,
      yaw: 90,
      tags: "hug, hugging",
      pose: preset({
        head: rot(8),
        rightUpperArm: rot(65, 12),
        rightLowerArm: rot(55),
        leftUpperArm: rot(65, 12),
        leftLowerArm: rot(55),
      }),
    },
    b: {
      x: 0.22,
      z: 0,
      yaw: -90,
      gender: "boy",
      tags: "hug, hugging",
      pose: preset({
        head: rot(10),
        rightUpperArm: rot(60, 12),
        rightLowerArm: rot(70),
        leftUpperArm: rot(60, 12),
        leftLowerArm: rot(70),
      }),
    },
  },
  {
    id: "back-hug",
    rating: "all",
    label: msg`後ろから抱きしめる`,
    roles: [msg`抱かれる側`, msg`抱きしめる側`],
    a: {
      x: 0,
      z: 0.1,
      yaw: 0,
      tags: "hug from behind, hugging",
      pose: preset({
        rightUpperArm: rot(20, 8),
        rightLowerArm: rot(40),
        leftUpperArm: rot(20, 8),
        leftLowerArm: rot(40),
      }),
    },
    b: {
      x: 0,
      z: -0.3,
      yaw: 0,
      gender: "boy",
      tags: "hug from behind, hugging",
      pose: preset({
        head: rot(14),
        rightUpperArm: rot(55, 14),
        rightLowerArm: rot(65),
        leftUpperArm: rot(55, 14),
        leftLowerArm: rot(65),
      }),
    },
  },
  {
    id: "princess-carry",
    rating: "all",
    label: msg`お姫様抱っこ`,
    roles: [msg`抱かれる側`, msg`抱く側`],
    a: {
      x: 0.12,
      z: 0.28,
      y: 0.72,
      yaw: -90,
      tags: "princess carry, being carried",
      pose: preset({
        body: rot(-72),
        torso: rot(-8),
        head: rot(10, 0, -15),
        rightUpperArm: rot(100, 20),
        rightLowerArm: rot(60),
        leftUpperArm: rot(160, 20),
        leftLowerArm: rot(40),
        rightUpperLeg: rot(40, 3),
        rightLowerLeg: rot(-70),
        leftUpperLeg: rot(40, 3),
        leftLowerLeg: rot(-70),
      }),
    },
    b: {
      x: 0,
      z: 0,
      yaw: 0,
      gender: "boy",
      tags: "princess carry, carrying, holding another",
      pose: preset({
        torso: rot(-6),
        head: rot(14),
        rightUpperArm: rot(40, 10),
        rightLowerArm: rot(55),
        leftUpperArm: rot(40, 10),
        leftLowerArm: rot(55),
      }),
    },
  },
  {
    id: "lap-pillow",
    rating: "all",
    label: msg`膝枕`,
    roles: [msg`膝を貸す側`, msg`寝る側`],
    a: {
      x: 0.25,
      z: 0,
      yaw: 0,
      tags: "lap pillow, sitting, seiza",
      pose: preset({
        head: rot(20),
        rightUpperArm: rot(30, 8),
        rightLowerArm: rot(60),
        leftUpperArm: rot(30, 8),
        leftLowerArm: rot(60),
        rightUpperLeg: rot(85, 4),
        rightLowerLeg: rot(-165),
        leftUpperLeg: rot(85, 4),
        leftLowerLeg: rot(-165),
      }),
    },
    b: {
      x: -0.3,
      z: 0.15,
      y: 0.05,
      yaw: -90,
      gender: "boy",
      tags: "lap pillow, lying on lap",
      pose: preset({
        body: rot(-90),
        head: rot(-25, 0, -25),
        rightUpperArm: rot(10, 20),
        leftUpperArm: rot(40, 10),
        leftLowerArm: rot(80),
      }),
    },
  },
  {
    id: "piggyback",
    rating: "all",
    label: msg`おんぶ`,
    roles: [msg`おんぶする側`, msg`される側`],
    a: {
      x: 0,
      z: 0,
      yaw: 0,
      gender: "boy",
      tags: "piggyback, carrying on back",
      pose: preset({
        torso: rot(18),
        head: rot(-8),
        rightUpperArm: rot(-25, 18),
        rightLowerArm: rot(30),
        leftUpperArm: rot(-25, 18),
        leftLowerArm: rot(30),
        rightUpperLeg: rot(6, 4),
        leftUpperLeg: rot(6, 4),
      }),
    },
    b: {
      x: 0,
      z: -0.3,
      y: 0.5,
      yaw: 0,
      tags: "piggyback, riding on back",
      pose: preset({
        torso: rot(-6),
        rightUpperArm: rot(60, 14),
        rightLowerArm: rot(40),
        leftUpperArm: rot(60, 14),
        leftLowerArm: rot(40),
        rightUpperLeg: rot(75, 28),
        rightLowerLeg: rot(-80),
        leftUpperLeg: rot(75, 28),
        leftLowerLeg: rot(-80),
      }),
    },
  },
  {
    id: "face-to-face",
    rating: "all",
    label: msg`見つめ合う`,
    roles: [msg`左の人`, msg`右の人`],
    a: {
      x: -0.17,
      z: 0,
      yaw: 90,
      tags: "face-to-face, eye contact, close-up",
      pose: preset({
        head: rot(-6),
        rightUpperArm: rot(10, 12),
        leftUpperArm: rot(40, 12),
        leftLowerArm: rot(80),
      }),
    },
    b: {
      x: 0.17,
      z: 0,
      yaw: -90,
      gender: "boy",
      tags: "face-to-face, eye contact, close-up",
      pose: preset({
        head: rot(8),
        rightUpperArm: rot(30, 10),
        rightLowerArm: rot(60),
        leftUpperArm: rot(10, 10),
      }),
    },
  },
  {
    id: "shoulder-arm",
    rating: "all",
    label: msg`肩を組む`,
    roles: [msg`肩を組む側`, msg`組まれる側`],
    a: {
      x: -0.26,
      z: 0,
      yaw: 0,
      tags: "arm around shoulder, side by side",
      pose: preset({
        head: rot(0, 0, 8),
        leftUpperArm: rot(-20, 62),
        leftLowerArm: rot(25),
        rightUpperArm: rot(0, 8),
      }),
    },
    b: {
      x: 0.26,
      z: 0,
      yaw: 0,
      gender: "boy",
      tags: "arm around shoulder, side by side",
      pose: preset({
        head: rot(0, 0, -8),
        rightUpperArm: rot(-20, 62),
        rightLowerArm: rot(25),
        leftUpperArm: rot(0, 8),
      }),
    },
  },
  {
    id: "wall-slam",
    rating: "all",
    label: msg`壁ドン`,
    roles: [msg`された側`, msg`する側`],
    a: {
      x: -0.2,
      z: 0.1,
      yaw: 90,
      tags: "kabedon, wall slam, blush",
      pose: preset({
        head: rot(12),
        rightUpperArm: rot(30, 12),
        rightLowerArm: rot(100),
        leftUpperArm: rot(30, 12),
        leftLowerArm: rot(100),
      }),
    },
    b: {
      x: 0.28,
      z: 0,
      yaw: -90,
      gender: "boy",
      tags: "kabedon, wall slam, leaning over",
      pose: preset({
        torso: rot(8),
        head: rot(14),
        rightUpperArm: rot(95, 6),
        rightLowerArm: rot(5),
        leftUpperArm: rot(0, 8),
      }),
    },
  },
  {
    id: "head-pat",
    rating: "all",
    label: msg`頭なでなで`,
    roles: [msg`なでられる側`, msg`なでる側`],
    a: {
      x: -0.22,
      z: 0,
      yaw: 90,
      tags: "head pat, headpat, looking up",
      pose: preset({
        head: rot(-14),
        rightUpperArm: rot(10, 10),
        leftUpperArm: rot(10, 10),
      }),
    },
    b: {
      x: 0.22,
      z: 0.04,
      yaw: -90,
      gender: "boy",
      tags: "head pat, headpat, gentle smile",
      pose: preset({
        head: rot(12),
        rightUpperArm: rot(110, 8),
        rightLowerArm: rot(60),
        leftUpperArm: rot(0, 8),
      }),
    },
  },
  {
    id: "back-to-back",
    rating: "all",
    label: msg`背中合わせ`,
    roles: [msg`手前の人`, msg`奥の人`],
    a: {
      x: -0.1,
      z: 0.12,
      yaw: 0,
      tags: "back-to-back, standing",
      pose: preset({
        head: rot(0, 0, 25),
        rightUpperArm: rot(30, 10),
        rightLowerArm: rot(105, 0, -55),
        leftUpperArm: rot(28, 10),
        leftLowerArm: rot(100, 0, -55),
      }),
      hands: { left: "closed", right: "closed" },
    },
    b: {
      x: 0.1,
      z: -0.12,
      yaw: 180,
      gender: "boy",
      tags: "back-to-back, standing",
      pose: preset({
        head: rot(0, 0, -25),
        rightUpperArm: rot(30, 10),
        rightLowerArm: rot(105, 0, -55),
        leftUpperArm: rot(28, 10),
        leftLowerArm: rot(100, 0, -55),
      }),
      hands: { left: "closed", right: "closed" },
    },
  },
  // ---- R18（成人体型の人形だけ） ----
  {
    id: "r18-fellatio",
    rating: "r18",
    label: msg`フェラ`,
    roles: [msg`ひざまずく側`, msg`立つ側`],
    a: {
      x: -0.05,
      z: 0.28,
      yaw: 180,
      tags: "fellatio, oral, kneeling",
      pose: preset({
        torso: rot(18),
        head: rot(-18),
        rightUpperArm: rot(40, 12),
        rightLowerArm: rot(80),
        leftUpperArm: rot(40, 12),
        leftLowerArm: rot(80),
        rightUpperLeg: rot(0, 10),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(0, 10),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: -0.05,
      z: 0,
      yaw: 0,
      gender: "boy",
      tags: "fellatio, oral, standing",
      pose: preset({
        head: rot(14),
        rightUpperArm: rot(10, 20),
        leftUpperArm: rot(-5, 16),
      }),
    },
  },
  {
    id: "r18-missionary",
    rating: "r18",
    label: msg`正常位`,
    roles: [msg`仰向けの側`, msg`上の側`],
    a: {
      x: 0,
      z: 0,
      yaw: 90,
      tags: "missionary, lying on back, spread legs, sex",
      pose: preset({
        body: rot(-90),
        head: rot(0, 0, 18),
        rightUpperArm: rot(10, 38),
        leftUpperArm: rot(60, 12),
        leftLowerArm: rot(90),
        rightUpperLeg: rot(105, 38),
        rightLowerLeg: rot(-110),
        leftUpperLeg: rot(105, 38),
        leftLowerLeg: rot(-110),
      }),
    },
    b: {
      x: 0.62,
      z: 0,
      yaw: -90,
      gender: "boy",
      tags: "missionary, on top, sex",
      pose: preset({
        body: rot(52),
        head: rot(-45),
        rightUpperArm: rot(90, 12),
        leftUpperArm: rot(90, 12),
        rightUpperLeg: rot(55, 12),
        rightLowerLeg: rot(-105),
        leftUpperLeg: rot(55, 12),
        leftLowerLeg: rot(-105),
      }),
    },
  },
  {
    id: "r18-cowgirl",
    rating: "r18",
    label: msg`騎乗位`,
    roles: [msg`上の側`, msg`下の側`],
    a: {
      x: -0.1,
      z: 0,
      yaw: 0,
      tags: "cowgirl position, girl on top, straddling, sex",
      pose: preset({
        torso: rot(-4),
        rightUpperArm: rot(60, 14),
        rightLowerArm: rot(30),
        leftUpperArm: rot(60, 14),
        leftLowerArm: rot(30),
        rightUpperLeg: rot(0, 52),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(0, 52),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: -0.1,
      z: 0,
      y: 0.02,
      yaw: 90,
      gender: "boy",
      tags: "cowgirl position, lying on back, sex",
      pose: preset({
        body: rot(-90),
        head: rot(10),
        rightUpperArm: rot(60, 12),
        rightLowerArm: rot(80),
        leftUpperArm: rot(60, 12),
        leftLowerArm: rot(80),
        rightUpperLeg: rot(0, 12),
        leftUpperLeg: rot(0, 12),
      }),
    },
  },
  {
    id: "r18-doggy",
    rating: "r18",
    label: msg`後背位`,
    roles: [msg`四つん這いの側`, msg`後ろの側`],
    a: {
      x: 0.05,
      z: 0,
      yaw: 90,
      tags: "doggystyle, all fours, from behind, sex",
      pose: preset({
        body: rot(90),
        head: rot(-65, 0, 25),
        rightUpperArm: rot(90, 6),
        leftUpperArm: rot(90, 6),
        rightUpperLeg: rot(90, 8),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(90, 8),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: -0.44,
      z: 0,
      yaw: 90,
      gender: "boy",
      tags: "doggystyle, from behind, kneeling, sex",
      pose: preset({
        torso: rot(18),
        head: rot(-18),
        rightUpperArm: rot(70, 10),
        rightLowerArm: rot(10),
        leftUpperArm: rot(70, 10),
        leftLowerArm: rot(10),
        rightUpperLeg: rot(0, 12),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(0, 12),
        leftLowerLeg: rot(-90),
      }),
    },
  },
  {
    id: "r18-standing-back",
    rating: "r18",
    label: msg`立ちバック`,
    roles: [msg`前かがみの側`, msg`後ろの側`],
    a: {
      x: 0,
      z: 0.1,
      yaw: 0,
      tags: "standing sex, from behind, bent over",
      pose: preset({
        torso: rot(62),
        head: rot(-50),
        rightUpperArm: rot(95, 10),
        rightLowerArm: rot(20),
        leftUpperArm: rot(95, 10),
        leftLowerArm: rot(20),
        rightUpperLeg: rot(10, 6),
        leftUpperLeg: rot(10, 6),
      }),
    },
    b: {
      x: 0,
      z: -0.32,
      yaw: 0,
      gender: "boy",
      tags: "standing sex, from behind",
      pose: preset({
        torso: rot(10),
        head: rot(-6),
        rightUpperArm: rot(48, 10),
        rightLowerArm: rot(25),
        leftUpperArm: rot(48, 10),
        leftLowerArm: rot(25),
        rightUpperLeg: rot(10, 8),
        rightLowerLeg: rot(-18),
        leftUpperLeg: rot(10, 8),
        leftLowerLeg: rot(-18),
      }),
    },
  },
  {
    id: "r18-spooning",
    rating: "r18",
    label: msg`側位`,
    roles: [msg`前の側`, msg`後ろの側`],
    a: {
      x: 0,
      z: 0.14,
      yaw: 0,
      tags: "spooning, lying on side, from behind, sex",
      pose: preset({
        body: rot(0, 90),
        head: rot(0, 0, 10),
        rightUpperArm: rot(70, 8),
        rightLowerArm: rot(60),
        leftUpperArm: rot(60, 10),
        leftLowerArm: rot(60),
        rightUpperLeg: rot(35, 12),
        rightLowerLeg: rot(-75),
        leftUpperLeg: rot(55, 10),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: 0.05,
      z: -0.14,
      yaw: 0,
      gender: "boy",
      tags: "spooning, lying on side, from behind, sex",
      pose: preset({
        body: rot(0, 90),
        head: rot(0, 0, 10),
        rightUpperArm: rot(70, 8),
        rightLowerArm: rot(60),
        leftUpperArm: rot(60, 10),
        leftLowerArm: rot(60),
        rightUpperLeg: rot(35, 12),
        rightLowerLeg: rot(-75),
        leftUpperLeg: rot(55, 10),
        leftLowerLeg: rot(-90),
      }),
    },
  },
  {
    id: "r18-reverse-cowgirl",
    rating: "r18",
    label: msg`背面騎乗位`,
    roles: [msg`上の側`, msg`下の側`],
    a: {
      x: -0.1,
      z: 0,
      yaw: 180,
      tags: "reverse cowgirl position, girl on top, from behind, sex",
      pose: preset({
        torso: rot(10),
        head: rot(-4),
        rightUpperArm: rot(-30, 20),
        rightLowerArm: rot(10),
        leftUpperArm: rot(-30, 20),
        leftLowerArm: rot(10),
        rightUpperLeg: rot(0, 52),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(0, 52),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: -0.1,
      z: 0,
      y: 0.02,
      yaw: 90,
      gender: "boy",
      tags: "reverse cowgirl position, lying on back, sex",
      pose: preset({
        body: rot(-90),
        head: rot(10),
        rightUpperArm: rot(60, 12),
        rightLowerArm: rot(80),
        leftUpperArm: rot(60, 12),
        leftLowerArm: rot(80),
        rightUpperLeg: rot(0, 12),
        leftUpperLeg: rot(0, 12),
      }),
    },
  },
  {
    id: "r18-seated-face",
    rating: "r18",
    label: msg`対面座位`,
    roles: [msg`上に座る側`, msg`座られる側`],
    a: {
      x: -0.12,
      z: 0,
      yaw: 90,
      tags: "face-to-face sitting, straddling, hug, sex",
      pose: preset({
        torso: rot(-4),
        head: rot(6),
        rightUpperArm: rot(95, 30),
        rightLowerArm: rot(40),
        leftUpperArm: rot(95, 30),
        leftLowerArm: rot(40),
        rightUpperLeg: rot(0, 40),
        rightLowerLeg: rot(-90),
        leftUpperLeg: rot(0, 40),
        leftLowerLeg: rot(-90),
      }),
    },
    b: {
      x: 0.14,
      z: 0,
      yaw: -90,
      gender: "boy",
      tags: "face-to-face sitting, sitting, hug, sex",
      pose: preset({
        torso: rot(-6),
        head: rot(-6),
        rightUpperArm: rot(40, 12),
        rightLowerArm: rot(80),
        leftUpperArm: rot(40, 12),
        leftLowerArm: rot(80),
        rightUpperLeg: rot(88, 18),
        rightLowerLeg: rot(-15),
        leftUpperLeg: rot(88, 18),
        leftLowerLeg: rot(-15),
      }),
    },
  },
]

export const findStudioPairPreset = (id: string) =>
  studioPairPresets.find((item) => item.id === id) ?? null

/** 大人の体型の人形か（R18 のポーズに使えるのはこの人形だけ。ちび・セミ・VRM・幼さのある体型・小さい身長は不可） */
export const isAdultDoll = (person: StudioPersonLayer): boolean =>
  (person.characterId === "doll" || person.characterId === "doll-male") &&
  (person.body?.youth ?? 0) <= 0.15 &&
  person.height >= 1.45

/** 人物を大人の体型の人形にする（ちび・セミ・VRM は標準の大人の人形に。幼さは 0 に） */
export const toAdultDoll = (person: StudioPersonLayer): StudioPersonLayer => {
  const characterId =
    person.characterId === "doll-male" || person.gender === "boy"
      ? "doll-male"
      : "doll"
  const isSameDoll = person.characterId === characterId
  return {
    ...person,
    characterId,
    gender: characterId === "doll-male" ? "boy" : "girl",
    height: isSameDoll
      ? Math.max(person.height, 1.5)
      : studioDollHeights[characterId],
    ...(person.body ? { body: { ...person.body, youth: 0 } } : {}),
  }
}

const splitTags = (text: string) =>
  text
    .split(/[,、，]/)
    .map((tag) => tag.trim())
    .filter((tag) => tag !== "")

/** 前のペアポーズが足した言葉を外してから、新しい言葉を足す */
const replaceTags = (current: string, previous: string, next: string) => {
  const old = splitTags(previous)
  const kept = splitTags(current).filter((tag) => !old.includes(tag))
  return [...kept, ...splitTags(next).filter((tag) => !kept.includes(tag))].join(
    ", ",
  )
}

/** 役の体型の組（g = 女性、b = 男性）。合わせ込みの表の引き方 */
const bodyCode = (person: StudioPersonLayer) =>
  person.characterId === "doll-male" || person.gender === "boy" ? "b" : "g"

/** 役の想定の性別（既定は女性。挿入する側・抱く側などは gender: "boy"） */
export const roleGender = (role: StudioPairRole): "girl" | "boy" =>
  role.gender ?? "girl"

/** 人物の性別（人形・VRM の性別。不明は女性として扱う） */
export const personGender = (person: StudioPersonLayer): "girl" | "boy" =>
  bodyCode(person) === "b" ? "boy" : "girl"

/** 合わせ込みを作ったときの身長（女性 1.6m・男性 1.75m） */
const referenceHeight = (code: string) => (code === "b" ? 1.75 : 1.6)

/**
 * 役の位置・関節を、2 人の体型に合わせた値にする。
 * 表の値（位置は基準の身長のとき）を、2 人の身長の和に比例して拡大・縮小する
 */
const fitRole = (
  role: StudioPairRole,
  which: "a" | "b",
  presetId: string,
  holders: { a: StudioPersonLayer; b: StudioPersonLayer },
): StudioPairRole => {
  const codeA = bodyCode(holders.a)
  const codeB = bodyCode(holders.b)
  const fit = studioPairFits[presetId]?.[`${codeA}${codeB}`]?.[which]
  if (!fit) return role
  const scale =
    (holders.a.height + holders.b.height) /
    (referenceHeight(codeA) + referenceHeight(codeB))
  const pose = structuredClone(role.pose)
  for (const [joint, rotation] of Object.entries(fit.joints)) {
    ;(pose as Record<string, JointRotation>)[joint] = { ...rotation }
  }
  return {
    ...role,
    x: fit.x * scale,
    z: fit.z * scale,
    y: fit.y * scale,
    yaw: fit.yaw,
    pose,
  }
}

const applyRole = (
  person: StudioPersonLayer,
  role: StudioPairRole,
  previousTags: string,
): StudioPersonLayer => {
  const hands = person.hands ?? createDefaultHands()
  return {
    ...person,
    transform: {
      ...person.transform,
      position: { x: role.x, y: role.y ?? 0, z: role.z },
      rotation: { ...person.transform.rotation, y: role.yaw },
    },
    pose: structuredClone(role.pose),
    hands: {
      ...hands,
      left: applyHandPreset(hands.left, role.hands?.left ?? "relax"),
      right: applyHandPreset(hands.right, role.hands?.right ?? "relax"),
    },
    prompt: replaceTags(person.prompt, previousTags, role.tags),
  }
}

export type StudioPairResult = {
  scene: StudioScene
  /** R18 のため大人の体型の人形に直した人数 */
  adjusted: number
  /** 人数の上限などで 2 人にできなかった */
  isFailed: boolean
  /** それぞれの人物に足した言葉（次に別のペアポーズを選ぶとき外すため） */
  tags: Record<string, string>
  /** 1 人目にした人物の ID（入れ替えるとき、同じ人物を 1 人目にする） */
  firstId?: string
  /** それぞれの人物が就いた役（a / b） */
  roles?: Record<string, "a" | "b">
}

/**
 * ペアポーズを当てる。選んでいる人物を 1 人目、ほかの人物（なければ新しく足す）を 2 人目にして、
 * それぞれの姿勢・位置・向きにする。R18 のポーズは、大人の体型の人形に直してから当てる
 */
export const applyPairPreset = (
  scene: StudioScene,
  presetId: string,
  previousTags: Record<string, string> = {},
  options: {
    /** true で役を入れ替える（1 人目に役 B、2 人目に役 A） */
    swap?: boolean
    /** 1 人目にする人物（無ければ選んでいる人物） */
    firstId?: string
  } = {},
): StudioPairResult => {
  const failed: StudioPairResult = {
    scene,
    adjusted: 0,
    isFailed: true,
    tags: {},
  }
  const pair = findStudioPairPreset(presetId)
  if (pair === null) return failed
  let next = scene
  let addedId: string | null = null
  const people = () =>
    next.layers.filter(
      (layer): layer is StudioPersonLayer => layer.kind === "person",
    )
  const genderA = roleGender(pair.a)
  const genderB = roleGender(pair.b)
  // 人物の組が、役 A・役 B の想定の性別にいくつ合うか（normal: 1 人目が役 A、swapped: 1 人目が役 B）
  const score = (
    one: StudioPersonLayer,
    other: StudioPersonLayer,
    isSwapped: boolean,
  ) => {
    const [forOne, forOther] = isSwapped
      ? [genderB, genderA]
      : [genderA, genderB]
    return (
      Number(personGender(one) === forOne) +
      Number(personGender(other) === forOther)
    )
  }
  const existing = people()
  const selectedPerson = existing.find((layer) => layer.id === scene.selectedId)
  if (existing.length < 2) {
    // 1 人しかいないとき、2 人目の体型は 1 人目が就かない側の役に合わせる
    const one = selectedPerson ?? existing[0]
    const oneGender = one ? personGender(one) : genderA
    const needed =
      oneGender === genderA ? genderB : oneGender === genderB ? genderA : genderB
    const isMale = needed === "boy"
    const added = createPersonLayer({
      name: `人物 ${countPeople(next) + 1}`,
      characterId: isMale ? "doll-male" : "doll",
      gender: isMale ? "boy" : "girl",
      height: isMale ? studioDollHeights["doll-male"] : studioDollHeights.doll,
    })
    next = addLayer(next, added)
    addedId = added.id
  }
  const list = people()
  if (list.length < 2) return failed
  // 選んでいる人物（新しく足した人物は 2 人目）を 1 人目にする
  const first =
    list.find((layer) => layer.id === options.firstId) ??
    list.find(
      (layer) => layer.id === scene.selectedId && layer.id !== addedId,
    ) ??
    list.find((layer) => layer.id !== addedId) ??
    list[0]
  // 2 人目は、役の性別がいちばん合う人物（同点なら新しく足した人物、次に先に置いた人物）
  const others = list.filter((layer) => layer.id !== first.id)
  const fitScore = (layer: StudioPersonLayer) =>
    Math.max(score(first, layer, false), score(first, layer, true))
  const second =
    others.find((layer) => layer.id === addedId) ??
    others.reduce<StudioPersonLayer | undefined>(
      (best, layer) =>
        best === undefined || fitScore(layer) > fitScore(best) ? layer : best,
      undefined,
    )
  if (!second) return failed
  // 想定の性別に合う向きを自動で選ぶ（役 A が女性・役 B が男性なら、女性→男性でも男性→女性でも役が合う）
  const isAutoSwapped = score(first, second, true) > score(first, second, false)
  let adjusted = 0
  const fixQuietly = (person: StudioPersonLayer) =>
    pair.rating !== "r18" || isAdultDoll(person) ? person : toAdultDoll(person)
  const fix = (person: StudioPersonLayer) => {
    const fixed = fixQuietly(person)
    if (fixed !== person) adjusted += 1
    return fixed
  }
  // R18 の人形の入れ替えを済ませてから、役の体型の組で合わせ込む
  const fixedFirst = fix(first)
  const fixedSecond = fix(second)
  // 入れ替えは、自動で選んだ向きの逆にする
  const isSwapped = isAutoSwapped !== (options.swap === true)
  const holders = isSwapped
    ? { a: fixedSecond, b: fixedFirst }
    : { a: fixedFirst, b: fixedSecond }
  const roleA = fitRole(pair.a, "a", pair.id, holders)
  const roleB = fitRole(pair.b, "b", pair.id, holders)
  const [roleFirst, roleSecond] = isSwapped ? [roleB, roleA] : [roleA, roleB]
  next = updateLayer<StudioPersonLayer>(next, first.id, (layer) =>
    applyRole(fixQuietly(layer), roleFirst, previousTags[first.id] ?? ""),
  )
  next = updateLayer<StudioPersonLayer>(next, second.id, (layer) =>
    applyRole(fixQuietly(layer), roleSecond, previousTags[second.id] ?? ""),
  )
  return {
    scene: { ...next, selectedId: first.id },
    adjusted,
    isFailed: false,
    tags: { [first.id]: roleFirst.tags, [second.id]: roleSecond.tags },
    firstId: first.id,
    roles: isSwapped
      ? { [first.id]: "b", [second.id]: "a" }
      : { [first.id]: "a", [second.id]: "b" },
  }
}
