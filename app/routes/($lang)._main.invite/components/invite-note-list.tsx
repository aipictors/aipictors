import { useLingui } from "@lingui/react/macro"
import {
  REFERRAL_COIN_TTL_DAYS,
  REFERRAL_MONTHLY_LIMIT,
} from "~/lib/referral/referral-rewards"

type Props = {
  monthlyLimit?: number
}

/**
 * 紹介特典の条件
 */
export function InviteNoteList(props: Props) {
  const { t } = useLingui()
  const monthlyLimit = props.monthlyLimit ?? REFERRAL_MONTHLY_LIMIT

  const notes = [
    t`対象は、紹介リンクを開いてから新しく登録したアカウントです。すでにあるアカウントは対象になりません。`,
    t`特典のフリーコインは、受け取ってから${REFERRAL_COIN_TTL_DAYS}日間使えます。`,
    t`友だちがはじめて生成・投稿したときの特典は、数分ほどで届きます。`,
    t`プランに加入したときの特典は、友だちのはじめての支払い（自動更新のプラン、または自動更新なしのパス）が完了したときに届きます。無料お試しの開始では届かず、有料に切り替わったときに届きます。`,
    t`紹介した人が特典を受け取れるのは、1か月に${monthlyLimit}人分までです（登録した友だちへの特典は、それを超えても届きます）。`,
    t`自分自身の紹介、同じ端末や同じ回線からの複数アカウントの登録など、不正と判断した紹介は対象外になり、特典を取り消すことがあります。`,
    t`特典の内容は、予告なく変更・終了することがあります。`,
  ]

  return (
    <section className="space-y-3">
      <h2 className="font-bold text-base">{t`ご利用の条件`}</h2>
      <ul className="list-disc space-y-1.5 pl-5 text-muted-foreground text-sm leading-relaxed">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </section>
  )
}
