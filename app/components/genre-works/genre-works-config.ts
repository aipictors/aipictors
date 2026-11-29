import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

export type GenreKey = "2d" | "2.5d" | "3d"

/** 画面の文言（表示するときに i18n._ で訳す） */
type Text = MessageDescriptor

export type GenreSectionKey = "tastes" | "ranking" | "classics"

export type GenreConfig = {
  key: GenreKey
  /** R18 の入口か（リンク先・作品の条件・構造化データが変わる） */
  isSensitive: boolean
  path: string
  style: IntrospectionEnum<"ImageStyle">
  /** テイスト切り替えの表示名 */
  label: Text
  /** テイスト切り替えの補足（スマホでは出さない） */
  subLabel: Text
  /** パンくずと構造化データの名前 */
  name: Text
  h1: Text
  lead: Text
  /** ファーストビューの画像の並べ方 */
  heroLayout: "mosaic" | "stagger" | "filmstrip"
  /** 背景のぼかしの色（Tailwind のクラス） */
  blobs: readonly [string, string]
  /** 人気作品カードの縦横比（Tailwind のクラス） */
  cardAspect: string
  /** 上から順に出すセクション（ジャンルごとに見せたいものを先に置く） */
  sectionOrder: readonly GenreSectionKey[]
  tastesTitle: Text
  tastesLead: Text
  /** テイスト別の入口。タグ名は実際に作品があるものだけを選ぶ */
  tastes: readonly { tag: string; description: Text }[]
  rankingTitle: Text
  rankingLead: Text
  classicsTitle: Text
  classicsLead: Text
  newTitle: Text
  howToTitle: Text
  howToLead: Text
  steps: readonly { title: Text; body: Text }[]
  /** /generation?prompts= で開く、試しやすいプロンプト */
  samplePrompts: readonly { label: Text; prompt: string }[]
  aboutTitle: Text
  about: readonly Text[]
  faqs: readonly { question: Text; answer: Text }[]
}

const FREE_ANSWER: Text = msg`はい。ログインすると毎日100フリーコインが届き、1日10枚まで無料で生成できます（1回1枚）。アプリのインストールは不要で、スマホ・PCのブラウザからそのまま使えます。`

