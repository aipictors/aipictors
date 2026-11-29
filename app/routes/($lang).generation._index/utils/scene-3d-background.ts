/**
 * 3D で構図の背景。画像はそのまま使わず、場所・時間・天気などのタグだけをプロンプトで伝える
 * （生成機には何も足さない。画像は 3D の画面の後ろに薄く出して、構図を合わせるのに使う）
 */

/** 選んだ背景 */
export type SceneBackground = {
  /** 背景のタグ（カンマ区切り） */
  tags: string
  /** 選んだ画像（生成履歴の縮小版の URL、または小さくした data URL）。3D の画面の後ろに出すだけ */
  imageUrl: string | null
}

/** 背景の言葉（この言葉を含むタグを背景として使う） */
const backgroundWordPattern =
  /\b(outdoors|indoors|sky|cloud|clouds|cloudy|day|night|evening|sunset|sunrise|dusk|twilight|dawn|sun|sunlight|moon|moonlight|star|stars|starry|aurora|rain|snow|snowing|fog|mist|rainbow|scenery|landscape|city|cityscape|town|village|street|road|alley|crosswalk|building|skyscraper|house|room|bedroom|classroom|school|hallway|corridor|library|bookshelf|kitchen|bathroom|office|cafe|restaurant|shop|store|bar|stage|concert|church|cathedral|castle|palace|ruins|shrine|temple|torii|tatami|shoji|lantern|bridge|rooftop|balcony|fence|railing|stairs|window|curtains|door|wall|floor|ceiling|bed|couch|sofa|table|desk|chair|bench|train|station|platform|bus|car|park|garden|playground|pool|onsen|tree|trees|forest|woods|jungle|bamboo|grass|field|meadow|flower field|cherry blossoms|petals|falling petals|falling leaves|autumn leaves|leaf|leaves|mountain|mountains|hill|cliff|rock|cave|desert|beach|sand|shore|ocean|sea|wave|waves|river|lake|pond|waterfall|water|underwater|island|horizon|space|planet|galaxy|nebula|fireworks|festival|neon lights|city lights|street lamp|lamppost|power lines|utility pole|vending machine|sign|light rays|sunbeam|god rays|reflection|puddle)\b/

/** 背景の言葉を含んでいても人の見た目・持ち物のタグ（"hair flower" "starry sky print" など） */
const personWordPattern =
  /\b(hair|eyes|eye|skin|shirt|dress|skirt|kimono|uniform|jacket|coat|hat|cap|ornament|print|necklace|earrings|ribbon|bow|holding|hand|hands|arm|arms|leg|legs|smile|blush|mouth|looking|peace|symbol|censor|censored|sitting|standing|lying|leaning|on bed|on couch|on chair|girl|boy|woman|man|solo|focus)\b/

/** 背景に使わないタグ（人がいない絵なのに、人形と食い違う） */
const ignoredBackgroundTags = new Set(["no humans", "scenery"])

/** プロンプトの 1 つ分の重み・括弧を外した中身（"(blue sky:1.2)" → "blue sky"） */
const toBareTag = (tag: string) =>
  tag
    .replace(/^[([{\s]+|[)\]}\s]+$/g, "")
    .replace(/:\s*[\d.]+$/, "")
    .replace(/_/g, " ")
    .trim()
    .toLowerCase()

/**
 * プロンプト（またはタグの一覧）から、背景のタグだけを取り出す
 * （生成履歴のプロンプト・画像の生成情報・画像から読み取ったタグに使う）
 */
export const extractBackgroundTags = (text: string, max = 16): string[] => {
  const tags: string[] = []
  const seen = new Set<string>()
  const parts = text
    .replace(/\bBREAK\b/g, ",")
    .split(/[,\n]/)
    .map((part) => part.trim())
    .filter((part) => part !== "")
  for (const part of parts) {
    if (/^<[^>]+>$/.test(part)) continue
    const bare = toBareTag(part)
    if (bare === "" || seen.has(bare)) continue
    if (ignoredBackgroundTags.has(bare)) continue
    const isBackground =
      /\bbackground\b/.test(bare) || backgroundWordPattern.test(bare)
    if (!isBackground || personWordPattern.test(bare)) continue
    seen.add(bare)
    tags.push(bare)
    if (tags.length >= max) break
  }
  return tags
}

/**
 * プロンプト・タグから背景を作る（背景のタグが無ければ null）
 */
export const toSceneBackground = (
  text: string,
  imageUrl: string | null,
): SceneBackground | null => {
  const tags = extractBackgroundTags(text)
  if (tags.length === 0) return null
  return { tags: tags.join(", "), imageUrl }
}
