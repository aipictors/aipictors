import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

export type ReadingKind = "novel" | "column"

export type ReadingSort = "new" | "popular"

type Text = MessageDescriptor

type ReadingConfig = {
  kind: ReadingKind
  path: string
  workType: IntrospectionEnum<"WorkType">
  /** 指定がないときの並び順 */
  defaultSort: ReadingSort
  name: Text
  /** 検索していないときの一覧の見出し */
  allTitle: Text
  h1: Text
  lead: Text
  description: Text
  searchPlaceholder: Text
  hints: readonly Text[]
  /** R18 の一覧（/r 付きのパス）で使う文章 */
  sensitive: { h1: Text; lead: Text; description: Text }
  /** もう一方の読みものへの案内 */
  otherLink: { path: string; label: Text }
}

export const READING_CONFIGS: Record<ReadingKind, ReadingConfig> = {
  novel: {
    kind: "novel",
    path: "/novels",
    workType: "NOVEL",
    defaultSort: "new",
    name: msg({ message: `小説`, context: "Novels" }),
    allTitle: msg`すべての小説`,
    h1: msg`AI小説の一覧`,
    lead: msg`AIと一緒に書かれた小説や、AIイラストの挿絵がついた物語を読めます。`,
    description: msg`Aipictorsに投稿されたAI小説の一覧です。AIと一緒に書かれた物語や、AIイラストの挿絵つきの小説を、新着順・人気順で読めます。`,
    searchPlaceholder: msg`小説の題名でさがす`,
    hints: [
      msg`今日はどんなお話を読みましょうか？`,
      msg`続きものは、作者さんのページから順番に読めますよ！`,
      msg`気に入ったお話には、いいねで感想を伝えてみましょう！`,
    ],
    sensitive: {
      h1: msg`R18 AI小説の一覧`,
      lead: msg`18歳以上の方向けの、成人向けのAI小説を読めます。`,
      description: msg`18歳以上の方向けの、成人向けのAI小説の一覧です。新着順・人気順で読めます。`,
    },
    otherLink: { path: "/notes", label: msg`コラムを読む` },
  },
  column: {
    kind: "column",
    path: "/notes",
    workType: "COLUMN",
    // 投稿が少なく、古くても役に立つ記事が多いので、よく読まれているものを先に出す
    defaultSort: "popular",
    name: msg`コラム`,
    allTitle: msg`すべてのコラム`,
    h1: msg`AIイラストのコラム一覧`,
    lead: msg`AIイラストの作り方のコツや、制作の裏話、使ってみた感想を読めます。`,
    description: msg`Aipictorsに投稿されたコラムの一覧です。AIイラストの作り方のコツ、プロンプトの工夫、制作の裏話などを、人気順・新着順で読めます。`,
    searchPlaceholder: msg`コラムの題名でさがす`,
    hints: [
      msg`プロンプトのコツや制作の裏話が読めますよ！`,
      msg`読んだら、すぐ試してみたくなるかもしれません！`,
      msg`投稿した時期が古い記事は、今の機能と違うこともあります。ご注意くださいね！`,
    ],
    sensitive: {
      h1: msg`R18 コラムの一覧`,
      lead: msg`18歳以上の方向けの、成人向けのコラムを読めます。`,
      description: msg`18歳以上の方向けの、成人向けのコラムの一覧です。人気順・新着順で読めます。`,
    },
    otherLink: { path: "/novels", label: msg`小説を読む` },
  },
}

export const READING_EMPTY_HINTS: readonly Text[] = [
  msg`うーん、見つかりませんでした…。短い言葉でさがしてみませんか？`,
]
