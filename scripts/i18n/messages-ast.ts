import ts from "typescript"
import { messageId } from "../../app/i18n/message-id"

/**
 * t("日本語", "English") の呼び出しと、日英の組のデータを TypeScript の構文木から見つける。
 * ビルドの変換（vite-plugin.ts）と抜き出し（extract.ts）で同じ判定・同じ ID にする。
 */

const JAPANESE = /[\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Han}]/u

export const containsJapanese = (text: string) => JAPANESE.test(text)

export type SourceMessage = {
  ja: string
  en: string
  /** 変数入りの文の {0} {1}… に入る式（翻訳の手がかり） */
  placeholders?: string[]
}

/** 変数を {0} {1}… にした文字列（テンプレートでなければそのまま） */
const templateKey = (node: ts.TemplateExpression) => {
  let text = node.head.text
  node.templateSpans.forEach((span, index) => {
    text += `{${index}}${span.literal.text}`
  })
  return text
}

/** 固定の文字列（"…" / `…` / "…" + "…"）なら値を返す */
export const staticString = (node: ts.Node | undefined): string | null => {
  if (node === undefined) return null
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) {
    return node.text
  }
  if (ts.isParenthesizedExpression(node)) return staticString(node.expression)
  if (
    ts.isBinaryExpression(node) &&
    node.operatorToken.kind === ts.SyntaxKind.PlusToken
  ) {
    const left = staticString(node.left)
    const right = staticString(node.right)
    return left !== null && right !== null ? left + right : null
  }
  return null
}

/** cond ? "a" : "b" のような、取りうる固定の文字列の一覧（決まらないときは null） */
const staticAlternatives = (node: ts.Node | undefined): string[] | null => {
  if (node === undefined) return null
  const value = staticString(node)
  if (value !== null) return [value]
  if (ts.isParenthesizedExpression(node)) {
    return staticAlternatives(node.expression)
  }
  if (ts.isConditionalExpression(node)) {
    const whenTrue = staticAlternatives(node.whenTrue)
    const whenFalse = staticAlternatives(node.whenFalse)
    return whenTrue && whenFalse ? [...whenTrue, ...whenFalse] : null
  }
  return null
}

/**
 * 翻訳の呼び出しなら、日本語と英語の引数を返す。
 * - t("日本語", "English") / props.t(…)（1 つ目が日本語を含む）
 * - translate(locale, "日本語", "English")（React の外。app/i18n/runtime.ts）
 */
const translationArgs = (
  node: ts.CallExpression,
): [ts.Expression, ts.Expression | undefined] | null => {
  const callee = node.expression
  const name = ts.isIdentifier(callee)
    ? callee.text
    : ts.isPropertyAccessExpression(callee)
      ? callee.name.text
      : null
  let args: readonly ts.Expression[]
  if (
    name === "t" &&
    node.arguments.length >= 1 &&
    node.arguments.length <= 2
  ) {
    args = node.arguments
  } else if (name === "translate" && node.arguments.length === 3) {
    args = node.arguments.slice(1)
  } else {
    return null
  }
  const first = args[0]
  const isJapanese = ts.isTemplateExpression(first)
    ? containsJapanese(templateKey(first))
    : (staticAlternatives(first)?.some(containsJapanese) ?? false)
  return isJapanese ? [first, args[1]] : null
}

/** 日本語側の文（テンプレートなら {0} 形式） */
const jaKeys = (node: ts.Expression): string[] | null =>
  ts.isTemplateExpression(node) ? [templateKey(node)] : staticAlternatives(node)

export type TemplateCall = {
  /** 英語のテンプレートの先頭の位置（ここにタグを入れる） */
  start: number
  id: string
}

export type Found = {
  messages: Map<string, SourceMessage>
  templates: TemplateCall[]
}

const addMessage = (
  messages: Map<string, SourceMessage>,
  message: SourceMessage,
) => {
  if (containsJapanese(message.en)) return
  if (message.ja === message.en && !containsJapanese(message.ja)) return
  const id = messageId(message.ja, message.en)
  if (!messages.has(id)) messages.set(id, message)
}

