import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 人物の見た目・表情は言葉で指定する（人形に目・髪が無いので）。
 * 言葉はその人の「割り当てるプロンプト」（layer.prompt → regionalPromptsJson）に入る
 */

/** 表情のアイコンの描き方（studio-expression-icon.tsx） */
export type StudioFaceIcon = {
  eyes: "open" | "smile" | "wink" | "half" | "closed" | "wide" | "angry" | "sad"
  mouth: "smile" | "open" | "flat" | "frown" | "tongue" | "small" | "wave"
  blush?: boolean
  tears?: boolean
  sweat?: boolean
}

export type StudioExpressionWord = {
  id: string
  label: MessageDescriptor
  /** プロンプトに入れる言葉 */
  tags: string
  icon: StudioFaceIcon
}

export const studioExpressionWords: StudioExpressionWord[] = [
  {
    id: "smile",
    label: msg`笑顔`,
    tags: "smile",
    icon: { eyes: "smile", mouth: "smile" },
  },
  {
    id: "wink",
    label: msg`ウィンク`,
    tags: "one eye closed, smile",
    icon: { eyes: "wink", mouth: "smile" },
  },
  {
    id: "blush",
    label: msg`照れ`,
    tags: "blush, embarrassed",
    icon: { eyes: "open", mouth: "wave", blush: true },
  },
  {
    id: "surprised",
    label: msg`驚き`,
    tags: "surprised, open mouth",
    icon: { eyes: "wide", mouth: "open" },
  },
  {
    id: "jitome",
    label: msg`ジト目`,
    tags: "half-closed eyes, jitome",
    icon: { eyes: "half", mouth: "flat" },
  },
  {
    id: "troubled",
    label: msg`困り`,
    tags: "troubled eyebrows, nervous smile",
    icon: { eyes: "sad", mouth: "wave", sweat: true },
  },
  {
    id: "angry",
    label: msg`怒り`,
    tags: "angry, frown",
    icon: { eyes: "angry", mouth: "frown" },
  },
  {
    id: "tongue",
    label: msg`舌出し`,
    tags: "tongue out, smile",
    icon: { eyes: "wink", mouth: "tongue" },
  },
  {
    id: "crying",
    label: msg`泣き`,
    tags: "crying, tears",
    icon: { eyes: "closed", mouth: "frown", tears: true },
  },
  {
    id: "expressionless",
    label: msg`無表情`,
    tags: "expressionless",
    icon: { eyes: "open", mouth: "small" },
  },
]

/** 見た目の例（吹き出しのチップ・おまかせ。前の 5 つが髪、後ろが服） */
export const studioLookWords: { label: MessageDescriptor; tags: string }[] = [
  { label: msg`銀髪ロング`, tags: "silver hair, long hair" },
  { label: msg`黒髪ボブ`, tags: "black hair, bob cut" },
  { label: msg`金髪ツインテール`, tags: "blonde hair, twintails" },
  { label: msg`茶髪ポニーテール`, tags: "brown hair, ponytail" },
  { label: msg`ピンク髪ショート`, tags: "pink hair, short hair" },
  { label: msg`制服`, tags: "school uniform" },
  { label: msg`パーカー`, tags: "hoodie" },
  { label: msg`ワンピース`, tags: "white dress" },
  { label: msg`メイド服`, tags: "maid outfit" },
  { label: msg`スーツ`, tags: "suit" },
]

const splitWords = (text: string) =>
  text
    .split(/[,，、]/)
    .map((item) => item.trim())
    .filter((item) => item !== "")

/** 言葉がみんな入っているか */
export const hasWords = (prompt: string, tags: string) => {
  const items = splitWords(prompt)
  return splitWords(tags).every((word) => items.includes(word))
}

/** プロンプト（「, 」区切り）に言葉を足す・外す */
export const toggleWords = (prompt: string, tags: string): string => {
  const items = splitWords(prompt)
  const words = splitWords(tags)
  const next = hasWords(prompt, tags)
    ? items.filter((item) => !words.includes(item))
    : [...items, ...words.filter((word) => !items.includes(word))]
  return next.join(", ")
}

/** 表情の言葉を 1 つだけにする（ほかの表情の言葉を外してから足す） */
export const setExpressionWords = (
  prompt: string,
  expressionId: string | null,
): string => {
  const expressionTags = new Set(
    studioExpressionWords.flatMap((item) => splitWords(item.tags)),
  )
  const items = splitWords(prompt).filter((item) => !expressionTags.has(item))
  const next = studioExpressionWords.find((item) => item.id === expressionId)
  return [...items, ...(next ? splitWords(next.tags) : [])].join(", ")
}

/** 今のプロンプトに入っている表情（言葉が多いものを先に見る: ウィンク = one eye closed, smile） */
export const findExpressionWord = (prompt: string) => {
  const sorted = [...studioExpressionWords].sort(
    (a, b) => splitWords(b.tags).length - splitWords(a.tags).length,
  )
  return sorted.find((item) => hasWords(prompt, item.tags)) ?? null
}
