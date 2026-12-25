import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { SnsIconLink } from "~/components/sns-icon"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

/**
 * フッター
 */
export function HomeFooter(): React.ReactNode {
  const location = useLocation()
  const { t } = useLingui()
  const isSensitive = /\/r($|\/)/.test(location.pathname)
  const createLink = (path: string) => {
    if (!isSensitive) {
      return path
    }

    if (path === "/") {
      return "/r"
    }

    // /r 側に対応している主要ページのみ /r プレフィックスを付ける
    const sensitiveSupportedPrefixes = [
      "/posts",
      "/models",
      "/rankings",
      "/popular",
      "/tags",
      "/themes",
      "/collections",
      "/users",
    ]

    return sensitiveSupportedPrefixes.some((prefix) => path.startsWith(prefix))
      ? `/r${path}`
      : path
  }

  return (
    <footer
      className={cn(
        "border-t",
        "py-12 pb-28 md:pb-24",
        // 画面の外にある間はレイアウト・描画を省く（高さは描画するまでの仮の値）
        "[contain-intrinsic-height:auto_1000px] [content-visibility:auto]",
      )}
      // 見積もりの高さ。表示のずれ（cls_shift）の記録で実際の高さと比べる（app/utils/cls-attribution.ts）
      data-cih="1000"
    >
      <div className="container max-w-none">
        <div className="grid grid-cols-2 gap-x-10 gap-y-10 md:grid-cols-6">
          <div className="col-span-2 md:col-span-1">
            <div className="space-y-3">
              <Link
                to={createLink("/")}
                className="inline-flex items-center gap-x-2"
              >
                <img
                  src="/icon.svg"
                  alt=""
                  className="h-8 w-auto"
                  width={41}
                  height={32}
                  loading="lazy"
                  decoding="async"
                />
                <span className="font-bold text-lg">Aipictors</span>
              </Link>
              <p className="text-muted-foreground text-sm">
                {t`AipictorsはAIイラスト・AIフォト・AIグラビア・AI小説投稿サイトです。`}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <p className="whitespace-nowrap font-medium text-sm">
              {t`コンテンツ`}
            </p>
            <div className="flex flex-col gap-y-1 text-muted-foreground text-sm [&>a]:flex [&>a]:min-h-6 [&>a]:items-center">
              <Link className="hover:text-foreground" to="/posts">
                {t`すべての作品`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/posts/2d")}
              >
                {t({ message: `AIイラスト`, context: "AI illustrations" })}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/posts/3d")}
              >
                {t({ message: `AIフォト`, context: "AI photos" })}
              </Link>
              <Link className="hover:text-foreground" to="/videos">
                {t`AI動画`}
              </Link>
              <Link className="hover:text-foreground" to="/novels">
                {t`AI小説`}
              </Link>
              <Link className="hover:text-foreground" to="/notes">
                {t`コラム`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/themes")}
              >
                {t({ message: `テーマ`, context: "Themes" })}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/models")}
              >
                {t`AIモデル`}
              </Link>
              <Link className="hover:text-foreground" to={createLink("/tags")}>
                {t`タグ`}
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <p className="whitespace-nowrap font-medium text-sm">{t`検索`}</p>
            <div className="flex flex-col gap-y-1 text-muted-foreground text-sm [&>a]:flex [&>a]:min-h-6 [&>a]:items-center">
              <Link className="hover:text-foreground" to="/search">
                {t`作品を検索`}
              </Link>
              <Link className="hover:text-foreground" to={createLink("/tags")}>
                {t`タグをさがす`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/prompts")}
              >
                {t`呪文（プロンプト）まとめ`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/models")}
              >
                {t`AIモデルをさがす`}
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <p className="whitespace-nowrap font-medium text-sm">
              {t`ランキング`}
            </p>
            <div className="flex flex-col gap-y-1 text-muted-foreground text-sm [&>a]:flex [&>a]:min-h-6 [&>a]:items-center">
              <Link
                className="hover:text-foreground"
                to={createLink("/rankings")}
              >
                {t`ランキング（作品）`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/rankings?type=users")}
              >
                {t`ランキング（ユーザー）`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/rankings")}
              >
                {t`ランキング一覧`}
              </Link>
              <Link
                className="hover:text-foreground"
                to={createLink("/popular")}
              >
                {t`今日の人気作品`}
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <p className="whitespace-nowrap font-medium text-sm">
              {t`投稿企画・コンテスト`}
            </p>
            <div className="flex flex-col gap-y-1 text-muted-foreground text-sm [&>a]:flex [&>a]:min-h-6 [&>a]:items-center">
              <Link className="hover:text-foreground" to="/events/posts">
                {t`企画・コンテスト一覧`}
              </Link>
              <Link
                className="hover:text-foreground"
                to="/events/posts?status=ONGOING"
              >
                {t`開催中の企画`}
              </Link>
              <Link
                className="hover:text-foreground"
                to="/events/posts?status=UPCOMING"
              >
                {t`開催予定の企画`}
              </Link>
              <Link className="hover:text-foreground" to="/events/user-events">
                {t`ユーザー主催投稿企画一覧`}
              </Link>
            </div>
          </div>

          <div className="space-y-3">
            <p className="whitespace-nowrap font-medium text-sm">
              {t`サイトについて`}
            </p>
            <div className="flex flex-col gap-y-1 text-muted-foreground text-sm [&>a]:flex [&>a]:min-h-6 [&>a]:items-center">
              <Link className="hover:text-foreground" to="/about">
                {t`Aipictorsとは`}
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-10 border-t pt-6">
          <div className="flex flex-col gap-y-6 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-x-2">
              <SnsIconLink
                url="https://x.com/AIPICTORS"
                variant="plain"
                ariaLabel="X"
              />
              <SnsIconLink
                url="https://discord.gg/7jA2MmtvtR"
                variant="plain"
                ariaLabel="Discord"
              />
              <SnsIconLink
                url="https://www.instagram.com/aipictors"
                variant="plain"
                ariaLabel="Instagram"
              />
              <SnsIconLink
                url="https://github.com/aipictors"
                variant="plain"
                ariaLabel="GitHub"
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground text-sm [&>a]:inline-flex [&>a]:min-h-6 [&>a]:items-center">
              <Link className="hover:text-foreground" to="/terms">
                {t({ message: `利用規約`, context: "Terms of Use" })}
              </Link>
              <Link className="hover:text-foreground" to="/privacy">
                {t`個人情報保護方針`}
              </Link>
              <Link
                className="hover:text-foreground"
                to="/specified-commercial-transaction-act"
              >
                {t({
                  message: `特定商取引法に基づく表記`,
                  context: "Legal Notice",
                })}
              </Link>
              <Link className="hover:text-foreground" to="/copyright">
                {t`著作権ポリシー`}
              </Link>
              <Link className="hover:text-foreground" to="/guideline">
                {t`コインの利用に関するガイドライン`}
              </Link>
              <Link className="hover:text-foreground" to="/guides">
                {t`作り方ガイド`}
              </Link>
              <Link className="hover:text-foreground" to="/help">
                {"FAQ"}
              </Link>
              <Link className="hover:text-foreground" to="/contact">
                {t`お問い合わせ`}
              </Link>
              <Link className="hover:text-foreground" to="/presskit">
                {t`広告掲載`}
              </Link>
              <Link
                className="hover:text-foreground"
                to="https://www.aipictors.com/company/"
                target="_blank"
                rel="noopener noreferrer"
              >
                {t`運営会社`}
              </Link>
            </div>

            <p className="text-muted-foreground text-sm">{"© Aipictors"}</p>
          </div>
        </div>
      </div>
    </footer>
  )
}
