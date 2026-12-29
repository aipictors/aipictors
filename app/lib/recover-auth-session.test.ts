import { afterAll, beforeEach, expect, mock, test } from "bun:test"
import * as realApp from "firebase/app"
import * as realAuth from "firebase/auth"

const app = { ...realApp }
const auth = { ...realAuth }

let token = "old"
let refreshes = 0
let currentUser: object | null = {}

mock.module("firebase/app", () => ({ ...app, getApps: () => [{}] }))
mock.module("firebase/auth", () => ({
  ...auth,
  getAuth: () => ({ currentUser, authStateReady: async () => {} }),
  getIdToken: async (_user: object, force?: boolean) => {
    await Promise.resolve()
    if (force) {
      refreshes += 1
      token = `new${refreshes}`
    }
    return token
  },
}))

const { recoverAuthSession } = await import("~/lib/recover-auth-session")

beforeEach(() => {
  currentUser = {}
})

afterAll(() => {
  mock.module("firebase/app", () => app)
  mock.module("firebase/auth", () => auth)
})

test("同時に断られた問い合わせは、トークンを 1 回だけ取り直して全部送り直す", async () => {
  const results = await Promise.all([
    recoverAuthSession("old"),
    recoverAuthSession("old"),
    recoverAuthSession("old"),
  ])
  expect(results).toEqual([true, true, true])
  expect(refreshes).toBe(1)
})

test("取り直す前のトークンで断られたら、取り直さずに送り直す", async () => {
  expect(await recoverAuthSession("old")).toBe(true)
  expect(refreshes).toBe(1)
})

test("取り直したばかりのトークンでも断られたら、送り直さない", async () => {
  expect(await recoverAuthSession(token)).toBe(false)
  expect(refreshes).toBe(1)
})

test("トークンを付けずに送っていたら送り直し、ログインしていなければ送り直さない", async () => {
  expect(await recoverAuthSession(null)).toBe(true)
  currentUser = null
  expect(await recoverAuthSession(null)).toBe(false)
})
