import { useLingui } from "@lingui/react/macro"
import {
  BookOpenIcon,
  CheckIcon,
  ClapperboardIcon,
  FileArchiveIcon,
  ImageIcon,
  LayersIcon,
  LightbulbIcon,
  type LucideIcon,
  MonitorIcon,
  XIcon,
} from "lucide-react"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

/**
 * 「どんなものが出品できるか」の案内（できるもの・できないもの・売れやすくするコツ）。
 * ファイルの形式・上限は aipictors-api の MARKET_FILE_TYPES / MARKET_FILE_MAX_BYTES と同じ。
 * 出品者の登録の画面では開いて、出品の画面では畳んで出す
 */
export function MarketSellableGuide(props: {
  /** 畳んだ状態で出す（出品の画面） */
  collapsible?: boolean
  className?: string
}) {
  const { t } = useLingui()
  const examples: Array<{
    icon: LucideIcon
    title: string
    text: string
    format: string
  }> = [
    {
      icon: FileArchiveIcon,
      title: t`イラスト集・画像集`,
      text: t`テーマ・キャラ・衣装でまとめた画像`,
      format: "ZIP",
    },
    {
      icon: LayersIcon,
      title: t`高画質の元データ・差分`,
      text: t`投稿した作品の高解像度版や表情・衣装差分`,
      format: "PNG / ZIP",
    },
    {
      icon: BookOpenIcon,
      title: t`マンガ・イラスト本`,
      text: t`スマホで読みやすい PDF と、画像の ZIP を両方入れると親切`,
      format: "PDF / ZIP",
    },
    {
      icon: MonitorIcon,
      title: t`壁紙・アイコン素材`,
      text: t`PC・スマホのサイズ別にそろえたセット`,
      format: "PNG / JPEG",
    },
    {
      icon: ClapperboardIcon,
      title: t`動画`,
      text: t`イラストを動かした動画・アニメーション`,
      format: "MP4 / WebM",
    },
    {
      icon: ImageIcon,
      title: t`1枚の作品`,
      text: t`特別な1枚を高画質で`,
      format: "PNG / JPEG",
    },
  ]
  const ng = [
    t`他人の作品・画像を無断で使ったもの`,
    t`実在の人物を性的に描いたもの・本人の同意なく描いたもの`,
    t`版権キャラクターなどで、権利者の許諾がないもの`,
    t`児童を性的に描いたもの、またはそう見えるもの`,
    t`年齢区分を偽ったもの・説明と中身が違うもの`,
  ]
  const tips = [
    t`テーマを1つに決めてまとめる（同じキャラ・季節・衣装など）`,
    t`表紙は雰囲気がひと目で分かる1枚に。サンプルは数枚だけ見せる`,
    t`説明に収録枚数・画像サイズ・ファイル形式・差分の有無を書く`,
    t`使った AI モデルの規約で販売してよいか確かめておく`,
  ]

  const content = (
    <div className="space-y-5">
      <div>
        <p className="mb-2 flex items-center gap-1.5 font-bold text-sm">
          <CheckIcon className="size-4 text-emerald-600" />
          {t`出品できるもの（例）`}
        </p>
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {examples.map((item) => (
            <li
              key={item.title}
              className="flex gap-2.5 rounded-lg border bg-background p-3"
            >
              <item.icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="flex flex-wrap items-center gap-x-1.5 font-bold text-sm">
                  {item.title}
                  <span className="rounded bg-muted px-1 font-normal text-[10px] text-muted-foreground">
                    {item.format}
                  </span>
                </p>
                <p className="mt-0.5 text-muted-foreground text-xs leading-relaxed">
                  {item.text}
                </p>
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-2 text-muted-foreground text-xs leading-relaxed">
          {t`使えるファイル: 画像（PNG・JPEG・WebP・GIF）・ZIP・PDF・MP4・WebM。1ファイル 95MB まで、1商品で合計 4GB まで。全年齢・R-15・R-18 のどれでも出品できます。`}
        </p>
      </div>
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <p className="mb-2 flex items-center gap-1.5 font-bold text-sm">
            <XIcon className="size-4 text-destructive" />
            {t`出品できないもの`}
          </p>
          <ul className="space-y-1 text-muted-foreground text-xs leading-relaxed">
            {ng.map((item) => (
              <li key={item} className="flex gap-1.5">
                <span aria-hidden>・</span>
                {item}
              </li>
            ))}
          </ul>
          <a
            href={toWwwUrl("/market/terms")}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-flex min-h-6 items-center text-primary text-xs underline-offset-2 hover:underline"
          >
            {t`マーケット利用規約`}
          </a>
        </div>
        <div>
          <p className="mb-2 flex items-center gap-1.5 font-bold text-sm">
            <LightbulbIcon className="size-4 text-amber-500" />
            {t`売れやすくするコツ`}
          </p>
          <ul className="space-y-1 text-muted-foreground text-xs leading-relaxed">
            {tips.map((item) => (
              <li key={item} className="flex gap-1.5">
                <span aria-hidden>・</span>
                {item}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )

  if (props.collapsible) {
    return (
      <details
        className={cn(
          "group rounded-xl border bg-muted/20 [&_summary::-webkit-details-marker]:hidden",
          props.className,
        )}
      >
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 px-4 font-bold text-sm">
          <span className="flex items-center gap-1.5">
            <LightbulbIcon className="size-4 text-amber-500" />
            {t`どんなものが出品できる？（例・できないもの・コツ）`}
          </span>
          <span className="text-muted-foreground text-xs group-open:hidden">
            {t`開く`}
          </span>
          <span className="hidden text-muted-foreground text-xs group-open:inline">
            {t`閉じる`}
          </span>
        </summary>
        <div className="border-t px-4 py-4">{content}</div>
      </details>
    )
  }
  return (
    <section
      className={cn(
        "rounded-xl border bg-muted/20 p-4 md:p-5",
        props.className,
      )}
    >
      <h2 className="mb-3 font-bold">{t`どんなものが出品できる？`}</h2>
      {content}
    </section>
  )
}
