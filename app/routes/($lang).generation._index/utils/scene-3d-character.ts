/**
 * 3D の人形ごとのキャラ（見た目のタグ）。生成機には何も足さず、プロンプトだけで伝える
 * （SD は BREAK で人形ごとに区切り、左の人形から順に並べる）
 */

/** 人形に付けたキャラ */
export type SceneCharacter = {
  /** キャラの名前・見た目のタグ（カンマ区切り） */
  tags: string
  /** 性別（人数のタグに使う。分からないときは null） */
  gender: "girl" | "boy" | null
  /** 選んだ画像（生成履歴の縮小版の URL、または小さくした data URL）。見分けるためだけに使う */
  imageUrl: string | null
}

/**
 * プロンプト・タグからキャラを作る（取り出せるタグが無ければ null）
 */
export const toSceneCharacter = (
  text: string,
  imageUrl: string | null,
): SceneCharacter | null => {
  const tags = extractCharacterTags(text)
  if (tags.length === 0) return null
  return { tags: tags.join(", "), gender: findCharacterGender(text), imageUrl }
}

/** キャラに使わないタグ（画質・人数・構図・背景・ポーズなど。ポーズと構図は 3D で決める） */
const ignoredTags = new Set([
  // 画質
  "masterpiece",
  "best quality",
  "high quality",
  "good quality",
  "normal quality",
  "low quality",
  "worst quality",
  "amazing quality",
  "very aesthetic",
  "aesthetic",
  "absurdres",
  "highres",
  "ultra detailed",
  "extremely detailed",
  "detailed",
  "8k",
  "4k",
  "newest",
  "recent",
  "score_9",
  "score_8_up",
  "score_7_up",
  "official art",
  "illustration",
  // 人数
  "solo",
  "solo focus",
  "1girl",
  "2girls",
  "3girls",
  "4girls",
  "5girls",
  "6+girls",
  "multiple girls",
  "1boy",
  "2boys",
  "3boys",
  "multiple boys",
  "1other",
  "group",
  // 構図・アングル
  "looking at viewer",
  "looking away",
  "looking back",
  "looking up",
  "looking down",
  "looking to the side",
  "from above",
  "from below",
  "from side",
  "from behind",
  "facing viewer",
  "high angle",
  "low angle",
  "close-up",
  "portrait",
  "upper body",
  "lower body",
  "cowboy shot",
  "full body",
  "wide shot",
  "dutch angle",
  "fisheye",
  "wide-angle lens",
  "telephoto lens",
  "depth of field",
  "blurry background",
  "bokeh",
  "cinematic lighting",
  "dynamic angle",
  "dynamic pose",
  // ポーズ
  "standing",
  "sitting",
  "kneeling",
  "lying",
  "on back",
  "on stomach",
  "squatting",
  "walking",
  "running",
  "jumping",
  "arms up",
  "arms behind back",
  "arms behind head",
  "arm up",
  "hand up",
  "hands up",
  "crossed arms",
  "outstretched arms",
  "spread arms",
  "waving",
  "v",
  "peace sign",
  "hand on hip",
  "hands on hips",
  "contrapposto",
  "crossed legs",
  "leaning forward",
  // 表情（キャラではなく、その絵ごとのもの）
  "smile",
  "grin",
  "open mouth",
  "closed mouth",
  "parted lips",
  "blush",
  ":d",
  ":o",
  ":3",
  ";d",
  "teeth",
  "upper teeth only",
  "tongue",
  "tongue out",
  "closed eyes",
  "one eye closed",
  "half-closed eyes",
  "v-shaped eyebrows",
  "sweat",
  "sweatdrop",
  "tears",
  "crying",
  "angry",
  "surprised",
  "expressionless",
  "chibi",
  // 絵の種類（キャラではない）
  "virtual youtuber",
  "heart",
  // 背景
  "simple background",
  "white background",
  "black background",
  "grey background",
  "gradient background",
  "transparent background",
  "outdoors",
  "indoors",
  "scenery",
  "sky",
  "cloud",
  "day",
  "night",
  "sunset",
  "city",
  "street",
  "room",
  "bedroom",
  "classroom",
  "nature",
  "tree",
  "grass",
  "water",
  "beach",
  "ocean",
])

/** プロンプトの 1 つ分の重み・括弧を外した中身（"(blue hair:1.2)" → "blue hair"） */
const toBareTag = (tag: string) =>
  tag
    .replace(/^[([{\s]+|[)\]}\s]+$/g, "")
    .replace(/:\s*[\d.]+$/, "")
    .replace(/_/g, " ")
    .trim()
    .toLowerCase()

/**
 * プロンプト（またはタグの一覧）から、キャラの名前・見た目のタグだけを取り出す
 * （生成履歴のプロンプト・画像の生成情報・画像から読み取ったタグに使う）
 */
