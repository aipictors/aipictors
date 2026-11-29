/**
 * 多言語化の段階 2（docs/i18n.md）: `const t = useTranslation()` の `t("日本語", "English")` を
 * Lingui の `t\`日本語\`` に書き換え、英語を app/locales/en/messages.po に移す。
 *
 *   bun scripts/i18n/migrate-translation.ts <ディレクトリかファイル>...   書き換えて、英語を .pending-en.json に足す
 *   bun scripts/i18n/migrate-translation.ts --fill                          抽出のあと、英語を en の PO に入れて確かめる
 *   bun scripts/i18n/migrate-translation.ts --report <ディレクトリ>...       書き換えずに、移せない呼び出しを数える
 *
 * 移すのは、日本語と英語がどちらも文字列か、同じ式を埋めたテンプレートの呼び出しだけ。
 * 式の違うテンプレート・変数で渡す文・`t.tag` などはそのまま残す（あとで手で移す）。
 * 同じ日本語に違う英語を当てている文は、いちばん多い英語をそのまま、ほかの英語を context にして分ける
 * （scripts/i18n/contexts.json に残し、何度実行しても同じ）
 */
import {
  existsSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs"
import { join, relative, resolve } from "node:path"
import { compileMessage } from "@lingui/message-utils/compileMessage"
import { parsePo, stringifyPo } from "pofile-ts"
import ts from "typescript"

const ROOT = resolve(import.meta.dir, "../..")
const APP_DIR = join(ROOT, "app")
const CONTEXTS_PATH = join(import.meta.dir, "contexts.json")
const PENDING_PATH = join(ROOT, "app/locales/en/.pending-en.json")
const EN_PO_PATH = join(ROOT, "app/locales/en/messages.po")

type Template = {
  /** 文の部分（式の間の文字列） */
  parts: string[]
  /** 埋める式（ソースの文字列。空白はそろえる） */
  expressions: string[]
  /** 埋める式が識別子なら、その名前 */
  identifiers: (string | null)[]
}

type Conversion = {
  call: ts.CallExpression
  ja: Template
  en: Template
  /** 日本語の引数のソース（テンプレートならそのまま使う） */
  jaNode: ts.Expression
}

type PendingEntry = { message: string; context: string | null; en: string }

const normalizeExpression = (text: string) => text.replace(/\s+/g, "")

/** 文字列かテンプレートを、文の部分と式に分ける。どちらでもなければ null */
function toTemplate(
  node: ts.Expression,
  source: ts.SourceFile,
): Template | null {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return { parts: [node.text], expressions: [], identifiers: [] }
  }
  if (ts.isTemplateExpression(node)) {
    const parts = [node.head.text]
    const expressions: string[] = []
    const identifiers: (string | null)[] = []
    for (const span of node.templateSpans) {
      expressions.push(normalizeExpression(span.expression.getText(source)))
      identifiers.push(
        ts.isIdentifier(span.expression) ? span.expression.text : null,
      )
      parts.push(span.literal.text)
    }
    return { parts, expressions, identifiers }
  }
  return null
}

/** Lingui のマクロと同じ名前の付け方（識別子はその名前、ほかの式は順に 0, 1, …） */
function placeholderNames(template: Template) {
  let index = 0
  return template.identifiers.map((name) => name ?? String(index++))
}

function toLinguiMessage(template: Template) {
  const names = placeholderNames(template)
  return template.parts
    .map((part, i) => (i < names.length ? `${part}{${names[i]}}` : part))
    .join("")
}

/** 英語の文を、日本語の文と同じ置き換えの名前で書く */
function toEnglishMessage(ja: Template, en: Template) {
  const names = placeholderNames(ja)
  return en.parts
    .map((part, i) => {
      if (i >= en.expressions.length) return part
      const index = ja.expressions.indexOf(en.expressions[i])
      return `${part}{${names[index]}}`
    })
    .join("")
}

/** 移せない理由。移せるなら null */
function unsupportedReason(ja: Template, en: Template): string | null {
  if (ja.parts.join("").trim() === "" && ja.expressions.length === 0) {
    return "日本語が空"
  }
  // 英語では出さない文（「件」→ ""）。Lingui は空の訳を「訳がない」とみなして日本語を出してしまう
  if (en.parts.join("").trim() === "" && en.expressions.length === 0) {
    return "英語が空"
  }
  if (
    ja.parts.some((part) => /[{}]/.test(part)) ||
    en.parts.some((part) => /[{}]/.test(part))
  ) {
    return "文に { } を含む"
  }
  if (
    en.expressions.some((expression) => !ja.expressions.includes(expression))
  ) {
    return "英語に日本語にない式がある"
  }
  if (
    ja.expressions.some((expression) => !en.expressions.includes(expression))
  ) {
    return "日本語に英語にない式がある"
  }
  return null
}

