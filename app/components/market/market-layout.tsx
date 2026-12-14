import { useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { getAuth, signOut } from "firebase/auth"
import {
  BanknoteIcon,
  CoinsIcon,
  GemIcon,
  HeartIcon,
  HomeIcon,
  LayoutDashboardIcon,
  LogOutIcon,
  PlusIcon,
  SearchIcon,
  ShoppingBagIcon,
  StoreIcon,
  UserIcon,
} from "lucide-react"
import { useContext, useState } from "react"
import { MarketAgeGate } from "~/components/market/market-age-gate"
import {
  useMarketRatingMode,
  writeMarketRatingMode,
} from "~/components/market/market-mode"
import { MarketUserAvatar } from "~/components/market/market-product-card"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { toWwwUrl } from "~/lib/market/market-host"
import { buildLocalePath, getPathLocale } from "~/utils/locale-path"
import { cn } from "~/lib/utils"

/** www でログインして、マーケットへ引き継ぐ（Firebase のログインはドメインごとなので） */
export const toMarketLoginUrl = (to: string) =>
  toWwwUrl(
    `${buildLocalePath(getPathLocale(to), "/market/login")}?to=${encodeURIComponent(to)}`,
  )

export function MarketLogo(props: { className?: string }) {
  const { t } = useLingui()
  return (
    <Link
      to="/"
      className={cn(
        "flex shrink-0 items-center gap-1.5 whitespace-nowrap font-bold",
        props.className,
      )}
    >
      <img
        src="/icon.png"
        alt=""
        width={28}
        height={28}
        className="size-7 rounded-md"
      />
      <span className="text-sm tracking-tight sm:text-base">
        <span className="hidden sm:inline">Aipictors</span>
        <span className="text-primary sm:ml-1">{t`マーケット`}</span>
      </span>
    </Link>
  )
}

function MarketModeToggle() {
  const { t } = useLingui()
  const mode = useMarketRatingMode()
  return (
    <div
      className="flex h-8 shrink-0 items-center whitespace-nowrap rounded-full border p-0.5 text-xs"
      role="group"
      aria-label={t`表示する商品`}
    >
      {
        // すべて = 全年齢と R-18 を混ぜて出す（年齢確認で「はい」の人の既定）
        (
          [
            ["all", t`すべて`],
            ["safe", t`全年齢`],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={mode === value}
            onClick={() => writeMarketRatingMode(value)}
            className={cn(
              "h-full rounded-full px-2 font-bold transition-colors sm:px-2.5",
              mode === value
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {label}
          </button>
        ))
      }
    </div>
  )
}

function MarketSearchForm(props: { className?: string }) {
  const { t } = useLingui()
  const navigate = useNavigate()
  const [q, setQ] = useState("")
  return (
    <form
      role="search"
      className={cn("relative", props.className)}
      onSubmit={(event) => {
        event.preventDefault()
        const value = q.trim()
        navigate(value ? `/items?q=${encodeURIComponent(value)}` : "/items")
      }}
    >
      <SearchIcon className="-translate-y-1/2 absolute top-1/2 left-2.5 size-4 text-muted-foreground" />
      <input
        type="search"
        value={q}
        onChange={(event) => setQ(event.target.value)}
        placeholder={t`商品を探す`}
        aria-label={t`商品を探す`}
        className="h-9 w-full rounded-full border bg-muted/50 pr-3 pl-8 text-sm outline-none focus:border-primary"
      />
    </form>
  )
}

function MarketHeader() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const location = useLocation()
  const navigate = useNavigate()
  const { balance } = useCoinBalance()
  const loginUrl = toMarketLoginUrl(`${location.pathname}${location.search}`)

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-2 px-3 sm:gap-3">
        <MarketLogo />
        <MarketSearchForm className="hidden max-w-xs flex-1 md:block" />
        <div className="ml-auto flex items-center gap-2">
          <MarketModeToggle />
          {auth.isLoggedIn ? (
            <>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link to="/sell">
                  <PlusIcon className="mr-1 size-4" />
                  {t`出品する`}
                </Link>
              </Button>
              {/* modal だと背景のスクロールを止める処理で sticky ヘッダーが外れ、
                  スクロール後に開くとメニューごとページ上端（画面外）へ飛ぶ */}
              <DropdownMenu modal={false}>
                <DropdownMenuTrigger
                  className="rounded-full"
                  aria-label={t`メニュー`}
                >
                  <MarketUserAvatar
                    user={{
                      name: auth.displayName ?? "",
                      iconUrl: auth.avatarPhotoURL,
                    }}
                    size={32}
                  />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <div className="px-2 py-1.5 text-sm">
                    <p className="truncate font-bold">{auth.displayName}</p>
                    <p className="flex items-center gap-1 text-muted-foreground text-xs">
                      <CoinsIcon className="size-3.5" />
                      {t`プレミアムコイン`}{" "}
                      {(balance?.premiumCoinsBalance ?? 0).toLocaleString()}
                    </p>
                  </div>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onSelect={() => navigate("/purchases")}>
                    <ShoppingBagIcon className="mr-2 size-4" />
                    {t`購入した商品`}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/favorites")}>
                    <HeartIcon className="mr-2 size-4" />
                    {t`お気に入り`}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => navigate("/dashboard")}>
                    <LayoutDashboardIcon className="mr-2 size-4" />
                    {t`出品の管理・売上`}
                  </DropdownMenuItem>
                  {auth.userId && (
                    <DropdownMenuItem
                      onSelect={() => navigate(`/sellers/${auth.userId}`)}
                    >
                      <StoreIcon className="mr-2 size-4" />
                      {t`自分のショップ`}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <a href={toWwwUrl("/settings/points")}>
                      <CoinsIcon className="mr-2 size-4" />
                      {t`コインを購入`}
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <p className="px-2 pt-1 pb-0.5 font-bold text-[11px] text-muted-foreground">
                    Aipictors
                  </p>
                  <DropdownMenuItem asChild>
                    <a href={toWwwUrl("/my")}>
                      <HomeIcon className="mr-2 size-4" />
                      {t`マイページ`}
                    </a>
                  </DropdownMenuItem>
                  {auth.login && (
                    <DropdownMenuItem asChild>
                      <a
                        href={toWwwUrl(
                          `/users/${encodeURIComponent(auth.login)}`,
                        )}
                      >
                        <UserIcon className="mr-2 size-4" />
                        {t`プロフィール`}
                      </a>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem asChild>
                    <a href={toWwwUrl("/settings/creator-rewards")}>
                      <BanknoteIcon className="mr-2 size-4" />
                      {t`クリエイター報酬（換金）`}
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <a href={toWwwUrl("/plus")}>
                      <GemIcon className="mr-2 size-4" />
                      {t`Aipictors+ プラン`}
                    </a>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onSelect={async () => {
                      await signOut(getAuth())
                      window.location.href = "/"
                    }}
                  >
                    <LogOutIcon className="mr-2 size-4" />
                    {t`ログアウト`}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : auth.isNotLoggedIn ? (
            <Button asChild size="sm">
              <a href={loginUrl}>{t`ログイン`}</a>
            </Button>
          ) : (
            <div className="h-8 w-16 animate-pulse rounded-md bg-muted" />
          )}
        </div>
      </div>
      <div className="px-3 pb-2 md:hidden">
        <MarketSearchForm />
      </div>
    </header>
  )
}

function MarketFooter() {
  const { t } = useLingui()
  return (
    <footer className="mt-16 bg-neutral-900 text-neutral-300">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3">
        <div className="space-y-2">
          <p className="font-bold text-white">Aipictors {t`マーケット`}</p>
          <p className="text-xs leading-relaxed">
            {t`AIで作ったイラスト・マンガ・壁紙などを、プレミアムコインで売り買いできます。売上はクリエイター報酬として換金できます。`}
          </p>
        </div>
        <ul className="space-y-1 text-sm">
          <li>
            <Link
              to="/items"
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`商品をさがす`}
            </Link>
          </li>
          <li>
            <Link
              to="/favorites"
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`お気に入り`}
            </Link>
          </li>
          <li>
            <Link
              to="/sell"
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`出品する`}
            </Link>
          </li>
          <li>
            <Link
              to="/dashboard"
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`出品の管理・売上`}
            </Link>
          </li>
        </ul>
        <ul className="space-y-1 text-sm">
          <li>
            <a
              href={toWwwUrl("/market/terms")}
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`マーケット利用規約`}
            </a>
          </li>
          <li>
            <a
              href={toWwwUrl("/premium-coins/policy")}
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`プレミアムコイン規約`}
            </a>
          </li>
          <li>
            <a
              href={toWwwUrl("/creator-rewards/terms")}
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`クリエイター報酬規約`}
            </a>
          </li>
          <li>
            <a
              href={toWwwUrl("/specified-commercial-transaction-act")}
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`特定商取引法に基づく表記`}
            </a>
          </li>
          <li>
            <a
              href={toWwwUrl("/")}
              className="inline-flex min-h-6 items-center hover:text-white"
            >
              {t`Aipictors トップへ`}
            </a>
          </li>
        </ul>
      </div>
      <p className="pb-6 text-center text-neutral-500 text-xs">© Aipictors</p>
    </footer>
  )
}

/** マーケットの全ページの枠（ヘッダー・年齢確認・フッター） */
export function MarketLayout(props: {
  children: React.ReactNode
  /** 年齢確認を出さない（ログインの引き継ぎなど） */
  hideAgeGate?: boolean
}) {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      {!props.hideAgeGate && <MarketAgeGate />}
      <MarketHeader />
      <main className="mx-auto w-full max-w-6xl flex-1 px-3 py-4 md:py-6">
        {props.children}
      </main>
      <MarketFooter />
    </div>
  )
}
