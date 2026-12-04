/**
 * 「〇〇さんが好きな人はこちらもフォローしています」のサムネイル（3 枚）
 * R18 モードでは R18 の作品を先に出し、足りない分を全年齢の作品で埋める（R18 を投稿していない人も空にしない）
 */
export function pickFollowSuggestionThumbnails<T extends { id: string }>(
  params: {
    works: T[]
    sensitiveWorks?: T[] | null
    isR18: boolean
  },
  count = 3,
): T[] {
  if (!params.isR18) return params.works.slice(0, count)
  const picked: T[] = []
  for (const work of [...(params.sensitiveWorks ?? []), ...params.works]) {
    if (picked.length >= count) break
    if (!picked.some((item) => item.id === work.id)) picked.push(work)
  }
  return picked
}
