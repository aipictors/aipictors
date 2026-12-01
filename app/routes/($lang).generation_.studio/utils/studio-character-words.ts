import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { splitPromptTags } from "~/routes/($lang).generation_.studio/utils/studio-generation"

/**
 * 人物の「キャラ・表情（ワードで指定）」のおすすめ。
 * デッサン人形は目・髪が無いので、見た目は言葉でその人の範囲に入れる（押すとタグが入る）
 */
export type StudioWordChip = {
  id: string
  label: MessageDescriptor
  /** アイコン（絵文字） */
  icon: string
  tag: string
}

export const studioExpressionChips: StudioWordChip[] = [
  { id: "smile", label: msg`笑顔`, icon: "😊", tag: "smile" },
  { id: "wink", label: msg`ウィンク`, icon: "😉", tag: "one eye closed" },
  { id: "blush", label: msg`照れ`, icon: "😳", tag: "blush, embarrassed" },
  { id: "surprised", label: msg`驚き`, icon: "😲", tag: "surprised, open mouth" },
  { id: "jitome", label: msg`ジト目`, icon: "😑", tag: "jitome, half-closed eyes" },
  { id: "troubled", label: msg`困り`, icon: "😟", tag: "troubled eyebrows, frown" },
  { id: "angry", label: msg`怒り`, icon: "😠", tag: "angry, v-shaped eyebrows" },
  { id: "tongue", label: msg`舌出し`, icon: "😛", tag: "tongue out" },
  { id: "crying", label: msg`泣き`, icon: "😢", tag: "crying, tears" },
  { id: "expressionless", label: msg`無表情`, icon: "😐", tag: "expressionless" },
]

export const studioLookChips: StudioWordChip[] = [
  { id: "black-long", label: msg`黒髪ロング`, icon: "👩", tag: "black hair, long hair" },
  { id: "silver-long", label: msg`銀髪ロング`, icon: "👱‍♀️", tag: "silver hair, long hair" },
  { id: "blonde-twin", label: msg`金髪ツインテール`, icon: "👧", tag: "blonde hair, twintails" },
  { id: "brown-bob", label: msg`茶髪ボブ`, icon: "🙂", tag: "brown hair, bob cut" },
  { id: "pink-short", label: msg`ピンク髪ショート`, icon: "🌸", tag: "pink hair, short hair" },
  { id: "black-short-boy", label: msg`黒髪短髪（男子）`, icon: "👦", tag: "black hair, short hair" },
  { id: "uniform", label: msg`制服`, icon: "🎒", tag: "school uniform" },
  { id: "casual", label: msg`私服`, icon: "👕", tag: "casual clothes" },
]

const toKeys = (text: string) =>
  splitPromptTags(text).map((tag) => tag.toLowerCase())

/** 言葉の中に、そのチップのタグが全部入っているか */
export const hasWordChip = (prompt: string, chip: StudioWordChip) => {
  const keys = new Set(toKeys(prompt))
  return toKeys(chip.tag).every((tag) => keys.has(tag))
}

/**
 * チップを入れる・外す。表情は 1 つだけにする（ほかの表情のタグは外す）
 */
export const toggleWordChip = (
  prompt: string,
  chip: StudioWordChip,
  group: StudioWordChip[],
): string => {
  const isOn = hasWordChip(prompt, chip)
  const isExclusive = !isOn && group === studioExpressionChips
  const removing = new Set(
    (isExclusive ? group : [chip]).flatMap((item) => toKeys(item.tag)),
  )
  const rest = splitPromptTags(prompt).filter(
    (tag) => !removing.has(tag.toLowerCase()),
  )
  return (isOn ? rest : [...rest, ...splitPromptTags(chip.tag)]).join(", ")
}
