import { describe, expect, test } from "bun:test"
import type { UserModel, UserModelVersion } from "~/lib/user-models/types"
import {
  hasVersions,
  isValidVersionName,
  mergeTargetCandidates,
  modelDisplayName,
  pickDefaultVersionId,
  resolveSelectedVersion,
  sortVersionsNewestFirst,
  suggestMergeVersionNames,
  suggestNextVersionName,
  usableVersions,
  versionMates,
  versionParentCandidates,
} from "~/lib/user-models/versions"

const version = (
  id: string,
  overrides: Partial<UserModelVersion> = {},
): UserModelVersion => ({
  id,
  versionName: id,
  isPrimary: false,
  name: "モデル",
  status: "READY",
  isPrivate: false,
  rating: "G",
  baseModel: "SDXL",
  thumbnailUrl: null,
  useCount: 0,
  isDownloadAllowed: false,
  createdAt: 100,
  ...overrides,
})

const model = (id: string, overrides: Partial<UserModel> = {}): UserModel =>
  ({
    id,
    userId: "u1",
    kind: "LORA",
    name: `モデル${id}`,
    status: "READY",
    ...overrides,
  }) as UserModel

describe("modelDisplayName", () => {
  test("バージョン名を後ろに足す", () => {
    expect(modelDisplayName({ name: "春樹", versionName: "v2" })).toBe(
      "春樹 v2",
    )
  })
  test("単独のモデルは名前のまま", () => {
    expect(modelDisplayName({ name: "春樹", versionName: null })).toBe("春樹")
    expect(modelDisplayName({ name: "春樹", versionName: "  " })).toBe("春樹")
  })
  test("名前がすでにバージョン名で終わっていれば重ねない", () => {
    expect(modelDisplayName({ name: "春樹 v2", versionName: "v2" })).toBe(
      "春樹 v2",
    )
  })
})

describe("hasVersions", () => {
  test("2 つ以上でだけ true", () => {
    expect(hasVersions({})).toBe(false)
    expect(hasVersions({ versionCount: 1 })).toBe(false)
    expect(hasVersions({ versionCount: 3 })).toBe(true)
    expect(hasVersions({ versions: [version("a")] })).toBe(false)
    expect(hasVersions({ versions: [version("a"), version("b")] })).toBe(true)
  })
})

describe("バージョンの並びと既定", () => {
  const versions = [
    version("a", { createdAt: 100 }),
    version("b", { createdAt: 300 }),
    version("c", { createdAt: 200 }),
  ]
  test("新しい順に並べる（並び順の指定が先）", () => {
    expect(sortVersionsNewestFirst(versions).map((v) => v.id)).toEqual([
      "b",
      "c",
      "a",
    ])
    expect(
      sortVersionsNewestFirst([
        ...versions,
        version("d", { createdAt: 1, versionOrder: 5 }),
      ]).map((v) => v.id)[0],
    ).toBe("d")
  })
  test("既定は代表、なければ新しいもの", () => {
    expect(pickDefaultVersionId(versions)).toBe("b")
    expect(
      pickDefaultVersionId([
        ...versions.slice(0, 2),
        version("p", { isPrimary: true, createdAt: 1 }),
      ]),
    ).toBe("p")
    expect(pickDefaultVersionId([])).toBeNull()
  })
  test("選んだ id が無ければ既定に戻る", () => {
    expect(resolveSelectedVersion(versions, "c")?.id).toBe("c")
    expect(resolveSelectedVersion(versions, "zzz")?.id).toBe("b")
    expect(resolveSelectedVersion(versions, null)?.id).toBe("b")
    expect(resolveSelectedVersion([], "a")).toBeNull()
  })
  test("生成に使えるのは公開・使える状態のもの（作者は非公開も）", () => {
    const list = [
      version("a"),
      version("b", { isPrivate: true }),
      version("c", { status: "DISABLED" }),
    ]
    expect(usableVersions(list, false).map((v) => v.id)).toEqual(["a"])
    expect(usableVersions(list, true).map((v) => v.id)).toEqual(["a", "b"])
  })
})

describe("バージョン名", () => {
  test("次の名前の案は重ならない", () => {
    expect(suggestNextVersionName([])).toBe("v2")
    expect(suggestNextVersionName(["v1.0"])).toBe("v2")
    expect(suggestNextVersionName(["v1", "v2"])).toBe("v3")
    expect(suggestNextVersionName(["最初", "v2"])).toBe("v3")
  })
  test("空と 32 文字超は不可", () => {
    expect(isValidVersionName("v2")).toBe(true)
    expect(isValidVersionName("   ")).toBe(false)
    expect(isValidVersionName("あ".repeat(32))).toBe(true)
    expect(isValidVersionName("あ".repeat(33))).toBe(false)
  })
})

describe("まとめ先の候補", () => {
  const mine = [
    model("self"),
    model("a"),
    model("ck", { kind: "CHECKPOINT" }),
    model("other", { userId: "u2" }),
    model("rep", { versionGroupId: "rep" }),
    model("child", { versionGroupId: "rep" }),
    model("gone", { status: "DELETED" }),
  ]
  test("自分の同じ種類のモデルだけ。まとまりは代表だけ", () => {
    const ids = mergeTargetCandidates(mine, model("self")).map((m) => m.id)
    expect(ids).toEqual(["a", "rep"])
  })
  test("同じまとまりの仲間", () => {
    expect(
      versionMates(mine, model("child", { versionGroupId: "rep" })).map(
        (m) => m.id,
      ),
    ).toEqual(["rep"])
    expect(versionMates(mine, model("a"))).toEqual([])
  })
  test("アップロードの追加先は同じ種類の自分のモデル（代表だけ）", () => {
    const ids = versionParentCandidates(mine, "LORA", "u1").map((m) => m.id)
    expect(ids).toEqual(["self", "a", "rep"])
  })
})

describe("suggestMergeVersionNames", () => {
  test("単独どうしは登録が古い方を v1 にする（どちらの編集画面からまとめても同じ）", () => {
    const older = { createdAt: 100, versionName: null }
    const newer = { createdAt: 200, versionName: null }
    expect(suggestMergeVersionNames(newer, older, false, [])).toEqual({
      joinName: "v2",
      targetName: "v1",
    })
    expect(suggestMergeVersionNames(older, newer, false, [])).toEqual({
      joinName: "v1",
      targetName: "v2",
    })
  })

  test("まとめ先がまとまりなら次の番号", () => {
    expect(
      suggestMergeVersionNames(
        { createdAt: 300 },
        { createdAt: 100, versionName: "v1" },
        true,
        ["v1", "v2"],
      ),
    ).toEqual({ joinName: "v3", targetName: "v1" })
  })
})
