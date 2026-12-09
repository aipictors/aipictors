import { useLingui } from "@lingui/react/macro"
import { useParams } from "@remix-run/react"
import type { AboutPage, FAQPage, WithContext } from "schema-dts"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { toLocaleFromLang } from "~/lib/i18n/locales"
import { toLocalePathPrefix } from "~/utils/locale-path"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { Link } from "~/lib/app/locale-router"
import { config, META } from "~/config"
import { createMeta } from "~/utils/create-meta"
import {
  BuildingIcon,
  MailIcon,
  ShieldCheckIcon,
  FileTextIcon,
  BookOpenIcon,
  HelpCircleIcon,
  PaletteIcon,
  SparklesIcon,
  ExternalLinkIcon,
} from "lucide-react"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"

export const meta: MetaFunction = (props) => {
  return createMeta(META.ABOUT, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneWeek,
})

/**
 * サイトについて
 */
export default function About() {
  const { t } = useLingui()
  const params = useParams()
  const lang = toLocaleFromLang(params.lang)
  const pageUrl = `${config.siteURL}${toLocalePathPrefix(lang)}/about`

  const sections = [
    {
      icon: SparklesIcon,
      title: t`当サービスについて`,
      content: t`Aipictors（AIピクターズ）は、AIで作ったイラスト・写真・動画・小説を投稿・閲覧できる日本のAI画像投稿サイトです。2022年11月に公開され、70万件以上の作品が投稿され、登録ユーザーは20万人以上です。`,
    },
    {
      icon: BuildingIcon,
      title: t`運営会社について`,
      content: t`Aipictors株式会社が運営しています。お問い合わせは aipictors@gmail.com またはお問い合わせページからお願いします。`,
    },
  ]

  const features = [
    {
      title: t`作品の投稿と閲覧`,
      items: [
        {
          text: t`AIイラスト・AIフォト・動画・小説・コラムを投稿・閲覧できます。年齢区分は全年齢・R15・R18で、R18の作品は /r 以下のページに分かれています。`,
          href: "/posts",
          linkText: t`作品一覧`,
        },
      ],
    },
    {
      title: t`生成情報の公開と参照`,
      items: [
        {
          text: t`作品ごとに、使ったモデル・プロンプト・ネガティブプロンプト・シードなどの生成情報を公開・参照できます。`,
          href: "/models",
          linkText: t`モデル一覧`,
        },
      ],
    },
    {
      title: t`タグ・ランキング・お題・企画`,
      items: [
        {
          text: t`タグから作品を探せます。日間・週間・月間のランキング、毎日のお題、投稿企画・コンテストもあります。`,
          href: "/tags",
          linkText: t`タグ一覧`,
        },
        {
          text: t`日間・週間・月間のランキング`,
          href: "/rankings",
          linkText: t`ランキング`,
        },
        {
          text: t`毎日のお題と参加作品`,
          href: "/themes",
          linkText: t`お題`,
        },
        {
          text: t`投稿企画・コンテスト`,
          href: "/events",
          linkText: t`イベント`,
        },
      ],
    },
    {
      title: t`ブラウザで画像生成`,
      items: [
        {
          text: t`ブラウザだけでAI画像を生成できます。毎日10枚まで無料で、SDXL・Illustrious・NoobAI・Pony などの公式モデルと、ユーザーがアップロードしたLoRA・チェックポイント（みんなのモデル）が使えます。`,
          href: "/generation",
          linkText: t`画像生成`,
        },
      ],
    },
    {
      title: t`動画生成`,
      items: [
        {
          text: t`画像から動画を作れます。できた動画は作品として投稿できます。`,
          href: "/video-generation",
          linkText: t`動画生成`,
        },
      ],
    },
    {
      title: t`交流と多言語対応`,
      items: [
        {
          text: t`いいね・ブックマーク・フォロー・コメント・スタンプで交流できます。サイトは16言語に対応しています。`,
          href: "/help",
          linkText: t`ヘルプ`,
        },
      ],
    },
  ]

  const faqs = [
    {
      question: t`Aipictorsは無料で使えますか？`,
      answer: t`基本無料で使えます。画像生成は毎日10枚まで無料です。有料プラン「Aipictors+」（ライト月額480円・スタンダード月額1,980円・プレミアム月額3,980円）にすると、1回4枚・1日最大200枚まで生成できます。`,
    },
    {
      question: t`R18の作品は投稿・閲覧できますか？`,
      answer: t`作品の年齢区分は全年齢・R15・R18があり、R18の作品は /r 以下のページに分かれています。投稿や閲覧は利用規約・ガイドラインのルールに従ってください。`,
    },
    {
      question: t`投稿した作品の著作権は誰のものですか？`,
      answer: t`利用規約により、投稿者は自分が投稿する作品の著作権を保持していることを保証し、第三者の著作権を侵害しないようにする必要があります。作品を紹介するときは、作品ページのURLと投稿者名を添えてください。`,
    },
    {
      question: t`Aipictorsの画像生成で作った画像は投稿できますか？`,
      answer: t`できます。生成した画像はそのまま作品として投稿でき、使ったモデルやプロンプトなどの生成情報も公開できます。`,
    },
    {
      question: t`運営会社とお問い合わせ先を教えてください。`,
      answer: t`運営会社はAipictors株式会社です。お問い合わせはメール（aipictors@gmail.com）またはお問い合わせページで受け付けています。`,
    },
  ]

  const aboutPage: WithContext<AboutPage> = {
    "@context": "https://schema.org",
    "@type": "AboutPage",
    "@id": `${pageUrl}#aboutpage`,
    url: pageUrl,
    name: t`このサイトについて`,
    inLanguage: lang,
    mainEntity: { "@id": `${config.siteURL}/#organization` },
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

  const linkSections = [
    {
      icon: MailIcon,
      title: t`お問い合わせ先`,
      href: "/contact",
      linkText: t`こちら`,
      description: t`ご質問やサポートについて`,
    },
    {
      icon: ShieldCheckIcon,
      title: t`プライバシーポリシー`,
      href: "/privacy",
      linkText: t`個人情報の利用目的などについて`,
      description: t`個人情報の取り扱いについて`,
    },
    {
      icon: FileTextIcon,
      title: t`利用規約`,
      href: "/terms",
      linkText: t`こちら`,
      description: t`サービスのご利用にあたって`,
    },
    {
      icon: BookOpenIcon,
      title: t`ガイドライン`,
      href: "/guideline",
      linkText: t`こちら`,
      description: t`機能の使い方について`,
    },
    {
      icon: HelpCircleIcon,
      title: t`使い方ガイド`,
      href: "/help",
      linkText: t`こちら`,
      description: t`Aipictorsの使い方について詳しく`,
    },
    {
      icon: PaletteIcon,
      title: t`プレスキット`,
      href: "/presskit",
      linkText: t`こちら`,
      description: t`当サービスのロゴ素材をダウンロード`,
      external: false,
    },
  ]

  return (
    <div className="container mx-auto max-w-4xl space-y-8 p-6">
      <AppJsonLdScript jsonLd={[aboutPage, faqPage]} />
      {/* ヘッダー */}
      <div className="space-y-4 text-center">
        <h1 className="bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text font-bold text-4xl text-transparent">
          {t`本サイトについて`}
        </h1>
        <p className="mx-auto max-w-2xl text-lg text-muted-foreground">
          {t`Aipictorsのサービス概要、機能、料金、運営情報、よくある質問をご案内します。`}
        </p>
      </div>

      {/* サービス・会社概要セクション */}
      <div className="grid gap-6 md:grid-cols-2">
        {sections.map((section) => (
          <Card key={section.title} className="h-full">
            <CardHeader>
              <CardTitle className="flex items-center gap-3">
                <section.icon className="h-6 w-6 text-blue-600" />
                {section.title}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-muted-foreground leading-relaxed">
                {section.content}
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* できること */}
      <section className="space-y-4">
        <h2 className="text-center font-semibold text-2xl">{t`Aipictorsでできること`}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {features.map((feature) => (
            <Card key={feature.title} className="h-full">
              <CardHeader>
                <CardTitle className="text-lg">{feature.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="space-y-2 text-muted-foreground text-sm leading-relaxed">
                  {feature.items.map((item) => (
                    <li key={item.href}>
                      {item.text}{" "}
                      <Link
                        to={item.href}
                        className="inline-flex min-h-6 min-w-6 items-center justify-center text-blue-600 underline hover:text-blue-700"
                      >
                        {item.linkText}
                      </Link>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* 料金 */}
      <section className="space-y-4">
        <h2 className="text-center font-semibold text-2xl">{t`料金`}</h2>
        <Card>
          <CardContent className="space-y-2 pt-6 text-muted-foreground leading-relaxed">
            <p>{t`基本無料で使えます。画像生成は毎日10枚まで無料です。`}</p>
            <p>
              {t`有料プラン「Aipictors+」は、ライト月額480円・スタンダード月額1,980円・プレミアム月額3,980円です。1回4枚・1日最大200枚まで生成できます。`}{" "}
              <Link
                to="/plus"
                className="inline-flex min-h-6 min-w-6 items-center justify-center text-blue-600 underline hover:text-blue-700"
              >
                {t`Aipictors+の詳細`}
              </Link>
            </p>
          </CardContent>
        </Card>
      </section>

      {/* 運営情報 */}
      <section className="space-y-4">
        <h2 className="text-center font-semibold text-2xl">{t`運営情報`}</h2>
        <Card>
          <CardContent className="pt-6">
            <dl className="space-y-2 text-muted-foreground leading-relaxed">
              <div>
                <dt className="font-semibold text-foreground">{t`運営会社`}</dt>
                <dd>Aipictors株式会社</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">{t`公開時期`}</dt>
                <dd>{t`2022年11月`}</dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">{t`お問い合わせ`}</dt>
                <dd>
                  <a
                    href="mailto:aipictors@gmail.com"
                    className="inline-flex min-h-6 min-w-6 items-center justify-center text-blue-600 underline hover:text-blue-700"
                  >
                    aipictors@gmail.com
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-semibold text-foreground">{t`公式SNS・コミュニティ`}</dt>
                <dd className="space-x-4">
                  <a
                    href="https://x.com/AIPICTORS"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 min-w-6 items-center justify-center text-blue-600 underline hover:text-blue-700"
                  >
                    X
                  </a>
                  <a
                    href="https://discord.gg/7jA2MmtvtR"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-6 min-w-6 items-center justify-center text-blue-600 underline hover:text-blue-700"
                  >
                    Discord
                  </a>
                </dd>
              </div>
            </dl>
          </CardContent>
        </Card>
      </section>

      {/* よくある質問 */}
      <section className="space-y-4">
        <h2 className="text-center font-semibold text-2xl">{t`よくある質問`}</h2>
        <div className="space-y-4">
          {faqs.map((faq) => (
            <Card key={faq.question}>
              <CardHeader>
                <CardTitle className="text-lg">{faq.question}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-muted-foreground leading-relaxed">
                  {faq.answer}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      {/* リンクセクション */}
      <div className="space-y-6">
        <h2 className="text-center font-semibold text-2xl">
          {t({ message: `関連リンク`, context: "Related Links" })}
        </h2>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {linkSections.map((section) => (
            <Link
              key={section.title}
              to={section.href}
              {...(section.external
                ? { target: "_blank", rel: "noopener noreferrer" }
                : {})}
              className="group block h-full"
            >
              <div className="flex h-full flex-col rounded-xl border border-gray-200 bg-white p-6 transition-all duration-200 hover:border-blue-300 hover:bg-blue-50/50 dark:border-gray-700 dark:bg-gray-800 dark:hover:border-blue-600 dark:hover:bg-blue-950/30">
                <div className="flex items-start gap-4">
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-blue-100 transition-colors group-hover:bg-blue-200 dark:bg-blue-900 dark:group-hover:bg-blue-800">
                    <section.icon className="h-7 w-7 text-blue-600 dark:text-blue-400" />
                  </div>
                  <div className="flex flex-1 flex-col space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-gray-900 text-lg leading-tight transition-colors group-hover:text-blue-700 dark:text-gray-100 dark:group-hover:text-blue-300">
                        {section.title}
                      </h3>
                      {section.external && (
                        <ExternalLinkIcon className="mt-1 h-4 w-4 shrink-0 text-gray-400 transition-colors group-hover:text-blue-500" />
                      )}
                    </div>
                    <p className="flex-1 text-gray-600 text-sm leading-relaxed dark:text-gray-400">
                      {section.description}
                    </p>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* フッター CTA */}
      <div className="space-y-4 rounded-lg bg-gradient-to-r from-blue-50 to-purple-50 p-8 text-center dark:from-blue-950/20 dark:to-purple-950/20">
        <h3 className="font-semibold text-xl">{t`Aipictorsを始めよう`}</h3>
        <p className="text-muted-foreground">
          {t`AI生成イラストのコミュニティに参加して、創作活動を楽しみましょう。`}
        </p>
        <div className="flex justify-center gap-4">
          <Link
            to="/help"
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-6 py-3 font-medium text-white transition-colors hover:bg-blue-700"
          >
            <HelpCircleIcon className="h-5 w-5" />
            {t`使い方を見る`}
          </Link>
        </div>
      </div>
    </div>
  )
}
