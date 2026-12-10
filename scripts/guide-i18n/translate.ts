/**
 * 解説記事の英語版から、日本語・英語以外の言語の版（app/lib/guides/i18n/<locale>.ts）を作る
 *
 *   GEMINI_API_KEY=... bun --preload=./scripts/test/lingui-macro.ts scripts/guide-i18n/translate.ts [--locale ko] [--slug prompt-basics] [--write]
 *   （記事の本文が Lingui のマクロを使うファイルを読むので、テストと同じ変換を preload する）
 *
 * - モデルは gemini-3.1-flash-lite（GUIDE_TRANSLATE_MODEL で変えられるが、Pro・推論モデルは使わない。AGENTS.md の費用の決まり）
 * - 直訳ではなく、その言語でよく検索される言い方でタイトル・description・見出しを付ける
 * - 呪文（code）・リンク先・画像の id は訳さずにそのまま残す（文だけを配列で渡して、同じ位置に戻す）
 * - 画面の名前は、その言語の画面の訳（app/locales/<locale>/messages.po）に合わせる
 * - 結果は /tmp/guide-i18n/<locale>/<slug>.json に置き、--write で TS のファイルを書く（できているものは呼ばない。--slug を付けるとその記事だけ差し替える）
 * - 使ったトークンと見込みの費用を最後に出す
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { join } from "node:path"
import type { GuideSlug } from "~/lib/guides/guide-summaries"
import type {
  GuideArticleText,
  GuideBlock,
  GuideLocaleText,
} from "~/lib/guides/guide-types"
import { readPo } from "../i18n/po-file"

// preload の変換（非同期で準備される）が効いてから本文を読む
await new Promise((resolve) => setTimeout(resolve, 300))
const { GUIDE_TEXT_EN } = await import("~/lib/guides/guide-articles-en")
const { GUIDE_SLUGS } = await import("~/lib/guides/guide-summaries")
const { GUIDE_TEXT_TRANSLATED } = await import("~/lib/guides/i18n")

const REPO = join(import.meta.dir, "..", "..")
const CACHE = "/tmp/guide-i18n"
const MODEL = process.env.GUIDE_TRANSLATE_MODEL || "gemini-3.1-flash-lite"
if (/pro|ultra|thinking|opus|sonnet/i.test(MODEL)) {
  throw new Error(`${MODEL} は高いモデルなので使わない`)
}
/** 見込みの単価（USD / 100 万トークン）。Flash-Lite の公開価格より少し高めに見る */
const PRICE = { input: 0.25, output: 1.5 }
const JPY_PER_USD = 160

