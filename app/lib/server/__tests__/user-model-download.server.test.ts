import { describe, expect, test } from "bun:test"
import {
  DOWNLOAD_LINK_SECONDS,
  createDownloadToken,
  verifyDownloadToken,
} from "~/lib/server/user-model-download.server"

describe("user-model-download token", () => {
  const claims = { id: "abcdefghijkl", userId: "42", r18: true }

  test("署名したリンクは期限内なら中身を返す", async () => {
    const token = await createDownloadToken("secret", claims, 1000)
    expect(await verifyDownloadToken("secret", token, 1000 + 10)).toEqual({
      ...claims,
      exp: 1000 + DOWNLOAD_LINK_SECONDS,
    })
  })

  test("期限切れ・別の秘密・改ざんは null", async () => {
    const token = await createDownloadToken("secret", claims, 1000)
    expect(
      await verifyDownloadToken("secret", token, 1000 + DOWNLOAD_LINK_SECONDS + 1),
    ).toBeNull()
    expect(await verifyDownloadToken("other", token, 1000)).toBeNull()
    const [payload, sig] = token.split(".")
    expect(await verifyDownloadToken("secret", `${payload}x.${sig}`, 1000)).toBeNull()
    expect(await verifyDownloadToken("secret", "bad", 1000)).toBeNull()
  })
})
