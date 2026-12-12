import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, SparklesIcon } from "lucide-react"
import { useEffect, useId, useState } from "react"
import { toast } from "sonner"
import { MarketSellableGuide } from "~/components/market/market-sell-guide"
import { MarketShopPreview } from "~/components/market/market-shop-preview"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import {
  type MarketSeller,
  marketErrorMessage,
  marketGet,
  marketPost,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"

const BIO_MAX = 300

/** 画面の言語の名前（その言語で。例: 日本語・한국어） */
const languageName = (locale: string) => {
  try {
    return (
      new Intl.DisplayNames([locale], { type: "language" }).of(locale) ?? locale
    )
  } catch {
    return locale
  }
}

/**
 * 出品者の登録・設定（規約の同意・18歳以上の確認・紹介文）。
 * 紹介文は「自分の言語」と英語の 2 つ（見る人の言語で出し分ける）。英語の画面では英語だけ。
 * 「AI で作る」は Aipictors のプロフィール・投稿作品から両方の下書きを作る（1 日 5 回まで・保存はしない）
 */
export function MarketSellerOnboarding(props: {
  seller: MarketSeller | null
  onSaved: (seller: MarketSeller) => void
  /** 出品の管理の「出品者の設定」として出す（見出しを変える） */
  asSettings?: boolean
}) {
  const { t, i18n } = useLingui()
  const termsId = useId()
  const adultId = useId()
  const bioId = useId()
  const bioEnId = useId()
  const locale = i18n.locale || "ja"
  const isEnglish = locale === "en"
  // 登録済みの紹介文が別の言語で書かれていたら、その言語のまま直す
  const bioLang = props.seller?.bio ? (props.seller.bioLang ?? "ja") : locale
  const [agree, setAgree] = useState(
    props.seller !== null && !props.seller.needsReagree,
  )
  const [adult, setAdult] = useState(props.seller?.adultDeclared ?? false)
  const [bio, setBio] = useState(props.seller?.bio ?? "")
  const [bioEn, setBioEn] = useState(props.seller?.bioEn ?? "")
  const [saving, setSaving] = useState(false)
  const [generating, setGenerating] = useState(false)
  const [aiRemaining, setAiRemaining] = useState<number | null>(null)
  const singleLanguage = bioLang === "en"

  useEffect(() => {
    marketGet<{ aiBioRemaining?: number }>({ op: "me" })
      .then((data) => setAiRemaining(data.aiBioRemaining ?? null))
      .catch(() => {})
  }, [])

  const generate = async () => {
    if (
      (bio.trim() || bioEn.trim()) &&
      !window.confirm(t`いまの紹介文を AI の案で置き換えますか？`)
    ) {
      return
    }
    setGenerating(true)
    try {
      const result = await marketPost<{
        bio: string
        bioEn: string
        remaining: number
      }>({ op: "ai-bio", lang: bioLang })
      setBio(result.bio)
      setBioEn(result.bioEn)
      setAiRemaining(result.remaining)
      toast.success(t`紹介文の案を入れました。自由に直してから保存してください`)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setGenerating(false)
    }
  }

  const save = async () => {
    setSaving(true)
    try {
      const result = await marketPost<{ seller: MarketSeller }>({
        op: "seller",
        agree,
        adult,
        bio: singleLanguage ? bioEn || bio : bio,
        bioEn: singleLanguage ? bioEn || bio : bioEn,
        bioLang,
      })
      props.onSaved(result.seller)
      toast.success(t`保存しました`)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    } finally {
      setSaving(false)
    }
  }

  // 見る人の言語に合わせた紹介文（見本に出す）
  const previewBio = isEnglish || singleLanguage ? bioEn || bio : bio || bioEn

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {!props.asSettings && <MarketSellableGuide />}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-5 rounded-xl border bg-card p-5 md:p-6">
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

          <div className="space-y-3 rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-bold text-sm">{t`ショップの紹介文`}</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {singleLanguage
                    ? t`出品者のページに出ます`
                    : t`出品者のページに出ます。英語は、ほかの言語で見ている人に出ます`}
                </p>
              </div>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="shrink-0 gap-1.5 rounded-full"
                onClick={generate}
                disabled={generating || aiRemaining === 0}
              >
                {generating ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <SparklesIcon className="size-4" />
                )}
                {t`AI で作る`}
                {aiRemaining !== null && (
                  <span className="font-normal text-muted-foreground text-xs">
                    {t`残り${aiRemaining}回`}
                  </span>
                )}
              </Button>
            </div>
            <p className="text-muted-foreground text-[11px] leading-relaxed">
              {t`AI は Aipictors のプロフィールと、最近投稿した作品のタイトル・タグから案を作ります（1日5回まで）。保存するまで公開されません。`}
            </p>
            {!singleLanguage && (
              <BioField
                id={bioId}
                label={languageName(bioLang)}
                value={bio}
                onChange={setBio}
              />
            )}
            <BioField
              id={bioEnId}
              label="English"
              value={bioEn}
              onChange={setBioEn}
              placeholder={
                singleLanguage
                  ? undefined
                  : t`空のときは上の文をそのまま出します`
              }
            />
          </div>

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
          <Button className="w-full" onClick={save} disabled={saving || !agree}>
            {saving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
            {props.asSettings ? t`保存` : t`同意して出品をはじめる`}
          </Button>
        </div>
        <MarketShopPreview
          bio={previewBio}
          className="lg:sticky lg:top-20 lg:self-start"
        />
      </div>
    </div>
  )
}

function BioField(props: {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  placeholder?: string
}) {
  return (
    <div className="space-y-1">
      <div className="flex items-baseline justify-between gap-2">
        <label htmlFor={props.id} className="font-bold text-xs">
          {props.label}
        </label>
        <span className="text-muted-foreground text-[11px] tabular-nums">
          {props.value.length}/{BIO_MAX}
        </span>
      </div>
      <Textarea
        id={props.id}
        value={props.value}
        maxLength={BIO_MAX}
        rows={3}
        placeholder={props.placeholder}
        onChange={(event) => props.onChange(event.target.value)}
      />
    </div>
  )
}
