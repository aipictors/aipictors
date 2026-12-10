import type { GuideBlock } from "~/lib/guides/guide-types"
import {
  NEGATIVE_KEYWORD_CATEGORIES,
  PROMPT_KEYWORD_CATEGORIES,
} from "~/routes/($lang).generation._index/utils/prompt-keyword-catalog"

/**
 * 解説記事「Danbooru タグ一覧」（danbooru-tags）の本文。
 * タグは生成画面の「キーワードから選ぶ」と同じキーワード集（prompt-keyword-catalog.ts）から取るので、
 * キーワード集を直すと記事も変わる
 */

/** 記事に載せるカテゴリと、その見出し・説明 */
type TagSection = {
  categoryId: string
  count: number
  ja: { heading: string; text: string }
  en: { heading: string; text: string }
}

const TAG_SECTIONS: TagSection[] = [
  {
    categoryId: "quality",
    count: 17,
    ja: {
      heading: "品質のタグ",
      text: "先頭に置くことが多いタグです。amazing quality・very aesthetic・newest は Illustrious 系、score_9 などは Pony 系で推奨されることが多い書き方です。",
    },
    en: {
      heading: "Quality tags",
      text: "Usually placed at the very start of the prompt. amazing quality, very aesthetic and newest are commonly recommended for Illustrious-based models; score_9, score_8_up and source_anime belong to Pony-based models.",
    },
  },
  {
    categoryId: "people",
    count: 20,
    ja: {
      heading: "人物・人数のタグ",
      text: "何人・誰を描くかを最初に決めます。1girl と solo を組み合わせると、ひとりだけの絵になりやすくなります。",
    },
    en: {
      heading: "People and character count",
      text: "Decide who is in the picture first. Combining 1girl with solo makes a single-character image much more likely; no humans is the tag for pure scenery.",
    },
  },
  {
    categoryId: "hairstyle",
    count: 24,
    ja: {
      heading: "髪型のタグ",
      text: "長さ（long hair など）と結び方（ponytail など）、前髪（blunt bangs など）を分けて書くと安定します。",
    },
    en: {
      heading: "Hairstyle tags",
      text: "Describe length (long hair), how it is tied (ponytail, twintails) and bangs (blunt bangs) as separate tags. Anime models respond far better to these short tags than to a sentence.",
    },
  },
  {
    categoryId: "hair-color",
    count: 21,
    ja: {
      heading: "髪色のタグ",
      text: "色の名前 + hair の形です。2 色以上の髪は multicolored hair や two-tone hair、内側の色は colored inner hair と書きます。",
    },
    en: {
      heading: "Hair color tags",
      text: "Color name + hair. For more than one color use multicolored hair, two-tone hair or gradient hair; colored inner hair adds an under-color.",
    },
  },
  {
    categoryId: "eyes",
    count: 21,
    ja: {
      heading: "目のタグ",
      text: "色の名前 + eyes の形です。左右で色が違う目は heterochromia、つり目・たれ目は tsurime・tareme のように日本語由来のタグもあります。",
    },
    en: {
      heading: "Eye tags",
      text: "Color name + eyes. Some tags come from Japanese, such as tsurime (upturned eyes), tareme (droopy eyes) and jitome (half-lidded glare).",
    },
  },
  {
    categoryId: "expression",
    count: 24,
    ja: {
      heading: "表情・目線のタグ",
      text: "smile や blush のような表情に、looking at viewer（こちらを見る）などの目線を組み合わせます。",
    },
    en: {
      heading: "Expression and gaze tags",
      text: "Combine a facial expression (smile, blush, pout) with where the character looks (looking at viewer, looking back).",
    },
  },
  {
    categoryId: "pose",
    count: 24,
    ja: {
      heading: "ポーズ・動作のタグ",
      text: "立つ・座るなどの姿勢と、手の動き（v、hand on hip など）や持っているもの（holding umbrella など）を書きます。",
    },
    en: {
      heading: "Pose and action tags",
      text: "Body posture (standing, sitting), hand gestures (v, hand on hip) and held objects (holding umbrella, holding sword) are all separate tags.",
    },
  },
  {
    categoryId: "clothing",
    count: 24,
    ja: {
      heading: "服装のタグ",
      text: "制服（school uniform・serafuku）や和服（kimono・yukata）など、服の種類をそのまま書きます。色を付けるときは white shirt のように前に色を置きます。",
    },
    en: {
      heading: "Clothing and outfit tags",
      text: "Name the garment directly: school uniform, serafuku (sailor uniform), kimono, maid. Put the color in front when it matters, as in white shirt.",
    },
  },
  {
    categoryId: "accessory",
    count: 20,
    ja: {
      heading: "アクセサリー・小物のタグ",
      text: "髪飾り・帽子・メガネ・翼など、キャラクターの印になる小物です。",
    },
    en: {
      heading: "Accessory tags",
      text: "Hair ornaments, hats, glasses, wings and halos: small details that make a character recognizable.",
    },
  },
  {
    categoryId: "place",
    count: 24,
    ja: {
      heading: "背景・場所のタグ",
      text: "simple background・white background は立ち絵向け、outdoors・scenery や具体的な場所（classroom・cafe など）は場面のある絵向けです。",
    },
    en: {
      heading: "Background and location tags",
      text: "simple background and white background suit character sheets; outdoors, scenery and specific places (classroom, cafe, shrine) give the picture a setting.",
    },
  },
  {
    categoryId: "weather",
    count: 24,
    ja: {
      heading: "天気・時間・季節のタグ",
      text: "時間帯（sunset・night）、空（blue sky・starry sky）、季節（cherry blossoms・autumn leaves）で雰囲気が大きく変わります。",
    },
    en: {
      heading: "Weather, time of day and season tags",
      text: "Time of day (sunset, night), sky (blue sky, starry sky) and seasonal motifs (cherry blossoms, autumn leaves) change the mood more than almost anything else.",
    },
  },
  {
    categoryId: "lighting",
    count: 24,
    ja: {
      heading: "光・色調のタグ",
      text: "backlighting（逆光）や depth of field（被写界深度）、pastel colors など、光と色で画の印象を整えます。",
    },
    en: {
      heading: "Lighting and color tags",
      text: "backlighting, rim lighting, depth of field and color tags such as pastel colors or vibrant colors control the overall look.",
    },
  },
  {
    categoryId: "composition",
    count: 20,
    ja: {
      heading: "構図・カメラのタグ",
      text: "upper body・full body などの切り取り方と、from above・from below などのカメラの位置です。",
    },
    en: {
      heading: "Composition and camera tags",
      text: "Framing (portrait, upper body, cowboy shot, full body) and camera position (from above, from below, from side, dutch angle).",
    },
  },
  {
    categoryId: "style",
    count: 24,
    ja: {
      heading: "画風・テイストのタグ",
      text: "アニメ塗り（anime coloring）や水彩（watercolor (medium)）など、画の描き方を指定します。",
    },
    en: {
      heading: "Art style tags",
      text: "Rendering and medium: anime coloring, cel shading, watercolor (medium), pixel art, chibi, 1990s (style).",
    },
  },
]

