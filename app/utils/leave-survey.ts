/**
 * 解約・退会の理由のアンケート（主な理由 + 理由ごとの追加質問 + 詳しい説明。追加質問と詳しい説明はどの理由でも必須）
 * - 保存は aipictors-api（解約: subscription_cancel_reasons.details、退会: account_leave_reasons）。形は lib/leave-survey.ts の sanitizeLeaveDetails
 * - アプリ（aipictors/app の lib/v2/settings/leave_survey.dart）も同じ値を使う。値（value）は集計に使うので変えない。文言は変えてよい
 * - 理由を分けるときは新しい値を作り、古い値は LEGACY_QUALITY_REASON のように集計の表示用に残す（品質と不具合は 11/27 に quality → image_quality / bugs に分けた）
 */

import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

type Text = MessageDescriptor

export type LeaveSurveyOption = { value: string; label: Text }

export type LeaveSurveyGroup = {
  id: string
  question: Text
  options: LeaveSurveyOption[]
  /** ほかの質問でこの選択肢を選んだときだけ出す */
  showIf?: { group: string; value: string }
}

export type LeaveSurveyReason = {
  value: string
  label: Text
  groups: LeaveSurveyGroup[]
  /** 理由の詳しい説明の欄（required なら minLength 文字以上で送れる） */
  text?: { label: Text; placeholder: Text; required?: boolean }
  /** やめなくても解決できる方法の案内（showIf があればその選択肢を選んだときだけ） */
  hints?: LeaveSurveyHint[]
}

export type LeaveSurveyHint = {
  text: Text
  links?: { to: string; label: Text }[]
  showIf?: { group: string; value: string }
}

export type LeaveSurveyKind = "subscription" | "account"

export type LeaveSurveyAnswer = {
  reason: string | null
  choices: Record<string, string[]>
  text: string
  improvement: string
}

/** 理由の詳しい説明（必須）の最低文字数 */
export const LEAVE_SURVEY_MIN_TEXT = 10

export const emptyLeaveSurveyAnswer = (): LeaveSurveyAnswer => ({
  reason: null,
  choices: {},
  text: "",
  improvement: "",
})

/** 機能の選択肢（品質・不具合の「どの機能で」） */
const FEATURE_OPTIONS: LeaveSurveyOption[] = [
  { value: "txt2img", label: msg`ふつうの生成` },
  { value: "img2img", label: msg`画像から生成（i2i）` },
  { value: "inpaint", label: msg`部分修正（インペイント）` },
  {
    value: "upscale",
    label: msg`高画質化・高解像度`,
  },
  {
    value: "controlnet",
    label: msg`ポーズ指定（ControlNet）`,
  },
  { value: "lora", label: msg`LoRA・みんなのモデル` },
  {
    value: "special_model",
    label: msg`Flux・Gemini などの特別なモデル`,
  },
  { value: "mosaic", label: msg`自動モザイク` },
  { value: "post", label: msg`投稿・作品ページ` },
]

/** 絵の仕上がり（品質）。不具合（BUG_GROUPS）とは別に聞く */
const IMAGE_QUALITY_GROUPS: LeaveSurveyGroup[] = [
  {
    id: "problem",
    question: msg`どんなところが気になりましたか？`,
    options: [
      {
        value: "face_hand",
        label: msg`顔・手・体が崩れる`,
      },
      {
        value: "style",
        label: msg`画風・絵柄が好みと違う`,
      },
      {
        value: "prompt",
        label: msg`プロンプト通りにならない`,
      },
      {
        value: "low_res",
        label: msg`画質が粗い・ぼやける`,
      },
      {
        value: "same",
        label: msg`似た絵ばかり出る`,
      },
      {
        value: "worse_than",
        label: msg`ほかのサービスより見劣りする`,
      },
      {
        value: "no_model",
        label: msg`欲しいモデル・LoRA がない`,
      },
    ],
  },
  {
    id: "genre",
    question: msg`どんな絵を作りたかったですか？`,
    options: [
      { value: "anime", label: msg`アニメ・イラスト調` },
      { value: "real", label: msg`リアル・写真風` },
      {
        value: "character",
        label: msg`特定のキャラクター`,
      },
      { value: "scenery", label: msg`背景・風景` },
      { value: "r18", label: msg`R-18` },
      {
        value: "other_genre",
        label: msg({ message: `その他`, context: "Other" }),
      },
    ],
  },
  {
    id: "feature",
    question: msg`どの機能・モデルで気になりましたか？`,
    options: [
      ...FEATURE_OPTIONS.filter((option) => option.value !== "post"),
      {
        value: "unknown",
        label: msg`分からない・全体的に`,
      },
    ],
  },
]

