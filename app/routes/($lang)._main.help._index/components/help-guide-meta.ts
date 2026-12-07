import { msg } from "@lingui/core/macro"
import type { HelpText } from "~/routes/($lang)._main.help._index/components/help-sections"

/**
 * ヘルプの中身を最後に変えた日。サイトマップの lastmod に使う
 * （ビルド日時にすると毎デプロイで変わり、検索や AI Search が全ページを読み直すので、文を変えたときだけ手で上げる）
 */
export const HELP_UPDATED_AT = "2026-12-07"

/** Discord（ヘルプ・お問い合わせで案内している招待） */
export const HELP_DISCORD_URL = "https://discord.gg/7jA2MmtvtR"

/** 障害のときに見るページ（aipictors.com を 10 分ごとに確かめている稼働状況のページ） */
export const HELP_STATUS_URL = "https://aipictors-status.pages.dev"

/**
 * シリーズに入れられる作品の数（aipictors-system の lib/album-works-limit と同じ値。表示用）
 */
export const ALBUM_WORKS_LIMIT = {
  FREE: 200,
  LITE: 500,
  STANDARD: 1000,
  PREMIUM: 1000,
} as const

/** 最近変わったこと（新しい順。日付はコミットで確かめたもの） */
export const HELP_RECENT_CHANGES: Array<{
  date: string
  text: HelpText
  to?: string
}> = [
  {
    date: "2026-12-07",
    text: msg`年齢区分ガイドを追加。全年齢・R-15・R-18・R-18G の中身の目安と、迷ったときの決め方、投稿するときに気をつけること`,
    to: "/help/ratings",
  },
  {
    date: "2026-11-28",
    text: msg`トップの「クリエイターの宣伝」を「おすすめ作品」の一覧に。宣伝した作品は一覧の先頭に PR の印付きで表示し、残りは宣伝ではないおすすめ作品（PR の印なし）で埋めて空きマスを出さない`,
    to: "/promotion",
  },
  {
    date: "2026-11-27",
    text: msg`作品への推しを終了し、推しはユーザーへの推しだけに（フリー・プレミアムとも。作品ページでは作者の欄の「作者を推す」から）。これまでの作品経由の推しも作者への推しとして数え、過去の推し付きコメントは本文だけで表示`,
    to: "/fan-works-policy",
  },
  {
    date: "2026-11-26",
    text: msg`作品ページからのプレミアムコインの推しはオリジナル作品だけに（プロフィールからの推しはプレミアムコインも可）`,
    to: "/fan-works-policy",
  },
  {
    date: "2026-11-26",
    text: msg`閲覧数: 投稿した本人が自分の作品を開いても増えないように`,
  },
  {
    date: "2026-11-25",
    text: msg`「推しの表示」の設定で、推しや推しランキングを画面に出さないようにできる`,
    to: "/settings/oshi-display",
  },
  {
    date: "2026-11-25",
    text: msg`有料リクエストの納品・メッセージで GIF アニメと動画を送れるように`,
    to: "/requests",
  },
  {
    date: "2026-11-21",
    text: msg`フリーコインで推された分は、推した枚数の 2/3 が受け取った人のフリーコインに（受け取りから 30 日有効）`,
  },
  {
    date: "2026-11-21",
    text: msg`R18 の小説・コラムの一覧（/r/novels・/r/notes）を追加`,
  },
  {
    date: "2026-11-19",
    text: msg`推し: プレミアムコインも 1 枚から推せるように（よく使う枚数は 1・2・100・500・1,000）`,
  },
  {
    date: "2026-11-17",
    text: msg`生成画像の保存期間（2027 年 1 月 1 日から、プランごと）。期限を過ぎた画像は 30 日グレーで残る`,
    to: "/help/generation",
  },
  {
    date: "2026-11-16",
    text: msg`クリエイター報酬（銀行振込）と有料リクエストを開始。Amazon ギフト券への交換は終了`,
    to: "/help/creator-rewards",
  },
  {
    date: "2026-11-03",
    text: msg`無料生成の本人確認が Google でもできるように（LINE がなくてもよい）。Gemini に週の枠`,
    to: "/help/generation",
  },
]
