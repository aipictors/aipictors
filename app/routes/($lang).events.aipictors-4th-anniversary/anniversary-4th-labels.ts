import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

/**
 * 4 周年の数字のラベル（anniversary-4th-stats.ts は日本語と英語の 2 つで持つので、ほかの言語はここの訳から引く）。
 * en の訳は stats の enLabel と同じ
 */
const LABELS: Record<string, MessageDescriptor> = {
  投稿された作品: msg({
    message: "投稿された作品",
    context: "4th anniversary stats",
  }),
  登録したユーザー: msg({
    message: "登録したユーザー",
    context: "4th anniversary stats",
  }),
  いいね: msg({ message: "いいね", context: "4th anniversary stats" }),
  作品の閲覧: msg({ message: "作品の閲覧", context: "4th anniversary stats" }),
  "生成された画像（目安）": msg({
    message: "生成された画像（目安）",
    context: "4th anniversary stats",
  }),
  "コメント（スタンプを含む）": msg({
    message: "コメント（スタンプを含む）",
    context: "4th anniversary stats",
  }),
  作られたスタンプ: msg({
    message: "作られたスタンプ",
    context: "4th anniversary stats",
  }),
  フォロー: msg({ message: "フォロー", context: "4th anniversary stats" }),
  ブックマーク: msg({
    message: "ブックマーク",
    context: "4th anniversary stats",
  }),
  動画作品: msg({ message: "動画作品", context: "4th anniversary stats" }),
  達成された実績: msg({
    message: "達成された実績",
    context: "4th anniversary stats",
  }),
  毎日のお題: msg({ message: "毎日のお題", context: "4th anniversary stats" }),
  直近1年: msg({ message: "直近1年", context: "4th anniversary stats" }),
  "2026年": msg({ message: "2026年", context: "4th anniversary stats" }),
  "2025年（7〜12月）": msg({
    message: "2025年（7〜12月）",
    context: "4th anniversary stats",
  }),
  "記録のある全期間（2025年7月〜）": msg({
    message: "記録のある全期間（2025年7月〜）",
    context: "4th anniversary stats",
  }),
  "4年間": msg({ message: "4年間", context: "4th anniversary stats" }),
  "2025年": msg({ message: "2025年", context: "4th anniversary stats" }),
  "2024年": msg({ message: "2024年", context: "4th anniversary stats" }),
  "2023年": msg({ message: "2023年", context: "4th anniversary stats" }),
  画像: msg({ message: "画像", context: "4th anniversary stats" }),
  動画: msg({ message: "動画", context: "4th anniversary stats" }),
  小説: msg({ message: "小説", context: "4th anniversary stats" }),
  コラム: msg({ message: "コラム", context: "4th anniversary stats" }),
  日本: msg({ message: "日本", context: "4th anniversary stats" }),
  海外: msg({ message: "海外", context: "4th anniversary stats" }),
  この1年で投稿された作品: msg({
    message: "この1年で投稿された作品",
    context: "4th anniversary stats",
  }),
  いちばん長い連続ログイン: msg({
    message: "いちばん長い連続ログイン",
    context: "4th anniversary stats",
  }),
  いちばん見られた作品: msg({
    message: "いちばん見られた作品",
    context: "4th anniversary stats",
  }),
  スタンプが使われた回数: msg({
    message: "スタンプが使われた回数",
    context: "4th anniversary stats",
  }),
  "生成機で使われたモデル（2025年7月〜）": msg({
    message: "生成機で使われたモデル（2025年7月〜）",
    context: "4th anniversary stats",
  }),
}

/** 「145,453 作品」などの値の単位（英語の enValue の単位で分ける。「回」は閲覧と回数で英語が違う） */
const VALUE_UNITS: Record<string, MessageDescriptor> = {
  works: msg({ message: "{count} 作品", context: "4th anniversary stats" }),
  days: msg({ message: "{count} 日", context: "4th anniversary stats" }),
  views: msg({ message: "{count} 回", context: "4th anniversary views" }),
  times: msg({ message: "{count} 回", context: "4th anniversary times" }),
  models: msg({ message: "{count} 種類", context: "4th anniversary stats" }),
}

/** ラベルを画面の言語で（日本語は元の文、訳がなければ英語） */
export const toAnniversaryLabel = (i18n: I18n, ja: string, en: string) => {
  if (i18n.locale === DEFAULT_LOCALE) return ja
  const descriptor = LABELS[ja]
  return descriptor ? i18n._(descriptor) : en
}

/** 値（「145,453 作品」）を画面の言語で */
export const toAnniversaryValue = (
  i18n: I18n,
  ja: string,
  en: string | undefined,
) => {
  // 英語がなければ元の文（以前の t.value と同じ）
  if (i18n.locale === DEFAULT_LOCALE || !en) return ja
  const match = en.match(/^([\d,]+) (\w+)$/)
  const descriptor = match?.[2] ? VALUE_UNITS[match[2]] : undefined
  if (!match?.[1] || !descriptor) return en
  return i18n._({ ...descriptor, values: { count: match[1] } })
}