/** 不具合（エラー・動かない）。どこで・どの端末で・どれくらいの頻度かまで聞く */
const BUG_GROUPS: LeaveSurveyGroup[] = [
  {
    id: "symptom",
    question: msg`どんな不具合でしたか？`,
    options: [
      {
        value: "gen_error",
        label: msg`エラーで生成が失敗する`,
      },
      {
        value: "stuck",
        label: msg`生成が終わらない・途中で止まる`,
      },
      {
        value: "coin_lost",
        label: msg`コインが減ったのに画像が出ない`,
      },
      {
        value: "no_image",
        label: msg`画像が表示されない・保存できない`,
      },
      {
        value: "ui_broken",
        label: msg`画面が崩れる・ボタンが反応しない`,
      },
      {
        value: "app_crash",
        label: msg`アプリが落ちる・固まる`,
      },
      {
        value: "login_pay",
        label: msg`ログイン・支払いがうまくいかない`,
      },
      {
        value: "post_fail",
        label: msg`投稿・編集ができない`,
      },
    ],
  },
  {
    id: "feature",
    question: msg`どの機能で起きましたか？`,
    options: [
      ...FEATURE_OPTIONS,
      { value: "payment", label: msg`支払い・プラン` },
      {
        value: "other_feature",
        label: msg({ message: `その他`, context: "Other" }),
      },
    ],
  },
  {
    id: "device",
    question: msg`どの端末で使っていましたか？`,
    options: [
      {
        value: "pc_browser",
        label: msg`パソコンのブラウザ`,
      },
      {
        value: "phone_browser",
        label: msg`スマホのブラウザ`,
      },
      { value: "ios_app", label: msg`iPhone アプリ` },
      { value: "android_app", label: msg`Android アプリ` },
    ],
  },
  {
    id: "frequency",
    question: msg`どれくらい起きましたか？`,
    options: [
      { value: "every_time", label: msg`毎回` },
      { value: "often", label: msg`よく起きる` },
      { value: "sometimes", label: msg`ときどき` },
      { value: "once", label: msg`1〜2回だけ` },
    ],
  },
]

const IMAGE_QUALITY_REASON: LeaveSurveyReason = {
  value: "image_quality",
  label: msg`生成した絵の品質が合わなかった`,
  groups: IMAGE_QUALITY_GROUPS,
  text: {
    label: msg`作りたかった絵と、実際の仕上がりの違いを教えてください`,
    placeholder: msg`例: アニメ調の全身絵で、指が6本になることが多い`,
    required: true,
  },
}

const BUG_REASON: LeaveSurveyReason = {
  value: "bugs",
  label: msg`不具合・エラーで使えなかった`,
  groups: BUG_GROUPS,
  text: {
    label: msg`どの画面で何をしたら、どうなりましたか（エラーの文があれば）`,
    placeholder: msg`例: スマホで高画質化を押すと「生成に失敗しました」と出て、コインだけ減った`,
    required: true,
  },
}