const LOCALES: Record<string, { name: string; hints: string }> = {
  "zh-Hant": {
    name: "Traditional Chinese as used in Taiwan (zh-TW)",
    hints: "AI繪圖、AI 咒語/提示詞、負面提示詞、Stable Diffusion 模型推薦、Danbooru 標籤",
  },
  ko: {
    name: "Korean",
    hints: "AI 그림 프롬프트 작성법, 네거티브 프롬프트, 스테이블 디퓨전 모델 추천, 단부루 태그",
  },
  "zh-Hans": {
    name: "Simplified Chinese as used in mainland China (zh-CN)",
    hints: "AI绘画提示词、AI绘画咒语、负面提示词、Stable Diffusion 模型推荐、Danbooru 标签大全",
  },
  ru: {
    name: "Russian",
    hints: "промпты для нейросети, как писать промпты, негативный промпт, аниме модели Stable Diffusion, теги Danbooru",
  },
  es: {
    name: "Spanish (neutral, for Spain and Latin America)",
    hints: "prompts para IA anime, cómo escribir prompts, prompt negativo, mejores modelos de Stable Diffusion, etiquetas de Danbooru",
  },
  pt: {
    name: "Brazilian Portuguese (pt-BR)",
    hints: "prompts para IA, como escrever prompts, prompt negativo, melhores modelos Stable Diffusion anime, tags do Danbooru",
  },
  de: {
    name: "German",
    hints: "KI-Bilder Prompts, Prompts schreiben, Negativ-Prompt, beste Stable Diffusion Anime-Modelle, Danbooru-Tags",
  },
  fr: {
    name: "French",
    hints: "prompts IA anime, comment écrire un prompt, prompt négatif, meilleurs modèles Stable Diffusion, tags Danbooru",
  },
  it: {
    name: "Italian",
    hints: "prompt per immagini IA anime, come scrivere un prompt, prompt negativo, migliori modelli Stable Diffusion, tag Danbooru",
  },
  id: {
    name: "Indonesian",
    hints: "prompt AI anime, cara menulis prompt, prompt negatif, model Stable Diffusion terbaik, tag Danbooru",
  },
  sv: {
    name: "Swedish",
    hints: "AI-bilder prompt, skriva prompts, negativ prompt, bästa Stable Diffusion-modellerna, Danbooru-taggar",
  },
  hi: {
    name: "Hindi (Devanagari script)",
    hints: "AI इमेज प्रॉम्प्ट कैसे लिखें, एनीमे AI आर्ट, नेगेटिव प्रॉम्प्ट, Stable Diffusion मॉडल, Danbooru टैग",
  },
  vi: {
    name: "Vietnamese",
    hints: "prompt vẽ tranh AI anime, cách viết prompt, negative prompt, model Stable Diffusion tốt nhất, tag Danbooru",
  },
  th: {
    name: "Thai",
    hints: "พรอมต์ AI วาดรูปอนิเมะ, วิธีเขียนพรอมต์, Negative Prompt, โมเดล Stable Diffusion, แท็ก Danbooru",
  },
}

/** 記事に出てくる画面の名前（日本語の msgid → 英語版の記事での書き方） */
const UI_TERMS: [string, string][] = [
  ["キーワードから選ぶ", "Select from keywords"],
  ["おすすめセット", "Recommended sets"],
  ["最近使った", "Recent"],
  ["生成履歴", "Recent generations"],
  ["生成履歴から選ぶ", "Choose from generated images"],
  ["問題を報告する", "Report an issue"],
  ["今日のお題", "Daily themes"],
  ["AI評価", "AI grading"],
  ["生成情報", "Generation Info"],
  ["この呪文で生成", "Generate with this"],
  ["年齢制限", "Rating"],
  ["予約投稿", "Scheduled post"],
  ["生成する", "Generate"],
]

const arg = (name: string) => {
  const index = process.argv.indexOf(name)
  return index >= 0 ? process.argv[index + 1] : undefined
}
const onlyLocale = arg("--locale")
const onlySlug = arg("--slug")
const write = process.argv.includes("--write")

const usage = { input: 0, output: 0, calls: 0 }

/** 訳す文を順に取り出す（呪文・リンク先・画像の id は取り出さない） */
const collect = (blocks: GuideBlock[]): string[] =>
  blocks.flatMap((block): string[] => {
    switch (block.type) {
      case "h2":
      case "p":
      case "tip":
        return [block.text]
      case "list":
        return block.items
      case "code":
        return block.caption ? [block.caption] : []
      case "links":
        return [
          ...(block.title ? [block.title] : []),
          ...block.items.map((item) => item.label),
        ]
      case "image":
        return [block.alt, ...(block.caption ? [block.caption] : [])]
      case "compare":
        return [
          ...(block.title ? [block.title] : []),
          ...(block.caption ? [block.caption] : []),
          ...block.items.flatMap((item) => [item.label, item.alt]),
        ]
      case "feature":
        return [
          block.alt,
          block.title,
          block.text,
          ...(block.badge ? [block.badge] : []),
          block.linkLabel,
        ]
      case "plans":
        return []
    }
  })