/** ネガティブプロンプトに使うカテゴリ（1 つのコードにまとめて載せる） */
const NEGATIVE_SECTIONS: { categoryId: string; count: number }[] = [
  { categoryId: "negative-quality", count: 9 },
  { categoryId: "negative-body", count: 14 },
  { categoryId: "negative-text", count: 6 },
  { categoryId: "negative-frame", count: 5 },
]

const ALL_CATEGORIES = [
  ...PROMPT_KEYWORD_CATEGORIES,
  ...NEGATIVE_KEYWORD_CATEGORIES,
]

const findCategory = (categoryId: string) => {
  const category = ALL_CATEGORIES.find((item) => item.id === categoryId)
  if (!category) {
    throw new Error(`prompt keyword category not found: ${categoryId}`)
  }
  return category
}

/**
 * カテゴリの先頭から count 個のキーワードのタグ（カンマ区切り）。
 * 1 件に 2 つのタグを持つキーワード（"1girl, 1boy"）があるので、分けて重複を除く
 */
const tagsOf = (categoryId: string, count: number) => [
  ...new Set(
    findCategory(categoryId)
      .keywords.slice(0, count)
      .flatMap(([tag]) => tag.split(",").map((part) => part.trim())),
  ),
]

const joinTags = (tags: string[]) => tags.join(", ")

/** プロンプトの「キーワードから選ぶ」のタグの数（ネガティブは別。重複を除く） */
export const countCatalogTags = () =>
  new Set(
    PROMPT_KEYWORD_CATEGORIES.flatMap((category) =>
      category.keywords.map(([tag]) => tag),
    ),
  ).size