/** 11/27 までの「生成の品質・不具合が気になった」（品質と不具合を分ける前）。集計の表示だけに使う */
const LEGACY_QUALITY_REASON: LeaveSurveyReason = {
  value: "quality",
  label: msg`品質・不具合（分ける前の回答）`,
  groups: [
    {
      id: "problem",
      question: msg`どんなところが気になりましたか？`,
      options: [
        { value: "face_hand", label: msg`顔や手が崩れる` },
        { value: "errors", label: msg`エラーで失敗した` },
        { value: "style", label: msg`画風が合わない` },
        {
          value: "prompt",
          label: msg({
            message: `プロンプト通りにならない`,
            context: "Prompt",
          }),
        },
        { value: "wait", label: msg`待ち時間が長い` },
        { value: "feature", label: msg`特定の機能がうまく動かない` },
      ],
    },
    {
      id: "feature",
      question: msg`どの機能ですか？`,
      options: [
        ...FEATURE_OPTIONS,
        {
          value: "other_feature",
          label: msg({ message: `その他`, context: "Other" }),
        },
      ],
    },
  ],
}

const SERVICE_GROUPS: LeaveSurveyGroup[] = [
  {
    id: "dest",
    question: msg`どこに移りますか？`,
    options: [
      { value: "novelai", label: msg`NovelAI` },
      { value: "nijijourney", label: msg`にじジャーニー` },
      { value: "midjourney", label: msg`Midjourney` },
      {
        value: "local",
        label: msg`自分の PC（WebUI・ComfyUI など）`,
      },
      { value: "pixai", label: msg`PixAI` },
      { value: "tensor", label: msg`Tensor.Art` },
      { value: "seaart", label: msg`SeaArt` },
      {
        value: "chatgpt",
        label: msg`ChatGPT・Gemini などの画像生成`,
      },
      {
        value: "other_dest",
        label: msg({ message: `その他`, context: "Other" }),
      },
    ],
  },
  {
    id: "why",
    question: msg`そちらのどこが良かったですか？`,
    options: [
      { value: "quality_better", label: msg`絵の品質` },
      { value: "cheaper", label: msg`料金が安い` },
      {
        value: "models",
        label: msg`モデル・LoRA が多い`,
      },
      { value: "freedom", label: msg`制限が少ない` },
      { value: "speed", label: msg`速い` },
      {
        value: "community",
        label: msg`投稿・交流の場がある`,
      },
      {
        value: "friends",
        label: msg`知り合いが使っている`,
      },
    ],
  },
]

const SERVICE_TEXT: LeaveSurveyReason["text"] = {
  label: msg`移る先のサービス名と、そちらを選んだ理由を教えてください`,
  placeholder: msg`例: ○○。同じ値段で新しいモデルが使える`,
  required: true,
}

/** 理由の詳しい説明（すべての理由で必須） */
const detailText = (
  label: Text,
  placeholder: Text,
): LeaveSurveyReason["text"] => ({ label, placeholder, required: true })

const PRICE_OK_GROUP: LeaveSurveyGroup = {
  id: "price_ok",
  question: msg`月いくらなら続けたいですか？`,
  options: [
    { value: "jpy300", label: msg`300円くらい` },
    { value: "jpy500", label: msg`500円くらい` },
    { value: "jpy1000", label: msg`1,000円くらい` },
    { value: "jpy2000", label: msg`2,000円くらい` },
    {
      value: "not_price",
      label: msg`値段の問題ではない`,
    },
  ],
}

/** サブスクの解約（値は aipictors-api の CANCEL_REASONS） */
/** 名前・ID は作り直さなくても変えられる（退会理由: 本名で登録してしまった など） */
const RENAME_HINT: LeaveSurveyHint = {
  text: msg`表示名・アイコンはプロフィール設定、ユーザIDはアカウント設定から、アカウントを残したまま変えられます。`,
  links: [
    { to: "/settings/profile", label: msg`プロフィール設定` },
    { to: "/settings/account/login", label: msg`ユーザIDを変える` },
  ],
}

/** ログインの方法を増やせば同じアカウントに入れる（退会理由: 別のブラウザに移る・連携先が分からず別のアカウントを作った など） */
const LOGIN_METHOD_HINT: LeaveSurveyHint = {
  text: msg`ログインの方法が分からなくなったときや、別のブラウザ・端末で使いたいときは、アカウント設定の「SNS紐付け」で Google・X・メールを紐付けると、どの方法でも同じアカウントに入れます。`,
  links: [{ to: "/settings/account", label: msg`ログイン・パスワード・退会` }],
}