export const GENRE_CONFIGS: Record<GenreKey, GenreConfig> = {
  "2d": {
    key: "2d",
    isSensitive: false,
    path: "/posts/2d",
    style: "ILLUSTRATION",
    label: msg`2D`,
    subLabel: msg`イラスト`,
    name: msg`2D AIイラスト`,
    h1: msg`2DのAIイラスト・アニメ調の作品`,
    lead: msg`アニメ調・イラスト調のAI作品を集めました。今週の人気作品やテイスト別のタグから好みの絵柄を見つけて、公開されているプロンプトを参考に自分でも作れます。`,
    heroLayout: "mosaic",
    blobs: ["bg-pink-400/20", "bg-violet-400/20"],
    cardAspect: "aspect-square",
    sectionOrder: ["tastes", "ranking", "classics"],
    tastesTitle: msg`絵柄・テーマから探す`,
    tastesLead: msg`かわいい系からかっこいい系まで、タグごとに作品を見られます`,
    tastes: [
      { tag: "ゆめかわ", description: msg`パステルのふんわり` },
      {
        tag: "ちびキャラ",
        description: msg`デフォルメのかわいさ`,
      },
      {
        tag: "猫耳",
        description: msg`定番の人気モチーフ`,
      },
      {
        tag: "魔法少女",
        description: msg`きらめく衣装と魔法`,
      },
      {
        tag: "ファンタジー",
        description: msg`剣と魔法の世界`,
      },
      { tag: "着物", description: msg`和の色合いと柄` },
      {
        tag: "風景",
        description: msg`人物なしの背景も`,
      },
      { tag: "SF", description: msg`未来都市と宇宙` },
    ],
    rankingTitle: msg`今週の人気 2D イラスト`,
    rankingLead: msg`この1週間に投稿された作品を、いいねの多い順に並べています（1人1作品）`,
    classicsTitle: msg`これまでに人気の 2D イラスト`,
    classicsLead: msg`投稿からの累計でいいねが多い作品です`,
    newTitle: msg`新着の 2D イラスト`,
    howToTitle: msg`アニメ調のAIイラストを作ってみる`,
    howToLead: msg`絵柄はモデルで大きく変わります。まずはプロンプトを1つ試してみましょう。`,
    steps: [
      {
        title: msg`アニメ系のモデルを選ぶ`,
        body: msg`SDXL・Illustrious 系のアニメモデルが選べます。迷ったら好きな作品のページで使われているモデルを見てみましょう。`,
      },
      {
        title: msg`絵柄の言葉を足す`,
        body: msg`「anime style」「pastel colors」など、絵柄や色を表す言葉を足すと狙いに近づきます。日本語の文章でも入力できます。`,
      },
      {
        title: msg`テイスト「イラスト」で投稿する`,
        body: msg`気に入った画像は、投稿画面でテイストを「イラスト」にして公開すると、このページに載ります。`,
      },
    ],
    samplePrompts: [
      {
        label: msg`パステルのちびドラゴン`,
        prompt:
          "cute chibi dragon, pastel colors, soft lighting, flower field, anime style, simple background",
      },
      {
        label: msg`雲の上のお城`,
        prompt:
          "fantasy castle above the clouds, sunset sky, detailed background, anime style, no humans",
      },
      {
        label: msg`桜と着物の女性`,
        prompt:
          "adult woman, cat ears, floral kimono, cherry blossoms, gentle smile, anime style, soft lighting",
      },
    ],
    aboutTitle: msg`2DのAIイラストとは`,
    about: [
      msg`このページの2Dは、投稿するときにテイスト「イラスト」が選ばれた作品です。線と塗りで描かれたアニメ調・イラスト調の画像が中心で、キャラクターから背景まで幅広く投稿されています。`,
      msg`「P」のマークが付いた作品はプロンプトが公開されています。作品ページで使われた言葉やモデルを確認して、自分の生成の参考にできます。`,
    ],
    faqs: [
      {
        question: msg`2Dの作品はどうやって分けていますか？`,
        answer: msg`投稿者が投稿時に選んだテイスト（イラスト・セミリアル・リアル）で分けています。「イラスト」を選んだ作品がこのページに並びます。`,
      },
      {
        question: msg`アニメ調のAIイラストはどう作りますか？`,
        answer: msg`画像生成ページでアニメ系のモデルを選び、作りたい内容をプロンプトに書いて生成します。公開されている作品のプロンプトを参考にすると近い絵柄を狙いやすくなります。`,
      },
      {
        question: msg`プロンプトは見られますか？`,
        answer: msg`投稿者が公開している作品は、作品ページで見られます。一覧の絞り込みで「プロンプト公開」を選ぶと、公開されている作品だけを表示できます。`,
      },
      {
        question: msg`無料で作れますか？`,
        answer: FREE_ANSWER,
      },
    ],
  },
  "2.5d": {
    key: "2.5d",
    isSensitive: false,
    path: "/posts/2.5d",
    style: "SEMI_REAL",
    label: msg`2.5D`,
    subLabel: msg`セミリアル`,
    name: msg`2.5D AIイラスト`,
    h1: msg`2.5D・セミリアルのAIイラスト`,
    lead: msg`アニメの表情と実写のような質感をあわせ持つ、2.5Dの作品を集めました。光や素材の描き込みが映える、絵画のような一枚を探せます。`,
    heroLayout: "stagger",
    blobs: ["bg-amber-400/20", "bg-rose-400/20"],
    cardAspect: "aspect-[4/5]",
    sectionOrder: ["ranking", "tastes", "classics"],
    tastesTitle: msg`世界観から探す`,
    tastesLead: msg`質感が活きるテーマをタグごとに見られます`,
    tastes: [
      {
        tag: "ファンタジー",
        description: msg`重厚な異世界`,
      },
      { tag: "騎士", description: msg`鎧の光沢と重み` },
      { tag: "魔女", description: msg`妖しい魔法の気配` },
      { tag: "着物", description: msg`布の質感と和の美` },
      {
        tag: "ダーク",
        description: msg`光と影のコントラスト`,
      },
      {
        tag: "サイバーパンク",
        description: msg`ネオンと機械`,
      },
      { tag: "異形", description: msg`人ならざるものたち` },
      { tag: "風景", description: msg`絵画のような景色` },
    ],
    rankingTitle: msg`今週の人気 2.5D 作品`,
    rankingLead: msg`この1週間に投稿された作品を、いいねの多い順に並べています（1人1作品）`,
    classicsTitle: msg`これまでに人気の 2.5D 作品`,
    classicsLead: msg`投稿からの累計でいいねが多い作品です`,
    newTitle: msg`新着の 2.5D 作品`,
    howToTitle: msg`セミリアルの質感を出してみる`,
    howToLead: msg`アニメ寄りとリアル寄りの間を探るのが2.5Dの楽しさです。`,
    steps: [
      {
        title: msg`好きな作品のモデルを確かめる`,
        body: msg`セミリアルはモデルごとの差が大きいので、好きな作品のページで使われているモデルを見て、同じものから試すのが近道です。`,
      },
      {
        title: msg`光と素材を言葉にする`,
        body: msg`「rim lighting」「silver armor」のように、光の当たり方や素材を書くと質感が出やすくなります。`,
      },
      {
        title: msg`テイスト「セミリアル」で投稿する`,
        body: msg`投稿画面でテイストを「セミリアル」にすると、このページに載ります。`,
      },
    ],
    samplePrompts: [
      {
        label: msg`銀の鎧の騎士`,
        prompt:
          "adult female knight, silver armor, rim lighting, cathedral, semi-realistic, painterly, detailed texture",
      },
      {
        label: msg`夜の森の魔女`,
        prompt:
          "adult witch, dark forest at night, glowing lantern, mist, semi-realistic, cinematic lighting",
      },
      {
        label: msg`ネオンの未来都市`,
        prompt:
          "cyberpunk city street, neon signs, rain reflections, semi-realistic, cinematic, no humans",
      },
    ],
    aboutTitle: msg`2.5D（セミリアル）とは`,
    about: [
      msg`2.5Dは、2Dのイラストと実写の中間にある表現です。Aipictors では、投稿するときにテイスト「セミリアル」が選ばれた作品をこのページに集めています。`,
      msg`肌や布、金属の質感を描き込みつつ、顔立ちはアニメに寄せた作品が多く、ファンタジーや和装のテーマとよく合います。`,
    ],
    faqs: [
      {
        question: msg`2.5Dとセミリアルは同じですか？`,
        answer: msg`Aipictors では同じものとして扱っています。投稿時のテイストで「セミリアル」が選ばれた作品が2.5Dとしてこのページに並びます。`,
      },
      {
        question: msg`2Dや3Dとの違いは何ですか？`,
        answer: msg`2Dは線と塗りのイラスト、3Dは写真のようなリアルな表現が中心です。2.5Dはその間で、イラストの雰囲気を残しながら立体感や質感を強めた作品です。`,
      },
      {
        question: msg`どのモデルを使えばいいですか？`,
        answer: msg`決まった正解はありません。好きな作品のページで使われているモデルを確認するか、モデル一覧で作例を見比べて選ぶのがおすすめです。`,
      },
      {
        question: msg`無料で作れますか？`,
        answer: FREE_ANSWER,
      },
    ],
  },
  "3d": {
    key: "3d",
    isSensitive: false,
    path: "/posts/3d",
    style: "REAL",
    label: msg`3D`,
    subLabel: msg`リアル`,
    name: msg`3D・実写風のAI画像`,
    h1: msg`3D・実写風のAI画像とAIフォト`,
    lead: msg`写真のようなAIフォトや3D調の作品を集めました。ポートレートやグラビア風、料理、夜景まで、光と空気感を楽しめる一枚を探せます。`,
    heroLayout: "filmstrip",
    blobs: ["bg-sky-400/20", "bg-teal-400/15"],
    cardAspect: "aspect-[3/4]",
    sectionOrder: ["ranking", "classics", "tastes"],
    tastesTitle: msg`被写体から探す`,
    tastesLead: msg`人物だけでなく、料理や動物、街の写真風の作品もあります`,
    tastes: [
      {
        tag: "ポートレート",
        description: msg`人物写真の定番`,
      },
      {
        tag: "グラビア",
        description: msg`雑誌のような一枚`,
      },
      {
        tag: "コスプレ",
        description: msg`衣装とキャラクター`,
      },
      { tag: "和服", description: msg`着物姿の写真風` },
      { tag: "夜景", description: msg`光がにじむ街` },
      { tag: "料理", description: msg`おいしそうな質感` },
      { tag: "猫", description: msg`毛並みまでリアルに` },
      { tag: "制服", description: msg`日常のひとコマ` },
    ],
    rankingTitle: msg`今週の人気 AIフォト`,
    rankingLead: msg`この1週間に投稿された作品を、いいねの多い順に並べています（1人1作品）`,
    classicsTitle: msg`これまでに人気の AIフォト`,
    classicsLead: msg`投稿からの累計でいいねが多い作品です`,
    newTitle: msg`新着の AIフォト・3D作品`,
    howToTitle: msg`写真のようなAI画像を作ってみる`,
    howToLead: msg`カメラで撮るつもりで、光とレンズを言葉にするのがコツです。`,
    steps: [
      {
        title: msg`リアル系のモデルを選ぶ`,
        body: msg`実写風はモデルで仕上がりが大きく変わります。人気の作品で使われているモデルを見て選ぶと失敗しにくくなります。`,
      },
      {
        title: msg`光とレンズを書く`,
        body: msg`「natural light」「35mm photo」「shallow depth of field」など、撮影の言葉を足すと写真らしさが出ます。`,
      },
      {
        title: msg`テイスト「リアル」で投稿する`,
        body: msg`投稿画面でテイストを「リアル」にすると、このページに載ります。芸能人や実在の人物の無断使用は禁止されているので、ガイドラインも確認してください。`,
      },
    ],
    samplePrompts: [
      {
        label: msg`雨の夜の街`,
        prompt:
          "city street at night, rain, neon reflections on wet asphalt, 35mm photo, cinematic, no humans",
      },
      {
        label: msg`木のテーブルのパスタ`,
        prompt:
          "homemade pasta on a wooden table, natural window light, close up, shallow depth of field, food photography",
      },
      {
        label: msg`ソファで眠る猫`,
        prompt:
          "orange cat sleeping on a sofa, morning sunlight, soft fur detail, 50mm photo, shallow depth of field",
      },
    ],
    aboutTitle: msg`3D・実写風のAI画像とは`,
    about: [
      msg`このページの3Dは、投稿するときにテイスト「リアル」が選ばれた作品です。写真のように見えるAIフォトを中心に、3DCG調の作品も含まれます。`,
      msg`ここで見られるのは全年齢の作品だけです。ポートレートやAIグラビアのほか、料理や動物、街並みなど、人物以外の作品もタグから探せます。`,
    ],
    faqs: [
      {
        question: msg`ここでの「3D」は3DCGのことですか？`,
        answer: msg`3DCGだけではありません。投稿時にテイスト「リアル」が選ばれた作品をまとめているので、写真のようなAIフォトが多く、3DCG調の作品も含まれます。`,
      },
      {
        question: msg`AIグラビアの作品は見られますか？`,
        answer: msg`全年齢の作品であれば、このページや「グラビア」「ポートレート」のタグから見られます。`,
      },
      {
        question: msg`写真のように作るコツはありますか？`,
        answer: msg`リアル系のモデルを選び、「natural light」「35mm photo」など光やカメラの言葉をプロンプトに足すと写真らしくなります。人気の作品で公開されているプロンプトも参考になります。`,
      },
      {
        question: msg`実在の人物に似せた画像は投稿できますか？`,
        answer: msg`芸能人や実在の人物の無断使用はガイドラインで禁止しています。投稿の前にガイドラインを確認してください。`,
      },
      {
        question: msg`無料で作れますか？`,
        answer: FREE_ANSWER,
      },
    ],
  },
}

