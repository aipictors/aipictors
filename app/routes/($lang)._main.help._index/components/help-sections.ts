import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { toApproxUsdText } from "~/utils/to-approx-usd-text"

/** ヘルプの文（Lingui の記述子）。英語などでは円の金額にドルの目安を添える（toHelpText） */
export type HelpText = MessageDescriptor

/**
 * ヘルプの文を画面の言語で。文に埋めた値はドルの目安（usd80 など）だけで、日本語の文では空にする
 */
export const toHelpText = (i18n: I18n, text: HelpText): string =>
  i18n.locale === DEFAULT_LOCALE && text.values
    ? i18n._({
        ...text,
        values: Object.fromEntries(
          Object.keys(text.values).map((key) => [key, ""]),
        ),
      })
    : i18n._(text)

/** 検索に使う文。元の日本語と、画面の言語の文のどちらでも見つかるように */
export const toHelpSearchTexts = (i18n: I18n, texts: HelpText[]): string[] =>
  texts.flatMap((text) => [text.message ?? "", toHelpText(i18n, text)])

/** 吹き出しの位置（コマの四隅と上の中央） */
export type HelpBubblePosition = "tl" | "tr" | "bl" | "br" | "tc"

export type HelpMangaPanel = {
  /** /images/help-manga/ の下のファイル名（拡張子なし） */
  image: string
  /** コマの説明（ナレーション）。画像の alt にも使う */
  caption: HelpText
  /** ナレーションを上に出すか下に出すか */
  captionAt?: "top" | "bottom"
  bubbles: Array<{ text: HelpText; at: HelpBubblePosition }>
}

export type HelpFaq = {
  q: HelpText
  a: HelpText
  /** 入口のページに出す「よくある質問」の順（Discord で多い質問から。小さいほど上） */
  top?: number
}

export type HelpSection = {
  id: string
  group: HelpGroupId
  emoji: string
  title: HelpText
  /** 入口のページの章カードに出す 1 行の説明 */
  summary: HelpText
  /** 漫画の題 */
  mangaTitle: HelpText
  lead: HelpText
  panels: [HelpMangaPanel, HelpMangaPanel, HelpMangaPanel, HelpMangaPanel]
  points: HelpText[]
  links: Array<{ to: string; label: HelpText }>
  faqs: HelpFaq[]
  isNew?: boolean
}

export type HelpGroupId = "start" | "share" | "create" | "support" | "more"

export const HELP_GROUPS: Array<{ id: HelpGroupId; label: MessageDescriptor }> =
  [
    { id: "start", label: msg`はじめる` },
    { id: "share", label: msg`投稿・交流` },
    { id: "create", label: msg`AIで描く` },
    { id: "support", label: msg`応援・収益` },
    { id: "more", label: msg`もっと楽しむ` },
  ]

/** 英語の金額はドルで出し、請求・振込の通貨の円を添える（例: about $3.1 (¥500)） */
const usd = (yen: number) =>
  `${toApproxUsdText(yen)} (¥${yen.toLocaleString("en-US")})`
// 英語の訳だけが使う。日本語の文では空にする（toHelpText）
const usd80 = usd(80)
const usd400 = usd(400)
const usd480 = usd(480)
const usd500 = usd(500)
const usd3000 = usd(3000)

