/**
 * 翻訳ファイルの手入れ（app/i18n/README.md）
 *
 *   bun run i18n:extract                       コードの文を集め、翻訳ファイルから使わなくなった文を消し、訳のない数を出す
 *   bun run i18n missing <言語> [--max N] [--out f.json]   訳のない文を JSON で出す（翻訳する人に渡す）
 *   bun run i18n merge <言語> <f.json>...      訳を確かめて翻訳ファイルに入れる（{0} などの変数・前後の空白をそろえる）
 *   bun run i18n status                        言語ごとの訳の数
 */
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs"
import { dirname, join, relative } from "node:path"
import { CATALOG_LOCALES, isSupportedLocale } from "../../app/i18n/locales"
import { messageId } from "../../app/i18n/message-id"
import { findMessages, type SourceMessage as AstMessage } from "./messages-ast"

type SourceMessage = AstMessage & { file?: string }

const ROOT = join(import.meta.dir, "../..")
const APP = join(ROOT, "app")
const CATALOG_DIR = join(APP, "i18n/catalogs")
const MESSAGES_FILE = join(ROOT, ".i18n/messages.json")

/** 翻訳しないファイル（運営だけが使う管理画面・テスト） */
const EXCLUDED =
  /(?:\/__tests__\/|\.test\.tsx?$|\.stories\.tsx?$|\/routes\/[^/]*admin[^/]*\/|\/components\/admin|\/i18n\/)/

const walk = (dir: string, out: string[] = []) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === "node_modules" || entry.name.startsWith(".")) continue
    const path = join(dir, entry.name)
    if (entry.isDirectory()) walk(path, out)
    else if (/\.tsx?$/.test(entry.name) && !entry.name.endsWith(".d.ts")) {
      out.push(path)
    }
  }
  return out
}

type Catalog = Record<string, string>

const sortObject = <T>(value: Record<string, T>): Record<string, T> =>
  Object.fromEntries(
    Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)),
  )

const readJson = <T>(path: string, fallback: T): T =>
  existsSync(path) ? (JSON.parse(readFileSync(path, "utf8")) as T) : fallback

const writeJson = (path: string, value: unknown, pretty = true) => {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(
    path,
    `${JSON.stringify(value, null, pretty ? 1 : undefined)}\n`,
  )
}

const catalogPath = (locale: string) => join(CATALOG_DIR, `${locale}.json`)

export const extractMessages = () => {
  const messages = new Map<string, SourceMessage>()
  const conflicts: string[] = []
  for (const file of walk(APP)) {
    const rel = relative(ROOT, file)
    if (EXCLUDED.test(`/${rel}`)) continue
    const found = findMessages(file, readFileSync(file, "utf8"), {
      withData: true,
    })
    for (const [id, message] of found.messages) {
      const current = messages.get(id)
      if (current && (current.ja !== message.ja || current.en !== message.en)) {
        conflicts.push(
          `${id}: ${JSON.stringify(current)} / ${JSON.stringify(message)}`,
        )
        continue
      }
      // どの画面の文か（翻訳の手がかり。最初に見つけたファイル）
      if (!current) messages.set(id, { ...message, file: rel })
    }
  }
  if (conflicts.length > 0) {
    throw new Error(`文の ID が重なりました:\n${conflicts.join("\n")}`)
  }
  return messages
}

const PLACEHOLDER = /\{(\d+)\}/g
const META_PLACEHOLDER = /\{\{[^}]+\}\}/g

/** 訳を確かめて整える。使えないときは理由を返す */
export const normalizeTranslation = (
  message: SourceMessage,
  translation: string,
): { value: string } | { error: string } => {
  if (typeof translation !== "string") return { error: "文字列ではない" }
  const sourceVars = new Set(
    [...message.en.matchAll(PLACEHOLDER)].map((m) => m[0]),
  )
  for (const match of translation.matchAll(PLACEHOLDER)) {
    if (!sourceVars.has(match[0])) return { error: `元にない変数 ${match[0]}` }
  }
  const sourceMeta = (message.en.match(META_PLACEHOLDER) ?? []).sort().join()
  const meta = (translation.match(META_PLACEHOLDER) ?? []).sort().join()
  if (sourceMeta !== meta) return { error: `{{…}} が元と違う` }
  const trimmed = translation.trim()
  if (trimmed === "" && message.en.trim() !== "") return { error: "空" }
  // 前後の空白（JSX で文をつなぐための空白）は英語に合わせる
  const lead = message.en.match(/^\s*/)?.[0] ?? ""
  const trail = message.en.match(/\s*$/)?.[0] ?? ""
  return { value: trimmed === "" ? "" : `${lead}${trimmed}${trail}` }
}

