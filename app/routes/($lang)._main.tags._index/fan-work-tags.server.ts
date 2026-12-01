import data from "~/routes/($lang)._main.tags._index/fan-work-tags.server.json"
import { isFeaturableSensitiveTag } from "~/utils/sensitive-tag-filter"

/**
 * 二次創作（既存の作品名・キャラ名）のタグ。作品ごとにまとめた表（fan-work-tags.server.json）から選ぶ。
 *
 * 表は直近 1 年の作品のタグのうち、5 人以上が使った作品名・キャラ名を 1 回だけ AI（gemini-3.1-flash-lite）で仕分けたもの
 * （作り方と作り直し: aipictors-system の lib/fan-work-names.json と同じ材料。2026-12-01）。
 * 件数は表を作った時点の直近 1 年の数で、表示のたびに DB は読まない
 */

type FanWorkTag = {
  name: string
  kind: "series" | "char"
  g: number
  r: number
}
type FanWorkGroup = { title: string; g: number; r: number; tags: FanWorkTag[] }

export type FanWorkTagGroup = {
  title: string
  /** 開くタグ（作品名のタグのうちいちばん多いもの） */
  mainTag: string
  worksCount: number
  /** 作品名の別表記とキャラ名（多い順） */
  tags: { name: string; kind: "series" | "char" }[]
}

/** 一覧に出す作品の最低件数 */
const MIN_WORKS = 10

export const loadFanWorkTagGroups = (isSensitive: boolean): FanWorkTagGroup[] =>
  (data.groups as FanWorkGroup[])
    .flatMap((group) => {
      const count = (tag: { g: number; r: number }) =>
        isSensitive ? tag.r : tag.g
      const tags = group.tags
        .filter((tag) => count(tag) > 0)
        .filter((tag) => !isSensitive || isFeaturableSensitiveTag(tag.name))
        .sort((a, b) => count(b) - count(a))
      const main = tags.find((tag) => tag.kind === "series") ?? tags[0]
      const worksCount = count(group)
      if (main === undefined || worksCount < MIN_WORKS) return []
      return [
        {
          title: group.title,
          mainTag: main.name,
          worksCount,
          tags: tags
            .filter((tag) => tag.name !== main.name)
            .slice(0, 8)
            .map((tag) => ({ name: tag.name, kind: tag.kind })),
        },
      ]
    })
    .sort((a, b) => b.worksCount - a.worksCount)