/** 使い方の案内（退会理由: 使い方が分からない） */
const HOW_TO_HINT: LeaveSurveyHint = {
  text: msg`画像生成の使い方は、ヘルプとガイドにまとめています。`,
  links: [
    { to: "/help/generation", label: msg`生成の使い方` },
    { to: "/guides", label: msg`ガイド` },
  ],
}

export const SUBSCRIPTION_LEAVE_REASONS: LeaveSurveyReason[] = [
  {
    value: "not_using",
    hints: [{ ...HOW_TO_HINT, showIf: { group: "why", value: "how_to" } }],
    label: msg`あまり使わなかった`,
    text: detailText(
      msg`使わなくなった理由を具体的に教えてください`,
      msg`例: 仕事が忙しく、週末に少し触っただけだった`,
    ),
    groups: [
      {
        id: "why",
        question: msg`あてはまるものを選んでください`,
        options: [
          { value: "no_time", label: msg`時間がなかった` },
          {
            value: "how_to",
            label: msg`使い方が分からなかった`,
          },
          {
            value: "not_as_expected",
            label: msg`思った絵が出なかった`,
          },
          {
            value: "no_model",
            label: msg`欲しいモデル・画風がなかった`,
          },
          {
            value: "for_posting",
            label: msg`投稿・閲覧が目的だった`,
          },
          {
            value: "forgot",
            label: msg`加入していたのを忘れていた`,
          },
        ],
      },
    ],
  },
  {
    value: "coins",
    label: msg`コインが足りなかった`,
    text: detailText(
      msg`どの機能を、どれくらい使うと足りなくなりましたか`,
      msg`例: 高画質化を1日20回ほど使うと昼にはなくなる`,
    ),
    groups: [
      {
        id: "why",
        question: msg`どんなときに足りませんでしたか？`,
        options: [
          {
            value: "daily_short",
            label: msg`毎日のコインがすぐなくなる`,
          },
          {
            value: "hires_cost",
            label: msg`高画質化・高解像度のコインが重い`,
          },
          {
            value: "special_model_cost",
            label: msg`Flux・Gemini などのコインが重い`,
          },
          {
            value: "buy_expensive",
            label: msg`コインを買い足すのが高い`,
          },
        ],
      },
      PRICE_OK_GROUP,
    ],
  },
  {
    value: "price",
    label: msg`料金が高い`,
    text: detailText(
      msg`具体的に教えてください（比べたサービスや、続けられる金額など）`,
      msg`例: 他社は同じ値段で生成し放題。月500円なら続けたい`,
    ),
    groups: [
      {
        id: "why",
        question: msg`あてはまるものを選んでください`,
        options: [
          {
            value: "budget",
            label: msg`今は出費を減らしたい`,
          },
          {
            value: "value",
            label: msg`内容に対して高い`,
          },
          {
            value: "compare",
            label: msg`ほかのサービスより高い`,
          },
          {
            value: "discount",
            label: msg`年払い・割引があれば続けた`,
          },
        ],
      },
      PRICE_OK_GROUP,
    ],
  },
  IMAGE_QUALITY_REASON,
  BUG_REASON,
  {
    value: "slow",
    label: msg`生成が遅い・待ち時間が長い`,
    text: detailText(
      msg`いつ・どのモデルで・どれくらい待ちましたか`,
      msg`例: 夜21時ごろ、SDXL で1枚に5分以上かかった`,
    ),
    groups: [
      {
        id: "when",
        question: msg`どんなときに遅いと感じましたか？`,
        options: [
          { value: "always", label: msg`いつも` },
          {
            value: "peak",
            label: msg`夜など混む時間`,
          },
          {
            value: "hires",
            label: msg`高解像度・特定のモデルのとき`,
          },
          {
            value: "queue",
            label: msg`順番待ちが長い`,
          },
        ],
      },
      {
        id: "acceptable",
        question: msg`1 回の生成で待てるのはどれくらいですか？`,
        options: [
          { value: "wait_30s", label: msg`30秒くらい` },
          { value: "wait_1m", label: msg`1分くらい` },
          { value: "wait_3m", label: msg`3分くらい` },
        ],
      },
    ],
  },
  {
    value: "one_month",
    label: msg`1か月だけ使うつもりだった`,
    text: detailText(
      msg`この1か月で何を作りましたか・また使うとしたらどんなときですか`,
      msg`例: イベント用に10枚作った。新しいモデルが来たらまた入りたい`,
    ),
    groups: [
      {
        id: "purpose",
        question: msg`何のために使いましたか？`,
        options: [
          { value: "trial", label: msg`お試し` },
          {
            value: "event",
            label: msg`イベント・企画に参加するため`,
          },
          {
            value: "project",
            label: msg`作品・同人誌などの制作のため`,
          },
          {
            value: "specific_model",
            label: msg`特定のモデル・機能を使うため`,
          },
          {
            value: "bonus",
            label: msg`コイン・特典のため`,
          },
        ],
      },
      {
        id: "comeback",
        question: msg`また使うとしたら、何があればいいですか？`,
        options: [
          {
            value: "new_models",
            label: msg`新しいモデルが増えたら`,
          },
          {
            value: "campaign",
            label: msg`割引・キャンペーン`,
          },
          { value: "event", label: msg`次のイベント` },
          {
            value: "feature",
            label: msg`欲しい機能が増えたら`,
          },
          {
            value: "short_plan",
            label: msg`数日だけのプラン`,
          },
          {
            value: "no_plan",
            label: msg`今のところ予定はない`,
          },
        ],
      },
    ],
  },
  {
    value: "other_service",
    label: msg`ほかのサービスに移る`,
    groups: SERVICE_GROUPS,
    text: SERVICE_TEXT,
  },
  {
    value: "other",
    label: msg({ message: `その他`, context: "Something else" }),
    groups: [],
    text: {
      label: msg`理由を教えてください`,
      placeholder: msg`例: しばらく忙しくなるため`,
      required: true,
    },
  },
]