export const extractCharacterTags = (text: string, max = 24): string[] => {
  const tags: string[] = []
  const seen = new Set<string>()
  const parts = text
    .replace(/\bBREAK\b/g, ",")
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => part !== "")
  for (const part of parts) {
    // embedding・LoRA はキャラの LoRA のことが多いので、そのまま残す
    const isLora = /^<[^>]+>$/.test(part)
    const bare = isLora ? part : toBareTag(part)
    if (bare === "" || seen.has(bare)) continue
    if (!isLora && ignoredTags.has(bare)) continue
    // 画質・背景の言い回しの違い（"best quality, ultra-detailed" など）
    if (
      !isLora &&
      /(quality|resolution|detailed|background|score_\d|speech bubble|emphasis lines|signature|watermark|text|border|letterbox|comic|monochrome)/.test(
        bare,
      )
    )
      continue
    seen.add(bare)
    tags.push(isLora ? part : part.replace(/_/g, " "))
    if (tags.length >= max) break
  }
  return tags
}

/** キャラのタグから性別を読む（人数のタグに使う） */
export const findCharacterGender = (text: string): "girl" | "boy" | null => {
  const bare = text
    .split(/[,\n]/)
    .map(toBareTag)
    .filter((tag) => tag !== "")
  const hasGirl = bare.some((tag) =>
    ["1girl", "girl", "woman", "female", "multiple girls"].includes(tag),
  )
  const hasBoy = bare.some((tag) =>
    ["1boy", "boy", "man", "male", "male focus", "multiple boys"].includes(tag),
  )
  if (hasGirl && !hasBoy) return "girl"
  if (hasBoy && !hasGirl) return "boy"
  return null
}

const countTag = (count: number, word: "girl" | "boy") => {
  if (count === 1) return `1${word}`
  if (count <= 5) return `${count}${word}s`
  return `multiple ${word}s`
}

/**
 * 人数のタグ（性別の分かる人形だけ数える。分からない人形がいれば付けない）
 */
export const toCharacterCountTags = (
  genders: ("girl" | "boy" | null)[],
): string[] => {
  if (genders.length === 0 || genders.some((gender) => gender === null)) {
    return []
  }
  const girls = genders.filter((gender) => gender === "girl").length
  const boys = genders.filter((gender) => gender === "boy").length
  const tags: string[] = []
  if (girls > 0) tags.push(countTag(girls, "girl"))
  if (boys > 0) tags.push(countTag(boys, "boy"))
  if (genders.length === 1) tags.push("solo")
  return tags
}

/** 背景のタグ（カンマ区切り）を一覧にする */
const splitBackgroundTags = (text: string | null | undefined) =>
  (text ?? "")
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .slice(0, 16)

/** BREAK の 1 人分（区切りごとに 1girl / 1boy を付けると、人ごとの性別が混ざりにくい） */
const toCharacterSegment = (
  group: string[],
  gender: "girl" | "boy" | null,
): string => {
  if (group.length === 0) return ""
  return [gender ? `1${gender}` : null, ...group]
    .filter((tag) => tag !== null)
    .join(", ")
}

/** 画面の上の人形の範囲（幅・高さに対する 0〜1） */
export type SceneBox = { x0: number; y0: number; x1: number; y1: number }

/** 生成サーバーに送る、人形ごとのキャラを描く範囲と、その人の区切りの文 */
export type SceneCharacterRegion = SceneBox & { prompt: string }

/**
 * 人形ごとのキャラを、画面の範囲と結びつける（生成サーバーがその範囲だけにその人のタグを効かせる）。
 * prompt は toCharacterPrompt の BREAK の 1 人分と同じ文（生成サーバーはプロンプトにこの文があるときだけ使う）。
 * BREAK を使えないモデル・キャラが 2 人未満のときは空（1 人なら範囲を分けなくても混ざらない）
 * @param characters 画面の左から順の人形のキャラ
 * @param boxes 同じ順の人形の範囲
 */
export const toCharacterRegions = (props: {
  characters: (SceneCharacter | null)[]
  boxes: (SceneBox | null)[]
  isBreakSupported: boolean
}): SceneCharacterRegion[] => {
  if (!props.isBreakSupported) return []
  const regions: SceneCharacterRegion[] = []
  props.characters.forEach((character, index) => {
    const box = props.boxes[index]
    if (character === null || !box) return
    const prompt = toCharacterSegment(
      extractCharacterTags(character.tags, 16),
      character.gender,
    )
    if (prompt === "") return
    regions.push({ ...box, prompt })
  })
  return regions.length >= 2 ? regions : []
}

/**
 * 人形の画面の上の点から、キャラを描く範囲にする（頭の上・手足の外に少し余裕を持たせる）
 * @param points 人形の点（幅・高さに対する 0〜1。画面の外も可）
 */