export const GENRE_KEYS: readonly GenreKey[] = ["2d", "2.5d", "3d"]

const R18_RANKING_LEAD: Text = msg`この1週間に投稿された作品を、いいねの多い順に並べています（1人1作品）`

const R18_CLASSICS_LEAD: Text = msg`投稿からの累計でいいねが多い作品です`

const R18_TASTES_LEAD: Text = msg`人気の作品によく付いているタグから探せます`

const R18_FAQS: GenreConfig["faqs"] = [
  {
    question: msg`このページは誰が見られますか？`,
    answer: msg`18歳以上の方だけがご覧いただけます。18歳未満の方はご利用いただけません。`,
  },
  {
    question: msg`人前で開くときに画像を隠せますか？`,
    answer: msg`画面右下の目のボタンで、作品の画像をまとめてぼかせます。設定はこの端末に記憶されます。`,
  },
  {
    question: msg`投稿のときに気をつけることは？`,
    answer: msg`年齢区分を正しく設定してください。児童の性的搾取を示唆する内容や、実在の人物の無断使用は禁止しています。詳しくはR18規約とガイドラインをご確認ください。`,
  },
]

const R18_STEPS: GenreConfig["steps"] = [
  {
    title: msg`好きな作品のモデルを確かめる`,
    body: msg`作品ページで使われているモデルやプロンプトが公開されていれば、同じものから試せます。`,
  },
  {
    title: msg`生成して選ぶ`,
    body: msg`何枚か作って、気に入ったものを選びましょう。ガイドラインに沿った内容で作成してください。`,
  },
  {
    title: msg`年齢区分を R18 にして投稿する`,
    body: msg`投稿画面で年齢区分を R18 に、テイストを選んで公開すると、このページに載ります。`,
  },
]

