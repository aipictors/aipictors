/**
 * ひらがな・カタカナだけの名前をローマ字（ヘボン式）にする。
 * 漢字の読みは推定しない（漢字が 1 文字でも入っていれば null）。ライブラリは使わない
 */

const BASE: Record<string, string> = {
  あ: "a",
  い: "i",
  う: "u",
  え: "e",
  お: "o",
  か: "ka",
  き: "ki",
  く: "ku",
  け: "ke",
  こ: "ko",
  さ: "sa",
  し: "shi",
  す: "su",
  せ: "se",
  そ: "so",
  た: "ta",
  ち: "chi",
  つ: "tsu",
  て: "te",
  と: "to",
  な: "na",
  に: "ni",
  ぬ: "nu",
  ね: "ne",
  の: "no",
  は: "ha",
  ひ: "hi",
  ふ: "fu",
  へ: "he",
  ほ: "ho",
  ま: "ma",
  み: "mi",
  む: "mu",
  め: "me",
  も: "mo",
  や: "ya",
  ゆ: "yu",
  よ: "yo",
  ら: "ra",
  り: "ri",
  る: "ru",
  れ: "re",
  ろ: "ro",
  わ: "wa",
  を: "o",
  ん: "n",
  が: "ga",
  ぎ: "gi",
  ぐ: "gu",
  げ: "ge",
  ご: "go",
  ざ: "za",
  じ: "ji",
  ず: "zu",
  ぜ: "ze",
  ぞ: "zo",
  だ: "da",
  ぢ: "ji",
  づ: "zu",
  で: "de",
  ど: "do",
  ば: "ba",
  び: "bi",
  ぶ: "bu",
  べ: "be",
  ぼ: "bo",
  ぱ: "pa",
  ぴ: "pi",
  ぷ: "pu",
  ぺ: "pe",
  ぽ: "po",
  ゔ: "vu",
  ぁ: "a",
  ぃ: "i",
  ぅ: "u",
  ぇ: "e",
  ぉ: "o",
}

/** 小さい や・ゆ・よ との組み合わせ（きゃ → kya） */
const YOON_ROOT: Record<string, string> = {
  き: "k",
  ぎ: "g",
  し: "sh",
  じ: "j",
  ち: "ch",
  ぢ: "j",
  に: "n",
  ひ: "h",
  び: "b",
  ぴ: "p",
  み: "m",
  り: "r",
  ゔ: "v",
}
const YOON_VOWEL: Record<string, string> = { ゃ: "a", ゅ: "u", ょ: "o" }

/** 外来語の小さい母音との組み合わせ（ふぁ → fa、てぃ → ti） */
const SPECIAL: Record<string, string> = {
  ふぁ: "fa",
  ふぃ: "fi",
  ふぇ: "fe",
  ふぉ: "fo",
  てぃ: "ti",
  でぃ: "di",
  とぅ: "tu",
  どぅ: "du",
  うぃ: "wi",
  うぇ: "we",
  うぉ: "wo",
  しぇ: "she",
  じぇ: "je",
  ちぇ: "che",
  ゔぁ: "va",
  ゔぃ: "vi",
  ゔぇ: "ve",
  ゔぉ: "vo",
}

const MACRON: Record<string, string> = {
  a: "ā",
  i: "ī",
  u: "ū",
  e: "ē",
  o: "ō",
}

const KANA = /[ぁ-ゖァ-ヺーゝゞヽヾ]/u
const HAN = /[\p{Script=Han}]/u
const NON_KANA_JAPANESE = /[\p{Script=Han}々〆]/u

/** カタカナをひらがなにそろえる（ー はそのまま） */
const toHiragana = (text: string) =>
  text.replace(/[ァ-ヶ]/gu, (ch) =>
    String.fromCharCode(ch.charCodeAt(0) - 0x60),
  )

const romanizeWord = (hira: string): string => {
  let out = ""
  let doubleNext = false
  for (let i = 0; i < hira.length; i++) {
    const ch = hira[i] as string
    if (ch === "っ") {
      doubleNext = true
      continue
    }
    if (ch === "ー") {
      const last = out[out.length - 1]
      if (last && MACRON[last]) out = out.slice(0, -1) + MACRON[last]
      continue
    }
    const next = hira[i + 1]
    let roman: string | undefined
    if (next !== undefined && SPECIAL[ch + next]) {
      roman = SPECIAL[ch + next]
      i++
    } else if (
      next !== undefined &&
      YOON_VOWEL[next] &&
      YOON_ROOT[ch] !== undefined
    ) {
      const root = YOON_ROOT[ch] as string
      const vowel = YOON_VOWEL[next] as string
      // しゃ → sha、じゃ → ja、ちゃ → cha（y は入れない）
      roman =
        root.length === 2 || root === "j" ? root + vowel : `${root}y${vowel}`
      i++
    } else {
      roman = BASE[ch]
    }
    if (roman === undefined) {
      out += ch
      continue
    }
    if (doubleNext) {
      // っち → tchi、それ以外は子音を重ねる
      out += roman.startsWith("ch") ? `t${roman}` : (roman[0] as string) + roman
      doubleNext = false
    } else if (ch === "ん") {
      // ん の後ろが母音・y のとき n' にして読み間違いを防ぐ
      out += "n"
      const nextRoman = next !== undefined ? BASE[next] : undefined
      if (
        nextRoman !== undefined &&
        /^[aiueoy]/.test(nextRoman) &&
        next !== "ん"
      ) {
        out += "'"
      }
    } else {
      out += roman
    }
  }
  return out
}

/**
 * ひらがな・カタカナ（と英数字・記号）だけの名前をローマ字にする。
 * かなが 1 文字も無い・漢字が入っている名前は null（読みを推定しない）
 */
export const toRomajiFromKana = (name: string): string | null => {
  const trimmed = name.normalize("NFKC").trim()
  if (trimmed.length === 0) return null
  if (HAN.test(trimmed) || NON_KANA_JAPANESE.test(trimmed)) return null
  if (!KANA.test(trimmed)) return null

  const words = toHiragana(trimmed)
    .split(/[\s・･·]+/u)
    .filter((word) => word.length > 0)
    .map((word) => {
      // 英数字のままの部分はそのまま、かなの部分だけ変える
      const romanized = word
        .split(/([ぁ-ゖゝゞー]+)/u)
        .map((part) =>
          KANA.test(part) && /^[ぁ-ゖゝゞー]+$/u.test(part)
            ? romanizeWord(part)
            : part,
        )
        .join("")
      return romanized.charAt(0).toUpperCase() + romanized.slice(1)
    })
  const result = words.join(" ").trim()
  return result.length > 0 ? result : null
}
