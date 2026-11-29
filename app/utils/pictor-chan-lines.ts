import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/** ぴくたーちゃんのセリフ */
type PictorChanLine = MessageDescriptor

/** 迷子のページ（404）で話すこと。日替わりで、タップすると次のセリフになる */
export const NOT_FOUND_LINES: readonly PictorChanLine[] = [
  msg`あれれ？このページ、さっきまで巡回していたのに見当たりません…！`,
  msg`このページはお散歩に出かけたみたいです。いっしょに別の作品を見ませんか？`,
  msg`わたしも迷子になりました！じゃがいもを食べて落ち着きますね。`,
  msg`URL をすみずみまで探したのですが、見つかりませんでした…ごめんなさい！`,
  msg`ここには何もないようです。でも、すてきな作品なら向こうにたくさんありますよ！`,
  msg`作品の閲覧が趣味のわたしでも、このページは見たことがありません！`,
  msg`公開をやめた作品や、移動したページかもしれません。検索で探してみましょう！`,
]

/** 誕生日（11月21日）だけのセリフ */
export const BIRTHDAY_LINE: PictorChanLine = msg`今日はわたしの誕生日なのに、ページが迷子です！でも、来てくれてうれしいです！`

/** 不具合のページ（500）で話すこと */
export const ERROR_LINES: readonly PictorChanLine[] = [
  msg`ごめんなさい！ちょっと転んでしまいました。少し待ってから、もう一度読み込んでみてください。`,
  msg`うまく表示できませんでした…！すぐに立て直すので、もう一度読み込んでみてください。`,
  msg`じゃがいもを落としてしまいました！拾っているあいだ、少しだけ待ってくださいね。`,
]

/** 日本時間の日付（月・日と、日ごとに 1 ずつ増える番号） */
export const getJstDay = (now: Date) => {
  const jst = new Date(now.getTime() + 9 * 60 * 60 * 1000)
  return {
    month: jst.getUTCMonth() + 1,
    date: jst.getUTCDate(),
    dayNumber: Math.floor(jst.getTime() / (24 * 60 * 60 * 1000)),
  }
}

/** 今日のセリフの番号（同じ日なら誰が見ても同じ） */
export const getDailyLineIndex = (lineCount: number, now: Date) => {
  return getJstDay(now).dayNumber % lineCount
}

/** 11月21日かどうか（ぴくたーちゃんの誕生日） */
export const isPictorChanBirthday = (now: Date) => {
  const { month, date } = getJstDay(now)
  return month === 11 && date === 21
}
