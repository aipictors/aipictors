/**
 * 訳のない文（en と日本語・英語以外の全言語の msgstr が空）を LLM で訳して PO に入れる（docs/i18n.md の「新しい文言の訳」）。
 *
 *   bun run i18n:translate                                   # lingui extract → この script → lingui extract
 *   bun scripts/i18n/auto-translate.ts [--locales en,ko] [--limit 100] [--concurrency 4] [--dry-run]
 *
 * キーは環境変数から読む（値は出力しない）。ANTHROPIC_API_KEY があれば Claude、なければ GEMINI_API_KEY で Gemini。
 * モデルは I18N_TRANSLATE_MODEL で変えられる。どちらのキーもなければ何もせずに終わる（exit 0）。
 * 既定はいちばん安いモデル（Claude は Haiku、Gemini は Flash-Lite）。全言語の訳し直しのように量が多いと、
 * Pro / Opus / Sonnet では 1 回で数万円になる（2026-11-30 に gemini-pro-latest で 1 日約 2 万円）。
 * 高いモデルは I18N_ALLOW_EXPENSIVE_MODEL=1 を付けたときだけ使える（オーナーの了承を取ってから）。
 *
 * 英語を先に訳し（日本語から）、ほかの言語は日本語と英語を見て訳す（言語の一覧は app/lib/i18n/locales.ts）。用語集（glossary.json）を渡し、
 * 訳は translate-po.ts と同じ確認（変数・plural の形・タグ・かなの残り）を通ったものだけ入れる。通らなければ 1 回だけ訳し直させる。
 */
import { readPo, entryKey, type PoEntry, writePoTranslations } from "./po-file"
import {
  checkTranslation,
  glossary,
  leftoverJapanese,
  normalizeTranslation,
  poPath,
  shortKey,
  TRANSLATED_LOCALES,
} from "./translate-po"

const LOCALE_NAMES: Record<string, string> = {
  en: "English",
  "zh-Hant": "Traditional Chinese as used in Taiwan (zh-TW)",
  ko: "Korean",
  "zh-Hans": "Simplified Chinese as used in mainland China (zh-CN)",
  ru: "Russian",
  es: "Spanish (neutral, for Spain and Latin America)",
  pt: "Brazilian Portuguese (pt-BR)",
  de: "German",
  fr: "French",
  it: "Italian",
  id: "Indonesian",
  sv: "Swedish",
  hi: "Hindi (Devanagari script)",
  vi: "Vietnamese",
  th: "Thai",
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

class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

/** 混んでいる（429・5xx）ときは待って 3 回まで送り直す */
const completeWithRetry = async (provider: Provider, prompt: string) => {
  for (let attempt = 0; ; attempt++) {
    try {
      return await provider.complete(prompt)
    } catch (error) {
      const status = error instanceof ApiError ? error.status : 0
      if (attempt >= 3 || (status !== 429 && status < 500)) throw error
      await Bun.sleep(10_000 * 2 ** attempt)
    }
  }
}

/** 1 回で費用が大きくなりやすいモデル（Pro・Opus・Sonnet・Ultra など） */
const isExpensiveModel = (name: string) =>
  /(^|[-/])(pro|opus|sonnet|ultra)([-.]|$)|pro-latest/i.test(name)

const getProvider = (): Provider | null => {
  const model = process.env.I18N_TRANSLATE_MODEL || undefined
  if (
    model &&
    isExpensiveModel(model) &&
    process.env.I18N_ALLOW_EXPENSIVE_MODEL !== "1"
  ) {
    throw new Error(
      `${model} は高いモデルなので使わない（使うときは I18N_ALLOW_EXPENSIVE_MODEL=1）`,
    )
  }
  const anthropicKey = process.env.ANTHROPIC_API_KEY
  if (anthropicKey) {
    const name = model ?? "claude-haiku-5-5"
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
          throw new ApiError(
            `Anthropic API ${response.status}`,
            response.status,
          )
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
    const name = model ?? "gemini-3.1-flash-lite"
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
        if (!response.ok) {
          throw new ApiError(`Gemini API ${response.status}`, response.status)
        }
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
    "- Do not leave any Japanese kana or kanji (except tag names starting with # and ［改ページ］).",
    "- In plural blocks use the plural categories of the target language (e.g. Russian: one, few, many, other) and keep # where ja has it.",
    '- context tells the place or meaning ("meta" = page <title> or meta description). file is the source file.',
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
  (locale !== "en" && leftoverJapanese(locale, translation)
    ? "Japanese text left untranslated"
    : null)

const withMsgidSpacing = (entry: PoEntry, value: string, locale: string) => {
  const lead = entry.msgid.match(/^\s*/)?.[0] ?? ""
  const trail = entry.msgid.match(/\s*$/)?.[0] ?? ""
  return `${lead}${normalizeTranslation(locale, value.trim())}${trail}`
}

const translateLocale = async (
  provider: Provider,
  locale: string,
  options: { limit: number; dryRun: boolean; concurrency: number },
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
  console.log(
    `${locale}: 訳のない ${pending.length} 件を ${provider.name} で訳す`,
  )
  const translations = new Map<string, string>()
  const failed: string[] = []
  const batches: PoEntry[][] = []
  for (let i = 0; i < pending.length; i += BATCH_SIZE) {
    batches.push(pending.slice(i, i + BATCH_SIZE))
  }
  let done = 0
  let unsaved = 0
  const translateBatch = async (batch: PoEntry[]) => {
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
          await completeWithRetry(
            provider,
            buildPrompt(locale, request, feedback),
          ),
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
    done += batch.length
    unsaved++
    // 長くかかるので、途中までの訳もときどき書き込む
    if (!options.dryRun && unsaved >= 10) {
      writePoTranslations(poPath(locale), translations)
      unsaved = 0
    }
    console.log(`  ${locale} ${done}/${pending.length}`)
  }
  let nextBatch = 0
  await Promise.all(
    Array.from({ length: Math.max(1, options.concurrency) }, async () => {
      while (nextBatch < batches.length) {
        await translateBatch(batches[nextBatch++])
      }
    }),
  )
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
  const locales = option("--locales")?.split(",") ?? [
    "en",
    ...TRANSLATED_LOCALES,
  ]
  const limit = Number(option("--limit") ?? Number.POSITIVE_INFINITY)
  const dryRun = args.includes("--dry-run")
  const concurrency = Number(option("--concurrency") ?? 1)
  const provider = getProvider()
  if (!provider) {
    console.log(
      "ANTHROPIC_API_KEY も GEMINI_API_KEY もないので訳さない（docs/i18n.md の「新しい文言の訳」）",
    )
    process.exit(0)
  }
  // 英語を先に入れて、ほかの言語の訳の参考にする
  for (const locale of ["en", ...TRANSLATED_LOCALES].filter((code) =>
    locales.includes(code),
  )) {
    await translateLocale(provider, locale, { limit, dryRun, concurrency })
  }
}
