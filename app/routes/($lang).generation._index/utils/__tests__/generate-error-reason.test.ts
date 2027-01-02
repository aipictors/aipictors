import { expect, test } from "bun:test"
import { toGenerateErrorReason } from "~/routes/($lang).generation._index/utils/generate-error-reason"

test("サーバーの文言を短い種類にする", () => {
  const reason = (message: string, networkError?: unknown) =>
    toGenerateErrorReason({ message, networkError })
  expect(reason("コイン残高が不足しています")).toBe("coin_shortage")
  expect(reason("同時生成数の上限")).toBe("concurrent_limit")
  expect(
    reason(
      "画像修正はFreeプランでは1日3回まで、Liteプランでは1日10回までです。Standard / Premiumプランは回数制限なしで利用できます。",
    ),
  ).toBe("image_edit_limit")
  expect(reason("サブスクリプションユーザの場合、i2iを利用可能です。")).toBe(
    "i2i_plan",
  )
  expect(reason("画像が指定されていません")).toBe("image_missing")
  expect(
    reason(
      "申し訳ございません、モデル情報が取得できませんでした、別のモデルを選択してください",
    ),
  ).toBe("model_not_found")
  expect(reason("Failed to fetch", new TypeError("Failed to fetch"))).toBe(
    "network",
  )
  expect(reason("不明なエラーが発生しました")).toBe("server_unknown")
  expect(reason("知らない文")).toBe("other")
  expect(
    toGenerateErrorReason({
      message: "知らない文",
      graphQLErrors: [{ extensions: { code: "INVALID_ARGUMENT" } }],
    }),
  ).toBe("other_invalid_argument")
})
