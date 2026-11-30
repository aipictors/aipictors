/**
 * 訳のない文（en・zh-Hant・ko の msgstr が空）を LLM で訳して PO に入れる（docs/i18n.md の「新しい文言の訳」）。
 *
 *   bun run i18n:translate                                   # lingui extract → この script → lingui extract
 *   bun scripts/i18n/auto-translate.ts [--locales en,ko] [--limit 100] [--dry-run]
 *
 * キーは環境変数から読む（値は出力しない）。ANTHROPIC_API_KEY があれば Claude、なければ GEMINI_API_KEY で Gemini。
 * モデルは I18N_TRANSLATE_MODEL で変えられる。どちらのキーもなければ何もせずに終わる（exit 0）。
 *
 * 英語を先に訳し（日本語から）、繁体字・韓国語は日本語と英語を見て訳す。用語集（glossary.json）を渡し、
 * 訳は translate-po.ts と同じ確認（変数・plural の形・タグ・かなの残り）を通ったものだけ入れる。通らなければ 1 回だけ訳し直させる。
 */
import { readPo, entryKey, type PoEntry, writePoTranslations } from "./po-file"
import {
  checkTranslation,
  glossary,
  KANA,
  normalizeTranslation,
  poPath,
  shortKey,
  withoutKeptJapanese,
} from "./translate-po"

const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  "zh-Hant": "Traditional Chinese as used in Taiwan (zh-TW)",
  ko: "Korean",
}

const BATCH_SIZE = 60

type Item = {
  ja: string
  en?: string
  context?: string
  file?: string
  placeholders?: string[]
}

type Provider = {
  name: string
  complete: (prompt: string) => Promise<string>
}

