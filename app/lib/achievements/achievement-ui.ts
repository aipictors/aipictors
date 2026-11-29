import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 実績の表示に使うもの（ランクの名前と色・種類の名前・バッジ画像）
 */

type AchievementTierInfo = {
  ja: string
  en: string
  /** 文字色（Tailwind） */
  textClassName: string
  /** チップの背景（Tailwind） */
  chipClassName: string
  /** 光の色（演出に使う） */
  glow: string
}

export const ACHIEVEMENT_TIERS: Record<number, AchievementTierInfo> = {
  1: {
    ja: "ブロンズ",
    en: "Bronze",
    textClassName: "text-amber-700 dark:text-amber-500",
    chipClassName:
      "bg-gradient-to-r from-amber-700 to-orange-400 text-white shadow-amber-900/30",
    glow: "#e2a26b",
  },
  2: {
    ja: "シルバー",
    en: "Silver",
    textClassName: "text-slate-500 dark:text-slate-300",
    chipClassName:
      "bg-gradient-to-r from-slate-500 to-slate-300 text-white shadow-slate-900/30",
    glow: "#dbe3ea",
  },
  3: {
    ja: "ゴールド",
    en: "Gold",
    textClassName: "text-yellow-600 dark:text-yellow-400",
    chipClassName:
      "bg-gradient-to-r from-yellow-600 to-amber-300 text-yellow-950 shadow-yellow-900/30",
    glow: "#ffd34d",
  },
  4: {
    ja: "プラチナ",
    en: "Platinum",
    textClassName: "text-sky-700 dark:text-sky-200",
    chipClassName:
      "bg-gradient-to-r from-slate-400 via-sky-100 to-slate-400 text-slate-800 shadow-sky-900/30",
    glow: "#c9ecff",
  },
  5: {
    ja: "ダイヤモンド",
    en: "Diamond",
    textClassName: "text-cyan-600 dark:text-cyan-300",
    chipClassName:
      "bg-gradient-to-r from-blue-600 via-cyan-300 to-blue-600 text-white shadow-cyan-900/30",
    glow: "#7fe7ff",
  },
  6: {
    ja: "レジェンド",
    en: "Legend",
    textClassName:
      "bg-gradient-to-r from-pink-500 via-yellow-400 to-sky-400 bg-clip-text text-transparent",
    chipClassName:
      "bg-gradient-to-r from-pink-500 via-yellow-400 via-50% to-violet-500 text-white shadow-pink-900/30",
    glow: "#ffd166",
  },
  7: {
    ja: "神話",
    en: "Mythic",
    textClassName:
      "bg-gradient-to-r from-violet-500 via-fuchsia-400 to-cyan-400 bg-clip-text text-transparent",
    chipClassName:
      "bg-gradient-to-r from-indigo-950 via-violet-600 to-cyan-500 text-white shadow-violet-900/40",
    glow: "#a78bfa",
  },
}

export function getAchievementTier(tier: number): AchievementTierInfo {
  return (
    ACHIEVEMENT_TIERS[tier] ?? (ACHIEVEMENT_TIERS[1] as AchievementTierInfo)
  )
}

/** 種類の名前（実績ページの見出し） */
export const ACHIEVEMENT_SERIES_LABELS: Record<string, MessageDescriptor> = {
  works: msg({ message: `作品を投稿する`, context: "Post works" }),
  "likes-received": msg`いいねをもらう`,
  "views-received": msg`作品を見てもらう`,
  followers: msg`フォロワーを増やす`,
  awards: msg`ランキングに入賞する`,
  themes: msg`お題に参加する`,
  generations: msg`画像を生成する`,
  "likes-given": msg`いいねで応援する`,
  "views-given": msg`作品を見て回る`,
  "comments-given": msg`感想を書く`,
  following: msg`クリエイターをフォローする`,
  "login-days": msg`ログインする`,
  "login-streak": msg`毎日続けて来る`,
  "account-age": msg`Aipictors と過ごす`,
  "first-places": msg`ランキングで1位になる`,
  novels: msg`小説を投稿する`,
  series: msg`シリーズを作る`,
  "stickers-created": msg`スタンプを作る`,
  "bookmarks-received": msg`ブックマークされる`,
  "post-days": msg`投稿した日を増やす`,
  "post-streak": msg`毎日投稿を続ける`,
  "achievements-unlocked": msg`実績を集める`,
  "achievement-level": msg`実績レベルを上げる`,
  "supports-sent": msg`推しを送る`,
  "supports-received": msg`推しをもらう`,
  "bookmarks-given": msg`ブックマークする`,
  "stickers-used": msg`スタンプを使う`,
  "support-pt-sent": msg`推しコインで貢献する`,
  "support-pt-received": msg`推しコインを受け取る`,
}

export const ACHIEVEMENT_CATEGORIES = [
  { value: "ALL", label: msg`すべて` },
  { value: "CREATE", label: msg`創作` },
  { value: "COMMUNITY", label: msg`閲覧・交流` },
  { value: "LOGIN", label: msg({ message: `ログイン`, context: "Login" }) },
  { value: "MASTERY", label: msg`やり込み` },
  { value: "SPECIAL", label: msg`特別` },
] as const

/**
 * バッジ画像の版。ブラウザに 1 日キャッシュされるので、同じ名前の画像を描き直したら上げる
 */
const BADGE_IMAGE_VERSION = 2

/** バッジ画像（隠し実績で未達成なら「?」） */
export function toAchievementBadgeUrl(props: {
  key: string
  isHidden: boolean
  isUnlocked: boolean
}) {
  // hidden- で始まるキーは、自分がまだ達成していない他の人の隠し実績
  if (
    (props.isHidden && !props.isUnlocked) ||
    props.key.startsWith("hidden-")
  ) {
    return `/achievements/badges/hidden.svg?v=${BADGE_IMAGE_VERSION}`
  }
  return `/achievements/badges/${props.key}.svg?v=${BADGE_IMAGE_VERSION}`
}

const CHECK_EVENT = "aipictors:achievement-check"

/**
 * 実績をすぐ確かめてもらう（投稿・いいね・フォローなどのあと）
 */
export function requestAchievementCheck() {
  if (typeof window === "undefined") return
  window.dispatchEvent(new Event(CHECK_EVENT))
}

export function onAchievementCheckRequested(listener: () => void) {
  window.addEventListener(CHECK_EVENT, listener)
  return () => window.removeEventListener(CHECK_EVENT, listener)
}

/** 達成率の表示（0.123 → 12.3%） */
export function formatRarity(rarity: number | null | undefined) {
  if (rarity === null || rarity === undefined) return null
  const percent = rarity * 100
  if (percent < 0.1) return "<0.1%"
  if (percent < 10) return `${percent.toFixed(1)}%`
  return `${Math.round(percent)}%`
}
