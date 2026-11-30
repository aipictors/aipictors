import { DocumentTransform } from "@apollo/client/index"
import {
  type ArgumentNode,
  type DocumentNode,
  type FieldNode,
  Kind,
  visit,
} from "graphql"
import {
  getLocaleConfig,
  INTERNATIONAL_LOCALE,
  type SupportedLocale,
} from "~/lib/i18n/locales"
import { getRequestLocale } from "~/lib/request-locale"
import { getPathLocale } from "~/utils/locale-path"

/**
 * 投稿者の文の訳（API の titleTranslations など）は、画面の言語と代わりの言語（英語）の分だけ取る。
 * 訳は 14 言語あり、全部取ると一覧の応答が何倍にもなるので、問い合わせに locales を自動で足す
 * （フラグメントごとに変数を渡さなくて済むように。locales を書いてあるフィールドはそのまま）
 */
const TRANSLATION_FIELDS = new Set([
  "titleTranslations",
  "descriptionTranslations",
  "nameTranslations",
])

/** 今の画面の言語（ブラウザは URL、サーバーは描画中のリクエスト）。分からなければ null */
export const currentContentLocale = (): SupportedLocale | null => {
  if (typeof window !== "undefined") {
    return getPathLocale(window.location.pathname)
  }
  return getRequestLocale() ?? null
}

/** 画面の言語で使う訳の言語（use-content-text.ts の決め方: その言語 → 英語） */
export const contentLocalesFor = (locale: SupportedLocale): string[] => [
  ...new Set([
    locale,
    ...getLocaleConfig(locale).fallbacks,
    INTERNATIONAL_LOCALE,
  ]),
]

const localesArgument = (locales: readonly string[]): ArgumentNode => ({
  kind: Kind.ARGUMENT,
  name: { kind: Kind.NAME, value: "locales" },
  value: {
    kind: Kind.LIST,
    values: locales.map((value) => ({ kind: Kind.STRING, value })),
  },
})

/** 訳のフィールドに locales を足す */
export const addContentLocales = (
  document: DocumentNode,
  locales: readonly string[],
): DocumentNode =>
  visit(document, {
    Field(node: FieldNode) {
      if (
        !TRANSLATION_FIELDS.has(node.name.value) ||
        node.arguments?.some((argument) => argument.name.value === "locales")
      ) {
        return undefined
      }
      return {
        ...node,
        arguments: [...(node.arguments ?? []), localesArgument(locales)],
      }
    },
  })

/**
 * Apollo の documentTransform。キャッシュにも locales 付きで入るので、言語を切り替えても別の言語の訳を出さない
 */
export const contentLocalesTransform = new DocumentTransform(
  (document) => {
    const locale = currentContentLocale()
    return locale === null
      ? document
      : addContentLocales(document, contentLocalesFor(locale))
  },
  { getCacheKey: (document) => [document, currentContentLocale() ?? ""] },
)
