/**
 * 日本語・英語以外の言語の訳（app/locales/<言語>/messages.po）を作る・入れる・確かめる（docs/i18n.md の段階 4）。
 *
 *   bun scripts/i18n/translate-po.ts tm <言語> <下訳の JSON>          # 以前の別方式の訳（messageId(日本語, 英語) → 訳）から引ける分を入れる
 *   bun scripts/i18n/translate-po.ts export <言語> <出力先> [--size 200]  # 訳のない文を JSON に分けて書き出す
 *   bun scripts/i18n/translate-po.ts review-export <言語> <出力先> [--size 250]  # 入っている訳を見直す用に全部書き出す（current に今の訳）
 *   bun scripts/i18n/translate-po.ts import <言語> <訳の JSON>...       # 訳（{ キー: 訳 }）を確かめて入れる
 *   bun scripts/i18n/translate-po.ts check-file <言語> <書き出した JSON> <訳の JSON>... [--changed-only]  # 訳の JSON を PO に入れる前に確かめる（--changed-only は直した文だけの JSON）
 *   bun scripts/i18n/translate-po.ts normalize <言語>                    # 入っている訳の表記を用語集にそろえる
 *   bun scripts/i18n/translate-po.ts verify [言語...]                    # 全部の訳の変数・形・かなの残り・用語集を確かめる
 *
 * 書き込んだあとは bun run i18n:extract で PO の形を整える。
 */
