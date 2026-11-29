/**
 * 「ぴくたーちゃんラン」のステージの名前と長さ。
 * 画面（three.js を読み込まない側）からも使うので、ステージの作りとは別のファイルにしている
 */

import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/** 1 つのステージの長さ（m） */
export const PICTOR_RUN_STAGE_LENGTH = 80

/**
 * ステージ（走る順）。id は絵や曲のファイルに付けている番号で、あとから足したステージは大きい番号になる
 * （順番を入れ替えても、ファイルの名前は変えなくてよい）
 */
export const PICTOR_RUN_STAGES: readonly {
  id: number
  name: MessageDescriptor
}[] = [
  { id: 1, name: msg`はじまりの草原` },
  { id: 14, name: msg`じゃがいも畑` },
  { id: 2, name: msg`さくら並木` },
  { id: 3, name: msg`まぶしい海辺` },
  { id: 4, name: msg`夕やけの砂漠` },
  { id: 5, name: msg`きのこの森` },
  { id: 6, name: msg`雪の村` },
  { id: 7, name: msg`夜のネオン街` },
  { id: 15, name: msg`デジタルワールド` },
  { id: 8, name: msg`おかしの国` },
  { id: 9, name: msg`紅葉の里` },
  { id: 10, name: msg`海の底` },
  { id: 11, name: msg`溶岩の火山` },
  { id: 12, name: msg`星の世界` },
  { id: 13, name: msg`空の美術館` },
]

/** ステージの絵のファイル名に付ける番号（2 けた） */
export const toPictorRunStageFile = (stage: { id: number }) =>
  String(stage.id).padStart(2, "0")

/** 走る順に並べ替える（items は id の順 = 作った順に並んだもの） */
export const inPictorRunStageOrder = <T>(items: readonly T[]): T[] =>
  PICTOR_RUN_STAGES.map((stage) => items[stage.id - 1])

/** 走った距離から、今いるステージ（0 始まりの通し番号。1 周したあとも数え続ける） */
export const toPictorRunStage = (distance: number) =>
  Math.max(0, Math.floor(distance / PICTOR_RUN_STAGE_LENGTH))

export const toPictorRunStageName = (stage: number) =>
  PICTOR_RUN_STAGES[stage % PICTOR_RUN_STAGES.length]