export const toSceneBox = (points: { x: number; y: number }[]): SceneBox | null => {
  if (points.length === 0) return null
  const xs = points.map((p) => p.x)
  const ys = points.map((p) => p.y)
  const minX = Math.min(...xs)
  const maxX = Math.max(...xs)
  const minY = Math.min(...ys)
  const maxY = Math.max(...ys)
  const width = maxX - minX
  const height = maxY - minY
  // 細い棒人間を囲んだだけだと髪・服が入らないので、横は高さの 1/4 ほど、上は頭の分だけ広げる
  const padX = Math.max(width * 0.25, height * 0.2, 0.04)
  const box = {
    x0: Math.max(0, minX - padX),
    x1: Math.min(1, maxX + padX),
    y0: Math.max(0, minY - Math.max(height * 0.12, 0.03)),
    y1: Math.min(1, maxY + Math.max(height * 0.05, 0.02)),
  }
  if (box.x1 - box.x0 < 0.02 || box.y1 - box.y0 < 0.02) return null
  const round = (v: number) => Math.round(v * 1000) / 1000
  return { x0: round(box.x0), y0: round(box.y0), x1: round(box.x1), y1: round(box.y1) }
}

/**
 * 人形のキャラ・背景をプロンプトに足す部分にする（左の人形から順。キャラの無い人形は飛ばさずに空けておく）
 * @param characters 画面の左から順の人形のキャラ（キャラ無しは null）
 * @param background 背景のタグ（カンマ区切り。無ければ null）。BREAK のときは全体の区切り（人数と同じ所）に入れる
 * @param isBreakSupported BREAK で区切れるモデルか（SD 系）。違うときは言葉で左・右を伝える
 */
export const toCharacterPrompt = (props: {
  characters: (SceneCharacter | null)[]
  background?: string | null
  isBreakSupported: boolean
}): string => {
  // 1 人分が長いと区切り（75 トークン）を超えて次の人に混ざるので、先頭の 16 個まで
  const groups = props.characters.map((character) =>
    character === null ? [] : extractCharacterTags(character.tags, 16),
  )
  const backgroundTags = splitBackgroundTags(props.background)
  if (groups.every((group) => group.length === 0)) {
    return backgroundTags.join(", ")
  }
  const countTags = toCharacterCountTags(
    props.characters.map((character) => character?.gender ?? null),
  )
  if (groups.length === 1) {
    return [...countTags, ...groups[0], ...backgroundTags].join(", ")
  }
  if (props.isBreakSupported) {
    // 1 つ目の区切りに全体（人数・背景）、続けて左の人形から 1 人ずつ
    const head = [...countTags, ...backgroundTags].join(", ")
    // 区切りごとに 1girl / 1boy を付けると、人ごとの性別が混ざりにくい
    const segments = groups.map((group, index) =>
      toCharacterSegment(group, props.characters[index]?.gender ?? null),
    )
    return [head, ...segments]
      .map((segment, index) => (index === 0 ? segment : `BREAK ${segment}`))
      .filter((segment) => segment !== "" && segment !== "BREAK ")
      .join(", ")
  }
  const positions = (index: number, count: number) => {
    if (index === 0) return "on the left"
    if (index === count - 1) return "on the right"
    return `${index + 1}th from the left`
  }
  const phrases = groups
    .map((group, index) =>
      group.length > 0
        ? `${positions(index, groups.length)}: ${group.join(", ")}`
        : null,
    )
    .filter((phrase) => phrase !== null)
  return [...countTags, ...phrases, ...backgroundTags].join(", ")
}

/** 人数のタグ（キャラを足すときは、元のプロンプトの人数と食い違わないように消す） */
const countTagSet = new Set([
  "solo",
  "1girl",
  "2girls",
  "3girls",
  "4girls",
  "5girls",
  "6+girls",
  "multiple girls",
  "1boy",
  "2boys",
  "3boys",
  "4boys",
  "5boys",
  "multiple boys",
])

/**
 * プロンプトの、前に足した人形のキャラを今のものに入れ替える（キャラが無ければ消すだけ）。
 * 人数のタグを足すときは、元のプロンプトの人数のタグを消す
 */
export const replaceCharacterPrompt = (props: {
  prompt: string
  previous: string | null
  next: string
}): string => {
  let base = props.prompt
  const index = props.previous ? base.lastIndexOf(props.previous) : -1
  if (index === -1 && props.next === "") return props.prompt
  if (props.previous && index !== -1) {
    base = base.slice(0, index) + base.slice(index + props.previous.length)
  }
  base = base
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part !== "")
    .join(", ")
  if (props.next === "") return base
  const hasCount = props.next
    .split(",")
    .some((part) => countTagSet.has(part.trim().toLowerCase()))
  if (hasCount) {
    base = base
      .split(",")
      .map((part) => part.trim())
      .filter((part) => !countTagSet.has(toBareTag(part)))
      .join(", ")
  }
  if (base === "") return props.next
  return `${base}, ${props.next}`
}
