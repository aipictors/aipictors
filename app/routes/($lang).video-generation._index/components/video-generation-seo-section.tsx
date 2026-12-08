import { useLingui } from "@lingui/react/macro"
import { useParams } from "@remix-run/react"
import type {
  BreadcrumbList,
  FAQPage,
  WebApplication,
  WithContext,
} from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { config } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"

type FaqItem = { question: string; answer: string }

/**
 * 動画生成ページの下に出す説明（生成画面だけだと、何ができるページなのか検索エンジン・AI 検索に伝わらなかった）
 * - 数字（長さ・コイン・無料枠）は aipictors-api の video-generation-config.ts の値と同じにする
 *   （コイン: 標準 1 秒 20・高画質 1 秒 120 / 長さ 5・10・15 秒 / 無料枠: ライト 3・スタンダード 10・プレミアム 25 本・標準 5 秒まで）
 * - 使っている外部のモデル名は書かない
 * - WebApplication・FAQPage・BreadcrumbList の構造化データも出す
 */
export function VideoGenerationSeoSection() {
  const { t } = useLingui()

  const params = useParams()

  const lang = toLocaleFromLang(params.lang)

  const baseUrl = `${config.siteURL}${toLocalePathPrefix(lang)}`

  const pageUrl = `${baseUrl}/video-generation`

  const faqs: FaqItem[] = [
    {
      question: t`無料で使えますか？`,
      answer: t`プランに入っている方は、毎月の無料枠で標準画質・5秒までの動画を作れます（ライト月3本・スタンダード月10本・プレミアム月25本）。無料枠を使い切ったあとや、無料枠の対象外の長さ・高画質は、プレミアムコインで作れます（日次のフリーコインは使えません）。`,
    },
    {
      question: t`日本語のプロンプトで作れますか？`,
      answer: t`作れます。日本語の文章で、動かしたい内容や雰囲気を書いてください。画像から作るときは、動かしたい動きを短く書くとうまくいきやすいです。`,
    },
    {
      question: t`1本の動画はどのくらいの長さで、コインはいくつかかりますか？`,
      answer: t`長さは5秒・10秒・15秒から選べます。標準画質（720p）は1秒あたり20コインで、5秒100・10秒200・15秒300プレミアムコインです。高画質（1080p）は1秒あたり120コインで、5秒600・10秒1,200・15秒1,800プレミアムコインです。`,
    },
    {
      question: t`R18（成人向け）の動画も作れますか？`,
      answer: t`いいえ。動画生成は全年齢向けです。性的な内容のプロンプトや、全年齢向けでない画像からは作れません。`,
    },
    {
      question: t`作った動画の権利や商用利用はどうなりますか？`,
      answer: t`作った動画は、そのまま Aipictors に作品として投稿できます。利用規約により、投稿者は投稿する作品の権利を保持していることを保証し、第三者の著作権を侵害しないようにする必要があります。他人の画像や、権利のあるキャラクターを無断で動画にすることはできません。商用で使うときは、利用規約を確認してください。`,
    },
    {
      question: t`スマホでも使えますか？`,
      answer: t`使えます。アプリのインストールは不要で、スマホ・PCのブラウザからそのまま作れます。`,
    },
  ]

  const webApplication: WithContext<WebApplication> = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: t`Aipictors 動画生成`,
    url: pageUrl,
    applicationCategory: "MultimediaApplication",
    operatingSystem: "Web",
    browserRequirements: "Requires JavaScript",
    inLanguage: lang,
    description: t`画像や文章から、音つきのAI動画を作れるブラウザのサービス。日本語のプロンプトでOK、毎月の無料枠あり。`,
    offers: {
      "@type": "Offer",
      price: 0,
      priceCurrency: "JPY",
      description: t`プランの毎月の無料枠（標準画質・5秒まで）。それ以外はプレミアムコイン払い`,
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
        name: t`動画生成`,
        item: pageUrl,
      },
    ],
  }

  const features = [
    {
      title: t`画像から動画`,
      body: t`Aipictors で生成・投稿・アップロードした画像を動かします。動かしたい動きをプロンプトで指定できます。`,
    },
    {
      title: t`文章から動画`,
      body: t`画像がなくても、日本語の文章だけで動画を作れます。縦横比は16:9・3:2・4:3・1:1・3:4・2:3・9:16から選べます。`,
    },
    {
      title: t`5・10・15秒、標準／高画質`,
      body: t`長さは5秒・10秒・15秒。標準画質は720p、高画質は1080pです。`,
    },
    {
      title: t`音つき`,
      body: t`できあがる動画には音も入ります。`,
    },
    {
      title: t`そのまま作品として投稿`,
      body: t`できた動画は履歴から Aipictors に作品として投稿できます。`,
    },
    {
      title: t`参照生成`,
      body: t`投稿された動画作品の画像・プロンプト・設定を引き継いで、同じ条件で作り直せます。`,
    },
  ]

  const steps = [
    {
      title: t`画像を選ぶか、文章を書く`,
      body: t`画像から作るなら元の画像を選び、文章から作るなら作りたい動画の内容を書きます。`,
    },
    {
      title: t`長さと画質を選ぶ`,
      body: t`5・10・15秒と、標準／高画質、縦横比を選びます。料金は生成ボタンの近くに表示されます。`,
    },
    {
      title: t`生成ボタンを押す`,
      body: t`順番に生成され、できあがると履歴に並びます。気に入った動画は作品として投稿できます。`,
    },
  ]

  return (
    <section
      aria-labelledby="video-generation-about-heading"
      className="mx-auto mt-10 w-full max-w-4xl scroll-mt-24 border-t px-1 pt-8 pb-16 text-sm leading-relaxed"
    >
      <AppJsonLdScript jsonLd={[webApplication, faqPage, breadcrumb]} />

      <h2
        id="video-generation-about-heading"
        className="font-bold text-xl"
      >
        {t`AI動画生成（画像から・文章から）`}
      </h2>

      <div className="mt-3 space-y-8">
        <p className="text-muted-foreground">
          {t`Aipictors の動画生成は、画像や文章から音つきのAI動画を作れる、ブラウザだけで使えるサービスです。日本語のプロンプトで指示でき、プランの毎月の無料枠で画像から動画を無料で作れます。できた動画はそのまま Aipictors に作品として投稿できます。`}
        </p>

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`できること`}</h2>
          <ul className="grid gap-2 md:grid-cols-2">
            {features.map((feature) => (
              <li key={feature.title} className="rounded-lg border p-3">
                <span className="font-semibold">{feature.title}</span>
                <br />
                {feature.body}
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-3">
          <h2 className="font-bold text-lg">{t`料金`}</h2>
          <ul className="list-disc space-y-1 pl-5">
            <li>
              {t`毎月の無料枠：ライト月3本・スタンダード月10本・プレミアム月25本（標準画質・5秒まで）`}
            </li>
            <li>
              {t`標準画質（720p）：1秒あたり20プレミアムコイン（5秒100・10秒200・15秒300）`}
            </li>
            <li>
              {t`高画質（1080p）：1秒あたり120プレミアムコイン（5秒600・10秒1,200・15秒1,800）`}
            </li>
            <li>
              {t`払えるのはプレミアムコインだけです（日次のフリーコインは使えません）`}
            </li>
          </ul>
          <p>
            <Link className="text-primary underline" to="/generation/plans">
              {t`プランを見る`}
            </Link>
          </p>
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

        <p className="text-muted-foreground">
          {t`あわせて使う：`}{" "}
          <Link className="text-primary underline" to="/generation">
            {t`AI画像生成`}
          </Link>
          {" ・ "}
          <Link className="text-primary underline" to="/posts">
            {t({ message: `作品一覧`, context: "Works list" })}
          </Link>
          {" ・ "}
          <Link className="text-primary underline" to="/prompts">
            {t`プロンプトまとめ`}
          </Link>
        </p>
      </div>
    </section>
  )
}