/** アカウントの退会・一時停止（値は aipictors-api の ACCOUNT_LEAVE_REASONS） */
export const ACCOUNT_LEAVE_REASONS: LeaveSurveyReason[] = [
  {
    value: "not_using",
    hints: [{ ...HOW_TO_HINT, showIf: { group: "why", value: "hard_to_use" } }],
    label: msg`あまり使わなくなった`,
    text: detailText(
      msg({
        message: `使わなくなった理由を具体的に教えてください`,
        context: "Tell us more about why you stopped using it",
      }),
      msg`例: 仕事が忙しく、しばらく創作できない`,
    ),
    groups: [
      {
        id: "why",
        question: msg`あてはまるものを選んでください`,
        options: [
          { value: "no_time", label: msg`時間がない` },
          {
            value: "lost_interest",
            label: msg`AI イラストへの興味が薄れた`,
          },
          {
            value: "hard_to_use",
            label: msg`使い方が分かりにくい`,
          },
          {
            value: "only_generate",
            label: msg`生成だけで十分だった`,
          },
        ],
      },
    ],
  },
  {
    value: "privacy",
    hints: [RENAME_HINT],
    label: msg`身バレ・個人情報が心配`,
    text: detailText(
      msg`差し支えない範囲で、心配なことを具体的に教えてください`,
      msg`例: 職場の人にアカウントを見つけられた`,
    ),
    groups: [
      {
        id: "what",
        question: msg`どんなことが心配ですか？`,
        options: [
          {
            value: "known",
            label: msg`知り合いに見られたくない`,
          },
          {
            value: "works_public",
            label: msg`作品を公開したままにしたくない`,
          },
          {
            value: "ai_use",
            label: msg`AI を使っていると知られたくない`,
          },
          {
            value: "data",
            label: msg`データの扱いが心配`,
          },
        ],
      },
    ],
  },
  {
    value: "harassment",
    label: msg`嫌なコメント・やりとりがあった`,
    groups: [
      {
        id: "what",
        question: msg`どこでありましたか？`,
        options: [
          { value: "comments", label: msg`コメント` },
          { value: "messages", label: msg`メッセージ` },
          { value: "requests", label: msg`リクエスト` },
          {
            value: "repost",
            label: msg`無断転載・なりすまし`,
          },
          {
            value: "outside",
            label: msg`サイトの外（SNS など）`,
          },
        ],
      },
    ],
    text: detailText(
      msg`差し支えない範囲で、状況を教えてください（運営で確認して対応します）`,
      msg`例: 投稿のたびに同じ人から嫌なコメントが来る`,
    ),
  },
  {
    value: "community",
    label: msg`サイトの雰囲気・ルールが合わない`,
    text: detailText(
      msg`どんなところが合わなかったか、具体的に教えてください`,
      msg`例: ランキングが同じ人ばかりで見る気がしない`,
    ),
    groups: [
      {
        id: "what",
        question: msg`どんなところですか？`,
        options: [
          {
            value: "rules",
            label: msg`ルール・審査が厳しい`,
          },
          {
            value: "r18",
            label: msg`R-18 作品が目に入る`,
          },
          {
            value: "ranking",
            label: msg`ランキング・推しの雰囲気`,
          },
          {
            value: "low_quality",
            label: msg`作品の質が合わない`,
          },
          { value: "ads", label: msg`広告が多い` },
        ],
      },
    ],
  },
  {
    value: "not_popular",
    label: msg`作品を見てもらえない・反応が少ない`,
    text: detailText(
      msg`どんな作品を、どれくらい投稿していましたか`,
      msg`例: 週3枚ほどアニメ調を投稿して、いいねは毎回1〜2`,
    ),
    groups: [
      {
        id: "why",
        question: msg`あてはまるものを選んでください`,
        options: [
          { value: "few_views", label: msg`閲覧が少ない` },
          {
            value: "few_likes",
            label: msg`いいね・コメントが少ない`,
          },
          {
            value: "ranking",
            label: msg`ランキングに載らない`,
          },
          {
            value: "discover",
            label: msg`見つけてもらう方法が分からない`,
          },
        ],
      },
    ],
  },
  IMAGE_QUALITY_REASON,
  BUG_REASON,
  {
    value: "cost",
    label: msg`料金・コインが合わない`,
    text: detailText(
      msg`具体的に教えてください（足りない機能や、払える金額など）`,
      msg`例: 無料のコインでは1日5枚しか作れない`,
    ),
    groups: [
      {
        id: "what",
        question: msg`あてはまるものを選んでください`,
        options: [
          {
            value: "plan",
            label: msg`有料プランが高い`,
          },
          {
            value: "coins",
            label: msg`コインがすぐなくなる`,
          },
          {
            value: "free_less",
            label: msg`無料でできることが少ない`,
          },
        ],
      },
    ],
  },
  {
    value: "other_service",
    label: msg`ほかのサービスに移る`,
    groups: SERVICE_GROUPS,
    text: SERVICE_TEXT,
  },
  {
    value: "new_account",
    hints: [
      { ...RENAME_HINT, showIf: { group: "why", value: "rename" } },
      LOGIN_METHOD_HINT,
    ],
    label: msg`アカウントを作り直したい`,
    text: detailText(
      msg`作り直したい理由を具体的に教えてください`,
      msg`例: 名前を変えたいが、ID を変える方法が分からない`,
    ),
    groups: [
      {
        id: "why",
        question: msg`あてはまるものを選んでください`,
        options: [
          {
            value: "rename",
            label: msg`名前・ID を変えたい`,
          },
          {
            value: "fresh",
            label: msg`作品を整理して始め直したい`,
          },
          {
            value: "merge",
            label: msg`別のアカウントにまとめたい`,
          },
        ],
      },
    ],
  },
  {
    value: "other",
    hints: [LOGIN_METHOD_HINT],
    label: msg({ message: `その他`, context: "Something else" }),
    groups: [],
    text: {
      label: msg`理由を教えてください`,
      placeholder: msg`例: しばらく創作から離れるため`,
      required: true,
    },
  },
]

