import { afterEach, beforeEach, describe, expect, mock, test } from "bun:test"
import { act, cleanup, render } from "@testing-library/react"
import { useContext } from "react"

type Listener = (user: unknown) => void

let authListener: Listener | null = null
let currentUser: unknown = null

// ほかのテストに影響しないよう、本物の中身に必要なものだけ上書きする
const realFirebaseAuth = await import("firebase/auth")
const realRunAfterLoadIdle = await import("~/utils/run-after-load-idle")
const realTrackFunnelEvent = await import("~/utils/track-funnel-event")

mock.module("firebase/auth", () => ({
  ...realFirebaseAuth,
  getAuth: () => ({ currentUser }),
  getIdTokenResult: async (user: { uid: string }) => ({
    claims: { userId: user.uid, login: `login-${user.uid}` },
  }),
  onAuthStateChanged: (_auth: unknown, listener: Listener) => {
    authListener = listener
    return () => {
      authListener = null
    }
  },
  onIdTokenChanged: () => () => {},
}))

mock.module("~/utils/run-after-load-idle", () => ({
  ...realRunAfterLoadIdle,
  withFirebaseAnalytics: () => {},
}))

mock.module("~/utils/track-funnel-event", () => ({
  ...realTrackFunnelEvent,
  trackFunnelEventOnce: () => {},
}))

const { AuthContextProvider } = await import(
  "~/components/auth-context-provider"
)
const { AuthContext } = await import("~/contexts/auth-context")
const { waitForAuthRestore } = await import("~/utils/auth-session-backup")

const makeUser = (uid: string) => ({
  uid,
  displayName: null,
  providerId: "firebase",
  providerData: [],
  metadata: { creationTime: "2020-01-01T00:00:00Z" },
  toJSON: () => ({ uid }),
})

const states: string[] = []

function Probe() {
  const auth = useContext(AuthContext)
  const state = auth.isLoading
    ? "loading"
    : auth.isLoggedIn
      ? `in:${auth.userId}`
      : "out"
  states.push(state)
  return <span>{state}</span>
}

const flush = async () => {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0))
  })
}

describe("AuthContextProvider", () => {
  beforeEach(() => {
    states.length = 0
    localStorage.clear()
  })

  afterEach(() => {
    cleanup()
  })

  test("ログイン中のユーザーが一時的に消えて戻る間も、読み込み中に戻さない", async () => {
    render(
      <AuthContextProvider>
        <Probe />
      </AuthContextProvider>,
    )
    const user = makeUser("u1")
    currentUser = user
    await act(async () => authListener?.(user))
    await flush()
    expect(states.at(-1)).toBe("in:u1")

    // 自分でログアウトしていない（控えがある）のに Firebase がユーザーを消した
    localStorage.setItem(
      "aipictors.authBackup",
      JSON.stringify({ uid: "u1", value: { uid: "u1" } }),
    )
    const before = states.length
    currentUser = null
    await act(async () => authListener?.(null))
    await flush()

    // 書き戻しで同じユーザーが戻ってきた
    const restored = makeUser("u1")
    currentUser = restored
    await act(async () => authListener?.(restored))
    await flush()

    const during = states.slice(before)
    expect(during).not.toContain("loading")
    expect(during).not.toContain("out")
    expect(states.at(-1)).toBe("in:u1")
  })

  test("書き戻しの間の API のリクエストは、ユーザーが戻るのを待つ", async () => {
    render(
      <AuthContextProvider>
        <Probe />
      </AuthContextProvider>,
    )
    const user = makeUser("u2")
    currentUser = user
    await act(async () => authListener?.(user))
    await flush()

    localStorage.setItem(
      "aipictors.authBackup",
      JSON.stringify({ uid: "u2", value: { uid: "u2" } }),
    )
    currentUser = null
    await act(async () => authListener?.(null))

    let waited = false
    const waiting = waitForAuthRestore().then(() => {
      waited = true
    })
    await flush()
    expect(waited).toBe(false)

    const restored = makeUser("u2")
    currentUser = restored
    await act(async () => authListener?.(restored))
    await waiting
    expect(waited).toBe(true)
  })

  test("ログインしていない状態からのログインは、これまでどおり読み込み中を経てログイン表示になる", async () => {
    render(
      <AuthContextProvider>
        <Probe />
      </AuthContextProvider>,
    )
    currentUser = null
    await act(async () => authListener?.(null))
    await flush()
    expect(states.at(-1)).toBe("out")

    const user = makeUser("u3")
    currentUser = user
    await act(async () => authListener?.(user))
    await flush()
    expect(states).toContain("loading")
    expect(states.at(-1)).toBe("in:u3")
  })
})