const isFunctionLike = (node: ts.Node): node is ts.SignatureDeclaration =>
  ts.isFunctionDeclaration(node) ||
  ts.isFunctionExpression(node) ||
  ts.isArrowFunction(node) ||
  ts.isMethodDeclaration(node)

/** その範囲で `name` を宣言しているか（引数・変数・関数） */
function declaresName(node: ts.Node, name: string, except: ts.Node): boolean {
  if (isFunctionLike(node)) {
    return node.parameters.some((parameter) => bindsName(parameter.name, name))
  }
  if (ts.isBlock(node) || ts.isSourceFile(node) || ts.isCaseClause(node)) {
    return node.statements.some(
      (statement) =>
        ts.isVariableStatement(statement) &&
        statement.declarationList.declarations.some(
          (declaration) =>
            declaration !== except && bindsName(declaration.name, name),
        ),
    )
  }
  if (ts.isCatchClause(node) && node.variableDeclaration) {
    return bindsName(node.variableDeclaration.name, name)
  }
  if (
    (ts.isForStatement(node) ||
      ts.isForOfStatement(node) ||
      ts.isForInStatement(node)) &&
    node.initializer &&
    ts.isVariableDeclarationList(node.initializer)
  ) {
    return node.initializer.declarations.some((declaration) =>
      bindsName(declaration.name, name),
    )
  }
  return false
}

function bindsName(binding: ts.BindingName, name: string): boolean {
  if (ts.isIdentifier(binding)) return binding.text === name
  return binding.elements.some(
    (element) =>
      !ts.isOmittedExpression(element) && bindsName(element.name, name),
  )
}

/** `node` の `t` が、`scope` の中の `declaration` を指しているか（途中で別の `t` に隠されていないか） */
function refersTo(
  node: ts.Node,
  scope: ts.Node,
  declaration: ts.VariableDeclaration,
) {
  let current: ts.Node | undefined = node.parent
  while (current && current !== scope) {
    if (declaresName(current, "t", declaration)) return false
    current = current.parent
  }
  return current === scope
}

type FileResult = {
  path: string
  text: string | null
  converted: number
  skipped: { reason: string; line: number }[]
  pending: PendingEntry[]
}

function transformFile(
  path: string,
  contexts: Contexts,
  write: boolean,
): FileResult {
  const original = readFileSync(path, "utf8")
  const source = ts.createSourceFile(
    path,
    original,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )
  const result: FileResult = {
    path,
    text: null,
    converted: 0,
    skipped: [],
    pending: [],
  }
  const edits: { start: number; end: number; text: string }[] = []

  const declarations: ts.VariableDeclaration[] = []
  const visitDeclarations = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.name.text === "t" &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      ts.isIdentifier(node.initializer.expression) &&
      node.initializer.expression.text === "useTranslation" &&
      node.initializer.arguments.length === 0
    ) {
      declarations.push(node)
    }
    ts.forEachChild(node, visitDeclarations)
  }
  visitDeclarations(source)

  const usedNames = new Set<string>()
  const collectNames = (node: ts.Node) => {
    if (ts.isIdentifier(node)) usedNames.add(node.text)
    ts.forEachChild(node, collectNames)
  }
  collectNames(source)

  for (const declaration of declarations) {
    const list = declaration.parent
    const statement = list.parent
    if (
      !ts.isVariableDeclarationList(list) ||
      !ts.isVariableStatement(statement) ||
      list.declarations.length !== 1
    )
      continue
    // 宣言を含む関数の本体
    let scope: ts.Node = statement.parent
    const conversions: Conversion[] = []
    const remaining: ts.Identifier[] = []
    const visit = (node: ts.Node) => {
      if (
        ts.isIdentifier(node) &&
        node.text === "t" &&
        node !== declaration.name
      ) {
        const parent = node.parent
        // オブジェクトのキー・プロパティ名の t は変数ではない
        const isName =
          (ts.isPropertyAccessExpression(parent) && parent.name === node) ||
          (ts.isPropertyAssignment(parent) && parent.name === node) ||
          (ts.isJsxAttribute(parent) && parent.name === node)
        if (!isName && refersTo(node, scope, declaration)) {
          const call = parent
          if (ts.isCallExpression(call) && call.expression === node) {
            const reason = (() => {
              if (call.arguments.length !== 2) return "引数が 2 つでない"
              const ja = toTemplate(call.arguments[0], source)
              const en = toTemplate(call.arguments[1], source)
              if (!ja || !en) return "文字列でない引数"
              const unsupported = unsupportedReason(ja, en)
              if (unsupported) return unsupported
              conversions.push({ call, ja, en, jaNode: call.arguments[0] })
              return null
            })()
            if (reason) {
              remaining.push(node)
              result.skipped.push({
                reason,
                line:
                  source.getLineAndCharacterOfPosition(call.getStart(source))
                    .line + 1,
              })
            }
          } else {
            remaining.push(node)
          }
        }
      }
      ts.forEachChild(node, visit)
    }
    visit(scope)
    if (conversions.length === 0) continue

    // 残る使い方（t.tag など）があれば今の t はそのままにして、Lingui は別の名前で受け取る
    const linguiName =
      remaining.length > 0 ? (usedNames.has("tl") ? "lt" : "tl") : "t"
    for (const conversion of conversions) {
      const message = toLinguiMessage(conversion.ja)
      const en = toEnglishMessage(conversion.ja, conversion.en)
      const context = contexts.resolve(message, en)
      const jaSource = ts.isStringLiteral(conversion.jaNode)
        ? `\`${conversion.jaNode.text.replace(/\\/g, "\\\\").replace(/`/g, "\\`").replace(/\$\{/g, "\\${").replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t")}\``
        : conversion.jaNode.getText(source)
      const replacement = context
        ? `${linguiName}({ message: ${jaSource}, context: ${JSON.stringify(context)} })`
        : `${linguiName}${jaSource}`
      edits.push({
        start: conversion.call.getStart(source),
        end: conversion.call.getEnd(),
        text: replacement,
      })
      result.pending.push({ message, context, en })
      result.converted++
    }
    if (linguiName === "t") {
      edits.push({
        start: statement.getStart(source),
        end: statement.getEnd(),
        text: "const { t } = useLingui()",
      })
    } else {
      edits.push({
        start: statement.getEnd(),
        end: statement.getEnd(),
        text: `\n  const { t: ${linguiName} } = useLingui()`,
      })
    }
    scope = statement.parent
  }

  if (edits.length === 0 || !write) return result

  let text = original
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    text = text.slice(0, edit.start) + edit.text + text.slice(edit.end)
  }
  // useTranslation を使わなくなったら import を消し、useLingui の import を足す
  if (!/\buseTranslation\s*\(/.test(text)) {
    text = text.replace(
      /^import \{ useTranslation \} from "~\/hooks\/use-translation".*\n/m,
      "",
    )
  }
  if (!/from "@lingui\/react\/macro"/.test(text)) {
    // import が 1 つもなくなったファイルは先頭に置く
    const firstImport = Math.max(0, text.search(/^import /m))
    text = `${text.slice(0, firstImport)}import { useLingui } from "@lingui/react/macro"\n${text.slice(firstImport)}`
  }
  result.text = text
  return result
}

