/**
 * Lingui の PO ファイル（app/locales/<言語>/messages.po）を読み書きする最小限の道具。
 * 訳（msgstr）だけを書き換え、ほかの行はそのまま残す（書いたあとに bun run i18n:extract で整える）
 */
import { readFileSync, writeFileSync } from "node:fs"

export type PoEntry = {
  /** msgctxt（なければ null） */
  context: string | null
  msgid: string
  msgstr: string
  /** #: の行（使っているファイル） */
  references: string[]
  /** #. の行（placeholder {0}: … など） */
  comments: string[]
  obsolete: boolean
  /** ファイルの中の行の範囲（msgstr を書き換えるため） */
  lines: string[]
}

const unquote = (line: string) => {
  const body = line.slice(line.indexOf('"') + 1, line.lastIndexOf('"'))
  return body.replace(/\\(.)/g, (_, ch: string) =>
    ch === "n" ? "\n" : ch === "t" ? "\t" : ch === "r" ? "\r" : ch,
  )
}

const quote = (text: string) =>
  `"${text
    .replace(/\\/g, "\\\\")
    .replace(/"/g, '\\"')
    .replace(/\n/g, "\\n")
    .replace(/\t/g, "\\t")
    .replace(/\r/g, "\\r")}"`

/** 文の見分け（msgctxt と msgid） */
export const entryKey = (entry: { context: string | null; msgid: string }) =>
  `${entry.context ?? ""}\u0004${entry.msgid}`

/** 空行で区切った 1 つの塊を読む。文でなければ（先頭のヘッダーなど）null */
const parseBlock = (block: string): PoEntry | null => {
  {
    const lines = block.split("\n").filter((line) => line !== "")
    const entry: PoEntry = {
      context: null,
      msgid: "",
      msgstr: "",
      references: [],
      comments: [],
      obsolete: false,
      lines,
    }
    let field: "context" | "msgid" | "msgstr" | null = null
    let hasMsgid = false
    for (const raw of lines) {
      let line = raw
      if (line.startsWith("#~ ")) {
        entry.obsolete = true
        line = line.slice(3)
      }
      if (line.startsWith("#:")) {
        entry.references.push(line.slice(2).trim())
        continue
      }
      if (line.startsWith("#.")) {
        entry.comments.push(line.slice(2).trim())
        continue
      }
      if (line.startsWith("#")) continue
      if (line.startsWith("msgctxt ")) {
        field = "context"
        entry.context = unquote(line)
      } else if (line.startsWith("msgid ")) {
        field = "msgid"
        hasMsgid = true
        entry.msgid = unquote(line)
      } else if (line.startsWith("msgstr ")) {
        field = "msgstr"
        entry.msgstr = unquote(line)
      } else if (line.startsWith('"') && field !== null) {
        const value = unquote(line)
        if (field === "context")
          entry.context = `${entry.context ?? ""}${value}`
        else entry[field] += value
      }
    }
    // 先頭のヘッダー（msgid ""）は文ではない
    return hasMsgid && entry.msgid !== "" ? entry : null
  }
}

export const readPo = (path: string): PoEntry[] =>
  readFileSync(path, "utf8")
    .split(/\n{2,}/)
    .flatMap((block) => {
      const entry = parseBlock(block)
      return entry ? [entry] : []
    })

/**
 * 訳を書き込む（translations のキーは entryKey）。msgstr の行だけを置き換える
 */
export const writePoTranslations = (
  path: string,
  translations: Map<string, string>,
) => {
  const blocks = readFileSync(path, "utf8").split(/\n{2,}/)
  let written = 0
  const next = blocks.map((block) => {
    const entry = parseBlock(block)
    if (!entry || entry.obsolete) return block
    const translation = translations.get(entryKey(entry))
    if (translation === undefined) return block
    const lines = block.split("\n")
    const start = lines.findIndex((line) => line.startsWith("msgstr "))
    if (start === -1) return block
    let end = start + 1
    while (end < lines.length && lines[end].startsWith('"')) end++
    written++
    return [
      ...lines.slice(0, start),
      `msgstr ${quote(translation)}`,
      ...lines.slice(end),
    ].join("\n")
  })
  writeFileSync(path, next.join("\n\n"))
  return written
}
