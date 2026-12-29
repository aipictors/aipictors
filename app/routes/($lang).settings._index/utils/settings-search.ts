import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
/**
 * 設定の検索（設定の上の検索欄）
 *
 * ページだけでなく、ページの中の項目（パスワード・退会・R18 など）でも探せるようにする。
 * ひらがなとカタカナは同じものとして比べ、全角・半角や大文字・小文字、長音（ユーザ／ユーザー）の違いも無視する。
 * 漢字の項目は keywords に読み（ひらがな）を入れておく（「つうち」で「通知」が見つかる）
 */

export type SettingsSearchEntry = {
  href: string
  label: MessageDescriptor
  /** 項目のとき、入っているページの名前 */
  page?: MessageDescriptor
  /** 読み・言い換え（日本語・英語どちらでもよい） */
  keywords?: string[]
}

type Page = Omit<SettingsSearchEntry, "page"> & {
  items?: Omit<SettingsSearchEntry, "href" | "page">[]
  /** 項目が別の URL にあるとき（アカウントの下の階層など） */
  itemHrefs?: Record<string, string>
}

const PAGES: Page[] = [
  {
    href: "/settings/profile",
    label: msg`プロフィール`,
    keywords: ["ぷろふぃーる", "自己紹介", "じこしょうかい", "bio"],
    items: [
      {
        label: msg`ニックネーム`,
        keywords: ["名前", "なまえ", "表示名", "ひょうじめい", "name"],
      },
      {
        label: msg`プロフィール画像`,
        keywords: ["アイコン", "画像", "がぞう", "icon", "avatar"],
      },
      {
        label: msg`ヘッダー画像`,
        keywords: ["背景", "はいけい", "カバー", "cover", "banner"],
      },
      {
        label: msg({ message: `自己紹介`, context: "Introduction" }),
        keywords: ["じこしょうかい", "プロフィール文", "bio", "about"],
      },
      {
        label: msg`英語プロフィール`,
        keywords: ["えいご", "英語", "english"],
      },
      {
        label: msg`リンク・連絡先`,
        keywords: [
          "れんらくさき",
          "Webサイト",
          "ウェブサイト",
          "X",
          "ツイッター",
          "Twitter",
          "SNS",
          "website",
          "url",
        ],
      },
      {
        label: msg`ピックアップ作品`,
        keywords: ["さくひん", "作品", "おすすめ", "pickup", "works"],
      },
      {
        label: msg`アイコン枠`,
        keywords: ["わく", "枠", "フレーム", "ガチャ", "frame", "gacha"],
      },
      {
        label: msg`ヘッダー枠`,
        keywords: [
          "へっだーわく",
          "わく",
          "枠",
          "フレーム",
          "ガチャ",
          "header frame",
          "gacha",
        ],
      },
      {
        label: msg`R18 のプロフィール`,
        keywords: ["センシティブ", "FANZA", "ファンザ", "sensitive", "adult"],
      },
    ],
  },
  {
    href: "/settings/account",
    label: msg`ログイン・パスワード・退会`,
    keywords: ["アカウント設定", "あかうんと", "ろぐいん", "account", "login"],
    itemHrefs: {
      ユーザID: "/settings/account/login",
      パスワード: "/settings/account/password",
      退会: "/settings/account/withdrawal",
    },
    items: [
      {
        label: msg`ユーザID`,
        keywords: ["ゆーざーid", "ユーザーID", "ログインID", "id", "login"],
      },
      {
        label: msg`パスワード`,
        keywords: ["ぱすわーど", "password", "pass"],
      },
      {
        label: msg`メールアドレス`,
        keywords: ["めーる", "mail", "email", "確認メール"],
      },
      {
        label: msg`SNSアカウント紐付け`,
        keywords: [
          "ひもづけ",
          "紐づけ",
          "連携",
          "れんけい",
          "Google",
          "グーグル",
          "X",
          "Twitter",
          "ツイッター",
          "ログイン",
          "link",
          "connect",
        ],
      },
      {
        label: msg`退会`,
        keywords: [
          "たいかい",
          "アカウント削除",
          "削除",
          "さくじょ",
          "やめる",
          "delete",
          "withdraw",
          "remove account",
        ],
      },
    ],
  },
  {
    href: "/settings/discord",
    label: msg`Discord 連携`,
    keywords: ["でぃすこーど", "ディスコード", "れんけい", "ロール", "role"],
  },
  {
    href: "/settings/points",
    label: msg`コイン`,
    keywords: ["こいん", "ポイント", "point", "coin"],
    items: [
      {
        label: msg`フリーコイン`,
        keywords: ["毎日のコイン", "まいにち", "daily"],
      },
      {
        label: msg`プレミアムコイン`,
        keywords: ["購入", "こうにゅう", "課金", "かきん", "buy"],
      },
      {
        label: msg`コインの履歴`,
        keywords: ["りれき", "履歴", "使った", "もらった", "history"],
      },
      {
        label: msg`推しポイント・貢献度`,
        keywords: [
          "おし",
          "推し",
          "こうけんど",
          "ランキング",
          "ranking",
          "support",
        ],
      },
    ],
  },
  {
    href: "/settings/support-received",
    label: msg`応援コインの受け取り`,
    keywords: [
      "応援コイン受け取り",
      "おうえん",
      "うけとり",
      "受取",
      "推し",
      "おし",
      "投げ銭",
      "なげせん",
      "support",
      "tip",
    ],
    itemHrefs: {
      "推しの受け取り（受け取り拒否）":
        "/settings/support-received#receive-setting",
    },
    items: [
      {
        label: msg({
          message: `推しの受け取り（受け取り拒否）`,
          context: "Receiving support (decline coins)",
        }),
        keywords: [
          "拒否",
          "きょひ",
          "受け取り拒否",
          "受け取らない",
          "うけとらない",
          "受け付けない",
          "うけつけない",
          "コインを受け取らない",
          "推しを止める",
          "パロディ",
          "ぱろでぃ",
          "reject",
          "decline",
          "refuse",
          "opt out",
        ],
      },
    ],
  },
  {
    href: "/settings/creator-rewards",
    label: msg`収益の受け取り（クリエイター報酬）`,
    keywords: [
      "しゅうえき",
      "ほうしゅう",
      "報酬",
      "振込",
      "ふりこみ",
      "銀行",
      "ぎんこう",
      "口座",
      "こうざ",
      "源泉徴収",
      "税金",
      "ぜいきん",
      "くりえいたー",
      "収益化",
      "お金",
      "おかね",
      "payout",
      "bank",
      "revenue",
      "money",
    ],
  },
  {
    href: "/requests/my-plans",
    label: msg`リクエストとプラン`,
    keywords: [
      "りくえすと",
      "ぷらん",
      "依頼",
      "いらい",
      "有料リクエスト",
      "commission",
    ],
  },
  {
    href: "/settings/notification",
    label: msg`通知・匿名いいね`,
    keywords: ["つうち", "おしらせ", "お知らせ", "とくめい", "notification"],
    items: [
      {
        label: msg({
          message: `コメントの通知を受け取る`,
          context: "Receive comment notifications",
        }),
        keywords: ["こめんと", "つうち", "comment"],
      },
      {
        label: msg`いいねの通知を受け取る`,
        keywords: ["いいね", "つうち", "like"],
      },
      {
        label: msg({
          message: `匿名いいねの通知を受け取る`,
          context: "Receive anonymous like notifications",
        }),
        keywords: ["とくめい", "つうち", "anonymous"],
      },
      {
        label: msg`いいねを匿名にする`,
        keywords: [
          "とくめい",
          "いいねの表示",
          "非公開",
          "ひこうかい",
          "隠す",
          "かくす",
          "R-15",
          "センシティブ",
          "anonymous",
          "hide likes",
        ],
      },
    ],
  },
  {
    href: "/settings/push-notification",
    label: msg({ message: `Push通知`, context: "Push Notifications" }),
    keywords: [
      "ぷっしゅ",
      "プッシュ通知",
      "つうち",
      "スマホ",
      "アプリ",
      "通知が届かない",
      "とどかない",
      "push",
    ],
  },
  {
    href: "/settings/restriction",
    label: msg`年齢制限（R15・R18）`,
    keywords: [
      "ねんれいせいげん",
      "表示コンテンツ",
      "ひょうじこんてんつ",
      "ねんれい",
      "R15",
      "R18",
      "センシティブ",
      "age",
      "content",
    ],
    items: [
      {
        label: msg({
          message: `R18作品を見られるようにする（18歳以上）`,
          context: "Allow R18 works (18+)",
        }),
        keywords: [
          "R18",
          "成人向け",
          "せいじん",
          "センシティブ",
          "えっち",
          "エロ",
          "年齢確認",
          "ねんれい",
          "adult",
          "nsfw",
          "sensitive",
        ],
      },
      {
        label: msg`R15作品を表示する`,
        keywords: ["R15", "R-15"],
      },
      {
        label: msg`R18G作品を表示する`,
        keywords: ["R18G", "グロ", "ぐろ", "gore"],
      },
      {
        label: msg({
          message: `ヘッダーに「全年齢／R18」の切り替えを表示する`,
          context: "Show the All ages / R18 switch in the header",
        }),
        keywords: [
          "ぜんねんれい",
          "切り替え",
          "きりかえ",
          "ヘッダー",
          "header",
        ],
      },
    ],
  },
  {
    href: "/settings/oshi-display",
    label: msg`推しの表示`,
    keywords: [
      "推し表示設定",
      "推しの表示設定",
      "おしのひょうじ",
      "おしひょうじ",
      "推し",
      "おし",
      "oshi",
      "support display",
    ],
    items: [
      {
        label: msg`推し・推しランキングを表示しない`,
        keywords: [
          "推しを表示しない",
          "推しを非表示",
          "推しを隠す",
          "推しランキング",
          "おしらんきんぐ",
          "推しコメント",
          "おしこめんと",
          "推しの帯",
          "推すボタン",
          "推しの通知",
          "推しの数",
          "表示しない",
          "ひょうじしない",
          "非表示",
          "ひひょうじ",
          "隠す",
          "かくす",
          "見たくない",
          "みたくない",
          "hide",
          "hide oshi",
          "hide support",
          "support ranking",
          "oshi ranking",
        ],
      },
    ],
  },
  {
    href: "/settings/color",
    label: msg`画面の表示・テーマ`,
    keywords: [
      "がめんのひょうじ",
      "ひょうじ",
      "表示",
      "カラーテーマ",
      "からー",
      "色",
      "いろ",
      "テーマ",
      "display",
      "theme",
      "color",
      "colour",
    ],
    items: [
      {
        label: msg`作品一覧にいいね数を表示する`,
        keywords: [
          "いいね数",
          "いいねすう",
          "いいねの数",
          "いいね",
          "数",
          "かず",
          "一覧",
          "いちらん",
          "カウント",
          "表示しない",
          "非表示",
          "隠す",
          "like count",
          "likes",
        ],
      },
      {
        label: msg`ダークモード`,
        keywords: ["だーく", "黒", "くろ", "暗い", "くらい", "夜", "dark"],
      },
      {
        label: msg`ライトモード`,
        keywords: ["らいと", "白", "しろ", "明るい", "あかるい", "light"],
      },
    ],
  },
  {
    href: "/settings/translation-names",
    label: msg`翻訳で使う名前`,
    keywords: [
      "翻訳",
      "ほんやく",
      "英訳",
      "英語",
      "キャラ名",
      "きゃらめい",
      "固有名詞",
      "こゆうめいし",
      "名前",
      "用語",
      "辞書",
      "translation",
      "name",
      "glossary",
    ],
  },
  {
    href: "/settings/followed/tags",
    label: msg({ message: `お気に入りタグ`, context: "Followed Tags" }),
    keywords: ["おきにいり", "たぐ", "フォロー", "follow", "favorite", "tag"],
  },
  {
    href: "/settings/muted/users",
    label: msg`ユーザーのミュート`,
    keywords: [
      "ユーザミュート",
      "ゆーざー",
      "ユーザー",
      "みゅーと",
      "非表示",
      "ひひょうじ",
      "mute",
      "user",
    ],
  },
  {
    href: "/settings/blocked/users",
    label: msg`ユーザーのブロック`,
    keywords: [
      "ユーザブロック",
      "ゆーざー",
      "ユーザー",
      "ぶろっく",
      "拒否",
      "きょひ",
      "block",
      "user",
    ],
  },
  {
    href: "/settings/muted/tags",
    label: msg`タグのミュート`,
    keywords: [
      "タグミュート",
      "たぐ",
      "みゅーと",
      "非表示",
      "ひひょうじ",
      "mute",
      "tag",
    ],
  },
  {
    href: "/settings/sticker",
    label: msg({ message: `スタンプ`, context: "Stickers" }),
    keywords: ["すたんぷ", "ステッカー", "sticker", "stamp"],
    items: [
      {
        label: msg`デフォルトのスタンプを表示しない`,
        keywords: ["でふぉると", "既定", "きてい", "default"],
      },
    ],
  },
  {
    href: "/models/library?section=mine",
    label: msg`自分のモデル`,
    keywords: ["じぶん", "もでる", "LoRA", "ろら", "model"],
  },
]

