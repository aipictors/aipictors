import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useLocation, useNavigation, useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  CircleHelpIcon,
  CoinsIcon,
  ImagePlusIcon,
  Loader2Icon,
  MenuIcon,
  MoveLeft,
  Search,
  WandSparklesIcon,
} from "lucide-react"
import { lazy, Suspense, useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { useBoolean } from "usehooks-ts"
import { AppHeader } from "~/components/app/app-header"
import { LocaleSwitcherIconButton } from "~/components/locale-switcher"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { LogoutDialogLegacy } from "~/components/logout-dialog-legacy"
import { PlanLogoBadge } from "~/components/plan-logo-badge"
import { SearchRateLimitDialog } from "~/components/search/search-rate-limit-dialog"
import { SensitiveKeywordWarning } from "~/components/search/sensitive-keyword-warning"
import { Button } from "~/components/ui/button"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Sheet, SheetContent, SheetTrigger } from "~/components/ui/sheet"
import { AuthContext } from "~/contexts/auth-context"
import { useCoinBalance } from "~/hooks/use-coin-balance"
import { useContentMode } from "~/hooks/use-content-mode"
import {
  useGenerationDoneBadge,
  useGenerationDoneWatcher,
} from "~/hooks/use-generation-done"
import { useSearchRateLimit } from "~/hooks/use-search-rate-limit"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { HomeHeaderContentToggle } from "~/routes/($lang)._main._index/components/home-header-content-toggle"
import { HomeHeaderNotLoggedInMenu } from "~/routes/($lang)._main._index/components/home-header-not-logged-in-menu"
import { EMPTY_UNREAD_COUNTS } from "~/routes/($lang)._main._index/components/home-notifications-panel-utils"
import { SearchBox } from "~/routes/($lang)._main.search/components/search-box"
import { closeMenuOnNavigate } from "~/utils/close-menu-on-navigate"
import { debugLog } from "~/utils/debug-logger"
import { PUSH_RECEIVED_EVENT } from "~/utils/foreground-push-notification"
import { isSensitiveKeyword } from "~/utils/is-sensitive-keyword"
import {
  buildSearchPath,
  getSearchTermFromPathname,
  isSearchPathname,
} from "~/utils/search-route"
import {
  analyzeSensitiveSearch,
  generateSensitiveUrl,
} from "~/utils/sensitive-keyword-helpers"

const HomeMenuRouteList = lazy(() =>
  import("~/routes/($lang)._main._index/components/home-menu-route-list").then(
    (module) => ({
      default: module.HomeMenuRouteList,
    }),
  ),
)

// ログイン時だけ表示するメニューは、表示するときに読み込む
import {
  HomeHeaderAuthPlaceholder,
  HomeHeaderAvatarPlaceholder,
} from "~/routes/($lang)._main._index/components/home-header-auth-placeholder"

const HomeNotificationsMenu = lazy(() =>
  import(
    "~/routes/($lang)._main._index/components/home-notifications-menu"
  ).then((module) => ({
    default: module.HomeNotificationsMenu,
  })),
)

const FastUserNavigationMenu = lazy(() =>
  import(
    "~/routes/($lang)._main._index/components/fast-user-navigation-menu"
  ).then((module) => ({
    default: module.FastUserNavigationMenu,
  })),
)

type Props = {
  title?: string
  onToggleSideMenu?: () => void
  alwaysShowTitle?: boolean
  showPcSheetMenu?: boolean // PC版でもシートメニューを表示するかどうか
  /** PC版のロゴはサイドバー側に固定で出す（ヘッダーのロゴは場所だけ取る） */
  hasSidebarBrand?: boolean
  /**
   * studio: 生成機能の共通ヘッダー（≡・Aipictors Studio｜画像生成・コイン・通知・ヘルプ・アイコンだけ）。
   * 検索・表示の切り替え・生成/投稿・メニューは出さない
   */
  variant?: "default" | "studio"
  /** studio のときロゴの右に出す今の機能の名前（画像生成・動画生成） */
  studioSection?: string
  /** studio のとき PC の ≡ で左のメニューを開く・閉じる */
  onToggleStudioSidebar?: () => void
}