/** 使い方ガイドの各章。章ごとにぴくたーちゃんの 4 コマと、ポイント・リンク・よくある質問 */
export const HELP_SECTIONS: HelpSection[] = [
  {
    id: "quickstart",
    group: "start",
    emoji: "🚀",
    title: msg`はじめての方へ`,
    summary: msg`登録・ログインの方法と、最初にしておく設定`,
    mangaTitle: msg`ようこそ Aipictors へ！`,
    lead: msg`Aipictors（アイピクターズ）は、AIイラスト・AIフォトを投稿して、見て、AIで生成して、クリエイターを応援できる日本最大級の AI 画像投稿サイトです。見るだけならログインは要りません。`,
    panels: [
      {
        image: "start-1",
        caption: msg`Aipictors は AI イラストの投稿・生成・応援ができるサイト`,
        bubbles: [
          {
            text: msg`はじめまして！ぴくたーちゃんだよ〜`,
            at: "tr",
          },
        ],
      },
      {
        image: "start-2",
        caption: msg`ログインしなくても作品を見られる`,
        bubbles: [
          {
            text: msg`数十万の作品から好きな絵が見つかるよ`,
            at: "tl",
          },
        ],
      },
      {
        image: "start-3",
        caption: msg`アカウント作成は無料・すぐ終わる`,
        bubbles: [
          {
            text: msg`登録すると、いいねも投稿も生成もできる！`,
            at: "tr",
          },
        ],
      },
      {
        image: "start-4",
        caption: msg`プロフィールを書いたら準備 OK`,
        bubbles: [{ text: msg`さっそく始めよう♪`, at: "tl" }],
      },
    ],
    points: [
      msg`作品・ランキング・タグは登録しなくても見られます。`,
      msg`登録は Google・X・LINE・メールアドレスから無料でできます。ログイン方法ごとに別のアカウントになるので、毎回同じ方法でログインしてください。`,
      msg`複数のアカウントを持つことは規約で禁止されています（R18 用のサブアカウント 1 つだけは作れます。サブアカウントでは画像生成を使えません）。`,
      msg`アイコン・ヘッダー・自己紹介はプロフィール設定から。公開するメールアドレスは任意で、ログイン用のメールとは別です。`,
      msg`画面右上の「全年齢 / R18」で表示を切り替えます（R18 は年齢の確認があります）。`,
      msg`英語の表示は、メニューの言語の切り替えから選べます。`,
    ],
    links: [
      {
        to: "/posts",
        label: msg({ message: "作品を見る", context: "Browse works" }),
      },
      {
        to: "/settings/profile",
        label: msg`プロフィールを設定`,
      },
      {
        to: "/settings/account",
        label: msg`アカウント（ログイン方法・ID）`,
      },
    ],
    faqs: [
      {
        q: msg`Aipictors は無料で使えますか？`,
        a: msg`閲覧・投稿・いいね・コメントは無料です。画像生成も毎日のフリーコインで無料で使えます。たくさん生成したい方向けに有料プランもあります。`,
      },
      {
        top: 7,
        q: msg`ログインしたら作品や履歴がない「新しいアカウント」になりました`,
        a: msg`Google・X・LINE・メールアドレス・ユーザー ID とパスワードは、それぞれ別のログイン方法です。最初に登録したのと違う方法で入ると、別のアカウントとして登録されます。一度ログアウトして、心当たりのある方法を順に試してください。元のアカウントに入れたら、設定 → アカウント で Google・X を紐付けるかメールアドレスを連携しておくと、次からその方法でも同じアカウントに入れます。それでも戻れないときは Discord で相談してください。`,
      },
      {
        q: msg`ユーザー ID は変えられますか？`,
        a: msg`はい。設定 → アカウント → ユーザー ID から変えられます。半角英字を 1 文字以上含め、英数字と「_」「-」が使えます。ユーザーページの URL（/users/ID）も変わります。`,
      },
    ],
  },
  {
    id: "posting",
    group: "share",
    emoji: "🖼️",
    title: msg({ message: "作品を投稿する", context: "Posting your work" }),
    summary: msg`画像・小説・動画の投稿、年齢区分、予約投稿、編集とシリーズ`,
    mangaTitle: msg`はじめての投稿`,
    lead: msg`画像のほか、小説・コラム・動画も投稿できます。タグと年齢区分を正しく付けると、見てほしい人に届きやすくなります。`,
    panels: [
      {
        image: "post-1",
        caption: msg`画像・小説・コラム・動画を投稿できる`,
        bubbles: [
          {
            text: msg`できた作品をみんなに見てほしい！`,
            at: "tr",
          },
        ],
      },
      {
        image: "post-2",
        caption: msg`タイトル・タグ・年齢区分を決める`,
        bubbles: [
          {
            text: msg`タグを付けると見つけてもらいやすいよ`,
            at: "tr",
          },
        ],
      },
      {
        image: "post-3",
        caption: msg`公開日時の予約や、プロンプトの公開も選べる`,
        bubbles: [
          {
            text: msg`予約投稿もできるんだ〜`,
            at: "tl",
          },
        ],
      },
      {
        image: "post-4",
        caption: msg`投稿完了！新着やタグのページに並ぶ`,
        bubbles: [
          {
            text: msg`たくさん見てもらえますように！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`年齢区分は 全年齢・R15・R18・R18G から選びます。迷ったら厳しいほうを選んでください。`,
      msg`画像を生成したときのプロンプトやモデルは、公開・非公開を選べます。`,
      msg`公開する日時を予約できます。投稿したあとも、編集画面で画像を 1 枚ずつ外す・追加する・並べ替えることができます。`,
      msg`動画は無料で 1 本 30 秒・1 日合計 60 秒、有料プランで 1 本 60 秒・1 日合計 180 秒まで投稿できます。`,
      msg`シリーズには無料 200・ライト 500・スタンダード以上 1000 作品まで入れられます（「作品の最大数を超えています」はこの上限です）。シリーズのタイトルは 32 文字、説明は 160 文字までです。`,
      msg`見てほしい作品は「宣伝枠」でトップの「おすすめ作品」の先頭に出せます（下の「宣伝枠」を見てください）。`,
    ],
    links: [
      {
        to: "/help/ratings",
        label: msg`年齢区分ガイド（全年齢・R-15・R-18・R-18G）`,
      },
      { to: "/new/image", label: msg`画像を投稿` },
      {
        to: "/new/text",
        label: msg`小説・コラムを投稿`,
      },
      {
        to: "/promotion",
        label: msg({ message: "宣伝枠について", context: "About promotion" }),
      },
      { to: "/guideline", label: msg`ガイドライン` },
    ],
    faqs: [
      {
        q: msg`投稿できる作品に決まりはありますか？`,
        a: msg`ガイドラインと利用規約に沿った作品を投稿してください。年齢区分の付け間違いや、他人の権利を侵害する作品は非公開になることがあります。`,
      },
      {
        top: 5,
        q: msg`投稿した作品の年齢区分が R18 などに変わっていました`,
        a: msg`投稿した画像は自動で年齢区分を確かめていて、区分を上げたり、運営が確かめるまで一時的に非公開にしたりすることがあります（結果は投稿完了の画面に出ます）。自動の判定なので間違うことがあります。違うときはマイページの「運営からのお知らせ」の「判定が違う」から知らせてください。運営が規約に合わせて区分を変えることもあり、何をしたかは「運営からのお知らせ」と操作履歴で確かめられます。区分の目安は R18 の規約（/terms/r18）にあります。`,
      },
      {
        q: msg`運営から修正を頼まれた作品はどう直せばいい？`,
        a: msg`マイページの「運営からのお知らせ」の「編集して直す」から編集画面を開くと、いちばん上に直す点が出ます。問題のある画像だけを外したり、モザイクをかけたりして「更新」を押すと、運営に完了の報告が届き、一時的な非公開も自動で解除されます。`,
      },
    ],
  },
  {
    id: "features",
    group: "share",
    emoji: "💗",
    title: msg`いいね・フォロー・コメント`,
    summary: msg`いいね・フォロー・コメント・通知と、閲覧数の数え方`,
    mangaTitle: msg`気持ちを届けよう`,
    lead: msg`好きな作品にはいいね、好きなクリエイターはフォロー。コメントやスタンプで感想を送ると、作者さんの励みになります。`,
    panels: [
      {
        image: "react-1",
        caption: msg`好きな作品に「いいね」`,
        bubbles: [
          {
            text: msg`いいねで気持ちが届く！`,
            at: "tr",
          },
        ],
      },
      {
        image: "react-2",
        caption: msg`フォローやブックマークで後から見返せる`,
        bubbles: [
          {
            text: msg`推しのクリエイターをフォロー♪`,
            at: "tr",
          },
        ],
      },
      {
        image: "react-3",
        caption: msg`コメントやスタンプで感想を送る`,
        bubbles: [
          {
            text: msg`スタンプなら一瞬で伝わるよ`,
            at: "tl",
          },
        ],
      },
      {
        image: "react-4",
        caption: msg`反応は通知でお知らせ`,
        bubbles: [
          {
            text: msg`反応が来るとうれしい〜！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`いいねは匿名にもできます（全年齢とセンシティブで別々に設定）。`,
      msg`フォローしたクリエイターの新作は、ホームのフォロー中に並びます。`,
      msg`コメントにはスタンプも送れます。よく使うスタンプはコメント欄に固定できます。`,
      msg`通知の種類ごとに、受け取るかどうかを設定できます。`,
    ],
    links: [
      { to: "/my/likes", label: msg`いいねした作品` },
      { to: "/my/bookmarks", label: msg`ブックマーク` },
      {
        to: "/settings/notification",
        label: msg`通知の設定`,
      },
      {
        to: "/promotion",
        label: msg({ message: "宣伝枠について", context: "About promotion" }),
      },
    ],
    faqs: [
      {
        top: 6,
        q: msg`閲覧数はどう数えていますか？`,
        a: msg`作品ページが開かれた回数です。一覧にサムネイルが出ただけでは増えません。投稿した本人が自分の作品を開いた分と、検索エンジンなどの巡回は数えません。`,
      },
      {
        q: msg`いいねを匿名にできますか？`,
        a: msg`はい。設定 → 通知・いいね で、全年齢とセンシティブの作品それぞれについて、いいねを匿名にするか選べます。`,
      },
    ],
  },
  {
    id: "search",
    group: "share",
    emoji: "🔍",
    title: msg`作品を探す・ランキング`,
    summary: msg`検索・タグ・ランキングと、苦手なものを隠すミュート`,
    mangaTitle: msg`お気に入りを見つけよう`,
    lead: msg`キーワード・タグ・ユーザーで検索したり、ランキングや人気のタグから新しい作品に出会えます。`,
    panels: [
      {
        image: "search-1",
        caption: msg`キーワード・タグ・ユーザーで検索`,
        bubbles: [{ text: msg`どこかな〜？`, at: "tr" }],
      },
      {
        image: "search-2",
        caption: msg`デイリー・ウィークリー・マンスリーのランキング`,
        bubbles: [
          {
            text: msg`上位の作品はやっぱりすごい！`,
            at: "tr",
          },
        ],
      },
      {
        image: "search-3",
        caption: msg`人気のタグやお題から新しい作品に出会える`,
        bubbles: [
          {
            text: msg`こんな絵もあるんだ…！`,
            at: "tl",
          },
        ],
      },
      {
        image: "search-4",
        caption: msg`見たくない作品はミュートで隠せる`,
        bubbles: [
          {
            text: msg`自分好みのタイムラインに！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`検索では、年齢区分・画風（イラスト / フォト）・プロンプトありなどで絞り込めます。`,
      msg`ランキングは作品・ユーザー・推し・ルーキーなどの種類があります。`,
      msg`苦手なタグやユーザーはミュートすると一覧に出なくなります。`,
    ],
    links: [
      { to: "/search", label: msg`検索` },
      { to: "/rankings", label: msg`ランキング` },
      { to: "/tags", label: msg({ message: "タグ一覧", context: "Tags" }) },
    ],
    faqs: [],
  },
  {
    id: "generation",
    group: "create",
    emoji: "🎨",
    title: msg`AI で画像を生成する`,
    summary: msg`生成の使い方、コインの消費、失敗したとき、履歴の保存期間`,
    mangaTitle: msg`AI でお絵かき`,
    lead: msg`ブラウザだけで AI 画像を生成できます。毎日もらえるフリーコインで無料で試せて、できた画像はそのまま投稿できます。`,
    panels: [
      {
        image: "gen-1",
        caption: msg`生成画面でプロンプト（呪文）を書く`,
        bubbles: [
          {
            text: msg`どんな絵にしようかな…`,
            at: "tr",
          },
        ],
      },
      {
        image: "gen-2",
        caption: msg`モデルや LoRA を選んで「生成」`,
        bubbles: [
          {
            text: msg`絵柄はモデルで変わるよ！`,
            at: "tr",
          },
        ],
      },
      {
        image: "gen-3",
        caption: msg`毎日もらえるフリーコインで無料生成`,
        bubbles: [{ text: msg`毎日タダで作れる！`, at: "tr" }],
      },
      {
        image: "gen-4",
        caption: msg`できた画像はそのまま投稿できる`,
        bubbles: [
          {
            text: msg`いい感じにできた〜！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`プロンプトは「何を・どんな見た目で・どこで」を短い言葉で並べるのがコツです。日本語で書いても自動で変換されます。`,
      msg`ネガティブプロンプトには、出てほしくないもの（崩れた手など）を書きます。`,
      msg`画像から生成・ControlNet で、ポーズや構図を指定することもできます。`,
      msg`毎日のフリーコインはその日の 24 時に消えます。生成ではフリーコインから先に使われます。`,
      msg`1 枚あたりのコインは、通常 10・高解像度 20・画像から生成 50・Nano Banana 50・Nano Banana 2 100 です。有料プランは 1 回で 4 枚（高解像度と画像から生成は 1 枚）、無料は 1 枚です。1 回で 2 枚以上作るときは、2 枚目からのコインが 2 割引になります（通常の 4 枚なら 34 コイン）。`,
      msg`混んでいるときは、スタンダード・プレミアム → ライト → 無料 の順に生成されます（長く待っている依頼が後回しになり続けないよう、一部の生成枠は待ち時間の長い順に処理します）。`,
      msg`プランに入っていない方は、お試しの生成のあとに本人確認（Google か LINE のどちらか 1 つ）をすると、毎日無料で生成を続けられます。`,
    ],
    links: [
      {
        to: "/generation",
        label: msg({ message: "生成してみる", context: "Start generating" }),
      },
      {
        to: "/guides",
        label: msg({ message: "作り方ガイド", context: "How-to guides" }),
      },
      {
        to: "/generation/terms",
        label: msg`生成の利用規約`,
      },
    ],
    faqs: [
      {
        q: msg`生成した画像は自分の作品として投稿できますか？`,
        a: msg`はい。生成の履歴からそのまま投稿画面に送れます。ガイドラインと生成の利用規約に沿って投稿してください。`,
      },
      {
        top: 1,
        q: msg`生成に失敗したとき、コインはどうなりますか？`,
        a: msg`コインは生成できた枚数の分だけ使われます。「生成失敗」の履歴には「0でリトライ」ボタンがあり、コインを使わずに同じ条件で作り直せます（参照画像付きの一部の履歴を除く）。コインの出入りは 設定 → コイン の利用履歴で確かめられます。履歴と合わないときは、チャットサポートか Discord で知らせてください。`,
      },
      {
        q: msg`生成が進まない・待ちが長いときは？`,
        a: msg`混んでいるときはプランの順に生成されるので、無料では待ちが長くなることがあります。画面を更新しても変わらないときは、障害が起きていないかこのページの「困ったときは」にある稼働状況ページとお知らせを見てください。失敗した分のコインは使われません。`,
      },
      {
        q: msg`生成した画像はいつまで残りますか？`,
        a: msg`2027 年 1 月 1 日から、生成画像の保存期間は今のプランで決まります（無料 3 か月・ライト 6 か月・スタンダード 1 年・プレミアム 2 年）。期限を過ぎた画像は 30 日間グレーで残り、そのあいだに上のプランに入ると戻ります。そのあと画像は消えますが、プロンプトなどの生成情報は履歴に残ります。「保護」した画像は消えません。残したい画像は早めにダウンロードか保護をしてください。`,
      },
      {
        q: msg`Nano Banana（Gemini）はどのプランで使えますか？`,
        a: msg`Nano Banana はライト以上、Nano Banana 2 はスタンダード以上で使えます。毎日のフリーコインで作れるのは週にライト 5 枚・スタンダード 20 枚・プレミアム 40 枚まで（Nano Banana 2 は 1 枚で 2 枚分）で、超えた分はプレミアムコインで作れます。枠は毎週月曜 0 時（日本時間）に戻ります。`,
      },
    ],
  },
  {
    id: "coins",
    group: "support",
    emoji: "🪙",
    title: msg`コインと推し（応援）`,
    summary: msg`フリー / プレミアムコインの期限・使われる順、推しと pt`,
    mangaTitle: msg`コインで推そう`,
    lead: msg`コインは画像生成と、クリエイターの応援（推し）に使えます。毎日もらえるフリーコインと、購入するプレミアムコインの 2 種類があります。`,
    panels: [
      {
        image: "coins-1",
        caption: msg`フリーコイン（毎日もらえる）とプレミアムコイン（購入）`,
        bubbles: [
          {
            text: msg`コインは 2 種類あるよ`,
            at: "tr",
          },
        ],
      },
      {
        image: "coins-2",
        caption: msg`プレミアムコインは 100 枚 80 円から${usd80}`,
        bubbles: [
          {
            text: msg`1,000 枚以上なら 1 割おまけ！`,
            at: "tr",
          },
        ],
      },
      {
        image: "coins-3",
        caption: msg`コインでクリエイターを「推し」て応援`,
        bubbles: [{ text: msg`推しにエール！`, at: "tl" }],
      },
      {
        image: "coins-4",
        caption: msg`推しは pt になってランキングに`,
        bubbles: [
          {
            text: msg`フリー 1 枚 1pt、プレミアム 1 枚 10pt`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`購入したプレミアムコインは、購入日から 3 か月で失効します。購入は 100 枚 80 円から${usd80}、1,000 枚以上は 1 割おまけが付きます。`,
      msg`推しはユーザーへの推しだけです（フリーコイン・プレミアムコインとも）。プロフィールの「推す」か、作品ページの作者の欄の「作者を推す」から推せます。作品への推し（作品の推すボタン・コメントの推し）は終了しました。`,
      msg`推しを受け取りたくないときは「推された累計」の設定で受け取りを断れます。推しや推しランキングを画面に出したくないときは「推しの表示」の設定で隠せます。`,
      msg`フリーコインで推されると、推された枚数の 2/3（切り捨て）が受け取った人のフリーコインになります（受け取りから 30 日有効、1 日 300 枚まで。超えた分は pt だけ）。受け取ったフリーコインも推しに使えます。プレミアムコインで推された分は、そのままの枚数のプレミアムコインになります。`,
      msg`推しの枚数が多いほど、推しの色（ランキングなど）が目立つ色になります。作品のコメントはふつうのコメントとして書けます（推しは付けられません）。`,
      msg`推しランキングは「どれだけ応援されたか」、貢献度ランキングは「どれだけ応援したか」の週ごとの順位です。`,
      msg`購入したプレミアムコインでの推しは、クリエイターの報酬（次の章）につながります。`,
    ],
    links: [
      {
        to: "/settings/points",
        label: msg`コインの残高・購入`,
      },
      {
        to: "/coin-rankings",
        label: msg({ message: "推しランキング", context: "Support rankings" }),
      },
      {
        to: "/premium-coins/policy",
        label: msg({
          message: "プレミアムコイン規約",
          context: "Premium coin terms",
        }),
      },
      {
        to: "/settings/support-received",
        label: msg`推された累計・受け取りの設定`,
      },
      {
        to: "/settings/oshi-display",
        label: msg({ message: "推しの表示", context: "Support display" }),
      },
    ],
    faqs: [
      {
        q: msg`フリーコインとプレミアムコインの違いは？`,
        a: msg`フリーコインは毎日やキャンペーンでもらえる無料のコインで、毎日の分はその日のうちに使います（フリーコインの推しで受け取った分は 30 日もちます）。プレミアムコインは購入するコインで、推しでは 1 枚 10pt になり、クリエイターの報酬につながります。`,
      },
      {
        top: 3,
        q: msg`コインの期限と、使われる順番は？`,
        a: msg`毎日のフリーコインはその日の 24 時（日本時間）に失効し、翌日には持ち越せません。推しで受け取ったフリーコインは 30 日、購入したプレミアムコインは購入日から 3 か月です。生成ではフリーコインが先に使われ、足りない分だけプレミアムコインが使われます。同じ種類の中では期限の近いものから使われます。残高・失効予定・利用履歴は 設定 → コイン で確かめられます。`,
      },
      {
        top: 8,
        q: msg`最近、推しの仕組みは何が変わりましたか？`,
        a: msg`作品への推しは、フリーコイン・プレミアムコインとも終了し、推しはユーザーへの推しだけになりました（11/27）。プロフィールの「推す」か、作品ページの作者の欄の「作者を推す」から、フリー・プレミアムとも推せます。これまでの作品経由の推しも、その作者への推しとして数えます。作品のコメントはふつうのコメントになり、過去の推し付きコメントも本文だけで表示します。フリーコインで推された分は、推した枚数の 2/3（切り捨て）が受け取った人のフリーコインになり、それもまた推しに使えます。推しを受け取らない設定と、推しを画面に出さない設定もできました。考え方は「二次創作と収益化」（/fan-works-policy）にまとめています。`,
      },
    ],
  },
  {
    id: "creator-rewards",
    group: "support",
    emoji: "💴",
    isNew: true,
    title: msg`クリエイター報酬（換金）`,
    summary: msg`プレミアムコインの推しがお金になる条件と振込の流れ`,
    mangaTitle: msg`推しが、報酬になる！`,
    lead: msg`あなたへの推しが、購入したプレミアムコインで届くと、その分がお金の報酬としてたまり、銀行口座に振り込まれます。口座の登録は世界中で使われている Stripe で行うので安心です。`,
    panels: [
      {
        image: "rewards-1",
        caption: msg`あなたに、プレミアムコインの推しが届くと…`,
        bubbles: [{ text: msg`推しが届いたよ〜！`, at: "tr" }],
      },
      {
        image: "rewards-2",
        caption: msg`1,000 コイン → 500 円の報酬に${usd500}`,
        bubbles: [
          {
            text: msg`応援が報酬としてたまっていく♪`,
            at: "tl",
          },
        ],
      },
      {
        image: "rewards-3",
        caption: msg`口座は Stripe が管理（Aipictors は保存しません）`,
        captionAt: "bottom",
        bubbles: [
          {
            text: msg`Stripe だから安心だよ！`,
            at: "tl",
          },
        ],
      },
      {
        image: "rewards-4",
        caption: msg`毎月 10 日・25 日締め・3,000 円から振込${usd3000}`,
        captionAt: "bottom",
        bubbles: [
          {
            text: msg`振り込まれた〜！みんなありがとう！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`参加は「設定 → 収益の受け取り」から。18 歳以上で、日本の銀行口座と住所が必要です。`,
      msg`対象は、あなた（ユーザー）への推しのうち購入したプレミアムコインの分（R18・R18G の作品を公開している人は対象外）と、有料リクエストの報酬です。権利者さんと作者さんへの配慮として、作品にお金がひもづかないようにしています（推しはユーザーへの推しだけで、作品への推しはありません）。フリーコインの推しは対象外です。`,
      msg`推されてから 7 日の確認期間のあと、毎月 10 日と 25 日の締めでまとめて振り込みます。`,
      msg`振込のたびに手数料がかかり、個人の方は所得税が源泉徴収されます。くわしくは収益の受け取りのページで確認できます。`,
      msg`プレミアムコインでの推しを受け取りたくない場合は、設定でオフにできます。`,
    ],
    links: [
      {
        to: "/settings/creator-rewards",
        label: msg({ message: "収益の受け取り", context: "Creator rewards" }),
      },
      {
        to: "/creator-rewards/terms",
        label: msg`クリエイター報酬規約`,
      },
      {
        to: "/fan-works-policy",
        label: msg`二次創作と収益化`,
      },
    ],
    faqs: [
      {
        q: msg`推しはいくらの報酬になりますか？`,
        a: msg`購入したプレミアムコイン 1,000 枚の推しで 500 円の報酬になります${usd500}。3,000 円以上たまると振り込まれ${usd3000}、それまでは次回に持ち越されます。`,
      },
      {
        q: msg({
          message: "口座の情報は安全ですか？",
          context: "Is my bank information safe?",
        }),
        a: msg`口座や本人確認の情報は、送金サービスの Stripe が管理します。Aipictors は口座番号を保存しません。`,
      },
      {
        q: msg`海外に住んでいても受け取れますか？`,
        a: msg`いまは日本の銀行口座（円）への振込だけです。参加しない場合、推しは今までどおりコインで受け取ります。`,
      },
    ],
  },
  {
    id: "requests",
    group: "support",
    emoji: "✉️",
    isNew: true,
    title: msg({ message: "有料リクエスト", context: "Paid requests" }),
    summary: msg`コインでイラストを依頼する・受ける流れと期限`,
    mangaTitle: msg`描いてほしいを頼もう`,
    lead: msg`好きなクリエイターに、コインでイラストを依頼できます。コインは取引が終わるまで Aipictors が預かるので、依頼する側も受ける側も安心です。`,
    panels: [
      {
        image: "req-1",
        caption: msg`クリエイターのプランから、コインで依頼`,
        bubbles: [
          {
            text: msg`この人に描いてほしい…！`,
            at: "tr",
          },
        ],
      },
      {
        image: "req-2",
        caption: msg`クリエイターが内容を見て承諾・制作`,
        bubbles: [
          {
            text: msg`リクエストありがとう！描くね`,
            at: "tr",
          },
        ],
      },
      {
        image: "req-3",
        caption: msg`納品された作品を受け取って完了`,
        bubbles: [{ text: msg`届いた〜！`, at: "tr" }],
      },
      {
        image: "req-4",
        caption: msg`お断り・期限切れならコインは全額戻る`,
        bubbles: [
          {
            text: msg`安心して頼めるね`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`クリエイターは「自分のプラン」（/requests/my-plans）で、料金（100〜100,000 コイン）や納期を決めたプランを作れます。`,
      msg`納品されたら中身を確かめて受け取ります。納品から 7 日たつと自動で完了になります。完了のときに 10% の手数料を引いた分がクリエイターに届きます。`,
      msg`依頼の内容・参考画像・コインの確認は 1 画面で。コインが足りなければその場で購入できます。`,
      msg`お断り、3 日以内に返事がない、納期を 3 日過ぎたときは、預けたコインが全額戻ります。`,
      msg`受けた依頼の報酬は、クリエイター報酬として振込の対象になります。`,
      msg`ミュート・ブロックしている相手のプランや募集は、一覧に出ません。ブロックの関係がある相手には、依頼も提案もできません。`,
    ],
    links: [
      {
        to: "/requests",
        label: msg({ message: "プランを探す", context: "Browse plans" }),
      },
      {
        to: "/requests/my-plans",
        label: msg`プランを出品する`,
      },
      {
        to: "/requests/terms",
        label: msg({ message: "有料リクエスト規約", context: "Request terms" }),
      },
    ],
    faqs: [
      {
        q: msg`依頼したのに返事がないときは？`,
        a: msg`3 日以内に返事がない場合や、納期を 3 日過ぎた場合は、自動でキャンセルされてコインが全額戻ります。`,
      },
      {
        q: msg`ミュートやブロックをした相手はどう見えますか？`,
        a: msg`ミュートした相手のプランや募集は一覧に出ず、募集についた提案やコメントも隠れます。プランのページを自分で開けば、ふつうに依頼できます。ブロックはどちらがした場合でも、お互いのプランや募集が一覧に出なくなり、依頼も提案もできなくなります。`,
      },
    ],
  },
  {
    id: "promotion",
    group: "support",
    emoji: "📣",
    isNew: true,
    title: msg({ message: "宣伝枠", context: "Promotion slots" }),
    summary: msg`作品をホームに 7 日間大きく出す方法（プラン特典 / コイン）`,
    mangaTitle: msg`作品をホームで宣伝！`,
    lead: msg`宣伝枠を使うと、自分の作品が 7 日間、トップの「おすすめ作品」の一覧の先頭に、PR の印付きで表示されます。作品集やショップへのリンクボタンも付きます。`,
    panels: [
      {
        image: "promo-1",
        caption: msg`トップの「おすすめ作品」の先頭に PR 付きで出せる`,
        bubbles: [
          {
            text: msg`わたしの作品を見て〜！`,
            at: "tr",
          },
        ],
      },
      {
        image: "promo-2",
        caption: msg`スタンダード・プレミアムの特典なら週 1 作品`,
        bubbles: [
          {
            text: msg`プランに入ってたら追加料金なし！`,
            at: "tr",
          },
        ],
      },
      {
        image: "promo-3",
        caption: msg`プレミアムコイン 500 枚で 7 日間${usd400}`,
        bubbles: [
          {
            text: msg`作品ページの「宣伝する」から！`,
            at: "tr",
          },
        ],
      },
      {
        image: "promo-4",
        caption: msg`関連リンクのボタンで作品集やショップへ`,
        bubbles: [
          {
            text: msg`たくさんの人に届きますように！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`宣伝できるのは、ひとりにつき全年齢と R18 で 1 作品ずつです。`,
      msg`トップの「おすすめ作品」では一覧の先頭に PR の印付きで並びます（宣伝が少ないときは、残りのマスに宣伝ではないおすすめ作品が PR の印なしで並びます）。作品ページに宣伝の帯、一覧のサムネイルに PR のしるしが付きます。`,
      msg`投稿画面の「宣伝作品」の欄で、ホームでの見え方をプレビューできます。`,
      msg`コインで出すときは、無料のフリーコインは使えません。宣伝のルールは案内ページで確認してください。`,
    ],
    links: [
      {
        to: "/promotion",
        label: msg`宣伝枠の案内`,
      },
      { to: "/plus", label: msg`プランを見る` },
    ],
    faqs: [
      {
        q: msg`宣伝枠はどこから使えますか？`,
        a: msg`プランの特典（スタンダード・プレミアム）は投稿画面の「宣伝作品」から、コインの場合は自分の公開中の作品ページの「宣伝する」から使えます。ライトプランには宣伝枠の特典はありませんが、プレミアムコイン 500 枚で使えます。`,
      },
      {
        q: msg`宣伝枠以外で、作品の説明に有料の商品を書いてもいい？`,
        a: msg`有料の商品やサブスクへの宣伝・勧誘を目的に、その商品の一部や全部を投稿することは利用規約で禁止されています。例外はスタンダード・プレミアムの特典の広告枠（宣伝枠）です。正確な条件は利用規約の本文を見てください。`,
      },
    ],
  },
  {
    id: "plus",
    group: "support",
    emoji: "👑",
    title: msg`有料プラン（Aipictors+）`,
    summary: msg`プランの違い、解約・カード変更・二重請求のとき`,
    mangaTitle: msg`もっと生成したいなら`,
    lead: msg`たくさん生成したい方向けの有料プランです。1 日に生成できる枚数が増え、宣伝枠などの特典も付きます。いつでも解約できます。`,
    panels: [
      {
        image: "plus-1",
        caption: msg`もっと生成したい人向けの有料プラン`,
        bubbles: [
          {
            text: msg`ライト・スタンダード・プレミアムがあるよ`,
            at: "tr",
          },
        ],
      },
      {
        image: "plus-2",
        caption: msg`1 日の生成枚数が増える`,
        bubbles: [
          {
            text: msg`上のプランは 1 回で 4 枚まとめて！`,
            at: "tr",
          },
        ],
      },
      {
        image: "plus-3",
        caption: msg`宣伝枠など、投稿にうれしい特典も`,
        bubbles: [
          {
            text: msg`作品も見てもらいやすくなる♪`,
            at: "tl",
          },
        ],
      },
      {
        image: "plus-4",
        caption: msg`ライトは月 480 円から・いつでも解約${usd480}`,
        bubbles: [
          {
            text: msg`まずは無料で試してみてね`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`はじめての方は無料のお試し期間があります（期間中に解約すれば料金はかかりません）。`,
      msg`支払いは Stripe によるクレジットカード決済です。カード番号は Stripe が管理し、Aipictors は保存しません。年払い（月額の 10 か月分）もあります。`,
      msg`解約しても次の更新日までは特典を使えます。期間の途中で解約しても日割りの返金はありません。月払いなら「1 か月休止」も選べます。`,
      msg`iPhone / Android アプリで購入したプランは Apple / Google が支払いを管理しているので、解約や変更は各ストアの定期購入の画面で行います。`,
      msg`料金は円で決まっています。英語などの画面の円以外の額は目安で、多くの国では決済画面でお住まいの国の通貨で払えます（Stripe のレートで換算）。`,
    ],
    links: [
      { to: "/plus", label: msg`プランを比べる` },
      {
        to: "/premium-coins/policy",
        label: msg({
          message: "プレミアムコイン規約",
          context: "Premium coin terms",
        }),
      },
    ],
    faqs: [
      {
        top: 2,
        q: msg`プランを解約するには？解約できたかはどこで分かりますか？`,
        a: msg`/plus の「ご利用中のプラン」にある「サブスクをキャンセルする」から解約できます。画面に「解約予約中」と解約予定日が出ていれば手続きは終わっています。次の更新日までは特典を使え、そのあとは請求されません。アプリで購入したプランは、App Store / Google Play の定期購入の画面から解約してください。退会すると、ウェブで入ったプランは同時に解約されます。`,
      },
      {
        top: 4,
        q: msg`二重に請求された・カードを変えたい・更新の支払いに失敗した`,
        a: msg`カードの変更は /plus の「お支払いカードを変更する」から Stripe の画面で行い、次の請求から新しいカードが使われます。更新の支払いに失敗すると /plus に「お支払いを完了する」が出るので、そこから支払うとプランが再開します（新しく申し込み直すと二重の契約になるので、申し込み直さないでください）。二重に請求されているときは、申し込み直したりカード会社に連絡したりする前に、Discord で運営に知らせてください。契約の確認と返金は運営が行います。請求日・金額・プラン名・ユーザー ID を書くと早く確かめられます（カード番号やパスワードは書かないでください）。`,
      },
    ],
  },
  {
    id: "events",
    group: "more",
    emoji: "🏆",
    title: msg`イベント・今日のお題`,
    summary: msg`お題・イベントへの参加のしかたと、イベントの作り方`,
    mangaTitle: msg`お題で腕だめし`,
    lead: msg`毎日の「今日のお題」や、公式・ユーザー企画のイベントに作品で参加できます。入賞作品には王冠が付きます。`,
    panels: [
      {
        image: "event-1",
        caption: msg`毎日かわる「今日のお題」`,
        bubbles: [
          {
            text: msg`今日のお題はなにかな？`,
            at: "tr",
          },
        ],
      },
      {
        image: "event-2",
        caption: msg`お題やイベントのタグを付けて投稿するだけで参加`,
        bubbles: [{ text: msg`よーし、描くぞ！`, at: "tr" }],
      },
      {
        image: "event-3",
        caption: msg`入賞すると王冠が付く`,
        bubbles: [{ text: msg`入賞しちゃった…！`, at: "tr" }],
      },
      {
        image: "event-4",
        caption: msg`自分でイベントを企画することもできる`,
        bubbles: [
          {
            text: msg`みんなで盛り上がろう！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`イベント一覧では、開催中・もうすぐ・終了を切り替えて見られます。`,
      msg`お題の提案もできます（採用されると今日のお題になります）。`,
    ],
    links: [
      {
        to: "/events",
        label: msg({ message: "イベント一覧", context: "Events" }),
      },
      {
        to: "/events/new",
        label: msg`イベントを作る`,
      },
    ],
    faqs: [
      {
        top: 10,
        q: msg`イベントに参加するには？予約投稿でも参加できますか？`,
        a: msg`イベントのページから投稿すると、参加用のタグが自動で入ります。予約投稿で参加するときは、予約の公開日時をイベントの開催期間の中にしてください（開始の時刻まで合わせます）。開催期間はイベントのページにあります。`,
      },
    ],
  },
  {
    id: "stickers",
    group: "more",
    emoji: "💬",
    isNew: true,
    title: msg({ message: "スタンプ", context: "Stickers" }),
    summary: msg`自分の絵からスタンプを作る・保存する・固定する`,
    mangaTitle: msg`スタンプで伝えよう`,
    lead: msg`コメントに送れるスタンプは、自分の絵から作ったり、ほかの人のスタンプを保存したりできます。最初から使えるスタンプも新しくなりました。`,
    panels: [
      {
        image: "sticker-1",
        caption: msg`自分の絵からスタンプを作れる`,
        bubbles: [{ text: msg`かわいくできた♪`, at: "tr" }],
      },
      {
        image: "sticker-2",
        caption: msg`みんなのスタンプを保存して使える`,
        bubbles: [{ text: msg`これ使いたい！`, at: "tr" }],
      },
      {
        image: "sticker-3",
        caption: msg`よく使うスタンプはコメント欄に固定（12 個まで）`,
        bubbles: [
          {
            text: msg`ワンタップで送れる！`,
            at: "tr",
          },
        ],
      },
      {
        image: "sticker-4",
        caption: msg`新しいデフォルトのスタンプ（Thanks! など）`,
        bubbles: [
          {
            text: msg`前のスタンプも設定で使えるよ`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`スタンプの一覧では、保存したスタンプが先頭に、最初から入っているスタンプが後ろに並びます。`,
      msg`以前のデフォルトのスタンプ（Love / Good など）は、スタンプの設定で「以前のデフォルトのスタンプも使う」をオンにすると出ます。`,
    ],
    links: [
      {
        to: "/stickers",
        label: msg({ message: "スタンプ広場", context: "Sticker gallery" }),
      },
      {
        to: "/settings/sticker",
        label: msg`スタンプの設定`,
      },
    ],
    faqs: [],
  },
  {
    id: "pictor-chan",
    group: "more",
    emoji: "🌈",
    title: msg`ぴくたーちゃん`,
    summary: msg`公式キャラクターとロビー、ミニゲーム、ライセンス`,
    mangaTitle: msg`ぴくたーちゃんと遊ぼう`,
    lead: msg`ぴくたーちゃんは Aipictors の公式キャラクター。ロビーでみんなとおしゃべりしたり、ミニゲームで遊んだりできます。`,
    panels: [
      {
        image: "pic-1",
        caption: msg`Aipictors の公式キャラクター`,
        bubbles: [
          {
            text: msg`改めてよろしくね！`,
            at: "tr",
          },
        ],
      },
      {
        image: "pic-2",
        caption: msg`ロビーでみんなとチャット`,
        bubbles: [
          {
            text: msg`おしゃべりしよ〜`,
            at: "tr",
          },
        ],
      },
      {
        image: "pic-3",
        caption: msg`無料で遊べる 3D ゲーム「ぴくたーちゃんラン」`,
        bubbles: [{ text: msg`どこまで走れるかな？`, at: "tr" }],
      },
      {
        image: "pic-4",
        caption: msg`Discord でも質問に答えているよ`,
        bubbles: [
          {
            text: msg`困ったら気軽に聞いてね！`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`ぴくたーちゃんのイラストは、ライセンスの範囲で二次創作に使えます。`,
      msg`Discord では要望や不具合の報告も受け付けています。`,
    ],
    links: [
      {
        to: "/pictor-chan",
        label: msg`ぴくたーちゃんのページ`,
      },
      {
        to: "/pictor-chan/run",
        label: msg`ぴくたーちゃんラン`,
      },
      {
        to: "/pictor-chan/license",
        label: msg`ライセンス`,
      },
    ],
    faqs: [],
  },
  {
    id: "safety",
    group: "more",
    emoji: "🛡️",
    title: msg`安心して使うための設定`,
    summary: msg`ミュート・ブロック・通報、表示する年齢区分、退会`,
    mangaTitle: msg`自分にあった設定で`,
    lead: msg`ブロック・ミュート、センシティブな画像のぼかし、匿名のいいねなど、気持ちよく使うための設定がそろっています。`,
    panels: [
      {
        image: "safe-1",
        caption: msg`設定でアカウントを守ろう`,
        bubbles: [
          {
            text: msg`安心して使いたいよね`,
            at: "tr",
          },
        ],
      },
      {
        image: "safe-2",
        caption: msg`苦手なユーザーはブロック・ミュート`,
        bubbles: [{ text: msg`見えなくできるよ`, at: "tr" }],
      },
      {
        image: "safe-3",
        caption: msg`いいねは匿名にもできる`,
        bubbles: [{ text: msg`こっそり応援♪`, at: "tr" }],
      },
      {
        image: "safe-4",
        caption: msg`困ったら通報・お問い合わせ`,
        bubbles: [
          {
            text: msg`運営がちゃんと見てるよ`,
            at: "tr",
          },
        ],
      },
    ],
    points: [
      msg`センシティブな画像をぼかして表示する設定があります。`,
      msg`ミュートした相手のコメントは表示されなくなります（設定で表示に戻すこともできます）。`,
      msg`ルールに反する作品やコメントは、作品ページの通報から知らせてください。`,
      msg`R15・R18・R18G を表示するかは、設定 → 表示するコンテンツ で選べます。苦手なタグはタグのミュートで隠せます。`,
    ],
    links: [
      {
        to: "/settings/blocked/users",
        label: msg`ブロック中のユーザー`,
      },
      {
        to: "/settings/muted/users",
        label: msg`ミュート中のユーザー`,
      },
      {
        to: "/settings/restriction",
        label: msg`年齢制限（R15・R18）`,
      },
      { to: "/guideline", label: msg`ガイドライン` },
      {
        to: "/help/withdrawal",
        label: msg`退会について`,
      },
    ],
    faqs: [
      {
        q: msg`退会したいときは？`,
        a: msg`設定 → アカウント → 退会 から手続きできます。元には戻せません。ウェブで入った有料プランは退会と同時に解約されますが、アプリで購入したプランは先に各ストアで解約してください。削除されるデータと手順は「退会について」（/help/withdrawal）にまとめています。`,
      },
      {
        top: 9,
        q: msg`ミュートとブロックの違いは？通報はどうやる？`,
        a: msg`ミュートは自分の画面でだけ相手の作品・コメントを見えにくくし、相手には影響しません。ブロックはお互いの作品が一覧に出なくなり、いいね・コメント・フォローができなくなります。どちらも相手のユーザーページのメニューからでき、設定で解除できます。規約に反する作品は作品ページの「…」→「問題を報告する」、コメントはコメントの「問題を報告」から知らせてください。Discord など公開の場所に違反作品の URL を貼らず、通報機能を使ってください。対応の結果を個別にお知らせすることはできません。`,
      },
    ],
  },
]

export const findHelpSection = (id: string) =>
  HELP_SECTIONS.find((section) => section.id === id)

/** 前後の章（章のページの下のナビ） */
export const getAdjacentHelpSections = (id: string) => {
  const index = HELP_SECTIONS.findIndex((section) => section.id === id)
  return {
    prev: index > 0 ? HELP_SECTIONS[index - 1] : undefined,
    next:
      index >= 0 && index < HELP_SECTIONS.length - 1
        ? HELP_SECTIONS[index + 1]
        : undefined,
  }
}

/** 入口のページに出す「よくある質問」（top の順）。どの章の質問かも持つ */
export const TOP_HELP_FAQS = HELP_SECTIONS.flatMap((section) =>
  section.faqs
    .filter((faq) => faq.top !== undefined)
    .map((faq) => ({ ...faq, section })),
).sort((a, b) => (a.top ?? 0) - (b.top ?? 0))

/**
 * 以前のタブの名前（/help?tab=）や、以前の 1 ページ版の見出し（/help#coins）から、今のページ（/help/<id>）へ。
 * 今の章の id はそのままその章へ、faq は /help/faq へ
 */
export const LEGACY_TAB_TO_SECTION: Record<string, string> = {
  ...Object.fromEntries(
    HELP_SECTIONS.map((section) => [section.id, section.id]),
  ),
  faq: "faq",
  overview: "quickstart",
  registration: "quickstart",
  posting: "posting",
  features: "features",
  generation: "generation",
  community: "events",
  "pictor-chan": "pictor-chan",
  coins: "coins",
}
