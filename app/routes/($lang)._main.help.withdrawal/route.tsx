import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { Link } from "@remix-run/react"
import { LegalPageNav } from "~/components/legal-page-nav"
import { META } from "~/config"
import { createMeta } from "~/utils/create-meta"

/**
 * アカウント削除（退会）の案内ページ
 * Google Play のデータセーフティに登録している公開 URL なので、ログインなしで読めるようにする
 */
export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": "public, max-age=3600", // 1時間キャッシュ
})

export const meta: MetaFunction = (props) => {
  return createMeta(META.HELP_WITHDRAWAL, undefined, props.params.lang)
}

export default function HelpWithdrawalPage() {
  const { t } = useLingui()

  return (
    <article className="mx-auto max-w-3xl space-y-8 px-4 py-8 text-sm leading-7">
      <header className="space-y-2">
        <h1 className="font-bold text-2xl">
          {t`アカウントの削除（退会）について`}
        </h1>
        <p className="text-muted-foreground">
          {t`Aipictors（アプリ名: Aipictors - AIピクターズ、提供: Aipictors）のアカウントと関連データを削除する方法を説明します。`}
        </p>
      </header>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">{t`削除の手順`}</h2>
        <ol className="list-decimal space-y-1 pl-6">
          <li>{t`ブラウザで Aipictors にログインします。`}</li>
          <li>
            <Link
              to="/settings/account/withdrawal"
              className="text-primary underline"
            >
              {t`退会ページ`}
            </Link>
            {t`を開きます（設定 > アカウント > 退会）。`}
          </li>
          <li>
            {t`アカウントIDの先頭6文字を入力して「退会する」を押し、確認の画面でもう一度「退会する」を押します。`}
          </li>
        </ol>
        <p>
          {t`ログインできない場合は、`}
          <Link to="/support" className="text-primary underline">
            {t({ message: `サポート`, context: "support" })}
          </Link>
          {t`からご連絡ください。退会すると元に戻せません。`}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">{t`削除されるデータ`}</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            {t`表示名、アイコン画像、ヘッダー画像、自己紹介、SNSなどのリンク`}
          </li>
          <li>{t`プロフィールのメールアドレス、通知用のトークン`}</li>
          <li>{t`ログイン情報、Google や X などの連携情報`}</li>
          <li>
            {t`退会時のログインID、表示名、メールアドレス、URL、登録日時`}
          </li>
          <li>{t`R18 用のプロフィール、IP アドレスとの紐付け`}</li>
          <li>
            {t`Discord との連携、お問い合わせの履歴（連絡先のメールアドレスを含む）`}
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">{t`削除されずに残るデータ`}</h2>
        <ul className="list-disc space-y-1 pl-6">
          <li>
            {t`投稿した作品は削除されず、非公開になります。作品そのものを削除したい場合は、退会する前に各作品を削除してください。`}
          </li>
          <li>
            {t`スタンプの履歴は残りますが、どのユーザーのものかは表示されなくなります。`}
          </li>
          <li>
            {t`退会の記録として、ユーザー番号と退会日時だけを保持します。氏名・メールアドレスなど、あなたを特定できる情報は含みません。`}
          </li>
          <li>
            {t`コインや有料プランの決済の記録は、法令（法人税法など）で保存が義務づけられているため、ユーザー番号とともに7年間保存します。クレジットカードの情報は決済代行会社（Stripe）が管理しており、Aipictors は保持していません。`}
          </li>
        </ul>
        <p>
          {t`退会後に残るデータには、氏名・メールアドレス・ログインIDなど、あなたを特定できる情報は含まれません。`}
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="font-bold text-lg">{t`有料プランについて`}</h2>
        <p>
          {t`Web（クレジットカード）で加入した有料プランは、退会と同時に解約されます。App Store または Google Play で加入した定期購入は、各ストアの定期購入の管理画面から解約してください。`}
        </p>
      </section>

      <LegalPageNav />
    </article>
  )
}
