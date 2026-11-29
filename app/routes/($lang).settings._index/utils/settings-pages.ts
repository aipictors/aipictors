import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 設定のページの一覧（今いる項目の判定と、PC の見出しに使う）
 */
const SETTINGS_PAGES: {
  href: string
  label: MessageDescriptor
  /** 見出しの下に出す一言 */
  description: MessageDescriptor
}[] = [
  {
    href: "/settings/profile",
    label: msg`プロフィール`,
    description: msg`アイコン・ヘッダー・枠と、ユーザーページに出す紹介を編集します`,
  },
  {
    href: "/settings/account",
    label: msg`アカウント設定`,
    description: msg`ユーザー ID・パスワード・SNS の紐付け・退会`,
  },
  {
    href: "/settings/discord",
    label: msg`Discord 連携`,
    description: msg`Discord の名前の横に、レベルやバッジを出します`,
  },
  {
    href: "/settings/points",
    label: msg`コイン`,
    description: msg`コインの残高・履歴・有効期限と使い方`,
  },
  {
    href: "/settings/support-received",
    label: msg`応援コイン受け取り`,
    description: msg`推してもらったコインと応援してくれた人・推しの受け取り`,
  },
  {
    href: "/settings/creator-rewards",
    label: msg`収益の受け取り（クリエイター報酬）`,
    description: msg`報酬の残高と振込先の登録・振込の申請`,
  },
  {
    href: "/settings/advertisements",
    label: msg`広告設定`,
    description: msg`出している広告の内容と表示の状況`,
  },
  {
    href: "/settings/notification",
    label: msg`通知・いいね`,
    description: msg`受け取る通知と、いいねしたときの名前の出し方`,
  },
  {
    href: "/settings/push-notification",
    label: msg({ message: `Push通知`, context: "Push Notifications" }),
    description: msg`このブラウザ・端末に届く通知`,
  },
  {
    href: "/settings/restriction",
    label: msg`表示コンテンツ`,
    description: msg`見る作品の年齢制限と表示のしかた`,
  },
  {
    href: "/settings/oshi-display",
    label: msg`推しの表示`,
    description: msg`推し・推しランキングをあなたの画面に表示しないようにできます`,
  },
  {
    href: "/settings/color",
    label: msg`カラーテーマ`,
    description: msg`ライト・ダークとテーマの色`,
  },
  {
    href: "/settings/followed/tags",
    label: msg({ message: `お気に入りタグ`, context: "Followed Tags" }),
    description: msg`フォローしたタグの作品をホームに出します`,
  },
  {
    href: "/settings/muted/users",
    label: msg`ユーザミュート`,
    description: msg`作品やコメントを見えなくしたユーザー`,
  },
  {
    href: "/settings/blocked/users",
    label: msg`ユーザブロック`,
    description: msg`あなたに関われないようにしたユーザー`,
  },
  {
    href: "/settings/muted/tags",
    label: msg`タグミュート`,
    description: msg`このタグが付いた作品を見えなくします`,
  },
  {
    href: "/settings/sticker",
    label: msg({ message: `スタンプ`, context: "Stickers" }),
    description: msg`コメントで使うスタンプと、自分で作ったスタンプ`,
  },
]

const toSettingsPath = (pathname: string) => {
  const index = pathname.indexOf("/settings")
  return index < 0 ? pathname : pathname.slice(index).replace(/\/+$/, "")
}

/** 設定のトップ（/settings。スマホではメニューを出す） */
export const isSettingsIndexPath = (pathname: string) =>
  toSettingsPath(pathname) === "/settings"

/** 今のページの項目を探す。/settings（PC では通知を出す）は通知、/settings/account/login はアカウント設定 */
export const findSettingsPage = (pathname: string) => {
  const path = toSettingsPath(pathname)
  if (path === "/settings") {
    return SETTINGS_PAGES.find((page) => page.href === "/settings/notification")
  }
  return SETTINGS_PAGES.find(
    (page) => path === page.href || path.startsWith(`${page.href}/`),
  )
}

export const findSettingsPageHref = (pathname: string) => {
  const page = findSettingsPage(pathname)
  // Push 通知は通知の中の項目
  return page?.href === "/settings/push-notification"
    ? "/settings/notification"
    : (page?.href ?? null)
}
