import { expect, test } from "bun:test"
import { getVideoUploadToken } from "~/utils/get-video-upload-token"

test("Firebase のログイントークンがあれば、渡されたトークンより優先する", async () => {
  const token = await getVideoUploadToken("viewer-token", async () => ({
    authorization: "Bearer firebase-token",
  }))
  expect(token).toBe("firebase-token")
})

test("Firebase のログインが取れなければ、渡されたトークンを使う", async () => {
  const token = await getVideoUploadToken("viewer-token", async () => {
    throw new Error("Login required")
  })
  expect(token).toBe("viewer-token")
})

test("どちらも無ければ null", async () => {
  const token = await getVideoUploadToken(null, async () => {
    throw new Error("Login required")
  })
  expect(token).toBeNull()
})
