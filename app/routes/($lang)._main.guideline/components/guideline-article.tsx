import { useLingui } from "@lingui/react/macro"
import { AlertTriangle, CheckCircle, Info, XCircle } from "lucide-react"
import { LegalPageNav, LegalPageSummary } from "~/components/legal-page-nav"
import { Alert, AlertDescription } from "~/components/ui/alert"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Separator } from "~/components/ui/separator"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

export function GuidelineArticle() {
  const { t: tl, i18n } = useLingui()

  return (
    <div className="container mx-auto max-w-4xl space-y-8 py-8">
      {/* ヘッダー */}
      <div className="space-y-4 text-center">
        <h1 className="font-bold text-2xl md:text-3xl">
          {tl`コミュニティガイドライン`}
        </h1>
        <p className="text-lg text-muted-foreground">
          {tl`Aipictorsを安全で創造的なコミュニティとして維持するためのガイドラインです`}
        </p>
      </div>

      <LegalPageSummary path="/guideline" />

      <Tabs defaultValue="basic" className="w-full">
        <TabsList className="flex h-auto w-full justify-start overflow-x-auto md:grid md:grid-cols-5">
          <TabsTrigger className="min-h-9 shrink-0 px-3" value="basic">
            {tl`基本ルール`}
          </TabsTrigger>
          <TabsTrigger className="min-h-9 shrink-0 px-3" value="posting">
            {tl`投稿ルール`}
          </TabsTrigger>
          <TabsTrigger className="min-h-9 shrink-0 px-3" value="interaction">
            {tl`交流ルール`}
          </TabsTrigger>
          <TabsTrigger className="min-h-9 shrink-0 px-3" value="prohibited">
            {tl`禁止事項`}
          </TabsTrigger>
          <TabsTrigger className="min-h-9 shrink-0 px-3" value="reporting">
            {tl`報告・対処`}
          </TabsTrigger>
        </TabsList>

        {/* 基本ルール */}
        <TabsContent
          value="basic"
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Info className="h-5 w-5 text-blue-500" />
                {tl`基本的な心構え`}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
                  <div>
                    <h3 className="font-semibold">{tl`相互尊重`}</h3>
                    <p className="text-muted-foreground text-sm">
                      {tl`他のユーザーの作品や意見を尊重し、建設的なコミュニケーションを心がけましょう。`}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
                  <div>
                    <h3 className="font-semibold">{tl`創造性の促進`}</h3>
                    <p className="text-muted-foreground text-sm">
                      {tl`AIを活用した創作活動を応援し、新しいアイデアや表現を歓迎します。`}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle className="mt-0.5 h-5 w-5 shrink-0 text-green-500" />
                  <div>
                    <h3 className="font-semibold">{tl`法令遵守`}</h3>
                    <p className="text-muted-foreground text-sm">
                      {tl`日本国内外の法律や規制を遵守し、適切な利用を心がけてください。`}
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {tl`このガイドラインに違反した場合、警告、投稿削除、アカウント停止などの措置を取らせていただく場合があります。`}
            </AlertDescription>
          </Alert>
        </TabsContent>

        {/* 投稿ルール */}
        <TabsContent
          value="posting"
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <Card>
            <CardHeader>
              <CardTitle>{tl`作品投稿に関するルール`}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-green-600">
                  {tl`推奨される投稿`}
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border p-3">
                    <h4 className="mb-2 font-medium">{tl`AI生成コンテンツ`}</h4>
                    <ul className="space-y-1 text-sm">
                      <li>• {tl`オリジナルのAIイラスト`}</li>
                      <li>• {tl`創作的なAI写真`}</li>
                      <li>• {tl`AI小説・コラム`}</li>
                      <li>• {tl`AI動画・アニメーション`}</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border p-3">
                    <h4 className="mb-2 font-medium">{tl`適切な情報開示`}</h4>
                    <ul className="space-y-1 text-sm">
                      <li>• {tl`使用したAIモデルの記載`}</li>
                      <li>• {tl`プロンプトの共有（任意）`}</li>
                      <li>• {tl`年齢制限の適切な設定`}</li>
                      <li>• {tl`関連タグの正確な付与`}</li>
                    </ul>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-semibold text-red-600">
                  {tl`禁止される投稿`}
                </h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">
                        {tl`著作権侵害コンテンツ`}
                      </h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`既存キャラクター、芸能人、実在人物の無断使用`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">{tl`不適切なコンテンツ`}</h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`極端な暴力、差別、ヘイトスピーチを含む内容`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">{tl`年齢制限違反`}</h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`R18コンテンツの全年齢向けでの投稿`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 交流ルール */}
        <TabsContent
          value="interaction"
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <Card>
            <CardHeader>
              <CardTitle>{tl`コミュニティ交流のルール`}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold text-green-600">
                  {tl`望ましい交流`}
                </h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="rounded-lg border p-3">
                    <h4 className="mb-2 font-medium">
                      {tl`建設的なフィードバック`}
                    </h4>
                    <ul className="space-y-1 text-sm">
                      <li>• {tl`作品への具体的な感想`}</li>
                      <li>• {tl`技術的なアドバイス`}</li>
                      <li>• {tl`創作のヒント共有`}</li>
                    </ul>
                  </div>
                  <div className="rounded-lg border p-3">
                    <h4 className="mb-2 font-medium">{tl`クリエイター支援`}</h4>
                    <ul className="space-y-1 text-sm">
                      <li>• {tl`いいねでの応援`}</li>
                      <li>• {tl`作品のシェア`}</li>
                      <li>• {tl`フォローでの継続応援`}</li>
                    </ul>
                  </div>
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-semibold text-red-600">
                  {tl`禁止される行為`}
                </h3>
                <div className="space-y-3">
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">{tl`ハラスメント`}</h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`他のユーザーへの嫌がらせ、中傷、脅迫行為`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">{tl`スパム行為`}</h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`同じコメントの連投、無関係な宣伝、bot行為`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-3">
                    <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-500" />
                    <div>
                      <h4 className="font-medium">{tl`なりすまし`}</h4>
                      <p className="text-muted-foreground text-sm">
                        {tl`他人になりすましたアカウント作成・運用`}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 禁止事項 */}
        <TabsContent
          value="prohibited"
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              {tl`以下の行為は利用規約違反として厳しく対処いたします。`}
            </AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="text-red-600">
                {tl`重大な禁止事項`}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="rounded-lg bg-red-50 p-4 dark:bg-red-950">
                  <h3 className="mb-2 font-semibold text-red-800 dark:text-red-200">
                    {tl`法的問題に関わる行為`}
                  </h3>
                  <ul className="space-y-1 text-red-700 text-sm dark:text-red-300">
                    <li>• {tl`児童の性的搾取を示唆するコンテンツ`}</li>
                    <li>• {tl`リベンジポルノや無断撮影画像`}</li>
                    <li>• {tl`詐欺や違法行為の勧誘`}</li>
                    <li>• {tl`個人情報の無断公開`}</li>
                  </ul>
                </div>

                <div className="rounded-lg bg-orange-50 p-4 dark:bg-orange-950">
                  <h3 className="mb-2 font-semibold text-orange-800 dark:text-orange-200">
                    {tl`コミュニティを害する行為`}
                  </h3>
                  <ul className="space-y-1 text-orange-700 text-sm dark:text-orange-300">
                    <li>• {tl`差別的発言やヘイトスピーチ`}</li>
                    <li>• {tl`他ユーザーの作品の無断転載`}</li>
                    <li>• {tl`組織的な荒らし行為`}</li>
                    <li>• {tl`外部サイトへの不適切な誘導`}</li>
                  </ul>
                </div>

                <div className="rounded-lg bg-yellow-50 p-4 dark:bg-yellow-950">
                  <h3 className="mb-2 font-semibold text-yellow-800 dark:text-yellow-200">
                    {tl`技術的な悪用`}
                  </h3>
                  <ul className="space-y-1 text-sm text-yellow-700 dark:text-yellow-300">
                    <li>• {tl`システムの脆弱性を突く行為`}</li>
                    <li>• {tl`大量のアカウント作成`}</li>
                    <li>• {tl`自動化ツールによる不正利用`}</li>
                    <li>• {tl`サーバーに過度な負荷をかける行為`}</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* 報告・対処 */}
        <TabsContent
          value="reporting"
          forceMount
          className="space-y-6 data-[state=inactive]:hidden"
        >
          <Card>
            <CardHeader>
              <CardTitle>{tl`問題のある投稿や行為の報告`}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold">{tl`報告方法`}</h3>
                <ol className="list-inside list-decimal space-y-2 text-sm">
                  <li>
                    {tl`問題のある投稿やコメントの「報告」ボタンをクリック`}
                  </li>
                  <li>{tl`違反理由を選択し、詳細を記入`}</li>
                  <li>
                    {tl`緊急の場合は`}
                    <Link
                      to="/contact"
                      className="mx-1 text-blue-600 hover:underline"
                    >
                      {tl`お問い合わせフォーム`}
                    </Link>
                    {i18n.locale === DEFAULT_LOCALE ? "からご連絡" : ""}
                  </li>
                </ol>
              </div>

              <Separator />

              <div className="space-y-4">
                <h3 className="font-semibold">{tl`対処プロセス`}</h3>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                  <div className="rounded-lg border p-4 text-center">
                    <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-blue-100 dark:bg-blue-900">
                      <span className="font-semibold text-blue-600">1</span>
                    </div>
                    <h4 className="mb-1 font-medium">{tl`報告受理`}</h4>
                    <p className="text-muted-foreground text-xs">
                      {tl`24時間以内に確認`}
                    </p>
                  </div>
                  <div className="rounded-lg border p-4 text-center">
                    <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-yellow-100 dark:bg-yellow-900">
                      <span className="font-semibold text-yellow-600">2</span>
                    </div>
                    <h4 className="mb-1 font-medium">{tl`内容調査`}</h4>
                    <p className="text-muted-foreground text-xs">
                      {tl`専門チームが詳細確認`}
                    </p>
                  </div>
                  <div className="rounded-lg border p-4 text-center">
                    <div className="mx-auto mb-2 flex h-8 w-8 items-center justify-center rounded-full bg-green-100 dark:bg-green-900">
                      <span className="font-semibold text-green-600">3</span>
                    </div>
                    <h4 className="mb-1 font-medium">{tl`対処実行`}</h4>
                    <p className="text-muted-foreground text-xs">
                      {tl`適切な措置を実施`}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-950">
                <h3 className="mb-2 font-semibold text-blue-800 dark:text-blue-200">
                  {tl`報告する際のお願い`}
                </h3>
                <ul className="space-y-1 text-blue-700 text-sm dark:text-blue-300">
                  <li>• {tl`具体的な違反内容を明記してください`}</li>
                  <li>• {tl`可能であれば証拠となる情報を添付してください`}</li>
                  <li>• {tl`虚偽の報告は避けてください`}</li>
                  <li>• {tl`個人的な恨みでの報告は控えてください`}</li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* フッター */}
      <div className="space-y-4 border-t pt-8 text-center">
        <p className="text-muted-foreground text-sm">
          {tl`このガイドラインは必要に応じて更新される場合があります。最新版をご確認ください。`}
        </p>
        <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
          <Link to="/contact" className="text-blue-600 text-sm hover:underline">
            {tl`お問い合わせ`}
          </Link>
          <Link to="/terms" className="text-blue-600 text-sm hover:underline">
            {tl`利用規約`}
          </Link>
          <Link to="/help" className="text-blue-600 text-sm hover:underline">
            {tl`使い方ガイド`}
          </Link>
          <Link
            to="/fan-works-policy"
            className="text-blue-600 text-sm hover:underline"
          >
            {tl`二次創作と収益化`}
          </Link>
        </div>
      </div>

      <LegalPageNav currentPath="/guideline" />
    </div>
  )
}