const getProvider = (): Provider | null => {
  const model = process.env.I18N_TRANSLATE_MODEL
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (anthropicKey) {
    const name = model ?? "claude-sonnet-5-5"
    return {
      name: `Anthropic ${name}`,
      complete: async (prompt) => {
        const response = await fetch("https://api.anthropic.com/v1/messages", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            "x-api-key": anthropicKey,
            "anthropic-version": "2023-06-01",
          },
          body: JSON.stringify({
            model: name,
            max_tokens: 16000,
            messages: [{ role: "user", content: prompt }],
          }),
        })
        if (!response.ok) {
          throw new Error(`Anthropic API ${response.status}`)
        }
        const json = (await response.json()) as {
          content: { type: string; text?: string }[]
        }
        return json.content.map((part) => part.text ?? "").join("")
      },
    }
  }
  const geminiKey = process.env.GEMINI_API_KEY
  if (geminiKey) {
    const name = model ?? "gemini-pro-latest"
    return {
      name: `Gemini ${name}`,
      complete: async (prompt) => {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${name}:generateContent`,
          {
            method: "POST",
            headers: {
              "content-type": "application/json",
              "x-goog-api-key": geminiKey,
            },
            body: JSON.stringify({
              contents: [{ role: "user", parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
          },
        )
        if (!response.ok) throw new Error(`Gemini API ${response.status}`)
        const json = (await response.json()) as {
          candidates?: { content?: { parts?: { text?: string }[] } }[]
        }
        return (json.candidates?.[0]?.content?.parts ?? [])
          .map((part) => part.text ?? "")
          .join("")
      },
    }
  }
  return null
}

const buildPrompt = (
  locale: string,
  items: Record<string, Item>,
  feedback?: Record<string, string>,
) => {
  const terms = [...glossary.fixed, ...glossary.terms]
    .filter((term) => term[locale])
    .map((term) => `- ${term.ja} → ${term[locale]}`)
    .join("\n")
  return [
    `You translate UI strings of Aipictors, a Japanese AI art posting and image generation site, into ${LOCALE_NAMES[locale]}.`,
    "The source is Japanese (ja). An English translation (en) is given for reference when available; if it differs from ja, follow ja.",
    "Rules:",
    "- Keep ICU MessageFormat syntax exactly: variables like {name}, plural/select blocks ({count, plural, one {...} other {...}}) and tags like <0>...</0>. Never rename or translate variable names; translate only the text inside plural/select options.",
    "- Never put an ASCII apostrophe (') directly before { or }.",
    "- Keep the same leading/trailing whitespace and line breaks (\\n) as ja.",
    "- Short and natural for a UI. Buttons, headings and labels are short.",
    "- Do not leave any Japanese kana (except tag names starting with # and ［改ページ］).",
    "- context tells the place or meaning (\"meta\" = page <title> or meta description). file is the source file.",
    glossary.style[locale] ? `- Style: ${glossary.style[locale]}` : "",
    locale === "ko"
      ? "- Korean: use 해요체 for sentences; quote UI items with ‘ ’ instead of 「」."
      : "",
    locale === "zh-Hant"
      ? "- Traditional Chinese: Taiwan wording, full-width punctuation (，。「」), never use ・. Use 你 (not 您)."
      : "",
    "Glossary (ja → translation):",
    terms,
    feedback
      ? `Some earlier translations were rejected. Fix them:\n${JSON.stringify(feedback)}`
      : "",
    'Return only a JSON object { "<key>": "<translation>" } with every key below.',
    JSON.stringify(items, null, 1),
  ]
    .filter((line) => line !== "")
    .join("\n")
}

const parseJson = (text: string): Record<string, unknown> => {
  const start = text.indexOf("{")
  const end = text.lastIndexOf("}")
  if (start === -1 || end === -1) return {}
  try {
    return JSON.parse(text.slice(start, end + 1)) as Record<string, unknown>
  } catch {
    return {}
  }
}

/** 訳を確かめる。問題があれば理由 */
const validate = (locale: string, entry: PoEntry, translation: string) =>
  checkTranslation(entry.msgid, translation) ??
  (locale !== "en" && KANA.test(withoutKeptJapanese(translation))
    ? "Japanese kana left"
    : null)

const withMsgidSpacing = (entry: PoEntry, value: string, locale: string) => {
  const lead = entry.msgid.match(/^\s*/)?.[0] ?? ""
  const trail = entry.msgid.match(/\s*$/)?.[0] ?? ""
  return `${lead}${normalizeTranslation(locale, value.trim())}${trail}`
}

const translateLocale = async (
  provider: Provider,
  locale: string,
  options: { limit: number; dryRun: boolean },
) => {
  const en = new Map(
    readPo(poPath("en"))
      .filter((entry) => !entry.obsolete)
      .map((entry) => [entryKey(entry), entry.msgstr]),
  )
  const pending = readPo(poPath(locale))
    .filter((entry) => !entry.obsolete && entry.msgstr === "")
    .slice(0, options.limit)
  if (pending.length === 0) {
    console.log(`${locale}: 訳のない文はない`)
    return 0
  }
  console.log(`${locale}: 訳のない ${pending.length} 件を ${provider.name} で訳す`)
  const translations = new Map<string, string>()
  const failed: string[] = []
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    const batch = pending.slice(i, i + BATCH_SIZE)
    const byKey = new Map(batch.map((entry) => [shortKey(entry), entry]))
    const items: Record<string, Item> = {}
    for (const [key, entry] of byKey) {
      const english = locale === "en" ? "" : (en.get(entryKey(entry)) ?? "")
      const placeholders = entry.comments
        .filter((comment) => comment.startsWith("placeholder "))
        .map((comment) => comment.replace(/^placeholder /, ""))
      items[key] = {
        ja: entry.msgid,
        ...(english ? { en: english } : {}),
        ...(entry.context ? { context: entry.context } : {}),
        ...(placeholders.length > 0 ? { placeholders } : {}),
        file: (entry.references[0] ?? "").replace(/^app\/routes\//, ""),
      }
    }
    let remaining = new Map(byKey)
    let feedback: Record<string, string> | undefined
    for (let attempt = 0; attempt < 2 && remaining.size > 0; attempt++) {
      const request = Object.fromEntries(
        [...remaining.keys()].map((key) => [key, items[key]]),
      )
      let output: Record<string, unknown> = {}
      try {
        output = parseJson(
          await provider.complete(buildPrompt(locale, request, feedback)),
        )
      } catch (error) {
        console.log(`  ${(error as Error).message}`)
      }
      feedback = {}
      const next = new Map<string, PoEntry>()
      for (const [key, entry] of remaining) {
        const value = output[key]
        if (typeof value !== "string" || value.trim() === "") {
          next.set(key, entry)
          continue
        }
        const translation = withMsgidSpacing(entry, value, locale)
        const problem = validate(locale, entry, translation)
        if (problem) {
          feedback[key] = `${translation} → ${problem}`
          next.set(key, entry)
          continue
        }
        translations.set(entryKey(entry), translation)
      }
      remaining = next
    }
    for (const [key, entry] of remaining) {
      failed.push(`${key}\t${entry.msgid.slice(0, 40).replace(/\n/g, " ")}`)
    }
    console.log(
      `  ${Math.min(i + BATCH_SIZE, pending.length)}/${pending.length}`,
    )
  }
  if (!options.dryRun) writePoTranslations(poPath(locale), translations)
  console.log(
    `${locale}: ${translations.size} 件を${options.dryRun ? "訳した（書き込まない）" : "入れた"}、訳せなかった ${failed.length} 件`,
  )
  for (const line of failed.slice(0, 20)) console.log(`  ${line}`)
  return translations.size
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const option = (name: string) => {
    const index = args.indexOf(name)
    return index === -1 ? undefined : args[index + 1]
  }
  const locales = (option("--locales") ?? "en,zh-Hant,ko").split(",")
  const limit = Number(option("--limit") ?? Number.POSITIVE_INFINITY)
  const dryRun = args.includes("--dry-run")
  const provider = getProvider()
  if (!provider) {
    console.log(
      "ANTHROPIC_API_KEY も GEMINI_API_KEY もないので訳さない（docs/i18n.md の「新しい文言の訳」）",
    )
    process.exit(0)
  }
  // 英語を先に入れて、ほかの言語の訳の参考にする
  for (const locale of ["en", "zh-Hant", "ko"].filter((code) =>
    locales.includes(code),
  )) {
    await translateLocale(provider, locale, { limit, dryRun })
  }
}