type Contexts = {
  resolve: (message: string, en: string) => string | null
  save: () => void
}

/** 日本語の文 → いちばん多い英語（context なし）と、ほかの英語（英語を context にする） */
type SavedContexts = Record<string, { default: string; others: string[] }>

/**
 * 同じ日本語に違う英語を当てている文の context。最初に全体を調べて決め、ファイルに残す
 */
function loadContexts(): Contexts {
  const saved: SavedContexts = existsSync(CONTEXTS_PATH)
    ? JSON.parse(readFileSync(CONTEXTS_PATH, "utf8"))
    : buildContexts()
  return {
    resolve: (message, en) => (saved[message]?.others.includes(en) ? en : null),
    // 一度決めた context は変えない（すでに移した文の id が変わらないように）
    save: () => {
      if (!existsSync(CONTEXTS_PATH)) {
        writeFileSync(CONTEXTS_PATH, `${JSON.stringify(saved, null, 2)}\n`)
      }
    },
  }
}

function buildContexts() {
  const variants = new Map<string, Map<string, number>>()
  for (const path of listFiles([APP_DIR])) {
    const result = transformFile(
      path,
      { resolve: () => null, save: () => {} },
      false,
    )
    for (const entry of result.pending) {
      const counts = variants.get(entry.message) ?? new Map<string, number>()
      counts.set(entry.en, (counts.get(entry.en) ?? 0) + 1)
      variants.set(entry.message, counts)
    }
  }
  const saved: SavedContexts = {}
  for (const [message, counts] of [...variants].sort(([a], [b]) =>
    a < b ? -1 : 1,
  )) {
    if (counts.size < 2) continue
    const [first, ...others] = [...counts]
      .sort(([a, x], [b, y]) => y - x || (a < b ? -1 : 1))
      .map(([en]) => en)
    saved[message] = { default: first, others: others.sort() }
  }
  return saved
}

function listFiles(targets: string[]): string[] {
  return targets.flatMap((target) => {
    const path = resolve(target)
    if (statSync(path).isFile()) return /\.tsx?$/.test(path) ? [path] : []
    return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
      if (entry.name === "node_modules" || entry.name === "__tests__") return []
      const child = join(path, entry.name)
      if (entry.isDirectory()) return listFiles([child])
      return /\.tsx?$/.test(entry.name) &&
        !/\.test\.tsx?$/.test(entry.name) &&
        !entry.name.endsWith(".d.ts")
        ? [child]
        : []
    })
  })
}