function HomeHeader(props: Props) {
  // 生成ページ以外で生成が終わったら、生成ボタンに赤丸（確認はこのフックが生成中だけ行う）
  useGenerationDoneWatcher()
  const generationDone = useGenerationDoneBadge()
  const navigation = useNavigation()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const authContext = useContext(AuthContext)
  const [searchText, setSearchText] = useState("")
  const [showSensitiveWarning, setShowSensitiveWarning] = useState(false)
  const [pendingSearchData, setPendingSearchData] = useState<{
    sanitizedText: string
    targetUrl: string
  } | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout>()
  const previousLocationRef = useRef("/")
  const isNavigatingRef = useRef(false)
  const isManualNavigationRef = useRef(false) // 手動ナビゲーションフラグを追加
  const sensitivePath = /\/r($|\/)/.test(location.pathname)
  const isR18Mode = useContentMode() === "r18"
  const {
    isRateLimitDialogOpen,
    executeSearchWithRateLimit,
    closeSearchRateLimitDialog,
  } = useSearchRateLimit()
  const getSensitiveLink = (path: string, forceSensitive = false) => {
    // すでに /r 付与済みならそのまま返す
    if (path.startsWith("/r/") || path === "/r") return path
    // 現在のページが R18 か、もしくは引数で強制する場合
    if (sensitivePath || forceSensitive) return `/r${path}`
    return path
  }
  // ページ遷移の検出
  useEffect(() => {
    const currentPath = location.pathname
    const previousPath = previousLocationRef.current

    // ページが変更された場合
    if (currentPath !== previousPath) {
      // フラグをリセット
      isNavigatingRef.current = false
      isManualNavigationRef.current = false
      previousLocationRef.current = currentPath
    }
  }, [location.pathname])

  // 初期化時とURL変更時に検索テキストを設定
  useEffect(() => {
    const currentPath = location.pathname

    // 手動ナビゲーション中の場合は検索テキストの更新をスキップ
    if (isManualNavigationRef.current) {
      return
    }

    if (isSearchPathname(currentPath)) {
      const pathSearchTerm = getSearchTermFromPathname(currentPath)
      const query =
        searchParams.get("tag") ?? searchParams.get("q") ?? pathSearchTerm ?? ""
      setSearchText(query)
    } else {
      // その他のページの場合は検索テキストをクリア
      setSearchText("")
    }
  }, [location.pathname, searchParams])

  const isSensitiveTag = (tag: string): boolean => {
    return isSensitiveKeyword(tag)
  }

  // 検索テキスト変更時のリアルタイム検索（デバウンス付き）
  const _performSearch = (text: string) => {
    // ナビゲーション中またはマニュアルナビゲーション中は検索を実行しない
    if (isNavigatingRef.current || isManualNavigationRef.current) {
      return
    }

    const trimmedText = text.trim()

    // 空文字の場合は何もしない
    if (trimmedText === "") {
      return
    }

    const sanitizedText = trimmedText.replace(/[#＃]/g, "")

    // 禁止文字チェック
    const invalidChars = ["%", "/", "¥"]
    const hasInvalidChar = invalidChars.some((char) =>
      sanitizedText.includes(char),
    )

    if (hasInvalidChar) {
      return // 禁止文字が含まれている場合は何もしない
    }

    // タグ検索ページへ遷移
    const baseUrl = buildSearchPath(sanitizedText)
    navigate(getSensitiveLink(baseUrl, isSensitiveTag(sanitizedText)), {
      replace: true,
    })
  }

  const onSearch = (text: string = searchText) => {
    const trimmedText = text.trim()

    if (trimmedText === "") {
      navigate(getSensitiveLink("/search", isR18Mode))
      return
    }

    // Analyze if this is a sensitive search
    const { isSensitive, shouldShowWarning, sanitizedText } =
      analyzeSensitiveSearch(trimmedText)

    // 禁止文字チェック
    const invalidChars = ["%", "/", "¥"]
    const hasInvalidChar = invalidChars.some((char) =>
      sanitizedText.includes(char),
    )

    if (hasInvalidChar) {
      toast(t`入力された検索文字列には使用できない文字が含まれています。`)
      return
    }

    const baseUrl = buildSearchPath(sanitizedText)
    // R18 に切り替えている間は、ヘッダーの検索も R18 で探す
    const targetUrl = generateSensitiveUrl(baseUrl, isSensitive || isR18Mode)

    if (shouldShowWarning && !isR18Mode) {
      // Show warning dialog
      setPendingSearchData({ sanitizedText, targetUrl })
      setShowSensitiveWarning(true)
    } else {
      // Navigate directly
      executeSearchWithRateLimit(() => {
        navigate(targetUrl, { replace: true })
      })
    }
  }

  const handleSensitiveConfirm = () => {
    if (pendingSearchData) {
      executeSearchWithRateLimit(() => {
        navigate(pendingSearchData.targetUrl, { replace: true })
      })
    }
    setShowSensitiveWarning(false)
    setPendingSearchData(null)
  }

  const handleSensitiveCancel = () => {
    setShowSensitiveWarning(false)
    setPendingSearchData(null)
  }

  // 全年齢か R18 かはヘッダーの切り替えで分かるので、タイトルは変えない
  const title = props.title ?? "Aipictors"

  const isGenerationPage = location.pathname.includes("/generation")

  // 画像生成画面など、特別なページではサイドバーのマージンを適用しない
  const isSpecialPage =
    location.pathname.includes("/generation") ||
    location.pathname.includes("/new/") ||
    props.alwaysShowTitle

  // サイドバーがないページ（画像生成）は、ヘッダーに三本線とロゴを出す
  const hasOwnBrand = isSpecialPage && props.hasSidebarBrand !== true

  const unreadNotificationData = useQuery(viewerUnreadNotificationCountsQuery, {
    skip: !authContext.isLoggedIn || authContext.isLoading, // ログイン確定かつloading終了している場合のみ実行
    errorPolicy: "all",
    fetchPolicy: "cache-and-network", // キャッシュがあれば使い、バックグラウンドで更新
  })
  const unreadNotificationCounts =
    unreadNotificationData.data?.viewer?.unreadNotificationCounts ??
    EMPTY_UNREAD_COUNTS

  const [isSearchFormOpen, setIsSearchFormOpen] = useState(false)

  // 開いたままの画面でも未読の数が増えるようにする
  // - プッシュが届いたら（このタブ: onMessage、ほかのタブ: サービスワーカーからの知らせ）すぐ取り直す
  // - 見えている間は数分おきに取り直す（隠れているタブでは取らない）
  // - 隠れていたタブに戻ってきたら取り直す
  useEffect(() => {
    if (!authContext.isLoggedIn || authContext.isLoading) return
    let lastFetchedAt = Date.now()
    const refetch = (minIntervalMs: number) => {
      if (Date.now() - lastFetchedAt < minIntervalMs) return
      lastFetchedAt = Date.now()
      void unreadNotificationData.refetch().catch(() => {})
    }
    const onVisibilityChange = () => {
      if (document.visibilityState !== "visible") return
      refetch(60 * 1000)
    }
    const onPushReceived = () => {
      // 通知の書き込みがプッシュより少し遅れることがあるので、少し待つ
      window.setTimeout(() => refetch(3 * 1000), 1500)
    }
    const onServiceWorkerMessage = (event: MessageEvent) => {
      if (event.data?.type === PUSH_RECEIVED_EVENT) onPushReceived()
    }
    const timer = window.setInterval(() => {
      if (document.visibilityState !== "visible") return
      refetch(UNREAD_POLL_INTERVAL_MS - 5 * 1000)
    }, UNREAD_POLL_INTERVAL_MS)
    document.addEventListener("visibilitychange", onVisibilityChange)
    window.addEventListener(PUSH_RECEIVED_EVENT, onPushReceived)
    navigator.serviceWorker?.addEventListener("message", onServiceWorkerMessage)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener("visibilitychange", onVisibilityChange)
      window.removeEventListener(PUSH_RECEIVED_EVENT, onPushReceived)
      navigator.serviceWorker?.removeEventListener(
        "message",
        onServiceWorkerMessage,
      )
    }
  }, [
    authContext.isLoggedIn,
    authContext.isLoading,
    unreadNotificationData.refetch,
  ])

  const onToggleSearchForm = () => setIsSearchFormOpen((prev) => !prev)
  // クリーンアップ
  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [])

  const {
    value: isOpenLogoutDialog,
    setTrue: onOpenLogoutDialog,
    setFalse: onCloseLogoutDialog,
  } = useBoolean()

  const [isOpen, setIsOpen] = useState(false)
  // ページが変わったら左のメニューを閉じる
  useEffect(() => {
    setIsOpen(false)
  }, [location.pathname, location.search, location.key])
  const close = () => {
    // マニュアルナビゲーション中フラグを設定
    isManualNavigationRef.current = true
    setIsOpen(false)
  }
  const { t } = useLingui()

  const _onSubmitSearch = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Enter") {
      event.preventDefault() // Enterキーでのフォーム送信を防ぐ
      onSearch()
    }
  }

  // ナビゲーション関数を修正
  const handleNavigate = (path: string) => {
    // タイマーをクリア
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current)
    }

    // マニュアルナビゲーション中フラグを設定
    isManualNavigationRef.current = true

    // 検索テキストをクリア（検索関連ページ以外への遷移時）
    const isSearchRelatedPath = isSearchPathname(path)
    if (!isSearchRelatedPath) {
      setSearchText("")
    }

    navigate(getSensitiveLink(path))
  }

  // モバイル端末でのログイン状態デバッグ用ログ
  const isMobile =
    typeof navigator !== "undefined" &&
    /Mobi|Android|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
      navigator.userAgent,
    )

  debugLog.mobile("HomeHeader render:", {
    isMobile,
    viewport:
      typeof window !== "undefined"
        ? { width: window.innerWidth, height: window.innerHeight }
        : "SSR",
    authState: {
      isLoggedIn: authContext.isLoggedIn,
      isNotLoggedIn: authContext.isNotLoggedIn,
      isLoading: authContext.isLoading,
      userId: authContext.userId,
      hasDisplayName: !!authContext.displayName,
      hasAvatarURL: !!authContext.avatarPhotoURL,
    },
    timestamp: new Date().toISOString(),
  })

  const isStudio = props.variant === "studio"

  return (
    <AppHeader
      isSmallLeftPadding={isSpecialPage || isStudio}
      isBrandAligned={hasOwnBrand && !isStudio}
      isSolid={isStudio}
    >
      {isStudio ? (
        <div className="flex min-w-0 shrink-0 items-center gap-1">
          {props.onToggleStudioSidebar && (
            <Button
              variant="ghost"
              size="icon"
              className="hidden size-10 rounded-full md:inline-flex"
              aria-label={t`メニューを開く・閉じる`}
              onClick={props.onToggleStudioSidebar}
              data-testid="studio-header-menu"
            >
              <MenuIcon className="size-5" />
            </Button>
          )}
          <span
            aria-hidden
            className="mx-2 hidden h-7 w-px bg-border md:block"
          />
          {/* ロゴは Aipictors のトップへ（生成の画面からトップに戻る道がなく分かりにくかった） */}
          <Link
            to="/"
            title={t`Aipictors のトップへ`}
            className="flex h-10 items-center gap-2 rounded-lg pr-1"
            data-testid="studio-header-brand"
          >
            {navigation.state === "loading" ? (
              <Loader2Icon className="size-8 animate-spin" />
            ) : (
              <img
                src="/icon.svg"
                className="size-8 rounded-full"
                alt=""
                width={32}
                height={32}
              />
            )}
            <span className="whitespace-nowrap font-bold text-[19px] tracking-tight md:text-xl">
              Aipictors Studio
            </span>
          </Link>
          {props.studioSection && (
            <>
              <span
                aria-hidden
                className="mx-3 hidden h-6 w-px bg-border md:block"
              />
              <span className="hidden whitespace-nowrap text-muted-foreground text-sm md:block">
                {props.studioSection}
              </span>
            </>
          )}
        </div>
      ) : (
        <div
          className={cn(
            // 左（メニュー・ロゴ）は縮めない。縮むと 320px で右の切り替えの下に隠れて押せなかった
            "flex shrink-0 items-center gap-x-0.5",
            hasOwnBrand ? "md:gap-x-1" : "md:gap-x-2",
            // スマホで検索を開いている間は左（メニュー・ロゴ）ごと外す。中身が隠れても枠と間隔が残り、戻るボタンが右へずれていた
            isSearchFormOpen && "max-md:hidden",
            props.alwaysShowTitle ? "" : "lg:hidden",
          )}
        >
          {/* Mobile menu - show on mobile, and on PC only if showPcSheetMenu is true */}
          <div className="hidden w-8 md:hidden" />

          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={t`メニュー`}
                className={cn(
                  "icon-motion",
                  props.showPcSheetMenu
                    ? "size-9 rounded-lg hover:bg-muted md:size-10" // PC版でも表示（Buttonのinline-flexを潰さない）
                    : "size-10 md:hidden", // PC版では非表示
                  // スマホで検索を開いている間は戻るボタンだけにする（並ぶと左右の余白がそろわず、320px では重なっていた）
                  isSearchFormOpen && "max-md:hidden",
                )}
              >
                <MenuIcon className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent
              className={cn(
                "w-[216px] max-w-[216px] overflow-x-hidden p-0",
                isGenerationPage ? "" : "",
              )}
              side="left"
            >
              <ScrollArea
                className="h-full overflow-x-hidden p-4"
                // ロゴ・項目・下のリンクなど、どれを押しても閉じる（同じページの項目を押したときも）
                onClickCapture={closeMenuOnNavigate(close)}
              >
                <Suspense fallback={null}>
                  <HomeMenuRouteList onClickMenuItem={close} />
                </Suspense>
              </ScrollArea>
            </SheetContent>
          </Sheet>

          {/* スマホは左上にロゴのアイコンだけ（ホームへ）。文字は右の切り替え・検索の幅を取るので出さない */}
          {!isSearchFormOpen && (
            <Link
              to={getSensitiveLink("/")}
              onClick={() => setSearchText("")}
              aria-label={t`ホーム`}
              // 420px 未満は出さない（ホームは画面下のタブとメニューから行ける）。言語の切り替えをヘッダーに残すため、ロゴのほうを外す。
              // 右の部品は左へはみ出して重なるので、英語・ログイン中（通知とアイコンが並ぶ）でも入る幅で切る
              className="flex size-10 shrink-0 items-center justify-center rounded-lg max-[419px]:hidden md:hidden"
            >
              <img
                src="/icon.svg"
                className="size-7 rounded-full"
                alt=""
                width={28}
                height={28}
              />
            </Link>
          )}
          {/* 画像生成画面のロゴ。サイドバーのロゴ（home-route-list）と同じ大きさ・同じ位置にする */}
          {hasOwnBrand && (
            <Link
              to={getSensitiveLink("/")}
              onClick={() => setSearchText("")}
              className="hidden h-10 shrink-0 items-center gap-2 rounded-lg px-2 transition-colors hover:bg-muted md:flex"
            >
              {navigation.state === "loading" ? (
                <Loader2Icon className="size-8 animate-spin" />
              ) : (
                <img
                  src="/icon.svg"
                  className="size-8 rounded-full"
                  alt=""
                  width={40}
                  height={40}
                />
              )}
              {/* 長いタイトルなので、幅が狭いと検索欄が右のボタンに重なる */}
              <span className="hidden whitespace-nowrap font-bold text-xl lg:inline">
                {title}
              </span>
              <PlanLogoBadge className="hidden lg:inline" />
            </Link>
          )}
          <div
            className={cn(
              "hidden items-center md:ml-12",
              !hasOwnBrand && "md:flex",
            )}
          >
            {/* サイドバーのロゴがあるページでは、同じ幅の余白だけ取る */}
            {isSpecialPage && (
              <Button
                variant="ghost"
                className={cn(
                  "hidden shrink-0 items-center space-x-2 pl-4 md:flex",
                  props.hasSidebarBrand && "md:invisible",
                )}
                onClick={() => handleNavigate("/")}
              >
                {navigation.state === "loading" ? (
                  <div className="flex size-8 items-center justify-center">
                    <Loader2Icon className="size-8 animate-spin" />
                  </div>
                ) : (
                  <img
                    src="/icon.svg"
                    className="size-8 shrink-0 rounded-full"
                    alt=""
                    width={40}
                    height={40}
                  />
                )}
                <div className="flex items-center">
                  <span className="whitespace-nowrap font-bold text-xl">
                    {title}
                  </span>
                  {/* 見えない控え（hasSidebarBrand）ではプランの印を出さない。プランが届いてから幅が増え、検索欄が右へずれていた */}
                  {!props.hasSidebarBrand && <PlanLogoBadge className="ml-1" />}
                </div>
              </Button>
            )}
          </div>
        </div>
      )}
      <div className="flex min-w-0 flex-1 items-center justify-end gap-1 md:gap-2">
        {isStudio && authContext.isLoggedIn && <StudioCoinPill />}
        {/* 検索バーは YouTube のように空いている幅の真ん中に置く */}
        <div
          className={cn(
            "hidden min-w-0 flex-1 items-center justify-center px-2 lg:px-6",
            !isStudio && "md:flex",
          )}
        >
          <div className="flex w-full min-w-0 max-w-[640px] items-center">
            {/* 検索ページの欄と同じ候補（タグ・最近の検索）を出す。検索ページの中は小さい表示だけにして、検索欄を 1 つにする */}
            <div className="w-full min-w-0" data-header-search="pc">
              <SearchBox
                isCompact
                value={searchText}
                onValueChange={setSearchText}
                onSubmit={(text) => onSearch(text)}
                popularTags={[]}
                isSensitiveMode={isR18Mode}
                placeholder={t`キーワード・タグで作品を検索`}
              />
            </div>
          </div>
        </div>
        {isStudio ? null : isSearchFormOpen ? (
          // 戻る・入力欄・検索を同じ間隔で並べる。アイコンは 40px のボタンの真ん中に置き、間隔はヘッダーの左右の余白と同じ
          // （12px、360px 未満は 8px）にして、画面の端から矢印までと矢印から入力欄までの見た目の余白をそろえる
          <div className="flex w-full min-w-0 items-center gap-3 max-[359px]:gap-2 md:hidden">
            <Button
              className="size-10 shrink-0 rounded-full"
              onClick={onToggleSearchForm}
              variant="ghost"
              size="icon"
              aria-label={t`検索を閉じる`}
            >
              <MoveLeft className="size-[22px]" />
            </Button>
            <div className="min-w-0 flex-1" data-header-search="sp">
              <SearchBox
                isCompact
                autoFocus
                value={searchText}
                onValueChange={setSearchText}
                onSubmit={(text) => onSearch(text)}
                popularTags={[]}
                isSensitiveMode={isR18Mode}
                placeholder={t`キーワード・タグで検索`}
              />
            </div>
            <Button
              className="size-10 shrink-0 rounded-full"
              onClick={() => onSearch()}
              variant="ghost"
              size="icon"
              aria-label={t`検索`}
            >
              <Search className="size-[22px]" />
            </Button>
          </div>
        ) : (
          <>
            {/* 生成と投稿は分けて並べる（「作成」の中にまとめると投稿の入口が見つけにくかった） */}
            <div className="hidden shrink-0 items-center gap-2 md:flex">
              <HomeHeaderContentToggle />
              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  className="icon-motion relative h-9 gap-1.5 rounded-full px-3.5 text-muted-foreground hover:text-foreground"
                  data-testid="header-generation-button"
                  onClick={() => {
                    if (generationDone.count > 0) generationDone.open()
                    handleNavigate(
                      generationDone.count > 0
                        ? generationDone.path
                        : "/generation",
                    )
                  }}
                >
                  <WandSparklesIcon className="size-4" />
                  {t`生成`}
                  {generationDone.count > 0 ? (
                    <span
                      role="status"
                      aria-label={t`生成が完了しました`}
                      data-testid="generation-done-badge"
                      className="absolute top-1 right-1 size-2.5 rounded-full bg-red-500 ring-2 ring-background"
                    />
                  ) : null}
                </Button>
                <Button
                  // 未ログインのときはログインボタンを主役にする
                  variant={authContext.isLoggedIn ? "default" : "secondary"}
                  className="icon-motion h-9 gap-1.5 rounded-full px-4 shadow-sm"
                  onClick={() => handleNavigate("/new/image")}
                >
                  <ImagePlusIcon className="size-4" />
                  {t`投稿`}
                </Button>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1 md:hidden">
              <HomeHeaderContentToggle />
              <Button
                className="icon-motion size-10 rounded-full max-[359px]:size-9"
                onClick={onToggleSearchForm}
                variant="ghost"
                size="icon"
                aria-label={t`検索`}
              >
                <Search className="size-[22px]" />
              </Button>
            </div>
          </>
        )}
        {isSearchFormOpen && (
          <div className="hidden space-x-2 md:flex">
            <Button
              variant="ghost"
              onClick={() => handleNavigate("/generation")}
            >
              {t`生成`}
            </Button>
            <Button
              variant="ghost"
              onClick={() => handleNavigate("/new/image")}
            >
              {t`投稿`}
            </Button>
          </div>
        )}
        {/* 言語の切り替え（日本語が読めない人が最初に探す地球のアイコン。ログインの有無に関係なく出す） */}
        {/* スマホでも常に出す（日本語が読めない人が最初に探す）。360px 未満は少し小さくして入れる */}
        {!isSearchFormOpen && !isStudio && (
          <LocaleSwitcherIconButton className="max-[359px]:size-8" />
        )}
        {isStudio && (
          <Button
            asChild
            variant="ghost"
            size="icon"
            className="hidden size-10 rounded-full md:inline-flex"
          >
            <Link
              to="/help/generation"
              aria-label={t`使い方`}
              data-testid="studio-header-help"
            >
              <CircleHelpIcon className="size-[22px]" />
            </Link>
          </Button>
        )}
        {/* お知らせアイコンとプロフィールアイコン */}
        {!isSearchFormOpen &&
          (authContext.isLoading ? (
            // ログイン判定中。閲覧ページは hydration を操作まで待つので、サーバーの HTML ではこの状態が長く続く。
            // 前回のアイコンやログインボタンを描画前に出して、待っている感じをなくす
            <HomeHeaderAuthPlaceholder />
          ) : authContext.isLoggedIn ? (
            // ログイン時のUI（Suspenseでスムーズなローディング）
            <div className="flex shrink-0 items-center gap-1.5">
              {/* 通知はスマホでも右上のベルからその場で開く（画面下のタブは投稿） */}
              <Suspense
                fallback={
                  <div className="h-10 w-10 animate-pulse rounded-full bg-gray-200 dark:bg-gray-700" />
                }
              >
                <HomeNotificationsMenu
                  unreadCounts={unreadNotificationCounts}
                  onMarkedAsRead={() => {
                    void unreadNotificationData.refetch().catch(() => {})
                  }}
                />
              </Suspense>
              <Suspense fallback={<HomeHeaderAvatarPlaceholder />}>
                <FastUserNavigationMenu onLogout={onOpenLogoutDialog} />
              </Suspense>
            </div>
          ) : (
            // 未ログイン時のUI
            <div className="flex items-center gap-0.5 md:ml-1 md:gap-1">
              {/* スマホでは表示の設定（テーマなど）は左のメニューの下にある */}
              <div className="hidden md:contents">
                <HomeHeaderNotLoggedInMenu />
              </div>
              <span data-header-login="" className="contents">
                <LoginDialogButton className="h-10 px-4 max-[399px]:px-3" />
              </span>
            </div>
          ))}

        <LogoutDialogLegacy
          isOpen={isOpenLogoutDialog}
          onClose={onCloseLogoutDialog}
          onOpen={onOpenLogoutDialog}
        />

        {/* Sensitive keyword warning dialog */}
        <SensitiveKeywordWarning
          isOpen={showSensitiveWarning}
          onConfirm={handleSensitiveConfirm}
          onCancel={handleSensitiveCancel}
          keyword={pendingSearchData?.sanitizedText || ""}
          targetUrl={pendingSearchData?.targetUrl || ""}
        />

        <SearchRateLimitDialog
          isOpen={isRateLimitDialogOpen}
          onOpenChange={(open) => {
            if (!open) {
              closeSearchRateLimitDialog()
            }
          }}
        />
      </div>
    </AppHeader>
  )
}

