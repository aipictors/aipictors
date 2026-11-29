/**
 * 文の ID。日本語と英語の組から作る（同じ日本語に別の英語を当てている文は別の文になる）。
 * ビルド（scripts/i18n/vite-plugin.ts）・抜き出し（scripts/i18n/extract.ts）・実行時（runtime.ts）で同じものを使う。
 *
 * 変数入りの文は、変数を {0} {1}… に置き換えた形から作る。
 */
export const messageId = (ja: string, en: string): string => {
  const text = `${ja}\u0004${en}`
  // cyrb53（速く、偏りが少ない 53 ビットのハッシュ）。上位 36 ビットを 7 文字の 36 進数にする
  let h1 = 0xdeadbeef
  let h2 = 0x41c6ce57
  for (let i = 0; i < text.length; i++) {
    const ch = text.charCodeAt(i)
    h1 = Math.imul(h1 ^ ch, 2654435761)
    h2 = Math.imul(h2 ^ ch, 1597334677)
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507)
  h1 ^= Math.imul(h2 ^ (h2 >>> 13), 3266489909)
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507)
  h2 ^= Math.imul(h1 ^ (h1 >>> 13), 3266489909)
  const value = 4294967296 * (2097151 & h2) + (h1 >>> 0)
  return Math.floor(value / 131072)
    .toString(36)
    .padStart(7, "0")
    .slice(-7)
}
