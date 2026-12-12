import { useLingui } from "@lingui/react/macro"
import { Loader2Icon } from "lucide-react"
import { useId, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import {
  type MarketSeller,
  marketErrorMessage,
  marketPost,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"

/** 出品者の登録・設定（規約の同意・18歳以上の確認・紹介文） */
export function MarketSellerOnboarding(props: {
  seller: MarketSeller | null
  onSaved: (seller: MarketSeller) => void
  /** 出品の管理の「出品者の設定」として出す（見出しを変える） */
  asSettings?: boolean
}) {
  const { t, i18n } = useLingui()
  const termsId = useId()
  const adultId = useId()
  const [agree, setAgree] = useState(
    props.seller !== null && !props.seller.needsReagree,
  )
  const [adult, setAdult] = useState(props.seller?.adultDeclared ?? false)
  const [bio, setBio] = useState(props.seller?.bio ?? "")
  const [saving, setSaving] = useState(false)

  const save = async () => {
    setSaving(true)
    try {
      const result = await marketPost<{ seller: MarketSeller }>({
        op: "seller",
        agree,
        adult,
        bio,
      })
      props.onSaved(result.seller)
      toast.success(t`保存しました`)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-5 rounded-xl border bg-card p-6">
      <div className="space-y-1">
        <h1 className="font-bold text-lg">
          {props.asSettings ? t`出品者の設定` : t`出品をはじめる`}
        </h1>
        {!props.asSettings && (
          <p className="text-muted-foreground text-sm">
            {t`Aipictors のアカウントで、そのまま出品できます。はじめにマーケットの規約に同意してください。`}
          </p>
        )}
      </div>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground text-xs leading-relaxed">
        <li>{t`価格はプレミアムコインで決めます（10〜50,000）。運営の手数料は売上の 10% です。`}</li>
        <li>{t`全年齢・R-15 の売上は、クリエイター報酬（Stripe での振込）に参加していれば 1 コイン 0.5 円で換金できます。`}</li>
        <li>{t`R-18 の売上は、運営からの銀行振込で換金できます（3,000 円から、振込手数料 500 円、個人は源泉徴収 10.21%）。`}</li>
        <li>{t`購入時のおまけのコイン分は、換金ではなくプレミアムコインで受け取ります。`}</li>
      </ul>
      <label htmlFor={termsId} className="flex items-start gap-2 text-sm">
        <input
          id={termsId}
          type="checkbox"
          checked={agree}
          onChange={(event) => setAgree(event.target.checked)}
          className="mt-0.5 size-4"
        />
        <span>
          <a
            href={toWwwUrl("/market/terms")}
            target="_blank"
            rel="noreferrer"
            className="text-primary underline"
          >
            {t`マーケット利用規約`}
          </a>
          {t`に同意します`}
        </span>
      </label>
      <label htmlFor={adultId} className="flex items-start gap-2 text-sm">
        <input
          id={adultId}
          type="checkbox"
          checked={adult}
          disabled={props.seller?.adultDeclared}
          onChange={(event) => setAdult(event.target.checked)}
          className="mt-0.5 size-4"
        />
        <span>
          {t`18歳以上です（R-18 の商品を出品・換金するのに必要です）`}
        </span>
      </label>
      <div className="space-y-1">
        <p className="font-bold text-sm">{t`紹介文（出品者のページに出ます）`}</p>
        <Textarea
          value={bio}
          maxLength={300}
          rows={3}
          onChange={(event) => setBio(event.target.value)}
        />
      </div>
      <Button className="w-full" onClick={save} disabled={saving || !agree}>
        {saving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
        {props.asSettings ? t`保存` : t`同意して出品をはじめる`}
      </Button>
    </div>
  )
}
