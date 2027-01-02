import { beforeEach, describe, expect, mock, test } from "bun:test"

type ProviderData = { providerId: string; uid: string }

const realFirebaseAuth = await import("firebase/auth")
const signInWithPopup = mock(() => {})
let user: { uid: string; providerData: ProviderData[] } | null = null
let linkError: { code: string } | null = null
let unlinkError: { code: string } | null = null

mock.module("firebase/auth", () => ({
  ...realFirebaseAuth,
  getAuth: () => ({ currentUser: user }),
  signInWithPopup,
  reload: async () => {},
  linkWithPopup: async (
    target: NonNullable<typeof user>,
    provider: { providerId: string },
  ) => {
    if (linkError !== null) throw linkError
    target.providerData.push({ providerId: provider.providerId, uid: "x-1" })
  },
  unlink: async (target: NonNullable<typeof user>, providerId: string) => {
    if (unlinkError !== null) throw unlinkError
    target.providerData = target.providerData.filter(
      (item) => item.providerId !== providerId,
    )
  },
}))

const { linkSnsAccount, toLinkSnsErrorMessage, unlinkSnsAccount } =
  await import("~/utils/link-sns-account")
const { getLinguiI18n } = await import("~/lib/i18n/lingui")

const provider = { providerId: "twitter.com" }

beforeEach(() => {
  user = {
    uid: "me",
    providerData: [{ providerId: "google.com", uid: "g-1" }],
  }
  linkError = null
  unlinkError = null
  signInWithPopup.mockClear()
})

describe("linkSnsAccount", () => {
  test("今のログインに足し、別のアカウントへログインし直さない", async () => {
    expect(await linkSnsAccount(provider)).toBe("x-1")
    expect(user?.uid).toBe("me")
    expect(signInWithPopup).not.toHaveBeenCalled()
  })

  test("すでにつながっているなら、記録をやり直せるように ID を返す", async () => {
    user?.providerData.push({ providerId: "twitter.com", uid: "x-2" })
    linkError = { code: "auth/provider-already-linked" }
    expect(await linkSnsAccount(provider)).toBe("x-2")
  })

  test("ほかのアカウントで使われていたら失敗にする", async () => {
    linkError = { code: "auth/credential-already-in-use" }
    await expect(linkSnsAccount(provider)).rejects.toEqual(linkError)
  })
})

describe("unlinkSnsAccount", () => {
  test("その SNS だけ外す。つながっていなければ何もしない", async () => {
    user?.providerData.push({ providerId: "twitter.com", uid: "x-1" })
    await unlinkSnsAccount("twitter.com")
    expect(user?.providerData.map((item) => item.providerId)).toEqual([
      "google.com",
    ])
    unlinkError = { code: "auth/no-such-provider" }
    await unlinkSnsAccount("twitter.com")
  })
})

describe("toLinkSnsErrorMessage", () => {
  const i18n = getLinguiI18n("ja")

  test("自分で閉じたときは何も出さない", () => {
    expect(
      toLinkSnsErrorMessage({ code: "auth/popup-closed-by-user" }, "X", i18n),
    ).toBeNull()
  })

  test("使用中の SNS は、退会すれば紐付けられると伝える", () => {
    expect(
      toLinkSnsErrorMessage(
        { code: "auth/credential-already-in-use" },
        "X",
        i18n,
      ),
    ).toContain("別のAipictorsアカウントで使われています")
  })
})
