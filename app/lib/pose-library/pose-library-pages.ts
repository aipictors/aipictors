import {
  POSES_PER_PAGE,
  toPoseCategoryPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import {
  findStudioPoseTags,
  formatStudioPoseName,
  type StudioPoseIndexEntry,
  type StudioPoseManifest,
  type StudioPoseSource,
  studioPoseRecordBytes,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"

/**
 * ポーズ一覧ページ（/generation/poses）の loader が返すもの（HTML に要る分だけ）。
 * データは 3D スタジオのポーズ集と同じ R2 のファイル（scripts/studio-pose-library/README.md）。
 * サーバーではポーズの角度は読まず、名前の部品（動作の言葉・体の形の言葉）だけ読む
 */

export type PoseCard = {
  categoryId: string
  index: number
  name: string
  /** 生成のプロンプトに足せる Danbooru 風のタグ */
  tags: string[]
}

export type PoseCategorySummary = {
  id: string
  name: string
  count: number
  /** 代表のサムネの番号 */
  samples: number[]
}

export type PoseCredit = Pick<
  StudioPoseSource,
  "name" | "url" | "license" | "licenseUrl" | "credit"
>

const noMod = 255

const categoryName = (
  category: StudioPoseManifest["categories"][number],
  locale: string,
) => (locale === "ja" ? category.ja : category.en)

/** カテゴリの塊から、番号 start〜end-1 の名前の部品だけ読む（角度は読まない） */
export const decodePoseLabels = (
  buffer: ArrayBuffer,
  start: number,
  end: number,
) => {
  const view = new DataView(buffer)
  if (
    buffer.byteLength < 8 ||
    String.fromCharCode(
      view.getUint8(0),
      view.getUint8(1),
      view.getUint8(2),
      view.getUint8(3),
    ) !== "SPL1"
  ) {
    throw new Error("pose library: bad file")
  }
  const count = view.getUint16(4, true)
  const size = view.getUint8(6) || studioPoseRecordBytes
  const labels: { index: number; term: number; mods: number[] }[] = []
  for (let index = Math.max(0, start); index < Math.min(end, count); index++) {
    const base = 8 + index * size
    labels.push({
      index,
      term: view.getUint16(base + 35, true),
      mods: [
        view.getUint8(base + 37),
        view.getUint8(base + 38),
        view.getUint8(base + 39),
      ].filter((mod) => mod !== noMod),
    })
  }
  return labels
}

const toCard = (
  manifest: StudioPoseManifest,
  categoryIndex: number,
  label: { index: number; term: number; mods: number[] },
  locale: string,
): PoseCard => ({
  categoryId: manifest.categories[categoryIndex].id,
  index: label.index,
  name: formatStudioPoseName(manifest, label, locale),
  tags: findStudioPoseTags(manifest, { ...label, categoryIndex }),
})

/** 代表のサムネ（カテゴリの中で均等に n 枚） */
export const pickPoseSamples = (count: number, n = 4) => {
  const picked = new Set<number>()
  for (let i = 0; i < Math.min(n, count); i++) {
    picked.add(Math.floor((count * i) / Math.min(n, count)))
  }
  return [...picked]
}

export const toPoseCredits = (manifest: StudioPoseManifest): PoseCredit[] =>
  manifest.sources.map(({ name, url, license, licenseUrl, credit }) => ({
    name,
    url,
    license,
    licenseUrl,
    credit,
  }))

/** 入口のページ（カテゴリの一覧） */
export const buildPoseIndexPage = (
  manifest: StudioPoseManifest,
  locale: string,
) => ({
  total: manifest.categories.reduce((sum, item) => sum + item.count, 0),
  categories: manifest.categories
    .filter((category) => category.count > 0)
    .map(
      (category): PoseCategorySummary => ({
        id: category.id,
        name: categoryName(category, locale),
        count: category.count,
        samples: pickPoseSamples(category.count),
      }),
    ),
  credits: toPoseCredits(manifest),
})

/**
 * カテゴリの 1 ページ。無いカテゴリ・範囲の外のページは null（404）
 * @param page 0 始まり
 */
export const buildPoseCategoryPage = (
  manifest: StudioPoseManifest,
  categoryId: string,
  chunk: ArrayBuffer,
  page: number,
  locale: string,
) => {
  const categoryIndex = manifest.categories.findIndex(
    (item) => item.id === categoryId,
  )
  if (categoryIndex < 0) return null
  const category = manifest.categories[categoryIndex]
  const pageCount = Math.max(1, Math.ceil(category.count / POSES_PER_PAGE))
  if (page < 0 || page >= pageCount) return null
  const start = page * POSES_PER_PAGE
  const cards = decodePoseLabels(chunk, start, start + POSES_PER_PAGE).map(
    (label) => toCard(manifest, categoryIndex, label, locale),
  )
  return {
    category: {
      id: category.id,
      name: categoryName(category, locale),
      count: category.count,
    },
    page,
    pageCount,
    cards,
    /** ほかのカテゴリへのリンク */
    categories: manifest.categories
      .filter((item) => item.count > 0)
      .map((item) => ({
        id: item.id,
        name: categoryName(item, locale),
        count: item.count,
      })),
    credits: toPoseCredits(manifest),
  }
}

/** 検索（サーバーで索引を引く。画面にはこの結果だけ送る） */
export const toPoseSearchCards = (
  manifest: StudioPoseManifest,
  entries: StudioPoseIndexEntry[],
  locale: string,
) =>
  entries
    .filter((entry) => manifest.categories[entry.categoryIndex] !== undefined)
    .map((entry) => toCard(manifest, entry.categoryIndex, entry, locale))

/**
 * サイトマップに載せるカテゴリのページ（全ページ）と、そのページのサムネ（画像の検索に載せる）
 * @param chunks カテゴリ id → 塊（読めなかったカテゴリは 1 ページ目だけ・画像なしで載せる）
 */
export const listPoseSitemapPages = (
  manifest: StudioPoseManifest,
  chunks: Map<string, ArrayBuffer>,
) =>
  manifest.categories
    .filter((category) => category.count > 0)
    .flatMap((category) => {
      const chunk = chunks.get(category.id)
      const pageCount = chunk ? Math.ceil(category.count / POSES_PER_PAGE) : 1
      return Array.from({ length: pageCount }, (_, page) => {
        const start = page * POSES_PER_PAGE
        const labels = chunk
          ? decodePoseLabels(chunk, start, start + POSES_PER_PAGE)
          : []
        return {
          path: toPoseCategoryPath(category.id, page),
          images: labels.map((label) => ({
            loc: toPoseThumbUrl(category.id, label.index),
            title: formatStudioPoseName(manifest, label, "en"),
            titles: {
              ja: formatStudioPoseName(manifest, label, "ja"),
            },
          })),
        }
      })
    })