/** collect と同じ順で訳を戻す */
const restore = (blocks: GuideBlock[], strings: string[]): GuideBlock[] => {
  let index = 0
  const next = () => {
    const value = strings[index]
    index++
    if (value === undefined) throw new Error("strings too short")
    return value
  }
  const result = blocks.map((block): GuideBlock => {
    switch (block.type) {
      case "h2":
      case "p":
      case "tip":
        return { ...block, text: next() }
      case "list":
        return { ...block, items: block.items.map(() => next()) }
      case "code":
        return block.caption ? { ...block, caption: next() } : block
      case "links": {
        const title = block.title ? next() : undefined
        return {
          ...block,
          ...(title ? { title } : {}),
          items: block.items.map((item) => ({ ...item, label: next() })),
        }
      }
      case "image":
        return {
          ...block,
          alt: next(),
          ...(block.caption ? { caption: next() } : {}),
        }
      case "compare": {
        const title = block.title ? next() : undefined
        const caption = block.caption ? next() : undefined
        return {
          ...block,
          ...(title ? { title } : {}),
          ...(caption ? { caption } : {}),
          items: block.items.map((item) => ({
            ...item,
            label: next(),
            alt: next(),
          })),
        }
      }
      case "feature": {
        const alt = next()
        const title = next()
        const text = next()
        const badge = block.badge ? next() : undefined
        return {
          ...block,
          alt,
          title,
          text,
          ...(badge ? { badge } : {}),
          linkLabel: next(),
        }
      }
      case "plans":
        return block
    }
  })
  if (index !== strings.length) throw new Error("strings too long")
  return result
}

const { PROMPT_KEYWORD_CATEGORIES, NEGATIVE_KEYWORD_CATEGORIES } = await import(
  "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"
)
/** 呪文のタグとして知っている語（生成画面のキーワード集と、記事に出てくる品質の語） */
const KNOWN_TAGS = new Set([
  ...[...PROMPT_KEYWORD_CATEGORIES, ...NEGATIVE_KEYWORD_CATEGORIES].flatMap(
    (category) => category.keywords.map(([tag]) => tag),
  ),
  "1girl",
  "masterpiece",
  "best quality",
  "high score",
  "great score",
  "absurdres",
  "very aesthetic",
  "worst quality",
  "low quality",
  "worst aesthetic",
  "displeasing",
])

/**
 * 呪文の書き方の部分（(tag:1.2) と、知っているタグがカンマで 2 つ以上並んだもの）。訳でもそのまま残るはず
 */
const promptFragments = (text: string) => [
  ...(text.match(/\([a-z ]+:\d\.\d\)/g) ?? []),
  ...(text.match(/[a-z0-9_ ]+(?:, [a-z0-9_ ]+)+/g) ?? []).flatMap((list) => {
    const tags = list
      .split(", ")
      .map((tag) => tag.trim())
      .filter((tag) => KNOWN_TAGS.has(tag))
    return tags.length >= 2 ? tags : []
  }),
]

const uiTermsFor = (locale: string) => {
  const entries = readPo(join(REPO, `app/locales/${locale}/messages.po`))
  return UI_TERMS.flatMap(([ja, en]) => {
    const entry = entries.find(
      (item) => item.msgid === ja && item.context === null,
    )
    return entry?.msgstr ? [`- "${en}" → "${entry.msgstr}"`] : []
  }).join("\n")
}

const callGemini = async (prompt: string) => {
  const key = process.env.GEMINI_API_KEY
  if (!key) throw new Error("GEMINI_API_KEY がない")
  for (let attempt = 0; attempt < 5; attempt++) {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "content-type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts: [{ text: prompt }] }],
          generationConfig: {
            responseMimeType: "application/json",
            temperature: 0.3,
          },
        }),
      },
    )
    if (response.status === 429 || response.status >= 500) {
      await new Promise((resolve) => setTimeout(resolve, 5000 * (attempt + 1)))
      continue
    }
    if (!response.ok) {
      throw new Error(`Gemini ${response.status} ${(await response.text()).slice(0, 300)}`)
    }
    const json = (await response.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[]
      usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number }
    }
    usage.calls++
    usage.input += json.usageMetadata?.promptTokenCount ?? 0
    usage.output += json.usageMetadata?.candidatesTokenCount ?? 0
    return (json.candidates?.[0]?.content?.parts ?? [])
      .map((part) => part.text ?? "")
      .join("")
  }
  throw new Error("Gemini: retries exhausted")
}

type Output = {
  title: string
  description: string
  summaryTitle: string
  summaryDescription: string
  coverAlt: string
  strings: string[]
}