/** 記事が使うカテゴリの id（テストでキーワード集にあるかを確かめる） */
export const DANBOORU_TAG_CATEGORY_IDS = [
  ...TAG_SECTIONS.map((section) => section.categoryId),
  ...NEGATIVE_SECTIONS.map((section) => section.categoryId),
]

const negativeTags = () =>
  joinTags([
    ...new Set(
      NEGATIVE_SECTIONS.flatMap((section) =>
        tagsOf(section.categoryId, section.count),
      ),
    ),
  ])


type Example = { image: string; tags: string; ja: string; en: string }

/** カテゴリの後ろに並べる作例（同じ seed で、そのカテゴリのタグだけを変えた画像） */
const TAG_EXAMPLES: Record<
  string,
  { ja: string; en: string; items: Example[] }
> = {
  hairstyle: {
    ja: "髪型のタグだけを変えた例",
    en: "Only the hairstyle tags change",
    items: [
      { image: "dt-hair-ponytail", tags: "ponytail", ja: "ポニーテールの女性のAIイラスト", en: "AI-generated anime illustration of a woman with a ponytail" },
      { image: "dt-hair-bob", tags: "short hair, bob cut", ja: "黒髪のボブの女性のAIイラスト", en: "AI-generated anime illustration of a woman with a black bob cut" },
      { image: "dt-hair-braid", tags: "single braid", ja: "三つ編みを 1 本にした女性のAIイラスト", en: "AI-generated anime illustration of a woman with a single braid" },
    ],
  },
  clothing: {
    ja: "服装のタグだけを変えた例",
    en: "Only the outfit tag changes",
    items: [
      { image: "dt-outfit-hoodie", tags: "hoodie", ja: "パーカーを着た女性のAIイラスト", en: "AI-generated anime illustration of a woman in a hoodie" },
      { image: "dt-outfit-kimono", tags: "kimono", ja: "着物を着た女性のAIイラスト", en: "AI-generated anime illustration of a woman in a kimono" },
      { image: "dt-outfit-suit", tags: "business suit", ja: "スーツを着た女性のAIイラスト", en: "AI-generated anime illustration of a woman in a business suit" },
    ],
  },
  lighting: {
    ja: "光と天気のタグだけを変えた例",
    en: "Only the lighting and weather tags change",
    items: [
      { image: "dt-light-sunset", tags: "sunset, backlighting, golden hour", ja: "夕日の逆光の中の女性のAIイラスト", en: "AI-generated anime illustration of a woman backlit by the sunset" },
      { image: "dt-light-neon", tags: "night, neon lights, city", ja: "夜のネオン街の女性のAIイラスト", en: "AI-generated anime illustration of a woman in a city at night with neon lights" },
      { image: "dt-light-rain", tags: "rain, overcast", ja: "雨の曇り空の下の女性のAIイラスト", en: "AI-generated anime illustration of a woman in the rain under an overcast sky" },
    ],
  },
}

const exampleBlocks = (categoryId: string, lang: "ja" | "en"): GuideBlock[] => {
  const example = TAG_EXAMPLES[categoryId]
  if (!example) return []
  return [
    {
      type: "compare",
      title: example[lang],
      items: example.items.map((item) => ({
        image: item.image,
        label: item.tags,
        alt: item[lang],
      })),
    },
  ]
}

const toGenerationLink = (prompts: string) =>
  `/generation?prompts=${encodeURIComponent(prompts)}`

const PORTRAIT_EXAMPLE =
  "masterpiece, best quality, 1girl, solo, long hair, silver hair, blue eyes, school uniform, smile, looking at viewer, cherry blossoms, outdoors, upper body, depth of field"

