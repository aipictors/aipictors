/**
 * 多言語化の段階 3（docs/i18n.md）: 古い `useTranslation()` の `t(日本語, English)` の呼び出しが残っている場所を出す。
 * `const t = useTranslation()` のほか、引数や型で受け取った `TranslationFn` の呼び出しも数える。
 *
 *   bun scripts/i18n/inventory-translation-calls.ts [ディレクトリ]...
 */
import { readdirSync, readFileSync, statSync } from "node:fs"
import { join, relative, resolve } from "node:path"
import ts from "typescript"

const ROOT = resolve(import.meta.dir, "../..")

function scan(path: string) {
  const text = readFileSync(path, "utf8")
  if (!/use-translation/.test(text)) return []
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true)
  const names = new Set<string>()
  const collect = (node: ts.Node) => {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      node.initializer &&
      ts.isCallExpression(node.initializer) &&
      node.initializer.expression.getText(source) === "useTranslation"
    )
      names.add(node.name.text)
    if (
      (ts.isParameter(node) || ts.isPropertySignature(node)) &&
      node.type &&
      /\bTranslationFn\b/.test(node.type.getText(source)) &&
      (ts.isIdentifier(node.name) || ts.isStringLiteral(node.name))
    )
      names.add(node.name.text)
    ts.forEachChild(node, collect)
  }
  collect(source)
  const found: { line: number; text: string }[] = []
  const visit = (node: ts.Node) => {
    if (ts.isCallExpression(node)) {
      const callee = node.expression
      const name = ts.isIdentifier(callee)
        ? callee.text
        : ts.isPropertyAccessExpression(callee) &&
            !["workTitle", "text", "tag"].includes(callee.name.text) &&
            ts.isIdentifier(callee.name)
          ? callee.name.text
          : null
      if (name && names.has(name) && node.arguments.length >= 1)
        found.push({
          line:
            source.getLineAndCharacterOfPosition(node.getStart(source)).line +
            1,
          text: node.getText(source).replace(/\s+/g, " ").slice(0, 110),
        })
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
      !child.includes("__tests__")
      ? [child]
      : []
  })
}

let total = 0
for (const path of process.argv
  .slice(2)
  .concat(process.argv.length > 2 ? [] : ["app"])
  .flatMap(listFiles)) {
  for (const item of scan(path)) {
    total++
    console.log(`${relative(ROOT, path)}:${item.line} ${item.text}`)
  }
}
console.log(`合計: ${total}`)
