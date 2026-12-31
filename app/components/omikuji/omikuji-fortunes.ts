import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

export const OMIKUJI_FORTUNE_IDS = [
  "daikichi",
  "kichi",
  "chukichi",
  "shokichi",
  "suekichi",
  "kyo",
] as const

export type OmikujiFortuneId = (typeof OMIKUJI_FORTUNE_IDS)[number]

export type OmikujiDraw = {
  day: string
  /** その人が引いた回数（「N日目」） */
  drawNumber: number
  fortune: string
  coins: number
}

type OmikujiFortune = {
  /** くじに書く文字（どの言語でも同じ） */
  kanji: string
  name: MessageDescriptor
  message: MessageDescriptor
  /** 創作運・出会い運・ひらめき運（5 段階） */
  luck: [creation: number, encounter: number, idea: number]
}

export const OMIKUJI_IMAGE_ORIGIN = "https://assets.aipictors.com/omikuji/v1"

export const OMIKUJI_FORTUNES: Record<OmikujiFortuneId, OmikujiFortune> = {
  daikichi: {
    kanji: "大吉",
    name: msg({ message: "大吉", context: "omikuji" }),
    message: msg`最高の一日！描きたかったあの作品に、今日こそ挑戦してみましょう。`,
    luck: [5, 5, 5],
  },
  kichi: {
    kanji: "吉",
    name: msg({ message: "吉", context: "omikuji" }),
    message: msg`良い流れが来ています。できた作品を見せると、うれしい反応がありそうです。`,
    luck: [4, 5, 4],
  },
  chukichi: {
    kanji: "中吉",
    name: msg({ message: "中吉", context: "omikuji" }),
    message: msg`いつもと違う色や構図を試すと、新しい発見がありそうです。`,
    luck: [4, 3, 5],
  },
  shokichi: {
    kanji: "小吉",
    name: msg({ message: "小吉", context: "omikuji" }),
    message: msg`ひと休みも大切です。温かい飲みものと一緒に、好きな作品を眺めましょう。`,
    luck: [3, 3, 4],
  },
  suekichi: {
    kanji: "末吉",
    name: msg({ message: "末吉", context: "omikuji" }),
    message: msg`あせらなくて大丈夫です。少しずつ続けたことが、あとで実を結びます。`,
    luck: [3, 3, 2],
  },
  kyo: {
    kanji: "凶",
    name: msg({ message: "凶", context: "omikuji" }),
    message: msg`今日はここから上がるだけ！くじを木に結んで、厄を落としましょう。`,
    luck: [2, 2, 3],
  },
}

export const isOmikujiFortuneId = (value: string): value is OmikujiFortuneId =>
  (OMIKUJI_FORTUNE_IDS as readonly string[]).includes(value)

export const toOmikujiFortuneId = (value: string): OmikujiFortuneId =>
  isOmikujiFortuneId(value) ? value : "kichi"

export const toOmikujiImageUrl = (id: OmikujiFortuneId) =>
  `${OMIKUJI_IMAGE_ORIGIN}/${id}.webp`