const problemsOf = (source: string[], output: Output) => {
  const problems: string[] = []
  if (!Array.isArray(output.strings) || output.strings.length !== source.length) {
    return [`strings must have exactly ${source.length} items (got ${output.strings?.length})`]
  }
  for (const [index, text] of source.entries()) {
    const translated = output.strings[index] ?? ""
    if (translated.trim() === "") problems.push(`#${index} is empty`)
    for (const fragment of promptFragments(text)) {
      if (!translated.includes(fragment)) {
        problems.push(`#${index} must keep the prompt text "${fragment}" exactly`)
      }
    }
    if (/\*\*|^#+ |\]\(/m.test(translated) && !/\*\*|^#+ |\]\(/m.test(text)) {
      problems.push(`#${index} must not add Markdown`)
    }
  }
  for (const field of ["title", "description", "summaryTitle", "summaryDescription", "coverAlt"] as const) {
    if (typeof output[field] !== "string" || output[field].trim() === "") {
      problems.push(`${field} is empty`)
    }
  }
  return problems
}

const translateArticle = async (
  locale: string,
  slug: GuideSlug,
  article: GuideArticleText,
): Promise<GuideArticleText> => {
  const cachePath = join(CACHE, locale, `${slug}.json`)
  const source = collect(article.blocks)
  if (existsSync(cachePath)) {
    const cached = JSON.parse(readFileSync(cachePath, "utf8")) as Output
    if (problemsOf(source, cached).length === 0) {
      const { strings, ...texts } = cached
      return {
        ...texts,
        updatedAt: article.updatedAt,
        blocks: restore(article.blocks, strings),
      }
    }
  }
  const { name, hints } = LOCALES[locale]
  const base = [
    `You are localizing a how-to guide from Aipictors (a Japanese AI art posting site with a free image generator) from English into ${name}.`,
    "Write natural, fluent text a native reader would expect from a good guide. Do not translate word for word; keep the meaning and every fact, and do not add or drop information.",
    `For "title", "description" and the section headings, use the wording people in that language actually search for. Typical search phrases: ${hints}. Keep the title under about 60 characters and the description about 120-160 characters (count CJK/Thai characters as 2).`,
    '"summaryTitle" and "summaryDescription" are the shorter card texts shown in the article list.',
    "Never translate: prompt tags and anything that looks like a prompt (1girl, long hair, masterpiece, (tag:1.2), comma-separated English tags), Danbooru tag names, model names (Animagine XL, Illustrious, Pony, FLUX, Gemini, Nano Banana, SD1.5, SDXL, bluePencil, Hassaku XL ...), seed, Aipictors, URLs like www.aipictors.com/generation. Keep them exactly as written, in English.",
    'Plan names stay in English exactly as written: Free, Lite, Standard, Premium, Aipictors+ (for example "Lite and up" keeps "Lite"). Do not add prices or currency amounts.',
    "In list items like \"Subject: 1girl, cat, scenery\", translate only the label before the colon. Tag names mentioned inside a sentence (for example short hair and long hair, bad hands, worst quality) also stay in English.",
    "Aipictors screen names: use these exact labels from the site's interface in this language (English label → label to use):",
    uiTermsFor(locale),
    "Plain text only: no Markdown, no HTML. Keep the same number of items in \"strings\", in the same order, one translation per item.",
    "Return JSON: {\"title\": string, \"description\": string, \"summaryTitle\": string, \"summaryDescription\": string, \"coverAlt\": string, \"strings\": string[]}",
    "",
    JSON.stringify(
      {
        title: article.title,
        description: article.description,
        summaryTitle: article.summaryTitle,
        summaryDescription: article.summaryDescription,
        coverAlt: article.coverAlt,
        strings: source,
      },
      null,
      1,
    ),
  ].join("\n")
  let feedback: string[] = []
  for (let attempt = 0; attempt < 3; attempt++) {
    const prompt =
      feedback.length > 0
        ? `${base}\n\nYour previous answer had these problems; fix them:\n${feedback.join("\n")}`
        : base
    const text = await callGemini(prompt)
    let output: Output
    try {
      output = JSON.parse(text) as Output
    } catch {
      feedback = ["The answer was not valid JSON."]
      continue
    }
    feedback = problemsOf(source, output)
    if (feedback.length === 0) {
      mkdirSync(join(CACHE, locale), { recursive: true })
      writeFileSync(cachePath, JSON.stringify(output, null, 1))
      return {
        title: output.title,
        description: output.description,
        summaryTitle: output.summaryTitle,
        summaryDescription: output.summaryDescription,
        coverAlt: output.coverAlt,
        updatedAt: article.updatedAt,
        blocks: restore(article.blocks, output.strings),
      }
    }
    console.log(locale, slug, "retry:", feedback.slice(0, 5).join(" / "))
  }
  throw new Error(`${locale} ${slug}: ${feedback.join(" / ")}`)
}