export const danbooruTagsBlocksJa = (): GuideBlock[] => [
  {
    type: "p",
    text: "Danbooru タグは、アニメ調のイラストに付けられてきた英語のタグの書き方です。SD1.5・SDXL・Illustrious・Pony 系など、アニメ調の多くのモデルはこの形式のタグで学習しているため、呪文（プロンプト）を Danbooru タグで書くと意図どおりに効きやすくなります。ここでは、Aipictors の生成画面の「キーワードから選ぶ」に入っているタグから、カテゴリごとによく使うものを紹介します。",
  },
  { type: "h2", text: "Danbooru タグの書き方" },
  {
    type: "list",
    items: [
      "小文字の英語で、語と語の間は空白（long_hair のように _ で書かれることもあり、どちらでも同じ意味）",
      "タグはカンマ（,）で区切って並べる",
      "人数（1girl など）→ 見た目 → 表情・ポーズ → 場所 → 光・構図の順に書くと整理しやすい",
      "spring (season) のような括弧は、同じ綴りの別の意味と区別するための Danbooru の書き方",
    ],
  },
  {
    type: "code",
    caption: "例: 桜の下の女の子",
    text: PORTRAIT_EXAMPLE,
  },
  ...TAG_SECTIONS.flatMap((section): GuideBlock[] => [
    { type: "h2", text: section.ja.heading },
    { type: "p", text: section.ja.text },
    { type: "code", text: joinTags(tagsOf(section.categoryId, section.count)) },
    ...exampleBlocks(section.categoryId, "ja"),
  ]),
  { type: "h2", text: "ネガティブプロンプトのタグ" },
  {
    type: "p",
    text: "描いてほしくないものもタグで書きます。全部を入れる必要はなく、気になる崩れが出たときに足すのがおすすめです。",
  },
  { type: "code", text: negativeTags() },
  { type: "h2", text: "生成画面でタグを選ぶ" },
  {
    type: "p",
    text: `Aipictors の生成画面では、プロンプトの欄の「キーワードから選ぶ」から、ここで紹介したタグを含む ${countCatalogTags()} 語のキーワードをカテゴリのタブで探して、押すだけでプロンプトに入れられます。日本語でも検索でき、「おすすめセット」や「最近使った」キーワードからも選べます。ネガティブプロンプトにも同じ仕組みがあります。`,
  },
  {
    type: "links",
    title: "タグを試す",
    items: [
      { label: "この例の呪文で生成", to: toGenerationLink(PORTRAIT_EXAMPLE) },
      { label: "生成画面を開く", to: "/generation" },
      { label: "呪文まとめの一覧", to: "/prompts" },
      { label: "呪文（プロンプト）の書き方", to: "/guides/prompt-basics" },
    ],
  },
]

export const danbooruTagsBlocksEn = (): GuideBlock[] => [
  {
    type: "p",
    text: "Danbooru tags are the short English tags used to label anime illustrations. Most anime image models (SD1.5 anime checkpoints, SDXL, Illustrious, NoobAI and Pony-based models) were trained on images labeled this way, so writing your prompt in Danbooru tags is the most reliable way to get what you ask for. This list is organized by category and uses the same tags as the Select from keywords picker in the Aipictors image generator.",
  },
  { type: "h2", text: "How Danbooru tags work in a prompt" },
  {
    type: "list",
    items: [
      "Lowercase English. Spaces and underscores mean the same thing: long hair and long_hair are the same tag",
      "Separate tags with commas",
      "A good order: character count (1girl) → appearance → expression and pose → place → lighting and camera",
      "Tags like spring (season) or watercolor (medium) use parentheses to tell apart words with several meanings. Because parentheses also mean weighting in many tools, some people escape them as spring \\(season\\)",
      "Earlier tags tend to have a stronger effect, so put the most important ones first",
    ],
  },
  {
    type: "code",
    caption: "Example: a girl under cherry blossoms",
    text: PORTRAIT_EXAMPLE,
  },
  ...TAG_SECTIONS.flatMap((section): GuideBlock[] => [
    { type: "h2", text: section.en.heading },
    { type: "p", text: section.en.text },
    { type: "code", text: joinTags(tagsOf(section.categoryId, section.count)) },
    ...exampleBlocks(section.categoryId, "en"),
  ]),
  { type: "h2", text: "Negative prompt tags" },
  {
    type: "p",
    text: "Things you do not want are written as tags too, in the negative prompt. You do not need all of them: start with the quality tags and add body or text tags only when that problem shows up.",
  },
  { type: "code", text: negativeTags() },
  { type: "h2", text: "Pick tags in the generator instead of typing them" },
  {
    type: "p",
    text: `In the Aipictors generator, the Select from keywords button by the prompt box opens a picker with ${countCatalogTags()} Danbooru-style tags sorted into category tabs. Search, tap to add a tag, and use the Recommended sets or your Recent tags. The negative prompt has the same picker. You can generate for free every day with an account.`,
  },
  {
    type: "links",
    title: "Try these tags",
    items: [
      {
        label: "Generate the example prompt",
        to: toGenerationLink(PORTRAIT_EXAMPLE),
      },
      { label: "Free AI image generator", to: "/generation" },
      { label: "How to write anime AI prompts", to: "/guides/prompt-basics" },
      { label: "Negative prompts", to: "/guides/negative-prompt" },
      { label: "Prompt collections", to: "/prompts" },
    ],
  },
]