/** 文を置き換えの名前ごとに «名前» にして表示した結果 */
function render(message: string) {
  const compiled = compileMessage(message)
  if (typeof compiled === "string") return compiled
  return compiled
    .map((token) => (typeof token === "string" ? token : `«${token[0]}»`))
    .join("")
}

const isIcuMessage = (text: string) => /\{\w+, (plural|select|selectordinal),/.test(text)

function fill() {
  const pending: PendingEntry[] = existsSync(PENDING_PATH)
    ? JSON.parse(readFileSync(PENDING_PATH, "utf8"))
    : []
  const byKey = new Map(
    pending.map((entry) => [
      `${entry.context ?? ""}\u0004${entry.message}`,
      entry,
    ]),
  )
  const po = parsePo(readFileSync(EN_PO_PATH, "utf8"))
  let filled = 0
  const problems: string[] = []
  for (const item of po.items) {
    const key = `${item.msgctxt ?? ""}\u0004${item.msgid}`
    const entry = byKey.get(key)
    if (!entry) continue
    byKey.delete(key)
    // 複数形などの ICU の文（段階 3 で手で移した文）は、読めるかだけ確かめる
    if (isIcuMessage(entry.message) || isIcuMessage(entry.en)) {
      for (const text of [entry.message, entry.en]) {
        try {
          compileMessage(text)
        } catch {
          problems.push(`ICU の文として読めない: ${text}`)
        }
      }
      if (item.msgstr[0] && item.msgstr[0] !== entry.en) {
        problems.push(
          `すでに別の英語がある: ${entry.message} → ${item.msgstr[0]} / ${entry.en}`,
        )
        continue
      }
      item.msgstr = [entry.en]
      filled++
      continue
    }
    // 表示したときに、元の日本語・英語と同じ文になるか（{ } や ' の解釈で崩れないか）
    const expectedJa = entry.message.replace(/\{(\w+)\}/g, "«$1»")
    const expectedEn = entry.en.replace(/\{(\w+)\}/g, "«$1»")
    if (render(entry.message) !== expectedJa)
      problems.push(`日本語が崩れる: ${entry.message}`)
    if (render(entry.en) !== expectedEn)
      problems.push(`英語が崩れる: ${entry.en}`)
    if (item.msgstr[0] && item.msgstr[0] !== entry.en) {
      problems.push(
        `すでに別の英語がある: ${entry.message} → ${item.msgstr[0]} / ${entry.en}`,
      )
      continue
    }
    item.msgstr = [entry.en]
    filled++
  }
  writeFileSync(EN_PO_PATH, stringifyPo(po))
  const left = [...byKey.values()]
  writeFileSync(PENDING_PATH, `${JSON.stringify(left, null, 2)}\n`)
  console.log(`英語を入れた: ${filled}、PO に見つからない: ${left.length}`)
  for (const entry of left.slice(0, 20))
    console.log(
      `  見つからない: ${entry.context ? `[${entry.context}] ` : ""}${entry.message}`,
    )
  for (const problem of problems) console.log(`  ${problem}`)
  if (left.length > 0 || problems.length > 0) process.exit(1)
}

function main() {
  const args = process.argv.slice(2)
  if (args[0] === "--fill") return fill()
  const isReport = args[0] === "--report"
  const targets = isReport ? args.slice(1) : args
  if (targets.length === 0) {
    console.error(
      "使い方: bun scripts/i18n/migrate-translation.ts [--report] <ディレクトリかファイル>... | --fill",
    )
    process.exit(2)
  }
  const contexts = loadContexts()
  const pending: PendingEntry[] = existsSync(PENDING_PATH)
    ? JSON.parse(readFileSync(PENDING_PATH, "utf8"))
    : []
  const reasons = new Map<string, number>()
  let converted = 0
  let files = 0
  for (const path of listFiles(targets)) {
    const result = transformFile(path, contexts, !isReport)
    converted += result.converted
    for (const skip of result.skipped) {
      reasons.set(skip.reason, (reasons.get(skip.reason) ?? 0) + 1)
      if (isReport)
        console.log(
          `  残す ${relative(ROOT, path)}:${skip.line} ${skip.reason}`,
        )
    }
    if (result.text !== null) {
      writeFileSync(path, result.text)
      pending.push(...result.pending)
      files++
    }
  }
  if (!isReport) {
    writeFileSync(PENDING_PATH, `${JSON.stringify(pending, null, 2)}\n`)
    contexts.save()
  }
  console.log(
    `${isReport ? "移せる" : "移した"}呼び出し: ${converted}（${files} ファイル）`,
  )
  for (const [reason, count] of reasons) console.log(`残す: ${reason} ${count}`)
}

main()
