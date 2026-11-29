/**
 * 多言語化の段階 3（docs/i18n.md）: 日英の対データを Lingui の msg の記述子に書き換え、英語を en の PO に移す準備をする。
 *
 *   bun scripts/i18n/migrate-pairs.ts <ファイル>...                 `{ ja, en }` と `[日本語, English]` を msg`日本語` に
 *   bun scripts/i18n/migrate-pairs.ts --key text <ファイル>...      ほかのキーもある `{ ja, en, … }` は `text: msg…` に
 *   bun scripts/i18n/migrate-pairs.ts --report <ファイル>...        書き換えずに数える
 *   bun scripts/i18n/migrate-pairs.ts --call props.t --as tl <ファイル>...
 *     引数や props で受け取った古い t(日本語, English) の呼び出しを Lingui の tl`日本語` に
 *     （--as i18n --descriptor なら i18n._(msg`日本語`)。宣言や引数は手で直す）
 *
 * 英語は app/locales/en/.pending-en.json に足す（このあと `bun run i18n:extract` → `migrate-translation.ts --fill`）。
 * 使う側（`t(x.ja, x.en)` → `i18n._(x)`）は型チェックを見ながら手で直す。
 * en の PO や今回の書き換えで同じ日本語に別の英語が当たっていたら、英語を context にして分ける
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import { parsePo } from "pofile-ts"
import ts from "typescript"

const ROOT = resolve(import.meta.dir, "../..")
const PENDING_PATH = join(ROOT, "app/locales/en/.pending-en.json")
const EN_PO_PATH = join(ROOT, "app/locales/en/messages.po")
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

type PendingEntry = { message: string; context: string | null; en: string }
type Template = { parts: string[]; expressions: string[]; names: string[] }

const args = process.argv.slice(2)
const isReport = args.includes("--report")
const optionValue = (name: string) => {
  const index = args.indexOf(name)
  return index >= 0 ? args[index + 1] : null
}
const extraKey = optionValue("--key")
const callee = optionValue("--call")
const callAs = optionValue("--as") ?? "tl"
const isDescriptorCall = args.includes("--descriptor")
const valueIndexes = ["--key", "--call", "--as"].flatMap((name) => {
  const index = args.indexOf(name)
  return index >= 0 ? [index + 1] : []
})
const files = args.filter(
  (arg, i) => !arg.startsWith("--") && !valueIndexes.includes(i),
)

/** 今ある英語（context なし）。同じ日本語に別の英語が当たるかを見る */
const knownEnglish = new Map<string, string>()
for (const item of parsePo(readFileSync(EN_PO_PATH, "utf8")).items) {
  if (!item.msgctxt && item.msgstr[0])
    knownEnglish.set(item.msgid, item.msgstr[0])
}
const pending: PendingEntry[] = existsSync(PENDING_PATH)
  ? JSON.parse(readFileSync(PENDING_PATH, "utf8"))
  : []
for (const entry of pending)
  if (!entry.context && !knownEnglish.has(entry.message))
    knownEnglish.set(entry.message, entry.en)

function toTemplate(
  node: ts.Expression,
  source: ts.SourceFile,
): Template | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return { parts: [node.text], expressions: [], names: [] }
  if (!ts.isTemplateExpression(node)) return null
  const parts = [node.head.text]
  const expressions: string[] = []
  const names: string[] = []
  let index = 0
  for (const span of node.templateSpans) {
    expressions.push(span.expression.getText(source).replace(/\s+/g, ""))
    names.push(
      ts.isIdentifier(span.expression) ? span.expression.text : String(index++),
    )
    parts.push(span.literal.text)
  }
  return { parts, expressions, names }
}

const toMessage = (template: Template) =>
  template.parts
    .map((part, i) =>
      i < template.names.length ? `${part}{${template.names[i]}}` : part,
    )
    .join("")

/** 英語の文を、日本語の文と同じ置き換えの名前で書く。日本語にない式があれば null */
function toEnglish(ja: Template, en: Template): string | null {
  let text = ""
  for (let i = 0; i < en.parts.length; i++) {
    text += en.parts[i]
    if (i < en.expressions.length) {
      const index = ja.expressions.indexOf(en.expressions[i])
      if (index < 0) return null
      text += `{${ja.names[index]}}`
    }
  }
  return text
}

const toSourceLiteral = (node: ts.Expression, source: ts.SourceFile) =>
  ts.isStringLiteral(node)
    ? `\`${node.text
        .replace(/\\/g, "\\\\")
        .replace(/`/g, "\\`")
        .replace(/\$\{/g, "\\${")
        .replace(/\n/g, "\\n")}\``
    : node.getText(source)