/** { ja: "…", en: "…" }・{ name: "…", enName: "…" } などの組 */
const pairFromObject = (node: ts.ObjectLiteralExpression) => {
  const values = new Map<string, string>()
  for (const property of node.properties) {
    if (!ts.isPropertyAssignment(property)) continue
    const name =
      ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)
        ? property.name.text
        : null
    if (name === null) continue
    const value = staticString(property.initializer)
    if (value !== null) values.set(name, value)
  }
  const pairs: SourceMessage[] = []
  const ja = values.get("ja")
  const en = values.get("en")
  if (ja !== undefined && en !== undefined) pairs.push({ ja, en })
  for (const [name, value] of values) {
    // descriptionJA / descriptionEN・titleJa / titleEn
    const suffix = name.match(/^(.+)(EN|En)$/)
    if (suffix) {
      const jaValue =
        values.get(`${suffix[1]}JA`) ?? values.get(`${suffix[1]}Ja`)
      if (jaValue !== undefined) pairs.push({ ja: jaValue, en: value })
    }
    const match = name.match(/^en([A-Z].*)$/)
    if (!match) continue
    const base = `${match[1][0].toLowerCase()}${match[1].slice(1)}`
    const jaValue = values.get(base) ?? values.get(`ja${match[1]}`)
    if (jaValue !== undefined) pairs.push({ ja: jaValue, en: value })
  }
  return pairs.filter((pair) => containsJapanese(pair.ja))
}

/** ["日本語", "English"] の組 */
const pairFromArray = (node: ts.ArrayLiteralExpression) => {
  if (node.elements.length !== 2) return null
  const ja = staticString(node.elements[0])
  const en = staticString(node.elements[1])
  if (ja === null || en === null) return null
  if (!containsJapanese(ja) || containsJapanese(en)) return null
  return { ja, en }
}

/**
 * ファイルの中の文を集める。
 * - withData: 日英の組のデータ（t(x.ja, x.en) で使う）も集める（抜き出しのとき）
 */
export const findMessages = (
  fileName: string,
  code: string,
  options: { withData: boolean },
): Found => {
  const messages = new Map<string, SourceMessage>()
  const templates: TemplateCall[] = []
  const source = ts.createSourceFile(
    fileName,
    code,
    ts.ScriptTarget.Latest,
    true,
    fileName.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  )

  const visit = (node: ts.Node) => {
    const args = ts.isCallExpression(node) ? translationArgs(node) : null
    if (args !== null) {
      const [first, second] = args
      const jaList = jaKeys(first)
      if (jaList !== null) {
        if (second !== undefined && ts.isTemplateExpression(second)) {
          // 変数入りの英語の文: ビルドでタグを付け、実行時に ID と値を t に渡す
          if (!ts.isTemplateExpression(first) || jaList.length === 1) {
            const en = templateKey(second)
            const ja = jaList[0]
            const id = messageId(ja, en)
            templates.push({ start: second.getStart(source), id })
            if (!containsJapanese(en)) {
              messages.set(id, {
                ja,
                en,
                placeholders: second.templateSpans.map((span) =>
                  span.expression.getText(source).replace(/\s+/g, " "),
                ),
              })
            }
          }
        } else if (!ts.isTemplateExpression(first)) {
          // 固定の文字列: 実行時に日本語と英語から ID を作る
          const enList =
            second === undefined ? [""] : staticAlternatives(second)
          for (const ja of jaList) {
            for (const en of enList ?? []) addMessage(messages, { ja, en })
          }
        }
      }
    } else if (options.withData) {
      if (ts.isObjectLiteralExpression(node)) {
        for (const pair of pairFromObject(node)) addMessage(messages, pair)
      } else if (ts.isArrayLiteralExpression(node)) {
        const pair = pairFromArray(node)
        if (pair) addMessage(messages, pair)
      }
    }
    ts.forEachChild(node, visit)
  }
  visit(source)
  return { messages, templates }
}