export const leaveSurveyReasons = (kind: LeaveSurveyKind) =>
  kind === "subscription" ? SUBSCRIPTION_LEAVE_REASONS : ACCOUNT_LEAVE_REASONS

/** 今の答えで出す案内（showIf の条件を満たすものだけ） */
export const visibleLeaveSurveyHints = (
  reason: LeaveSurveyReason | undefined,
  choices: Record<string, string[]>,
) =>
  (reason?.hints ?? []).filter(
    (hint) =>
      !hint.showIf ||
      (choices[hint.showIf.group] ?? []).includes(hint.showIf.value),
  )

/** 今の答えで出す追加質問（showIf の条件を満たすものだけ） */
export const visibleLeaveSurveyGroups = (
  reason: LeaveSurveyReason | undefined,
  choices: Record<string, string[]>,
) =>
  (reason?.groups ?? []).filter(
    (group) =>
      !group.showIf ||
      (choices[group.showIf.group] ?? []).includes(group.showIf.value),
  )

/** まだ答えていないもの（追加質問はどれも 1 つ以上、詳しい説明は LEAVE_SURVEY_MIN_TEXT 文字以上が必須） */
export const leaveSurveyMissing = (
  kind: LeaveSurveyKind,
  answer: LeaveSurveyAnswer,
) => {
  const reason = leaveSurveyReasons(kind).find(
    (item) => item.value === answer.reason,
  )
  if (!reason) return { reason: true, groups: [] as string[], text: false }
  return {
    reason: false,
    groups: visibleLeaveSurveyGroups(reason, answer.choices)
      .filter((group) => (answer.choices[group.id] ?? []).length === 0)
      .map((group) => group.id),
    text:
      reason.text?.required === true &&
      answer.text.trim().length < LEAVE_SURVEY_MIN_TEXT,
  }
}

