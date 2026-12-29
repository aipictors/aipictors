import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import {
  BanknoteIcon,
  BellIcon,
  BookmarkXIcon,
  BoxesIcon,
  ChevronRight,
  ClipboardListIcon,
  CoinsIcon,
  EyeIcon,
  EyeOffIcon,
  Gift,
  LanguagesIcon,
  MessagesSquareIcon,
  PaletteIcon,
  Radio,
  StickerIcon,
  TagIcon,
  UserIcon,
  UserRoundCogIcon,
  UserXIcon,
} from "lucide-react"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { findSettingsPageHref } from "~/routes/($lang).settings._index/utils/settings-pages"

/** まとまりごとのアイコンの色（スマホだけ。PC は今いる項目だけ色を付ける） */
const GROUP_TONES = [
  "max-md:bg-sky-500/15 max-md:text-sky-600 max-md:dark:text-sky-300",
  "max-md:bg-amber-500/15 max-md:text-amber-600 max-md:dark:text-amber-300",
  "max-md:bg-violet-500/15 max-md:text-violet-600 max-md:dark:text-violet-300",
  "max-md:bg-rose-500/15 max-md:text-rose-600 max-md:dark:text-rose-300",
  "max-md:bg-emerald-500/15 max-md:text-emerald-600 max-md:dark:text-emerald-300",
]

/**
 * 設定のメニュー。スマホは色付きアイコンの押しやすい行（上に自分のプロフィール）、
 * PC は今いる項目が分かる細いメニュー
 */
export function SettingsNavigation() {
  const { data } = useQuery(viewerIsAdvertiserQuery)
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
  const location = useLocation()
  const activeHref = findSettingsPageHref(location.pathname)

  // まとまりは「探す人がまず思い浮かべる言葉」で分ける。項目名は中身が分かる名前にする
  // （「一覧のいいね数」がカラーテーマの中にあって見つからない、という声があった）
  const groups = [
    {
      title: t`表示`,
      items: [
        {
          // 一覧のいいね数・ライト／ダーク・テーマの色（URL は前の「カラーテーマ」のまま）
          href: "/settings/color",
          icon: PaletteIcon,
          label: t`画面の表示・テーマ`,
        },
        {
          href: "/settings/restriction",
          icon: EyeIcon,
          label: t`年齢制限（R15・R18）`,
        },
        {
          // 推しを見たくない人が「応援コイン受け取り」の中から探さなくて済むよう、独立した項目にする
          href: "/settings/oshi-display",
          icon: EyeOffIcon,
          label: t`推しの表示`,
        },
      ],
    },
    {
      title: t`通知`,
      items: [
        {
          href: "/settings/notification",
          icon: BellIcon,
          label: t`通知・匿名いいね`,
        },
      ],
    },
    {
      title: t`フォロー・ミュート`,
      items: [
        {
          href: "/settings/followed/tags",
          icon: TagIcon,
          label: t({ message: `お気に入りタグ`, context: "Followed Tags" }),
        },
        {
          href: "/settings/muted/tags",
          icon: BookmarkXIcon,
          label: t`タグのミュート`,
        },
        {
          href: "/settings/muted/users",
          icon: UserXIcon,
          label: t`ユーザーのミュート`,
        },
        {
          href: "/settings/blocked/users",
          icon: UserXIcon,
          label: t`ユーザーのブロック`,
        },
      ],
    },
    {
      title: t`アカウント`,
      items: [
        {
          href: "/settings/profile",
          icon: UserIcon,
          label: t`プロフィール`,
        },
        {
          href: "/settings/account",
          icon: UserRoundCogIcon,
          label: t`ログイン・パスワード・退会`,
        },
        {
          href: "/settings/discord",
          icon: MessagesSquareIcon,
          label: t`Discord 連携`,
        },
      ],
    },
    {
      title: t`コイン・収益`,
      items: [
        {
          href: "/settings/points",
          icon: CoinsIcon,
          label: t`コイン`,
        },
        {
          href: "/settings/support-received",
          icon: Gift,
          label: t`応援コインの受け取り`,
        },
        {
          href: "/settings/creator-rewards",
          icon: BanknoteIcon,
          label: t`収益の受け取り（クリエイター報酬）`,
        },
        {
          // プランの作成はリクエストの「自分のプラン」に移した（設定から探す人のために入口だけ残す）
          href: "/requests/my-plans",
          icon: ClipboardListIcon,
          label: t`リクエストとプラン`,
        },
        ...(data?.viewer?.isAdvertiser
          ? [
              {
                href: "/settings/advertisements",
                icon: Radio,
                label: t`広告設定`,
              },
            ]
          : []),
      ],
    },
    {
      title: t`つくったもの`,
      items: [
        {
          href: "/settings/sticker",
          icon: StickerIcon,
          label: t({ message: `スタンプ`, context: "Stickers" }),
        },
        {
          href: "/settings/translation-names",
          icon: LanguagesIcon,
          label: t`翻訳で使う名前`,
        },
        {
          href: "/models/library?section=mine",
          icon: BoxesIcon,
          label: t`自分のモデル`,
        },
      ],
    },
  ]

  return (
    <nav aria-label={t`設定`} className="w-full space-y-5 md:space-y-4">
      {authContext.isLoggedIn && (
        <Link
          to="/settings/profile"
          className="flex items-center gap-3 rounded-2xl border bg-card p-3 shadow-sm transition-colors hover:bg-muted/60 md:hidden"
        >
          <img
            src={authContext.avatarPhotoURL}
            alt=""
            className="size-12 shrink-0 rounded-full bg-muted object-cover"
          />
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold">
              {authContext.displayName}
            </span>
            <span className="block truncate text-muted-foreground text-xs">
              {t`プロフィール・アイコン枠・ヘッダー枠`}
            </span>
          </span>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
        </Link>
      )}
      {groups.map((group, groupIndex) => {
        const tone = GROUP_TONES[groupIndex % GROUP_TONES.length]
        return (
          <div key={group.title}>
            <p className="mb-1.5 px-1 font-semibold text-[11px] text-muted-foreground tracking-wide md:px-3">
              {group.title}
            </p>
            <ul className="divide-y overflow-hidden rounded-2xl border bg-card shadow-sm md:space-y-0.5 md:divide-y-0 md:overflow-visible md:rounded-none md:border-0 md:bg-transparent md:shadow-none">
              {group.items.map((item) => {
                const isActive = activeHref === item.href
                return (
                  <li key={item.href}>
                    <Link
                      to={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={cn(
                        "group relative flex min-h-12 items-center gap-3 px-3 text-sm transition-colors hover:bg-muted/60 md:min-h-9 md:rounded-lg md:px-3",
                        isActive &&
                          "md:bg-primary/10 md:font-semibold md:text-primary md:hover:bg-primary/15",
                      )}
                    >
                      {isActive && (
                        <span
                          aria-hidden
                          className="-translate-y-1/2 absolute top-1/2 left-0 hidden h-5 w-1 rounded-full bg-primary md:block"
                        />
                      )}
                      <span
                        className={cn(
                          "flex size-8 shrink-0 items-center justify-center rounded-lg md:size-auto",
                          tone,
                          isActive
                            ? "md:text-primary"
                            : "md:text-muted-foreground md:group-hover:text-foreground",
                        )}
                      >
                        <item.icon className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1 truncate">
                        {item.label}
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground md:hidden" />
                    </Link>
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
    </nav>
  )
}

const viewerIsAdvertiserQuery = graphql(
  `query ViewerIsAdvertiser {
    viewer {
      id
      isAdvertiser
    }
  }`,
)
