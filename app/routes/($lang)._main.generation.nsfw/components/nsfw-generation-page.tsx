import { useLingui } from "@lingui/react/macro"
import { useParams } from "@remix-run/react"
import {
  ArrowRight,
  Coins,
  Globe,
  ShieldAlert,
  Smartphone,
  Sparkles,
} from "lucide-react"
import type {
  BreadcrumbList,
  FAQPage,
  HowTo,
  ItemList,
  WebApplication,
  WithContext,
} from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { Button } from "~/components/ui/button"
import { config } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

type ShowcaseItem = {
  id: string
  style: string
  modelId: string
  model: string
  prompt: string
  negativePrompt: string
  tags: string[]
  image: string
  width: number
  height: number
}

type GenreTag = { name: string; count: number; path: string }

type Props = Readonly<{
  items: ShowcaseItem[]
  tags: GenreTag[]
}>

/** 紹介する R18 向けの公式モデル（ファイル名ではなく表示名。model-genre.ts の R18_MODEL_NAMES と合わせる） */
const ILLUSTRATION_MODELS = [
  "One Obsession (NoobAI)",
  "Visionary Illustrious",
  "Flanime Illustrious XL",
  "HikariXXX",
  "Perfect RSB Mix",
]
const REAL_MODELS = [
  "BeretMix Real",
  "CelestReal",
  "CyberRealistic XL",
  "CyberIllustrious",
  "FudukiMix",
]

/**
 * R18 の画像生成の紹介ページ
 * 見出し・作例（生成機で作った画像のモザイク。イラスト調・リアル調）・ジャンル・モデル・使い方・料金・ルール・よくある質問の順。
 * 構造化データは WebApplication・HowTo・FAQPage・ItemList・BreadcrumbList
 */