/** 送れる状態か（理由を選び、追加質問にすべて答え、詳しい説明を書いた） */
export const isLeaveSurveyComplete = (
  kind: LeaveSurveyKind,
  answer: LeaveSurveyAnswer,
) => {
  const missing = leaveSurveyMissing(kind, answer)
  return !missing.reason && missing.groups.length === 0 && !missing.text
}

/** aipictors-api に送る details（見えていない質問の答えは送らない） */
export const toLeaveSurveyDetails = (
  kind: LeaveSurveyKind,
  answer: LeaveSurveyAnswer,
) => {
  const reason = leaveSurveyReasons(kind).find(
    (item) => item.value === answer.reason,
  )
  const choices: Record<string, string[]> = {}
  for (const group of visibleLeaveSurveyGroups(reason, answer.choices)) {
    const picked = answer.choices[group.id] ?? []
    if (picked.length > 0) choices[group.id] = picked
  }
  return {
    choices,
    text: reason?.text ? answer.text.trim().slice(0, 500) : "",
    improvement: answer.improvement.trim().slice(0, 1000),
    source: "web",
  }
}

/** 集計の表示用: 今の理由に加えて、選択肢から外した古い理由も探す */
const findReasonForLabel = (kind: LeaveSurveyKind, reasonValue: string) =>
  [...leaveSurveyReasons(kind), LEGACY_QUALITY_REASON].find(
    (item) => item.value === reasonValue,
  )

/** 集計の表示用: 理由の追加質問（古い理由も含む） */
export const leaveSurveyGroupsForLabel = (
  kind: LeaveSurveyKind,
  reasonValue: string,
) => findReasonForLabel(kind, reasonValue)?.groups ?? []

/** 集計の表示用: 理由・質問・選択肢の値から日本語の文言 */
export const leaveSurveyLabel = (
  kind: LeaveSurveyKind,
  reasonValue: string,
  groupId?: string,
  optionValue?: string,
) => {
  const reason = findReasonForLabel(kind, reasonValue)
  if (!groupId) return reason?.label.message ?? reasonValue
  const group = reason?.groups.find((item) => item.id === groupId)
  if (!optionValue) return group?.question.message ?? groupId
  return (
    group?.options.find((item) => item.value === optionValue)?.label.message ??
    optionValue
  )
}