export const SETTINGS_SEARCH_ENTRIES: SettingsSearchEntry[] = PAGES.flatMap(
  (page) => [
    { href: page.href, label: page.label, keywords: page.keywords },
    ...(page.items ?? []).map((item) => ({
      ...item,
      href: page.itemHrefs?.[item.label.message ?? ""] ?? page.href,
      page: page.label,
    })),
  ],
)

/**
 * 比べる形にそろえる: 全角英数→半角、大文字→小文字、カタカナ→ひらがな、空白や記号を外す
 */
export const normalizeSettingsSearchText = (value: string) =>
  value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    // 長音も外す（「ユーザ」と「ユーザー」を同じにする）
    .replace(/[\s・･\-‐ー〜~_（）()「」『』【】／/、。,.!?！？&＆]/g, "")

/** 元の日本語と、画面の言語の文（どちらでも見つかるように） */
const toSearchTexts = (i18n: I18n, text: MessageDescriptor | undefined) =>
  text === undefined ? [] : [text.message ?? "", i18n._(text)]

const scoreEntry = (
  entry: SettingsSearchEntry,
  terms: string[],
  i18n: I18n,
): number => {
  const titles = toSearchTexts(i18n, entry.label).map(
    normalizeSettingsSearchText,
  )
  const others = [
    ...(entry.keywords ?? []),
    ...toSearchTexts(i18n, entry.page),
  ].map(normalizeSettingsSearchText)
  let score = 0
  for (const term of terms) {
    if (titles.some((title) => title === term)) {
      score += 100
    } else if (titles.some((title) => title.startsWith(term))) {
      score += 60
    } else if (titles.some((title) => title.includes(term))) {
      score += 40
    } else if (others.some((text) => text === term)) {
      score += 30
    } else if (others.some((text) => text.includes(term))) {
      score += 15
    } else {
      // 1 語でも当たらなければ出さない
      return 0
    }
  }
  // 同じくらいならページを先に
  return entry.page === undefined ? score + 1 : score
}

/** 検索する（空白区切りの語をすべて含むもの、よく当たる順） */
export const searchSettings = (
  query: string,
  i18n: I18n,
  entries: SettingsSearchEntry[] = SETTINGS_SEARCH_ENTRIES,
): SettingsSearchEntry[] => {
  const terms = query
    .normalize("NFKC")
    .split(/\s+/)
    .map(normalizeSettingsSearchText)
    .filter((term) => term !== "")
  if (terms.length === 0) return []
  return entries
    .map((entry, index) => ({
      entry,
      index,
      score: scoreEntry(entry, terms, i18n),
    }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map((item) => item.entry)
}