import { createHash } from "node:crypto"
import {
  existsSync,
  mkdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { join } from "node:path"
import { compileMessage } from "@lingui/message-utils/compileMessage"
import { LOCALES } from "../../app/lib/i18n/locales"
import { entryKey, type PoEntry, readPo, writePoTranslations } from "./po-file"

const ROOT = join(import.meta.dir, "..", "..")

/** 訳を作る言語（日本語・英語以外。app/lib/i18n/locales.ts の一覧から） */
export const TRANSLATED_LOCALES: string[] = LOCALES.map(
  (locale) => locale.code,
).filter((code) => code !== "ja" && code !== "en")
export const poPath = (locale: string) =>
  join(ROOT, "app", "locales", locale, "messages.po")
const GLOSSARY_PATH = join(import.meta.dir, "glossary.json")

/** export・import で文を指すキー（msgctxt と msgid から作る短い ID） */
export const shortKey = (entry: { context: string | null; msgid: string }) =>
  createHash("sha1").update(entryKey(entry)).digest("hex").slice(0, 10)

/** 表示したときに埋める変数の名前（plural・select の中も含む）と、plural・select の形 */
const describeMessage = (message: string) => {
  const names = new Set<string>()
  const shapes: string[] = []
  // 解釈した文は「文字列か、変数 [名前, 形?, 選択肢?] の並び」。選択肢の中も同じ並び
  const walk = (tokens: unknown) => {
    if (!Array.isArray(tokens)) return
    for (const token of tokens) {
      if (!Array.isArray(token)) continue
      const [name, format, options] = token as [
        string,
        string?,
        Record<string, unknown>?,
      ]
      names.add(name)
      if (!format) continue
      shapes.push(`${name}:${format}`)
      if (options && typeof options === "object") {
        for (const value of Object.values(options)) walk(value)
      }
    }
  }
  const compiled = compileMessage(message)
  walk(compiled)
  return { names: [...names].sort(), shapes: shapes.sort(), compiled }
}

/** <0>…</0> のようなタグ（並びは訳で変わってよいので、数だけ比べる） */
const tagsOf = (message: string) =>
  (message.match(/<\/?\d+\s*\/?>/g) ?? []).sort().join(" ")

/**
 * 訳が元の文と同じ変数・タグ・plural の形を持つか。問題があれば理由を返す
 */
export const checkTranslation = (msgid: string, translation: string) => {
  if (translation.trim() === "" && msgid.trim() !== "") return "訳が空"
  let source: ReturnType<typeof describeMessage>
  let target: ReturnType<typeof describeMessage>
  try {
    source = describeMessage(msgid)
  } catch {
    return null // 元の文を解釈できないもの（ないはず）は比べない
  }
  try {
    target = describeMessage(translation)
  } catch (error) {
    return `解釈できない: ${(error as Error).message}`
  }
  if (source.names.join(",") !== target.names.join(",")) {
    return `変数が違う: ${source.names.join(",")} → ${target.names.join(",")}`
  }
  if (source.shapes.join(",") !== target.shapes.join(",")) {
    return `plural・select の形が違う: ${source.shapes.join(",")} → ${target.shapes.join(",")}`
  }
  if (tagsOf(msgid) !== tagsOf(translation)) return "タグが違う"
  return null
}

/**
 * 訳の表記をそろえる（用語集の固定の表記）。下訳には日本語のまま残ったマスコットの名前・中黒があった
 */
export const glossary = JSON.parse(readFileSync(GLOSSARY_PATH, "utf8")) as {
  fixed: { ja: string; [locale: string]: string }[]
  keepJapanese: string[]
  terms: { ja: string; [locale: string]: string }[]
  style: Record<string, string>
}

/** 日本語のまま残してよいもの（改ページの記号・タグ名）を除いた文 */
export const withoutKeptJapanese = (text: string) =>
  glossary.keepJapanese.reduce((rest, kept) => rest.split(kept).join(""), text)

export const normalizeTranslation = (locale: string, text: string) => {
  // 日本語のまま残すもの（#ぴくたーちゃん のタグなど）は置き換えない
  const kept: string[] = []
  let next = glossary.keepJapanese.reduce(
    (rest, item) => rest.split(item).join(`\uE000${kept.push(item) - 1}\uE000`),
    text,
  )
  next = next.replace(/ぴくたーちゃん/g, "Pictor-chan")
  // 中国語の文では中黒を使わない
  // （行頭の箇条書きの・は残す）
  if (locale === "zh-Hant" || locale === "zh-Hans") {
    next = next.replace(/(?<=\S)[ \t]*・[ \t]*(?=\S)/g, "、")
  }
  // コインは「金幣」「金币」（免費金幣・進階金幣）。「幣」だけ・「代幣」にしない（貨幣はそのまま）
  if (locale === "zh-Hant") {
    next = next.replace(/(?<![金貨])代?幣/g, "金幣")
  }
  if (locale === "zh-Hans") {
    next = next.replace(/(?<![金货])代?币/g, "金币")
  }
  return next.replace(
    /\uE000(\d+)\uE000/g,
    (_, index: string) => kept[Number(index)],
  )
}

/** 訳に残った日本語のかな（マスコットの名前などの訳し忘れ） */
export const KANA = /[\u3040-\u309f\u30a0-\u30fa\u30fc-\u30ff]/

/** 漢字（中国語以外の訳に残っていれば訳し忘れ） */
const KANJI = /[\u3400-\u9fff]/

/** 訳に日本語が残っていれば理由（かな。中国語以外は漢字も） */
export const leftoverJapanese = (locale: string, translation: string) => {
  const text = withoutKeptJapanese(translation)
  if (KANA.test(text)) return "かなが残っている"
  if (!locale.startsWith("zh") && KANJI.test(text)) return "漢字が残っている"
  return null
}

const enMessages = () => {
  const map = new Map<string, string>()
  for (const entry of readPo(poPath("en"))) {
    if (!entry.obsolete) map.set(entryKey(entry), entry.msgstr)
  }
  return map
}

const activeEntries = (locale: string) =>
  readPo(poPath(locale)).filter((entry) => !entry.obsolete)

// ---- 以前の別方式の訳（archive/i18n-multilang の app/i18n/catalogs/*.json）----

/** archive/i18n-multilang の app/i18n/message-id.ts と同じ（日本語と英語の組の ID） */
const legacyMessageId = (ja: string, en: string): string => {
  const text = `${ja}\u0004${en}`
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

/**
 * Lingui の文を以前の方式の形にする。以前はテンプレートの変数を、それぞれの文の中の順に {0} {1}… にしていた。
 * plural・select や '{ のエスケープがある文は以前の方式にないので null
 */
const toLegacyText = (message: string) => {
  if (/'[{}]|''/.test(message)) return null
  const names: string[] = []
  let failed = false
  const text = message.replace(/\{([^{}]*)\}/g, (_, inner: string) => {
    if (!/^\w+$/.test(inner)) failed = true
    names.push(inner)
    return `{${names.length - 1}}`
  })
  if (failed || /[{}]/.test(text.replace(/\{\d+\}/g, ""))) return null
  return { text, names }
}

const runTm = (locale: string, tmPath: string) => {
  const tm = JSON.parse(readFileSync(tmPath, "utf8")) as Record<string, string>
  const en = enMessages()
  const translations = new Map<string, string>()
  let rejected = 0
  for (const entry of activeEntries(locale)) {
    if (entry.msgstr !== "") continue
    const enText = en.get(entryKey(entry))
    if (!enText) continue
    const ja = toLegacyText(entry.msgid)
    const english = toLegacyText(enText)
    if (!ja || !english) continue
    const legacy = tm[legacyMessageId(ja.text, english.text)]
    if (typeof legacy !== "string" || legacy.trim() === "") continue
    // 以前の訳の {n} は英語の文の n 番目の変数
    let broken = false
    const converted = legacy.replace(/\{(\d+)\}/g, (_, index: string) => {
      const name = english.names[Number(index)]
      if (name === undefined) broken = true
      return `{${name}}`
    })
    // 以前の方式では { } はただの文字だった。Lingui では変数になるので、残っていれば使わない
    if (broken || /[{}]/.test(converted.replace(/\{\w+\}/g, ""))) {
      rejected++
      continue
    }
    const translation = normalizeTranslation(locale, converted)
    if (
      checkTranslation(entry.msgid, translation) !== null ||
      leftoverJapanese(locale, translation) !== null
    ) {
      rejected++
      continue
    }
    translations.set(entryKey(entry), translation)
  }
  const written = writePoTranslations(poPath(locale), translations)
  console.log(
    `${locale}: 下訳から ${written} 件（変数が合わず使わなかった ${rejected} 件）`,
  )
}

// ---- 書き出し・取り込み ----

const placeholderHints = (entry: PoEntry) =>
  entry.comments
    .filter((comment) => comment.startsWith("placeholder "))
    .map((comment) => comment.replace(/^placeholder /, ""))

const runExport = (
  locale: string,
  outDir: string,
  size: number,
  review = false,
) => {
  const en = enMessages()
  const pending = activeEntries(locale).filter(
    (entry) => review || entry.msgstr === "",
  )
  // 同じ画面の文が同じ組に入るように、使っているファイルの順に並べる
  pending.sort((a, b) =>
    (a.references[0] ?? "").localeCompare(b.references[0] ?? ""),
  )
  mkdirSync(outDir, { recursive: true })
  let batch = 0
  for (let i = 0; i < pending.length; i += size) {
    const items: Record<string, unknown> = {}
    for (const entry of pending.slice(i, i + size)) {
      items[shortKey(entry)] = {
        ja: entry.msgid,
        en: en.get(entryKey(entry)) ?? "",
        ...(entry.context ? { context: entry.context } : {}),
        ...(placeholderHints(entry).length > 0
          ? { placeholders: placeholderHints(entry) }
          : {}),
        file: (entry.references[0] ?? "").replace(/^app\/routes\//, ""),
        ...(review ? { current: entry.msgstr } : {}),
      }
    }
    batch++
    writeFileSync(
      join(outDir, `${locale}-${String(batch).padStart(3, "0")}.json`),
      `${JSON.stringify(items, null, 1)}\n`,
    )
  }
  console.log(
    `${locale}: ${review ? "" : "訳のない "}${pending.length} 件を ${batch} 個に分けて ${outDir} へ`,
  )
}

const runImport = (locale: string, files: string[]) => {
  const byKey = new Map(
    activeEntries(locale).map((entry) => [shortKey(entry), entry]),
  )
  const translations = new Map<string, string>()
  const problems: string[] = []
  for (const file of files) {
    const json = JSON.parse(readFileSync(file, "utf8")) as Record<
      string,
      unknown
    >
    for (const [key, value] of Object.entries(json)) {
      const entry = byKey.get(key)
      if (!entry || typeof value !== "string") continue
      // 前後の空白は元の文にそろえる（文の断片をつなげる画面があるため）
      const lead = entry.msgid.match(/^\s*/)?.[0] ?? ""
      const trail = entry.msgid.match(/\s*$/)?.[0] ?? ""
      const translation = `${lead}${normalizeTranslation(locale, value.trim())}${trail}`
      const problem = checkTranslation(entry.msgid, translation)
      if (problem) {
        problems.push(
          `${key}\t${problem}\t${entry.msgid.slice(0, 40).replace(/\n/g, " ")}`,
        )
        continue
      }
      translations.set(entryKey(entry), translation)
    }
  }
  const written = writePoTranslations(poPath(locale), translations)
  console.log(
    `${locale}: ${written} 件を入れた（入れなかった ${problems.length} 件）`,
  )
  if (problems.length > 0) {
    writeFileSync(
      `/tmp/i18n-import-${locale}-problems.txt`,
      problems.join("\n"),
    )
    console.log(`  理由: /tmp/i18n-import-${locale}-problems.txt`)
  }
}

/** 用語集の固定の表記（サービス名など）が訳に入っているか */
const checkGlossary = (locale: string, entries: PoEntry[]) => {
  const problems: string[] = []
  for (const term of glossary.fixed) {
    const expected = term[locale]
    if (!expected) continue
    for (const entry of entries) {
      if (
        entry.msgstr !== "" &&
        withoutKeptJapanese(entry.msgid).includes(term.ja) &&
        !entry.msgstr.includes(expected)
      ) {
        problems.push(
          `${term.ja} → ${expected}: ${entry.msgid.slice(0, 40).replace(/\n/g, " ")}`,
        )
      }
    }
  }
  return problems
}

/** 書き出した JSON と訳の JSON を突き合わせる（PO には書かない。訳す人が自分で確かめる用） */
const runCheckFile = (
  locale: string,
  inputPath: string,
  outputPaths: string[],
  changedOnly = false,
) => {
  const input = JSON.parse(readFileSync(inputPath, "utf8")) as Record<
    string,
    { ja: string }
  >
  const output: Record<string, unknown> = {}
  for (const path of outputPaths) {
    Object.assign(output, JSON.parse(readFileSync(path, "utf8")))
  }
  const problems: string[] = []
  for (const [key, item] of Object.entries(input)) {
    const value = output[key]
    if (typeof value !== "string") {
      if (changedOnly && value === undefined) continue
      problems.push(`${key}\t訳がない`)
      continue
    }
    const translation = normalizeTranslation(locale, value)
    const problem =
      checkTranslation(item.ja, translation) ??
      leftoverJapanese(locale, translation)
    if (problem) problems.push(`${key}\t${problem}`)
  }
  console.log(problems.length === 0 ? "OK" : problems.slice(0, 50).join("\n"))
  if (problems.length > 0) {
    console.log(`問題 ${problems.length} 件`)
    process.exit(1)
  }
}

/** 入っている訳の表記をそろえ直す */
const runNormalize = (locale: string) => {
  const translations = new Map<string, string>()
  for (const entry of activeEntries(locale)) {
    const next = normalizeTranslation(locale, entry.msgstr)
    if (entry.msgstr !== "" && next !== entry.msgstr) {
      translations.set(entryKey(entry), next)
    }
  }
  console.log(
    `${locale}: ${writePoTranslations(poPath(locale), translations)} 件をそろえた`,
  )
}

const runVerify = (locales: string[]) => {
  let total = 0
  for (const locale of locales) {
    const entries = activeEntries(locale)
    const problems: string[] = []
    for (const entry of entries) {
      const problem =
        entry.msgstr === ""
          ? "訳がない"
          : (checkTranslation(entry.msgid, entry.msgstr) ??
            leftoverJapanese(locale, entry.msgstr))
      if (problem)
        problems.push(
          `${shortKey(entry)}\t${problem}\t${entry.msgid.slice(0, 40).replace(/\n/g, " ")}`,
        )
    }
    const glossaryProblems = checkGlossary(locale, entries)
    console.log(
      `${locale}: ${entries.length} 件中、問題 ${problems.length} 件、用語集と違う ${glossaryProblems.length} 件`,
    )
    if (problems.length + glossaryProblems.length > 0) {
      writeFileSync(
        `/tmp/i18n-verify-${locale}.txt`,
        [...problems, ...glossaryProblems].join("\n"),
      )
      console.log(`  一覧: /tmp/i18n-verify-${locale}.txt`)
    }
    if (problems.length + glossaryProblems.length === 0) {
      const path = `/tmp/i18n-verify-${locale}.txt`
      if (existsSync(path)) rmSync(path)
    }
    total += problems.length
  }
  if (total > 0) process.exit(1)
}

if (import.meta.main) {
  const [command, ...args] = process.argv.slice(2)
  const sizeIndex = args.indexOf("--size")
  const size = sizeIndex === -1 ? 200 : Number(args.splice(sizeIndex, 2)[1])
  const changedOnlyIndex = args.indexOf("--changed-only")
  if (changedOnlyIndex !== -1) args.splice(changedOnlyIndex, 1)

  if (command === "tm" && args.length === 2) {
    runTm(args[0], args[1])
  } else if (command === "export" && args.length === 2) {
    runExport(args[0], args[1], size)
  } else if (command === "review-export" && args.length === 2) {
    runExport(args[0], args[1], size, true)
  } else if (command === "import" && args.length >= 2) {
    runImport(args[0], args.slice(1))
  } else if (command === "check-file" && args.length >= 3) {
    runCheckFile(args[0], args[1], args.slice(2), changedOnlyIndex !== -1)
  } else if (command === "normalize" && args.length === 1) {
    runNormalize(args[0])
  } else if (command === "verify") {
    runVerify(args.length > 0 ? args : TRANSLATED_LOCALES)
  } else {
    console.log(
      readFileSync(import.meta.path, "utf8")
        .split("\n")
        .slice(1, 11)
        .join("\n"),
    )
    process.exit(1)
  }
}
