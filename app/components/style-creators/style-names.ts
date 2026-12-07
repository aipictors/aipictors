import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 絵柄・テイストの id（API の creatorStyles / StyleCreatorNode.styles）→ 表示名
 * 並びは /styles のテイストの選択肢の順
 */
export const STYLE_NAMES: { id: string; name: MessageDescriptor }[] = [
  // 作品の 8 割以上がイラストの作家（リアル寄りの作家を出さない）。カードのテイストには出ない
  { id: "illust", name: msg`イラスト・アニメ調` },
  { id: "painterly", name: msg`水彩・厚塗り・絵画調` },
  { id: "real", name: msg`リアル・実写調` },
  { id: "chibi", name: msg`ちびキャラ・デフォルメ` },
  { id: "monochrome", name: msg`白黒・線画` },
  { id: "manga", name: msg`漫画・4コマ` },
  { id: "scenery", name: msg`風景・背景` },
  { id: "kemono", name: msg`ケモノ・獣人` },
  { id: "mecha", name: msg`メカ・ロボ・SF` },
  { id: "male", name: msg`男性キャラ・おじさん` },
  { id: "animal", name: msg`動物・いきもの` },
  { id: "retro", name: msg`レトロ・昭和` },
  { id: "dark", name: msg`ダーク・ホラー` },
  { id: "pixel", name: msg`ドット絵` },
]

const STYLE_NAME_MAP = new Map(STYLE_NAMES.map((s) => [s.id, s.name]))

export const findStyleName = (id: string) => STYLE_NAME_MAP.get(id) ?? null

export const isKnownStyle = (id: string | null | undefined): id is string =>
  typeof id === "string" && STYLE_NAME_MAP.has(id)
