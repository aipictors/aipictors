import {
  isOmikujiFortuneId,
  type OmikujiFortuneId,
} from "~/components/omikuji/omikuji-fortunes"

const MAX_DAY = 9999

export type OmikujiShare = { fortune: OmikujiFortuneId; drawNumber: number }

/** 結果のページの URL の最後（daikichi-1）。キャッシュがクエリ文字列を見ないので、パスに入れる */
export const toOmikujiShareKey = (share: OmikujiShare) =>
  `${share.fortune}-${Math.min(Math.max(1, share.drawNumber), MAX_DAY)}`

export const parseOmikujiShareKey = (
  key: string | undefined,
): OmikujiShare | null => {
  const matched = /^([a-z]+)-([1-9]\d{0,3})$/.exec(key ?? "")
  if (matched === null || !isOmikujiFortuneId(matched[1])) return null
  return { fortune: matched[1], drawNumber: Number(matched[2]) }
}

/** X などに出る画像（card.aipictors.com の Worker、aipictors-share-card の src/omikuji.ts） */
export const toOmikujiCardUrl = (share: OmikujiShare) =>
  `https://card.aipictors.com/omikuji/v1/${toOmikujiShareKey(share)}.png`

export const toXIntentUrl = (text: string, url: string) => {
  const intent = new URL("https://x.com/intent/post")
  intent.searchParams.set("text", text)
  intent.searchParams.set("url", url)
  return intent.toString()
}
