import type { UserModel, UserModelVersion } from "~/lib/user-models/types"

/**
 * バージョン名の長さの上限（aipictors-api の VERSION_NAME_MAX と同じ）
 */
export const MAX_VERSION_NAME_LENGTH = 32

/**
 * バージョンが 2 つ以上あるか（詳細の versions か、一覧の versionCount で判定する）
 */
export const hasVersions = (
  model: Pick<UserModel, "versions" | "versionCount">,
): boolean => (model.versions?.length ?? 0) > 1 || (model.versionCount ?? 1) > 1

/**
 * 「モデル名 v2」のように、バージョン名を付けた表示名（名前がすでにバージョン名で終わっていれば足さない）
 */
export const modelDisplayName = (
  model: Pick<UserModel, "name" | "versionName">,
): string => {
  const version = model.versionName?.trim() ?? ""
  if (version === "") return model.name
  if (model.name.trim().toLowerCase().endsWith(version.toLowerCase())) {
    return model.name
  }
  return `${model.name} ${version}`
}

/**
 * 新しい順（作者が付けた並び順 → 登録が新しい順）
 */
export const sortVersionsNewestFirst = (
  versions: readonly UserModelVersion[],
): UserModelVersion[] =>
  [...versions].sort(
    (a, b) =>
      (b.versionOrder ?? 0) - (a.versionOrder ?? 0) ||
      b.createdAt - a.createdAt ||
      (a.id < b.id ? 1 : -1),
  )

/**
 * 既定で出すバージョンの id: 代表があれば代表、なければ新しいもの
 */
export const pickDefaultVersionId = (
  versions: readonly UserModelVersion[],
): string | null => {
  if (versions.length === 0) return null
  return (
    versions.find((version) => version.isPrimary)?.id ??
    sortVersionsNewestFirst(versions)[0].id
  )
}

/**
 * 選んでいるバージョン（selectedId が一覧に無ければ既定のもの）
 */
export const resolveSelectedVersion = (
  versions: readonly UserModelVersion[],
  selectedId: string | null | undefined,
): UserModelVersion | null => {
  const selected = versions.find((version) => version.id === selectedId)
  if (selected) return selected
  const fallbackId = pickDefaultVersionId(versions)
  return versions.find((version) => version.id === fallbackId) ?? null
}

/**
 * 生成に使えるバージョン（公開・使える状態のもの。作者は自分の非公開も使える）
 */
export const usableVersions = (
  versions: readonly UserModelVersion[],
  isOwner: boolean,
): UserModelVersion[] =>
  versions.filter(
    (version) =>
      version.status === "READY" && (isOwner || version.isPrivate === false),
  )

/**
 * 次のバージョン名の案（"v1.0" があれば "v2"。すでにある名前とは重ねない）
 */
export const suggestNextVersionName = (existing: readonly string[]): string => {
  const taken = new Set(existing.map((name) => name.trim().toLowerCase()))
  let max = 0
  for (const name of existing) {
    const match = name.match(/\d+/)
    if (match) max = Math.max(max, Number(match[0]))
  }
  let next = Math.max(max + 1, 2)
  while (taken.has(`v${next}`)) next += 1
  return `v${next}`
}

export const isValidVersionName = (name: string): boolean => {
  const trimmed = name.trim()
  return trimmed !== "" && [...trimmed].length <= MAX_VERSION_NAME_LENGTH
}

/**
 * 「別のモデルのバージョンにまとめる」で選べるまとめ先: 自分の同じ種類のモデル（自分自身は除く・まとまりは 1 つにして代表で出す）
 */
export const mergeTargetCandidates = (
  mine: readonly UserModel[],
  model: Pick<UserModel, "id" | "kind" | "userId">,
): UserModel[] =>
  mine.filter(
    (item) =>
      item.id !== model.id &&
      item.userId === model.userId &&
      item.kind === model.kind &&
      item.status !== "DELETED" &&
      (!item.versionGroupId || item.versionGroupId === item.id),
  )

/**
 * 自分のモデルの一覧から、同じまとまりの仲間（自分を除く）
 */
export const versionMates = (
  mine: readonly UserModel[],
  model: Pick<UserModel, "id" | "versionGroupId">,
): UserModel[] =>
  model.versionGroupId
    ? mine.filter(
        (item) =>
          item.id !== model.id && item.versionGroupId === model.versionGroupId,
      )
    : []

/**
 * まとまりの中の、まとまりに入っていない自分のモデル（アップロードの「新しいバージョンとして追加」の選択肢）
 * 代表でないバージョンは選ばせず、まとまりの代表を出す
 */
export const versionParentCandidates = (
  mine: readonly UserModel[],
  kind: UserModel["kind"],
  userId: string | null,
): UserModel[] =>
  mine.filter(
    (item) =>
      item.userId === (userId ?? item.userId) &&
      item.kind === kind &&
      item.status !== "DELETED" &&
      item.status !== "UPLOADING" &&
      (!item.versionGroupId || item.versionGroupId === item.id),
  )

/**
 * 「別のモデルのバージョンにまとめる」のバージョン名の案。
 * まとめ先が単独のモデルなら、登録が古い方を v1・新しい方を v2 にする
 * （以前は編集中のモデルを必ず v2 にしていて、古い方の編集画面からまとめると逆になった）。
 * まとめ先がすでにまとまりなら、編集中のモデルは次の番号
 */
export const suggestMergeVersionNames = (
  model: Pick<UserModel, "createdAt">,
  target: Pick<UserModel, "createdAt" | "versionName">,
  targetIsGroup: boolean,
  takenNames: readonly string[],
): { joinName: string; targetName: string } => {
  if (targetIsGroup) {
    return {
      joinName: suggestNextVersionName(takenNames),
      targetName: target.versionName ?? "",
    }
  }
  const isModelOlder = model.createdAt < target.createdAt
  return isModelOlder
    ? { joinName: "v1", targetName: "v2" }
    : { joinName: "v2", targetName: "v1" }
}