const translateIndex = async (locale: string) => {
  const cachePath = join(CACHE, locale, "_index.json")
  if (existsSync(cachePath)) {
    return JSON.parse(readFileSync(cachePath, "utf8")) as GuideLocaleText["index"]
  }
  const { name, hints } = LOCALES[locale]
  const text = await callGemini(
    [
      `Localize the title, heading and description of the guide list page of Aipictors (a Japanese AI art posting site with a free image generator) from English into ${name}.`,
      `Use the wording people in that language search for (${hints}). Keep Danbooru, Stable Diffusion and Aipictors in English. Title under about 60 characters, description about 120-160 characters. Plain text.`,
      'Return JSON: {"title": string, "heading": string, "description": string}',
      JSON.stringify(GUIDE_TEXT_EN.index),
    ].join("\n"),
  )
  const output = JSON.parse(text) as GuideLocaleText["index"]
  if (!output.title || !output.heading || !output.description) {
    throw new Error(`${locale} index: empty field`)
  }
  mkdirSync(join(CACHE, locale), { recursive: true })
  writeFileSync(cachePath, JSON.stringify(output, null, 1))
  return output
}

const constName = (locale: string) =>
  `GUIDE_TEXT_${locale.replace("-", "_").toUpperCase()}`

const locales = Object.keys(LOCALES).filter(
  (locale) => !onlyLocale || locale === onlyLocale,
)
for (const locale of locales) {
  // --slug のときは、ほかの記事は今のファイルの訳をそのまま残す
  const articles: Partial<Record<GuideSlug, GuideArticleText>> = onlySlug
    ? { ...GUIDE_TEXT_TRANSLATED[locale as keyof typeof GUIDE_TEXT_TRANSLATED]?.articles }
    : {}
  for (const slug of GUIDE_SLUGS) {
    if (onlySlug && slug !== onlySlug) continue
    const english = GUIDE_TEXT_EN.articles[slug]
    if (!english) continue
    articles[slug] = await translateArticle(locale, slug, english)
    console.log(locale, slug, "ok")
  }
  const index = await translateIndex(locale)
  if (write) {
    // 記事の順は GUIDE_SLUGS に合わせる
    const ordered = Object.fromEntries(
      GUIDE_SLUGS.flatMap((slug) => (articles[slug] ? [[slug, articles[slug]]] : [])),
    )
    const body: GuideLocaleText = { index, articles: ordered }
    writeFileSync(
      join(REPO, `app/lib/guides/i18n/${locale}.ts`),
      [
        'import type { GuideLocaleText } from "~/lib/guides/guide-types"',
        "",
        `/** 解説記事の ${locale} の版（英語版から scripts/guide-i18n/translate.ts で訳した。手で直してよい） */`,
        `export const ${constName(locale)}: GuideLocaleText = ${JSON.stringify(body, null, 2)}`,
        "",
      ].join("\n"),
    )
    console.log("wrote", locale)
  }
}

const usd =
  (usage.input * PRICE.input + usage.output * PRICE.output) / 1_000_000
console.log(
  `model ${MODEL} calls ${usage.calls} input ${usage.input} output ${usage.output} ≈ $${usd.toFixed(4)} (¥${Math.round(usd * JPY_PER_USD)})`,
)
