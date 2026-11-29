/**
 * 多言語化の段階 3（docs/i18n.md）: 日英の対データ（`{ ja, en }`・`[日本語, English]`・`isEnglish ? … : …`）が
 * どのファイルにいくつ残っているかを数える。
 *
 *   bun scripts/i18n/inventory-pairs.ts [ディレクトリ]...   ファイルごとの数（多い順）
 *   bun scripts/i18n/inventory-pairs.ts --list <ファイル>   1 つのファイルの場所
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import ts from "typescript"

const ROOT = resolve(import.meta.dir, "../..")
const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

type Found = { kind: "object" | "tuple" | "isEnglish"; line: number }

const textOf = (node: ts.Node | undefined): string | null => {
  if (!node) return null
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node))
    return node.text
  if (ts.isTemplateExpression(node)) return node.getText().slice(1, -1)
  return null
}

const propertyName = (property: ts.ObjectLiteralElementLike) =>
  ts.isPropertyAssignment(property) &&
  (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name))
    ? property.name.text
    : null

function scan(path: string): Found[] {
  const text = readFileSync(path, "utf8")
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
  const found: Found[] = []
  const lineOf = (node: ts.Node) =>
    source.getLineAndCharacterOfPosition(node.getStart(source)).line + 1
  const visit = (node: ts.Node) => {
    if (ts.isObjectLiteralExpression(node)) {
      const names = node.properties.map(propertyName)
      if (names.includes("ja") && names.includes("en")) {
        found.push({ kind: "object", line: lineOf(node) })
      }
    }
    if (ts.isArrayLiteralExpression(node) && node.elements.length === 2) {
      const [ja, en] = node.elements.map(textOf)
      if (ja !== null && en !== null && JAPANESE.test(ja) && !JAPANESE.test(en))
        found.push({ kind: "tuple", line: lineOf(node) })
    }
    if (
      ts.isConditionalExpression(node) &&
      /\bisEnglish\b|\bisJapanese\b/.test(node.condition.getText(source))
    ) {
      found.push({ kind: "isEnglish", line: lineOf(node) })
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return found
}

function listFiles(target: string): string[] {
  const path = resolve(target)
  if (statSync(path).isFile()) return [path]
  return readdirSync(path, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === "node_modules") return []
    const child = join(path, entry.name)
    if (entry.isDirectory()) return listFiles(child)
    return /\.tsx?$/.test(entry.name) &&
      !/\.test\.tsx?$/.test(entry.name) &&
      !entry.name.endsWith(".d.ts") &&
      !child.includes("__tests__")
      ? [child]
      : []
  })
}

const args = process.argv.slice(2)
if (args[0] === "--list") {
  for (const target of args.slice(1))
    for (const item of scan(resolve(target)))
      console.log(
        `${relative(ROOT, resolve(target))}:${item.line} ${item.kind}`,
      )
} else {
  const totals = { object: 0, tuple: 0, isEnglish: 0 }
  const rows: [string, Record<Found["kind"], number>][] = []
  for (const path of (args.length ? args : ["app"]).flatMap(listFiles)) {
    const counts = { object: 0, tuple: 0, isEnglish: 0 }
    for (const item of scan(path)) {
      counts[item.kind]++
      totals[item.kind]++
    }
    if (counts.object + counts.tuple + counts.isEnglish > 0)
      rows.push([relative(ROOT, path), counts])
  }
  rows.sort(
    ([, a], [, b]) =>
      b.object + b.tuple + b.isEnglish - (a.object + a.tuple + a.isEnglish),
  )
  for (const [path, c] of rows)
    console.log(`${c.object}\t${c.tuple}\t${c.isEnglish}\t${path}`)
  console.log(
    `合計 { ja, en }: ${totals.object}、[日本語, English]: ${totals.tuple}、isEnglish ?: ${totals.isEnglish}（${rows.length} ファイル）`,
  )
}
