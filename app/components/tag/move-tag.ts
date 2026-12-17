/**
 * タグの並びで from 番目のタグを to 番目へ動かした新しい並びを返す
 * （範囲の外や同じ位置のときは元の並びのまま）
 */
export function moveTag<T>(tags: T[], from: number, to: number): T[] {
  if (
    from === to ||
    from < 0 ||
    to < 0 ||
    from >= tags.length ||
    to >= tags.length
  ) {
    return tags
  }
  const next = [...tags]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  return next
}