const commandExtract = () => {
  const messages = extractMessages()
  writeJson(MESSAGES_FILE, sortObject(Object.fromEntries(messages)))
  const ids = new Set(messages.keys())
  console.log(`文: ${messages.size}（${relative(ROOT, MESSAGES_FILE)}）`)
  for (const locale of CATALOG_LOCALES) {
    const catalog = readJson<Catalog>(catalogPath(locale), {})
    const kept: Catalog = {}
    let removed = 0
    for (const [id, value] of Object.entries(catalog)) {
      if (ids.has(id)) kept[id] = value
      else removed++
    }
    writeJson(catalogPath(locale), sortObject(kept), false)
    const missing = messages.size - Object.keys(kept).length
    console.log(
      `${locale.padEnd(8)} 訳 ${Object.keys(kept).length} / 未訳 ${missing}${removed ? ` / 使わなくなった訳を削除 ${removed}` : ""}`,
    )
  }
}

const loadMessages = (): Record<string, SourceMessage> => {
  if (!existsSync(MESSAGES_FILE)) commandExtract()
  return readJson<Record<string, SourceMessage>>(MESSAGES_FILE, {})
}

const commandMissing = (locale: string, args: string[]) => {
  const messages = loadMessages()
  const catalog = readJson<Catalog>(catalogPath(locale), {})
  const max =
    Number(args[args.indexOf("--max") + 1]) || Number.POSITIVE_INFINITY
  const outIndex = args.indexOf("--out")
  const missing: Record<string, SourceMessage> = {}
  let count = 0
  for (const [id, message] of Object.entries(messages)) {
    if (id in catalog) continue
    if (count >= max) break
    missing[id] = message
    count++
  }
  if (outIndex >= 0) {
    writeJson(args[outIndex + 1], missing)
    console.log(`${count} 件を ${args[outIndex + 1]} に書きました`)
  } else {
    console.log(JSON.stringify(missing, null, 1))
  }
}

const commandMerge = (locale: string, files: string[]) => {
  const messages = loadMessages()
  const catalog = readJson<Catalog>(catalogPath(locale), {})
  let added = 0
  const errors: string[] = []
  for (const file of files) {
    const translations = readJson<Record<string, string>>(file, {})
    for (const [id, translation] of Object.entries(translations)) {
      const message = messages[id]
      if (!message) {
        errors.push(`${id}: 今のコードにない文`)
        continue
      }
      const result = normalizeTranslation(message, translation)
      if ("error" in result) {
        errors.push(`${id}: ${result.error}（${message.en} → ${translation}）`)
        continue
      }
      catalog[id] = result.value
      added++
    }
  }
  writeJson(catalogPath(locale), sortObject(catalog), false)
  console.log(`${locale}: ${added} 件を入れました`)
  if (errors.length > 0) {
    console.log(
      `入れなかったもの ${errors.length} 件:\n${errors.slice(0, 50).join("\n")}`,
    )
  }
}

const commandStatus = () => {
  const messages = loadMessages()
  const total = Object.keys(messages).length
  for (const locale of CATALOG_LOCALES) {
    const catalog = readJson<Catalog>(catalogPath(locale), {})
    const done = Object.keys(catalog).filter((id) => id in messages).length
    console.log(`${locale.padEnd(8)} ${done} / ${total}`)
  }
}

if (import.meta.main) {
  const [command, locale, ...rest] = process.argv.slice(2)
  const requireLocale = () => {
    if (!isSupportedLocale(locale) || !CATALOG_LOCALES.includes(locale)) {
      throw new Error(`言語を指定してください: ${CATALOG_LOCALES.join(", ")}`)
    }
    return locale
  }
  if (command === "extract" || command === undefined) commandExtract()
  else if (command === "missing") commandMissing(requireLocale(), rest)
  else if (command === "merge") commandMerge(requireLocale(), rest)
  else if (command === "status") commandStatus()
  else throw new Error(`知らないコマンド: ${command}`)
}

export { messageId }