export function NsfwGenerationPage(props: Props) {
  const { t } = useLingui()
  const params = useParams()
  const lang = toLocaleFromLang(params.lang)
  const baseUrl = `${config.siteURL}${toLocalePathPrefix(lang)}`
  const pageUrl = `${baseUrl}/generation/nsfw`

  const illustrations = props.items.filter((item) => item.style !== "REAL")
  const reals = props.items.filter((item) => item.style === "REAL")

  const steps = [
    {
      title: t`ログインする`,
      body: t`無料の会員登録でログインします。R18の画像生成はログインしている18歳以上の方だけが使えます。`,
    },
    {
      title: t`ヘッダーを「R18」に切り替える`,
      body: t`画面上の「全年齢｜R18」の切り替えで R18 を選びます。はじめて切り替えるときに年齢の確認があります。`,
    },
    {
      title: t`R18向けのモデルを選んで生成する`,
      body: t`生成画面のモデルの一覧で R18 向けのモデルを選び、作りたい内容を呪文（プロンプト）に書いて生成ボタンを押します。作例の「この呪文で作る」からなら、モデルと呪文が入った状態で始められます。`,
    },
  ]

  const faqs = [
    {
      question: t`エロ画像は無料で生成できますか？`,
      answer: t`はい。無料プランでも毎日100コイン（通常の生成で10枚分）が届き、R18向けのモデルで生成できます。たくさん作りたい方は、1回4枚まとめて作れる有料プランもあります。`,
    },
    {
      question: t`生成した画像はほかの人に見られますか？`,
      answer: t`生成した画像は自分の生成履歴に残るだけで、投稿しない限りほかの人には公開されません。`,
    },
    {
      question: t`スマホでも使えますか？`,
      answer: t`はい。ブラウザで動くので、アプリを入れなくてもスマホ・パソコンのどちらでも使えます。`,
    },
    {
      question: t`作ったエロ画像を投稿できますか？`,
      answer: t`R18の作品として投稿できます。性器などにはモザイクが必要で、投稿画面にはモザイクをかける場所をおすすめする機能があります。`,
    },
    {
      question: t`どんな呪文（プロンプト）を書けばいいですか？`,
      answer: t`このページの作例の「この呪文で作る」から、その作例のモデルと呪文を入れた状態で生成画面を開けます。R18の呪文まとめでは、ジャンルごとに人気の呪文を探せます。`,
    },
    {
      question: t`海外からも使えますか？`,
      answer: t`はい。画面は日本語・英語など16の言語に対応しています。成人向けの画像の扱いは国や地域で違うので、お住まいの地域の法律に従ってご利用ください。`,
    },
    {
      question: t`作ってはいけないものはありますか？`,
      answer: t`子どもに見える人物の性的な画像、実在の人物の性的な画像（ディープフェイク）は、生成・投稿とも禁止です。詳しくは R-18 の利用規約をご覧ください。`,
    },
  ]

  const webApplication: WithContext<WebApplication> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t`Aipictors R18 画像生成`,
    url: pageUrl,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires JavaScript",
    inLanguage: lang,
    contentRating: "adult",
    description: t`ブラウザで使えるR18対応のAI画像生成。アニメ・イラスト調から写真のようなリアル調まで、エロ画像・えっちなAIイラストを無料で作れます（18歳以上）。`,
    offers: {
      "@type": "AggregateOffer",
      priceCurrency: "JPY",
      lowPrice: 0,
      highPrice: 3980,
      offerCount: 4,
    },
    publisher: {
      "@type": "Organization",
      name: "Aipictors",
      url: config.siteURL,
    },
  }

  const howTo: WithContext<HowTo> = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t`AIでエロ画像を生成する方法`,
    step: steps.map((step, index) => ({
      "@type": "HowToStep",
      position: index + 1,
      name: step.title,
      text: step.body,
    })),
  }

  const faqPage: WithContext<FAQPage> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  }

  const itemList: WithContext<ItemList> = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: t`Aipictorsの画像生成で作ったR18画像の作例（モザイク処理済み）`,
    itemListElement: props.items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      item: {
        "@type": "ImageObject",
        contentUrl: item.image,
        name: `${item.model}: ${item.tags.join(", ")}`,
      },
    })),
  }

  const breadcrumb: WithContext<BreadcrumbList> = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Aipictors",
        item: `${baseUrl}/`,
      },
      {
        "@type": "ListItem",
        position: 2,
        name: t`画像生成`,
        item: `${baseUrl}/generation`,
      },
      {
        "@type": "ListItem",
        position: 3,
        name: t`R18 画像生成`,
        item: pageUrl,
      },
    ],
  }

  const heroTiles = props.items.slice(0, 24)

  return (
    <div className="mx-auto w-full max-w-6xl space-y-16 px-4 pb-20">
      <AppJsonLdScript
        jsonLd={[webApplication, howTo, faqPage, itemList, breadcrumb]}
      />

      {/* 見出し: 後ろにモザイクの作例を敷き詰めて、何ができるページかを 1 枚目で見せる */}
      <section className="relative isolate overflow-hidden rounded-3xl bg-zinc-950 text-white">
        <div
          aria-hidden
          className="absolute inset-0 -z-10 grid grid-cols-4 gap-1 opacity-60 sm:grid-cols-6 md:grid-cols-8"
        >
          {heroTiles.map((item) => (
            <img
              key={item.id}
              src={item.image}
              alt=""
              loading="eager"
              decoding="async"
              className="aspect-[3/4] h-full w-full object-cover [image-rendering:pixelated]"
            />
          ))}
        </div>
        <div
          aria-hidden
          className="absolute inset-0 -z-10 bg-gradient-to-t from-zinc-950 via-zinc-950/80 to-zinc-950/40"
        />
        <div className="space-y-6 px-6 py-16 sm:px-12 sm:py-24">
          <p className="inline-flex items-center gap-2 rounded-full border border-pink-400/40 bg-pink-500/15 px-3 py-1 font-semibold text-pink-200 text-xs tracking-wide">
            <ShieldAlert className="size-3.5" />
            {t`18歳以上の方向け`}
          </p>
          <h1 className="max-w-3xl font-black text-4xl leading-tight tracking-tight sm:text-6xl">
            {t`エロ画像も、AIで作れる。`}
          </h1>
          <p className="max-w-2xl text-base text-zinc-300 leading-7 sm:text-lg">
            {t`Aipictors の画像生成は R18 に対応。アニメ・イラスト調から写真のようなリアル調まで、えっちな画像を無料で生成できます。ブラウザだけで、スマホからでも。`}
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              asChild
              size="lg"
              className="rounded-full bg-pink-600 px-6 font-bold text-white hover:bg-pink-500"
            >
              <Link to="/generation">
                {t`無料でエロ画像を生成する`}
                <ArrowRight className="ml-1 size-4" />
              </Link>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
              className="rounded-full border-white/30 bg-transparent px-6 text-white hover:bg-white/10 hover:text-white"
            >
              <Link to="/r">{t`R18の作品を見る`}</Link>
            </Button>
          </div>
          <ul className="flex flex-wrap gap-x-6 gap-y-2 pt-2 text-sm text-zinc-300">
            <li className="flex items-center gap-1.5">
              <Coins className="size-4 text-pink-300" />
              {t`毎日無料コイン`}
            </li>
            <li className="flex items-center gap-1.5">
              <Sparkles className="size-4 text-pink-300" />
              {t`R18向けモデル多数`}
            </li>
            <li className="flex items-center gap-1.5">
              <Smartphone className="size-4 text-pink-300" />
              {t`インストール不要`}
            </li>
            <li className="flex items-center gap-1.5">
              <Globe className="size-4 text-pink-300" />
              {t`16言語に対応`}
            </li>
          </ul>
        </div>
      </section>

      {/* 作例 */}
      <section aria-labelledby="nsfw-showcase" className="space-y-6">
        <div className="space-y-2">
          <h2
            id="nsfw-showcase"
            className="font-bold text-2xl sm:text-3xl"
          >{t`こんなエロ画像が作れます`}</h2>
          <p className="max-w-3xl text-muted-foreground text-sm leading-6">
            {t`Aipictors の画像生成で、R18 向けのモデルを使って実際に作った画像です。このページではモザイクをかけた縮小画像で紹介しています。「この呪文で作る」から、同じモデルと呪文で生成できます（18歳以上）。`}
          </p>
        </div>
        <ShowcaseGrid title={t`アニメ・イラスト調`} items={illustrations} />
        {reals.length > 0 && (
          <ShowcaseGrid title={t`リアル・実写風`} items={reals} />
        )}
      </section>

      {/* ジャンル（R18 の呪文まとめへの内部リンク） */}
      {props.tags.length > 0 && (
        <section aria-labelledby="nsfw-genres" className="space-y-4">
          <h2
            id="nsfw-genres"
            className="font-bold text-2xl"
          >{t`人気のR18ジャンルから呪文を探す`}</h2>
          <p className="text-muted-foreground text-sm">
            {t`ジャンルごとに、よく使われている呪文と作品をまとめています（18歳以上）。`}
          </p>
          <ul className="flex flex-wrap gap-2">
            {props.tags.map((tag) => (
              <li key={tag.name}>
                <Link
                  to={tag.path}
                  rel="nofollow"
                  className="inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-sm transition-colors hover:border-pink-500 hover:text-pink-600"
                >
                  #{tag.name}
                  <span className="text-muted-foreground text-xs">
                    {tag.count.toLocaleString()}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* モデル */}
      <section
        aria-labelledby="nsfw-models"
        className="grid gap-6 md:grid-cols-2"
      >
        <h2
          id="nsfw-models"
          className="font-bold text-2xl md:col-span-2"
        >{t`R18向けのモデル`}</h2>
        <ModelCard
          title={t`アニメ・イラスト調`}
          body={t`Illustrious・NoobAI 系の、R18 の表現に強いモデル。アニメ塗り・厚塗り・ギャルゲー風まで幅広く作れます。`}
          models={ILLUSTRATION_MODELS}
        />
        <ModelCard
          title={t`リアル・セミリアル`}
          body={t`写真のような質感や、イラストと写真の中間の 2.5D を作れるモデル。みんなが登録したモデルや LoRA も使えます。`}
          models={REAL_MODELS}
        />
        <p className="text-muted-foreground text-sm md:col-span-2">
          {t`モデルの一覧では「R18」の絞り込みで R18 向けのモデルだけを出せます（R18 表示のときだけ出ます）。`}
          <Link
            to="/models"
            className="ml-1 underline underline-offset-4"
          >{t`モデルの一覧`}</Link>
        </p>
      </section>

      {/* 使い方 */}
      <section aria-labelledby="nsfw-howto" className="space-y-6">
        <h2
          id="nsfw-howto"
          className="font-bold text-2xl"
        >{t`AIでエロ画像を生成する方法（3ステップ）`}</h2>
        <ol className="grid gap-4 md:grid-cols-3">
          {steps.map((step, index) => (
            <li key={step.title} className="rounded-2xl border p-5">
              <span className="font-black text-4xl text-pink-500/80">
                {index + 1}
              </span>
              <h3 className="mt-2 font-bold">{step.title}</h3>
              <p className="mt-1 text-muted-foreground text-sm leading-6">
                {step.body}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* 料金 */}
      <section
        aria-labelledby="nsfw-price"
        className="rounded-3xl border bg-muted/40 p-6 sm:p-10"
      >
        <h2 id="nsfw-price" className="font-bold text-2xl">{t`料金`}</h2>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div>
            <p className="font-bold text-lg">{t`無料プラン`}</p>
            <p className="mt-1 text-muted-foreground text-sm leading-6">
              {t`毎日100コインが届きます（通常の生成で1日10枚分）。R18向けのモデルも無料で使えます。`}
            </p>
          </div>
          <div>
            <p className="font-bold text-lg">{t`有料プラン`}</p>
            <p className="mt-1 text-muted-foreground text-sm leading-6">
              {t`毎日500〜2,000コイン、1回4枚まとめて生成、混んでいるときも優先して生成。はじめての方はライトを7日間無料で試せます。`}
            </p>
          </div>
        </div>
        <Button asChild variant="outline" className="mt-6 rounded-full">
          <Link to="/generation/plans">{t`プランを比べる`}</Link>
        </Button>
      </section>

      {/* ルール */}
      <section aria-labelledby="nsfw-rules" className="space-y-3">
        <h2
          id="nsfw-rules"
          className="font-bold text-2xl"
        >{t`ルールと注意`}</h2>
        <ul className="list-disc space-y-1.5 pl-5 text-sm leading-6">
          <li>{t`R18の閲覧・生成・投稿は18歳以上の方だけです。`}</li>
          <li>{t`子どもに見える人物の性的な画像は、生成・投稿とも禁止です。`}</li>
          <li>{t`実在の人物の性的な画像（ディープフェイク）は禁止です。`}</li>
          <li>{t`R18の作品を投稿するときは、性器などにモザイクが必要です。`}</li>
        </ul>
        <Link
          to="/terms/r18"
          className="text-sm underline underline-offset-4"
        >{t`R-18・R-18G の利用規約`}</Link>
      </section>

      {/* よくある質問 */}
      <section aria-labelledby="nsfw-faq" className="space-y-4">
        <h2 id="nsfw-faq" className="font-bold text-2xl">{t`よくある質問`}</h2>
        <div className="divide-y rounded-2xl border">
          {faqs.map((faq) => (
            <details key={faq.question} className="group p-5">
              <summary className="cursor-pointer list-none font-bold marker:hidden">
                <span className="mr-2 text-pink-500">Q.</span>
                {faq.question}
              </summary>
              <p className="mt-2 text-muted-foreground text-sm leading-6">
                {faq.answer}
              </p>
            </details>
          ))}
        </div>
      </section>

      <section className="flex flex-col items-center gap-4 rounded-3xl bg-zinc-950 px-6 py-12 text-center text-white">
        <p className="font-black text-2xl sm:text-3xl">{t`まずは無料で1枚、作ってみよう`}</p>
        <Button
          asChild
          size="lg"
          className="rounded-full bg-pink-600 px-8 font-bold text-white hover:bg-pink-500"
        >
          <Link to="/generation">{t`無料でエロ画像を生成する`}</Link>
        </Button>
        <Link
          to="/generation/about"
          className="text-sm text-zinc-400 underline underline-offset-4"
        >
          {t`全年齢の画像生成について`}
        </Link>
      </section>
    </div>
  )
}

function ShowcaseGrid(props: { title: string; items: ShowcaseItem[] }) {
  const { t } = useLingui()
  return (
    <div className="space-y-3">
      <h3 className="font-bold text-lg">{props.title}</h3>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {props.items.map((item) => (
          <li
            key={item.id}
            className="group overflow-hidden rounded-2xl border bg-card"
          >
            <div className="relative">
              <img
                src={item.image}
                width={item.width}
                height={item.height}
                loading="lazy"
                decoding="async"
                alt={t`AIで生成したR18画像の作例（モザイク処理済み）: ${item.tags.join("、")}`}
                className="aspect-[3/4] w-full object-cover [image-rendering:pixelated]"
              />
              <span className="absolute top-2 left-2 rounded-full bg-black/70 px-2 py-0.5 font-semibold text-[10px] text-white">
                {t`モザイク処理済み`}
              </span>
            </div>
            <div className="space-y-2 p-3">
              <p className="line-clamp-1 font-semibold text-xs">{item.model}</p>
              {item.tags.length > 0 && (
                <p className="line-clamp-1 text-muted-foreground text-xs">
                  {item.tags.map((tag) => `#${tag}`).join(" ")}
                </p>
              )}
              <Link
                to={toGenerationUrl(item)}
                rel="nofollow"
                className="block rounded-full bg-pink-600 px-2 py-1.5 text-center font-bold text-white text-xs hover:bg-pink-500"
              >
                {t`この呪文で作る`}
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** 作例と同じモデル・呪文を入れた状態で生成画面を開く URL */
function toGenerationUrl(item: ShowcaseItem) {
  const params = new URLSearchParams({
    model: item.modelId,
    prompts: item.prompt,
    negativeprompts: item.negativePrompt,
  })
  return `/generation?${params.toString()}`
}

function ModelCard(props: { title: string; body: string; models: string[] }) {
  return (
    <div className="rounded-2xl border p-5">
      <h3 className="font-bold">{props.title}</h3>
      <p className="mt-1 text-muted-foreground text-sm leading-6">
        {props.body}
      </p>
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {props.models.map((name) => (
          <li key={name} className="rounded-md bg-muted px-2 py-1 text-xs">
            {name}
          </li>
        ))}
      </ul>
    </div>
  )
}
