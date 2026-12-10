/**
 * 「AIで構図」に渡す追加の素材を、文章に合わせて選ぶ（数百 id を毎回全部送ると入力のトークンが 3 倍になるので）。
 * - 文章に名前・別名が出てくる素材（「猫」→ 猫・柴犬…ではなく猫の仲間）
 * - よく使う素材の小さな組（木・花・ベンチ・街灯・パラソルなど。場面の背景を作るのに使う）
 * サーバー（/api/studio/compose）で compose.json（R2）から作る
 */

export type StudioComposeLibraryItem = {
  id: string
  en: string
  ja: string
  aliases: string[]
  dims: [number, number, number]
  seat: boolean
  placement: string
}

/** いつも渡す素材（場面の背景・小物で使いやすいもの）。無い id は飛ばす */
export const studioComposeCoreIds = [
  "animal/cat",
  "animal/shiba-inu",
  "animal/bird",
  "nature/tree",
  "nature/tree-autumn",
  "nature/pine-tree",
  "nature/flower-red",
  "nature/bush-large",
  "nature/rock-large",
  "town/street-light-curved",
  "town/parasol-a",
  "town/traffic-light",
  "town/house-suburban-a",
  "furniture/bench",
  "props/umbrella-closed",
  "props/umbrella-open",
  "season/christmas-tree",
  "food/cup-coffee",
]

const normalize = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[ァ-ヶ]/g, (char) =>
      String.fromCharCode(char.charCodeAt(0) - 0x60),
    )

/** ブロック風（Kenney のキューブの動物など）の素材か */
export const isBlockyLibraryId = (id: string) => /-(cube|blocky)$/.test(id)

/** ブロック風・デフォルメの指定（これが無いときは写実的な素材だけを渡す。「犬」でキューブの犬を出さない） */
const deformPattern =
  /ちび|チビ|ブロック|キューブ|かわいい|可愛い|カワイイ|デフォルメ|立方体|ボクセル|block|cube|chibi|cute|kawaii|voxel|deformed|low.?poly/i

export const wantsDeformedStyle = (text: string) =>
  deformPattern.test(text.normalize("NFKC"))

/** 1 文字の別名（「木」「猫」以外の、ひらがな 1 文字など）は誤って当たりやすいので使わない */
const isUsableAlias = (alias: string) =>
  alias.length >= 2 || /[一-鿿]/.test(alias)

/**
 * 文章に合う素材を選ぶ
 * @param max 渡す数の上限（よく使う素材を含む）
 */
export const selectStudioComposeLibrary = (
  text: string,
  items: StudioComposeLibraryItem[],
  max = 48,
): StudioComposeLibraryItem[] => {
  const source = normalize(text)
  const pool = wantsDeformedStyle(text)
    ? items
    : items.filter((item) => !isBlockyLibraryId(item.id))
  const scored: { item: StudioComposeLibraryItem; score: number }[] = []
  for (const item of pool) {
    const words = [item.ja, item.en, ...item.aliases]
      .map(normalize)
      .filter(isUsableAlias)
    let score = 0
    for (const word of words) {
      if (word !== "" && source.includes(word))
        score = Math.max(score, word.length)
    }
    if (score > 0) scored.push({ item, score })
  }
  // 同じ名前の仲間が多いとき（「木」で木が 20 種類）、1 つの言葉につき 3 つまで
  scored.sort((a, b) => b.score - a.score || a.item.id.localeCompare(b.item.id))
  const perWord = new Map<string, number>()
  const picked: StudioComposeLibraryItem[] = []
  for (const { item } of scored) {
    const key = normalize(item.ja)
    const count = perWord.get(key) ?? 0
    if (count >= 3) continue
    perWord.set(key, count + 1)
    picked.push(item)
    if (picked.length >= max - 8) break
  }
  const byId = new Map(pool.map((item) => [item.id, item]))
  for (const id of studioComposeCoreIds) {
    if (picked.length >= max) break
    const item = byId.get(id)
    if (item && !picked.includes(item)) picked.push(item)
  }
  return picked
}

/** AI に渡す 1 行の説明（英語・実寸・置き方） */
export const toStudioComposeLibraryNote = (item: StudioComposeLibraryItem) => {
  const [x, y, z] = item.dims
  const size =
    y >= Math.max(x, z) * 0.3
      ? `${y.toFixed(2)}m tall`
      : `${Math.max(x, z).toFixed(2)}m long, flat`
  const placement =
    item.placement === "surface"
      ? ", put on a table/desk (y = table height)"
      : item.placement === "wall"
        ? ", hangs on a wall"
        : ""
  const seat = item.seat ? ", seat (people can sit on it)" : ""
  return `${item.en}, ${size}${placement}${seat}`.slice(0, 200)
}