/**
 * 生成機能の共通ヘッダーのコイン残高（無料コイン＋プレミアムコイン）
 */
function StudioCoinPill() {
  const { t } = useLingui()
  const { balance } = useCoinBalance()
  if (!balance) return null
  const total = balance.freeCoinsBalance + balance.premiumCoinsBalance
  return (
    <span
      className="flex h-9 shrink-0 items-center gap-1.5 rounded-full border bg-background pr-3.5 pl-1.5 font-semibold text-sm tabular-nums shadow-sm max-md:hidden"
      title={t`残りのコイン（無料コイン＋プレミアムコイン）`}
      data-testid="studio-header-coins"
    >
      <span className="flex size-6 items-center justify-center rounded-full bg-gradient-to-br from-amber-300 to-amber-500 text-white">
        <CoinsIcon className="size-3.5" strokeWidth={2.4} />
      </span>
      {total.toLocaleString()}
    </span>
  )
}

/** 画面が見えている間に未読の数を取り直す間隔 */
const UNREAD_POLL_INTERVAL_MS = 3 * 60 * 1000

export const viewerUnreadNotificationCountsQuery = graphql(
  `query ViewerUnreadNotificationCounts {
    viewer {
      id
      unreadNotificationCounts {
        liked
        comment
        reply
        follow
        award
        message
        moderation
        request
        support
      }
    }
  }`,
)

export default HomeHeader
