import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { BuildingIcon, FileTextIcon, InfoIcon, MapPinIcon } from "lucide-react"
import text from "~/assets/specified-commercial-transaction-act.md?raw"
import { AppMarkdown } from "~/components/app/app-markdown"
import { LegalPageNav } from "~/components/legal-page-nav"
import { Badge } from "~/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "~/components/ui/table"
import { config, META } from "~/config"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    META.SPECIFIED_COMMERCIAL_TRANSACTION,
    undefined,
    props.params.lang,
  )
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneMonth,
})

export async function loader(_props: LoaderFunctionArgs) {
  // const redirectResponse = checkLocaleRedirect(props.request)

  // if (redirectResponse) {
  //   return redirectResponse
  // }

  const company = [
    {
      title: "商号",
      content: "Aipictors株式会社",
      enContent: "AIPICTORS K.K.",
    },
    {
      title: "住所",
      content:
        "〒530-0001 大阪府大阪市北区梅田1丁目2番2号 大阪駅前第2ビル12-12",
      enContent:
        "12-12 Osaka Ekimae Daini Building, 1-2-2 Umeda, Kita-ku, Osaka 530-0001, Japan",
    },
    {
      title: "電話番号",
      content: "080-4766-8781（平日 10:00〜17:00、土日祝日は休み）",
      enContent:
        "+81-80-4766-8781 (Weekdays 10:00-17:00 JST, closed on weekends and holidays)",
    },
    {
      title: "代表取締役",
      content: "中塚季利人",
      enContent: "KIRITO NAKATSUKA",
    },
  ]

  return {
    text,
    company,
  }
}

/** 会社情報の項目名（loader の title から画面の言語の名前を引く） */
const COMPANY_ITEM_LABELS: Record<string, MessageDescriptor> = {
  商号: msg`商号`,
  住所: msg`住所`,
  電話番号: msg`電話番号`,
  代表取締役: msg`代表取締役`,
}

export default function SpecifiedCommercialTransactionActPage() {
  const data = useLoaderData<typeof loader>()

  const { t, i18n } = useLingui()

  if (data === null) {
    return null
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      {/* ヘッダー */}
      <div className="space-y-4 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-900">
          <FileTextIcon className="h-8 w-8 text-purple-600 dark:text-purple-400" />
        </div>
        <h1 className="font-bold text-3xl tracking-tight">
          {t`特定商取引法に基づく表記`}
        </h1>
        <p className="text-muted-foreground">
          {t`法的に必要な取引情報と会社概要をご確認いただけます`}
        </p>
      </div>

      {/* 会社情報 */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <BuildingIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <CardTitle className="text-xl">{t`会社情報`}</CardTitle>
          </div>
          <CardDescription>
            {t`Aipictorsを運営する会社の基本情報です`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[96px]">{t`項目`}</TableHead>
                  <TableHead>
                    {t({ message: `日本語`, context: "Japanese" })}
                  </TableHead>
                  <TableHead>{t`English`}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.company.map((item) => (
                  <TableRow key={`company-${item.title}`}>
                    <TableCell className="font-medium">
                      {COMPANY_ITEM_LABELS[item.title]
                        ? i18n._(COMPANY_ITEM_LABELS[item.title])
                        : item.title}
                    </TableCell>
                    <TableCell>{item.content}</TableCell>
                    <TableCell className="text-muted-foreground">
                      {item.enContent}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* 所在地（建物の外観と地図） */}
      <Card>
        <CardHeader>
          <div className="flex items-center space-x-2">
            <MapPinIcon className="h-5 w-5 text-red-600 dark:text-red-400" />
            <CardTitle className="text-xl">{t`所在地`}</CardTitle>
          </div>
          <CardDescription>
            {t`〒530-0001 大阪府大阪市北区梅田1丁目2番2号 大阪駅前第2ビル12-12`}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2">
          <figure className="space-y-1">
            <img
              src="/images/company/osaka-ekimae-2nd-building.jpg"
              alt={t`大阪駅前第2ビルの外観`}
              width={960}
              height={720}
              loading="lazy"
              className="aspect-[4/3] w-full rounded-md object-cover"
            />
            <figcaption className="text-muted-foreground text-xs">
              {t`大阪駅前第2ビルの外観`}
              {" / "}
              <a
                href="https://commons.wikimedia.org/wiki/File:Osaka_Ekimae_2nd_Building_2025.JPG"
                target="_blank"
                rel="noopener noreferrer"
                className="underline"
              >
                {"Photo: Fotointheworld, CC BY 4.0"}
              </a>
            </figcaption>
          </figure>
          <iframe
            title={t`所在地の地図`}
            src="https://www.google.com/maps?q=%E5%A4%A7%E9%98%AA%E9%A7%85%E5%89%8D%E7%AC%AC2%E3%83%93%E3%83%AB%20%E5%A4%A7%E9%98%AA%E5%BA%9C%E5%A4%A7%E9%98%AA%E5%B8%82%E5%8C%97%E5%8C%BA%E6%A2%85%E7%94%B01-2-2&output=embed"
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="aspect-[4/3] w-full rounded-md border-0"
          />
        </CardContent>
      </Card>

      {/* 事業内容 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <InfoIcon className="h-5 w-5 text-green-600 dark:text-green-400" />
            <span>{t`事業内容`}</span>
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <div className="mb-2 flex items-center space-x-2">
              <Badge variant="secondary">{t`コンテンツプラットフォーム`}</Badge>
            </div>
            <p className="text-muted-foreground leading-relaxed">
              {t`「Aipictors」 AIコンテンツに出会えるプラットフォームを提供しています。新しいクリエイター、ユーザとのコミュニケーションを支えます。`}
            </p>
          </div>
        </CardContent>
      </Card>

      {/* 特定商取引法表記 */}
      <Card>
        <CardHeader>
          <CardTitle className="text-xl">
            {t({
              message: `特定商取引法に基づく表記`,
              context: "Specified Commercial Transaction Act Details",
            })}
          </CardTitle>
          <CardDescription>
            {t`販売条件、支払い方法、返品・交換等に関する詳細情報`}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="prose prose-slate dark:prose-invert max-w-none">
            <AppMarkdown className="leading-relaxed">{data.text}</AppMarkdown>
          </div>
        </CardContent>
      </Card>

      {/* フッター情報 */}
      <div className="space-y-2 border-t pt-8 text-center">
        <p className="text-muted-foreground text-sm">
          {t`この表記についてご質問がございましたら、お問い合わせください`}
        </p>
        <p className="text-muted-foreground text-xs">
          {t`最終更新: 2026年11月`}
        </p>
      </div>

      <LegalPageNav />
    </div>
  )
}
