import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { DownloadIcon, PencilIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "~/components/ui/toggle-group"
import { config, META } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

const YEAR = 2027
/** PDF・見本を差し替えたら上げる（ブラウザに 30 日残る古いファイルを出さないため） */
const ASSETS_VERSION = 2
const ASSETS_URL = `https://assets.aipictors.com/calendar/${YEAR}`
/** PDF と見本の置き場所（絵の右下の Aipictors のロゴあり・なし） */
const EDITIONS = {
  LOGO: {
    pdfUrl: `${ASSETS_URL}/pictorchan-calendar-${YEAR}-logo.pdf?v=${ASSETS_VERSION}`,
    previewUrl: `${ASSETS_URL}/logo`,
  },
  PLAIN: {
    pdfUrl: `${ASSETS_URL}/pictorchan-calendar-${YEAR}.pdf?v=${ASSETS_VERSION}`,
    previewUrl: ASSETS_URL,
  },
}
const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

export const meta: MetaFunction = (props) => {
  return createMeta(META.CALENDAR, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

/**
 * 公式ぴくたーちゃんのカレンダーの配布（ログインなしで保存できる）。
 * PDF は /my/calendar の「公式ぴくたーちゃんで作る」で書き出したもの
 */
export default function OfficialCalendar() {
  const { t } = useLingui()
  const [edition, setEdition] = useState<keyof typeof EDITIONS>("LOGO")
  const { pdfUrl, previewUrl } = EDITIONS[edition]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-2 py-6">
      <div className="space-y-4 text-center">
        <h1 className="font-bold text-2xl sm:text-3xl">
          {t`ぴくたーちゃんカレンダー ${YEAR}年版`}
        </h1>
        <p className="mx-auto max-w-2xl text-muted-foreground text-sm sm:text-base">
          {t`公式マスコット「ぴくたーちゃん」の 12 か月分のカレンダーです。日本の祝日入り・A4 縦で、そのまま印刷できます。無料で、ログインもいりません。`}
        </p>
        <ToggleGroup
          type="single"
          variant="outline"
          value={edition}
          onValueChange={(value) => {
            if (value === "LOGO" || value === "PLAIN") setEdition(value)
          }}
          className="justify-center"
          aria-label={t`Aipictors のロゴ`}
        >
          <ToggleGroupItem value="LOGO">{t`ロゴあり`}</ToggleGroupItem>
          <ToggleGroupItem value="PLAIN">{t`ロゴなし`}</ToggleGroupItem>
        </ToggleGroup>
        <div className="flex flex-wrap justify-center gap-2">
          <Button asChild size="lg">
            <a href={pdfUrl}>
              <DownloadIcon className="mr-2 size-5" />
              {t`PDFをダウンロード（約13MB）`}
            </a>
          </Button>
          <Button asChild size="lg" variant="secondary">
            <Link to="/my/calendar">
              <PencilIcon className="mr-2 size-5" />
              {t`自分の作品で作る（要ログイン）`}
            </Link>
          </Button>
        </div>
      </div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {MONTHS.map((month) => (
          <li key={month}>
            <img
              src={`${previewUrl}/${String(month).padStart(2, "0")}.webp?v=${ASSETS_VERSION}`}
              alt={t`${YEAR}年${month}月のぴくたーちゃんカレンダー`}
              width={720}
              height={1018}
              loading={month > 4 ? "lazy" : undefined}
              className="h-auto w-full rounded-sm border bg-white shadow-sm"
            />
          </li>
        ))}
      </ul>
    </div>
  )
}