/** R18 の入口の文章。タグは作品のデータから選ぶので固定で持たない */
const toR18GenreConfig = (
  key: GenreKey,
  texts: Pick<
    GenreConfig,
    | "name"
    | "h1"
    | "lead"
    | "rankingTitle"
    | "classicsTitle"
    | "newTitle"
    | "aboutTitle"
    | "about"
  >,
): GenreConfig => ({
  ...GENRE_CONFIGS[key],
  ...texts,
  isSensitive: true,
  blobs: ["bg-rose-500/15", "bg-fuchsia-500/15"],
  sectionOrder: ["ranking", "tastes", "classics"],
  tastes: [],
  tastesTitle: msg`人気のタグから探す`,
  tastesLead: R18_TASTES_LEAD,
  rankingLead: R18_RANKING_LEAD,
  classicsLead: R18_CLASSICS_LEAD,
  howToTitle: msg`自分でも作ってみる`,
  howToLead: msg`公開されているモデルやプロンプトを参考にできます。`,
  steps: R18_STEPS,
  samplePrompts: [],
  faqs: R18_FAQS,
})

const R18_GENRE_CONFIGS: Record<GenreKey, GenreConfig> = {
  "2d": toR18GenreConfig("2d", {
    name: msg`R18 2D AIイラスト`,
    h1: msg`R18 2DのAIイラスト`,
    lead: msg`18歳以上の方向けの、アニメ調・イラスト調の作品を集めました。今週の人気作品やタグから探せます。`,
    rankingTitle: msg`今週の人気 R18 イラスト`,
    classicsTitle: msg`これまでに人気の R18 イラスト`,
    newTitle: msg`新着の R18 イラスト`,
    aboutTitle: msg`このページについて`,
    about: [
      msg`投稿するときに年齢区分 R18、テイスト「イラスト」が選ばれた作品を集めています。`,
      msg`「P」のマークが付いた作品はプロンプトが公開されています。投稿にはガイドラインとR18規約が適用されます。`,
    ],
  }),
  "2.5d": toR18GenreConfig("2.5d", {
    name: msg`R18 2.5D AIイラスト`,
    h1: msg`R18 2.5D・セミリアルのAIイラスト`,
    lead: msg`18歳以上の方向けの、イラストと実写の中間にあるセミリアルの作品を集めました。今週の人気作品やタグから探せます。`,
    rankingTitle: msg`今週の人気 R18 2.5D 作品`,
    classicsTitle: msg`これまでに人気の R18 2.5D 作品`,
    newTitle: msg`新着の R18 2.5D 作品`,
    aboutTitle: msg`このページについて`,
    about: [
      msg`投稿するときに年齢区分 R18、テイスト「セミリアル」が選ばれた作品を集めています。`,
      msg`「P」のマークが付いた作品はプロンプトが公開されています。投稿にはガイドラインとR18規約が適用されます。`,
    ],
  }),
  "3d": toR18GenreConfig("3d", {
    name: msg`R18 AIフォト`,
    h1: msg`R18 3D・実写風のAI画像`,
    lead: msg`18歳以上の方向けの、写真のようなAIフォトや3D調の作品を集めました。登場するのはAIが作った架空の人物です。今週の人気作品やタグから探せます。`,
    rankingTitle: msg`今週の人気 R18 AIフォト`,
    classicsTitle: msg`これまでに人気の R18 AIフォト`,
    newTitle: msg`新着の R18 AIフォト・3D作品`,
    aboutTitle: msg`このページについて`,
    about: [
      msg`投稿するときに年齢区分 R18、テイスト「リアル」が選ばれた作品を集めています。`,
      msg`芸能人や実在の人物の無断使用は禁止しています。見つけた場合は作品ページから通報してください。`,
    ],
  }),
}

export const toGenreConfig = (key: GenreKey, isSensitive: boolean) =>
  isSensitive ? R18_GENRE_CONFIGS[key] : GENRE_CONFIGS[key]