let converted = 0
const skipped: string[] = []
for (const file of files) {
  const path = resolve(file)
  const original = readFileSync(path, "utf8")
  const source = ts.createSourceFile(
    path,
    original,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const edits: { start: number; end: number; text: string }[] = []
  const lineOf = (node: ts.Node) =>
    source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1

  /** 日本語・英語の式から msg の記述子のソース。移せなければ null */
  const convert = (
    jaNode: ts.Expression,
    enNode: ts.Expression,
    at: ts.Node,
    format: (literal: string, context: string | null) => string = (
      literal,
      context,
    ) =>
      context
        ? `msg({ message: ${literal}, context: ${JSON.stringify(context)} })`
        : `msg${literal}`,
  ) => {
    const ja = toTemplate(jaNode, source)
    const en = toTemplate(enNode, source)
    if (!ja || !en) {
      skipped.push(`${relative(ROOT, path)}:${lineOf(at)} 文字列でない`)
      return null
    }
    const message = toMessage(ja)
    const english = toEnglish(ja, en)
    if (
      english === null ||
      ja.expressions.some((e) => !en.expressions.includes(e))
    ) {
      skipped.push(`${relative(ROOT, path)}:${lineOf(at)} 日英で式が違う`)
      return null
    }
    if (
      english.trim() === "" ||
      /[{}]/.test(ja.parts.join("") + en.parts.join(""))
    ) {
      skipped.push(
        `${relative(ROOT, path)}:${lineOf(at)} 英語が空か { } を含む`,
      )
      return null
    }
    const known = knownEnglish.get(message)
    const context = known !== undefined && known !== english ? english : null
    if (known === undefined) knownEnglish.set(message, english)
    if (!isReport) pending.push({ message, context, en: english })
    converted++
    return format(toSourceLiteral(jaNode, source), context)
  }

  const visit = (node: ts.Node): void => {
    if (callee !== null) {
      if (
        ts.isCallExpression(node) &&
        node.expression.getText(source) === callee &&
        node.arguments.length === 2
      ) {
        const text = convert(
          node.arguments[0],
          node.arguments[1],
          node,
          isDescriptorCall
            ? (literal, context) =>
                context
                  ? `${callAs}._(msg({ message: ${literal}, context: ${JSON.stringify(context)} }))`
                  : `${callAs}._(msg${literal})`
            : (literal, context) =>
                context
                  ? `${callAs}({ message: ${literal}, context: ${JSON.stringify(context)} })`
                  : `${callAs}${literal}`,
        )
        if (text) {
          edits.push({ start: node.getStart(source), end: node.getEnd(), text })
          return
        }
      }
      ts.forEachChild(node, visit)
      return
    }
    if (ts.isObjectLiteralExpression(node)) {
      const jaProperty = node.properties.find(
        (p): p is ts.PropertyAssignment =>
          ts.isPropertyAssignment(p) &&
          ts.isIdentifier(p.name) &&
          p.name.text === "ja",
      )
      const enProperty = node.properties.find(
        (p): p is ts.PropertyAssignment =>
          ts.isPropertyAssignment(p) &&
          ts.isIdentifier(p.name) &&
          p.name.text === "en",
      )
      if (jaProperty && enProperty) {
        if (node.properties.length === 2) {
          const text = convert(
            jaProperty.initializer,
            enProperty.initializer,
            node,
          )
          if (text)
            edits.push({
              start: node.getStart(source),
              end: node.getEnd(),
              text,
            })
          return
        }
        if (extraKey) {
          const text = convert(
            jaProperty.initializer,
            enProperty.initializer,
            node,
          )
          if (text) {
            edits.push({
              start: jaProperty.getStart(source),
              end: jaProperty.getEnd(),
              text: `${extraKey}: ${text}`,
            })
            // en と、その後ろのカンマを消す
            let end = enProperty.getEnd()
            if (original[end] === ",") end++
            edits.push({ start: enProperty.getFullStart(), end, text: "" })
          }
        } else {
          skipped.push(
            `${relative(ROOT, path)}:${lineOf(node)} ほかのキーもある（--key）`,
          )
        }
      }
    }
    if (ts.isArrayLiteralExpression(node) && node.elements.length === 2) {
      const [jaNode, enNode] = node.elements
      const ja = toTemplate(jaNode, source)
      const en = toTemplate(enNode, source)
      if (
        ja &&
        en &&
        JAPANESE.test(ja.parts.join("")) &&
        !JAPANESE.test(en.parts.join(""))
      ) {
        const text = convert(jaNode, enNode, node)
        if (text)
          edits.push({ start: node.getStart(source), end: node.getEnd(), text })
        return
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  if (isReport || edits.length === 0) continue
  let text = original
  for (const edit of edits.sort((a, b) => b.start - a.start))
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end)
  const needsMsg = callee === null || isDescriptorCall
  if (
    needsMsg &&
    !/import \{[^}]*\bmsg\b[^}]*\} from "@lingui\/core\/macro"/.test(text)
  ) {
    const firstImport = Math.max(0, text.search(/^import /m))
    text = `${text.slice(0, firstImport)}import { msg } from "@lingui/core/macro"\n${text.slice(firstImport)}`
  }
  writeFileSync(path, text)
}

if (!isReport)
  writeFileSync(PENDING_PATH, `${JSON.stringify(pending, null, 2)}\n`)
console.log(`${isReport ? "移せる" : "移した"}組: ${converted}`)
for (const line of skipped) console.log(`  残す ${line}`)
