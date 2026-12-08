import { useLingui } from "@lingui/react/macro"
import { useParams } from "@remix-run/react"
import { ChevronDown } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import type {
  BreadcrumbList,
  FAQPage,
  WebApplication,
  WithContext,
} from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

/**
 * 一覧に出さないモデル（名前が検索結果に出ると困るもの）
 */
const HIDDEN_MODEL_PATTERN = /loli/i

type FaqItem = { question: string; answer: string }

/**
 * 説明を開いているか閉じているかを覚えておくキー（"open" / "closed"）
 */
const COLLAPSE_STORAGE_KEY = "generation.seoSection.state"

/**
 * 画像生成ページの下に出す説明（生成画面だけだと、何ができるページなのか検索エンジンに伝わらなかった）
 * - 画面の 1 枚目は今の生成画面のまま。スクロールした先に、できること・使い方・モデル・料金・よくある質問を置く
 * - WebApplication・FAQPage・BreadcrumbList の構造化データも出す
 * - 見出しの横のボタンで折りたためる。ログインしている人は最初から閉じておき、開け閉めは端末に覚える
 *   （閉じても中身は HTML に残すので検索エンジンには届く。サーバーで描く時点では開いている）
 */
export function GenerationSeoSection() {
  const { t } = useLingui()

  const params = useParams()

  const context = useGenerationContext()

  const authContext = useContext(AuthContext)

  const [storedState, setStoredState] = useState<"open" | "closed" | null>(null)

  useEffect(() => {
    try {
      const value = localStorage.getItem(COLLAPSE_STORAGE_KEY)
      if (value === "open" || value === "closed") {
        setStoredState(value)
      }
    } catch {
      // localStorage が使えない場合は既定のまま
    }
  }, [])

  const isCollapsed =
    storedState !== null
      ? storedState === "closed"
      : !authContext.isLoading && authContext.isLoggedIn

  const toggleCollapsed = () => {
    const next = isCollapsed ? "open" : "closed"
    setStoredState(next)
    try {
      localStorage.setItem(COLLAPSE_STORAGE_KEY, next)
    } catch {
      // 保存できなくても今の画面では切り替える
    }
  }

  const lang = toLocaleFromLang(params.lang)

  const baseUrl = `${config.siteURL}${toLocalePathPrefix(lang)}`

  const pageUrl = `${baseUrl}/generation`

  // SDXL 系（Illustrious・Pony など）を先に、名前が重複するものは 1 つに
  const models = Array.from(
    new Map(
      [...context.imageModels]
        .filter((model) => !HIDDEN_MODEL_PATTERN.test(model.displayName ?? ""))
        .filter((model) => model.type !== "FLUX")
        .sort((a, b) => Number(b.type === "SDXL") - Number(a.type === "SDXL"))
        .map((model) => [model.displayName, model] as const),
    ).values(),
  ).slice(0, 24)

  const faqs: FaqItem[] = [
    {
      question: t`無料で使えますか？`,
      answer: t`はい。ログインすると毎日100フリーコインが届き、1日10枚まで無料で生成できます（1回1枚）。もっと作りたいときは月額480円からのプランで、1回4枚・1日最大200枚まで生成できます。`,
    },
    {
      question: t`日本語で指示できますか？`,
      answer: t`できます。プロンプト欄の「日本語で入力」をオンにすると、日本語の文章からプロンプトを作って生成します。キーワード一覧から選んで組み立てることもできます。`,
    },
    {
      question: t`どんな絵柄が作れますか？`,
      answer: t`アニメ・イラスト系からリアル系、背景、動物まで、公式モデルとみんながアップロードしたモデル（LoRA・チェックポイント）から選べます。SDXL・Illustrious・Pony 系のモデルにも対応しています。`,
    },
    {
      question: t`スマホでも使えますか？`,
      answer: t`使えます。アプリのインストールは不要で、スマホ・PCのブラウザからそのまま生成できます。`,
    },
    {
      question: t`作った画像はどうなりますか？`,
      answer: t`生成履歴に保存され、ダウンロードしたり、そのまま Aipictors に作品として投稿したりできます。同じ設定を復元して作り直すこともできます。`,
    },
    {
      question: t`R18（成人向け）の画像も作れますか？`,
      answer: t`18歳以上の方は、ログインしてヘッダーを「R18」に切り替えると、R18向けのモデルで生成できます。作例と使い方は「R18 画像生成」のページにまとめています。`,
    },
  ]

  const webApplication: WithContext<WebApplication> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t`Aipictors 画像生成`,
    url: pageUrl,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires JavaScript",
    inLanguage: lang,
    description: t`ブラウザだけで使える無料のAI画像生成。日本語のプロンプトからAIイラスト・アニメ絵・リアル系の画像を作れます。`,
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

  const faqPage: WithContext<FAQPage> = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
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
        item: pageUrl,
      },
    ],
  }

  const steps = [
    {
      title: t({ message: `モデルを選ぶ`, context: "Pick a model" }),
      body: t`アニメ系・リアル系など、作りたい絵柄に合うモデルを選びます。LoRA を足して画風やキャラクターを寄せることもできます。`,
    },
    {
      title: t`プロンプトを書く`,
      body: t`作りたい内容を書きます。英語のキーワードでも、日本語の文章でも大丈夫です。`,
    },
    {
      title: t`生成ボタンを押す`,
      body: t`数十秒で画像ができます。気に入った画像は保存したり、そのまま投稿したりできます。`,
    },
  ]

  return (
    <section
      aria-labelledby="generation-about-heading"
      className={`mx-auto w-full max-w-4xl scroll-mt-24 border-t px-1 text-sm leading-relaxed ${
        isCollapsed ? "mt-4 pt-3 pb-6" : "mt-10 pt-8 pb-16"
      }`}
    >
      <AppJsonLdScript jsonLd={[webApplication, faqPage, breadcrumb]} />

      <div className="flex items-center justify-between gap-3">
        <h1
          id="generation-about-heading"
          className={`font-bold ${isCollapsed ? "text-muted-foreground text-sm" : "text-xl"}`}
        >
          {t`無料のAI画像生成・AIイラスト生成`}
        </h1>
        <button
          type="button"
          onClick={toggleCollapsed}
          aria-expanded={!isCollapsed}
          aria-controls="generation-about-body"
          className="flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-muted-foreground text-xs hover:bg-muted"
        >
          {isCollapsed ? t`説明を開く` : t`折りたたむ`}
          <ChevronDown
            className={`size-4 transition-transform ${isCollapsed ? "" : "rotate-180"}`}
          />
        </button>
      </div>

      <div
        id="generation-about-body"
        className={isCollapsed ? "hidden" : "mt-3 space-y-8"}
      >
        <div className="space-y-3">
          <p className="text-muted-foreground">
            {t`Aipictors の画像生成は、ブラウザだけで使えるAI画像生成ツールです。日本語のプロンプトから、アニメ・イラスト系やリアル系の画像を作れます。毎日10枚まで無料で、作った画像はそのまま Aipictors に投稿してみんなに見てもらえます。`}
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`できること`}</h2>
          <ul className="grid gap-2 md:grid-cols-2">
            <li className="rounded-lg border p-3">
              <span className="font-semibold">{t`日本語でプロンプト`}</span>
              <br />
              {t`日本語の文章からプロンプトを作って生成できます。`}
            </li>
            <li className="rounded-lg border p-3">
              <span className="font-semibold">{t`たくさんのモデルとLoRA`}</span>
              <br />
              {t`公式モデルに加えて、みんながアップロードしたモデルでも生成できます。`}{" "}
              <Link className="text-primary underline" to="/models">
                {t`モデルを探す`}
              </Link>
            </li>
            <li className="rounded-lg border p-3">
              <span className="font-semibold">{t`1回で最大4枚・高解像度`}</span>
              <br />
              {t`まとめて作って選べます。高解像度にも対応しています。`}
            </li>
            <li className="rounded-lg border p-3">
              <span className="font-semibold">
                {t`作品を参考に生成・そのまま投稿`}
              </span>
              <br />
              {t`投稿作品のプロンプトを参考に作り、できた画像はそのまま投稿できます。`}{" "}
              <Link className="text-primary underline" to="/search">
                {t({ message: `作品を探す`, context: "Find works" })}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`使い方（3ステップ）`}</h2>
          <ol className="grid gap-2 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="rounded-lg border p-3">
                <span className="font-semibold">
                  {index + 1}. {step.title}
                </span>
                <br />
                {step.body}
              </li>
            ))}
          </ol>
        </div>

        {models.length > 0 && (
          <div className="space-y-3">
            <h2 className="font-bold text-lg">{t`生成に使えるモデル`}</h2>
            <ul className="flex flex-wrap gap-2">
              {models.map((model) => (
                <li key={model.id}>
                  <Link
                    className="inline-block rounded-full border px-3 py-1 hover:bg-muted"
                    to={`/models/${encodeURIComponent(model.displayName)}`}
                  >
                    {model.displayName}
                  </Link>
                </li>
              ))}
            </ul>
            <p className="text-muted-foreground">
              {t`このほか、みんながアップロードした LoRA・チェックポイントも使えます。`}{" "}
              <Link className="text-primary underline" to="/models">
                {t({ message: `モデル一覧`, context: "All models" })}
              </Link>
            </p>
          </div>
        )}

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`料金`}</h2>
          <p>
            {t`無料：毎日10枚まで（1回1枚）。ライト月額480円（1日50枚）・スタンダード月額1,980円（1日100枚）・プレミアム月額3,980円（1日200枚）は1回4枚、広告の非表示や画像から生成なども使えます。今なら初月半額です。`}{" "}
            <Link className="text-primary underline" to="/generation/plans">
              {t`プランを見る`}
            </Link>
            {" ・ "}
            <Link className="text-primary underline" to="/generation/about">
              {t({
                message: `生成機能について`,
                context: "About the generator",
              })}
            </Link>
            {" ・ "}
            <Link className="text-primary underline" to="/generation/nsfw">
              {t`R18 画像生成（18歳以上）`}
            </Link>
          </p>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`よくある質問`}</h2>
          <div className="space-y-2">
            {faqs.map((faq) => (
              <details key={faq.question} className="rounded-lg border p-3">
                <summary className="cursor-pointer font-semibold">
                  {faq.question}
                </summary>
                <p className="mt-2 text-muted-foreground">{faq.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
