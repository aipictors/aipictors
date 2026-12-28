import { useLingui } from "@lingui/react/macro"
import { InfoIcon } from "lucide-react"

type Props = {
  period: "デイリー" | "ウィークリー" | "マンスリー"
  isSensitive: boolean
}

/**
 * 作品ランキングの決まり（目立たない折りたたみの注釈）。
 * 中身は aipictors-cron の cron-update-ranking（d1-ranking-update.ts）に合わせる:
 * 毎朝 4 時（日本時間）に、期間中に付いたいいねの数で順位を付ける。対象は期間の始まりより 1 期間前から投稿された作品
 * （デイリーは前々日の 0:00 以降）。1 人あたり全年齢 1 作品・R18 2 作品まで（maxWorksPerUser、2026-12-18〜）、
 * 同じ数なら先に投稿した作品が上。削除された作品と公式アカウントの作品は入らない
 */
export function RankingRulesNote(props: Props) {
  const { t } = useLingui()

  const periodRule =
    props.period === "デイリー"
      ? t`前日（0:00〜24:00）に付いたいいねの数で順位が決まります。対象は前々日の 0:00 以降に投稿された作品です。`
      : props.period === "ウィークリー"
        ? t`前の週（月曜〜日曜）に付いたいいねの数で順位が決まります。対象はその 1 週前の月曜以降に投稿された作品です。`
        : t`前の月に付いたいいねの数で順位が決まります。対象はその 1 か月前の 1 日以降に投稿された作品です。`

  return (
    <details className="group text-muted-foreground text-xs">
      <summary className="inline-flex cursor-pointer list-none items-center gap-1 hover:text-foreground [&::-webkit-details-marker]:hidden">
        <InfoIcon className="size-3.5" />
        {t`ランキングの決まり`}
      </summary>
      <ul className="mt-2 list-disc space-y-1 rounded-xl bg-muted/50 py-2 pr-3 pl-7 leading-relaxed">
        <li>{periodRule}</li>
        <li>
          {props.isSensitive
            ? t`1 人 2 作品まで入ります。`
            : t`1 人 1 作品まで入ります（いちばんいいねの多い作品）。`}
        </li>
        <li>{t`いいねの数が同じときは、先に投稿された作品が上になります。`}</li>
        <li>{t`毎朝 4 時ごろ（日本時間）に更新されます。`}</li>
        <li>{t`運営のアカウントの作品は入りません。`}</li>
      </ul>
    </details>
  )
}
