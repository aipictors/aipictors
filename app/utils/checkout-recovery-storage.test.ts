import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  test,
} from "bun:test"
import {
  clearCheckoutStarted,
  markCheckoutRecoveryChecked,
  markCheckoutRecoveryResumed,
  markCheckoutStarted,
  shouldCheckCheckoutRecovery,
  takeCheckoutRecoveryResumed,
} from "./checkout-recovery-storage"

const MINUTE = 60 * 1000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

const store = new Map<string, string>()
const globals = globalThis as { window?: unknown }
// ほかのテストに影響しないように、このファイルの間だけ window を置く
let previousWindow: unknown

beforeAll(() => {
  previousWindow = globals.window
  globals.window = {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
      removeItem: (key: string) => store.delete(key),
    },
  }
})

afterAll(() => {
  if (previousWindow === undefined) {
    Reflect.deleteProperty(globals, "window")
  } else {
    globals.window = previousWindow
  }
})

beforeEach(() => store.clear())

describe("「お手続きの続き」を確かめる間隔", () => {
  const now = 1_800_000_000_000

  test("まだ確かめていなければ確かめる", () => {
    expect(shouldCheckCheckoutRecovery(now)).toBe(true)
  })

  test("決済を始めていない端末は 6 時間おき", () => {
    markCheckoutRecoveryChecked(now - 5 * HOUR)
    expect(shouldCheckCheckoutRecovery(now)).toBe(false)
    markCheckoutRecoveryChecked(now - 6 * HOUR)
    expect(shouldCheckCheckoutRecovery(now)).toBe(true)
  })

  test("7 日以内に決済を始めた端末は 15 分おき。閉じたり押したりしたら 6 時間おきに戻る", () => {
    markCheckoutStarted(now - 2 * DAY)
    markCheckoutRecoveryChecked(now - 10 * MINUTE)
    expect(shouldCheckCheckoutRecovery(now)).toBe(false)
    markCheckoutRecoveryChecked(now - 16 * MINUTE)
    expect(shouldCheckCheckoutRecovery(now)).toBe(true)
    clearCheckoutStarted()
    expect(shouldCheckCheckoutRecovery(now)).toBe(false)
  })

  test("8 日前に始めた決済は数えない", () => {
    markCheckoutStarted(now - 8 * DAY)
    markCheckoutRecoveryChecked(now - 20 * MINUTE)
    expect(shouldCheckCheckoutRecovery(now)).toBe(false)
  })
})

describe("押してから払った人", () => {
  const now = 1_800_000_000_000

  test("2 日以内なら種類を 1 回だけ返す", () => {
    markCheckoutRecoveryResumed("trial", now - DAY)
    expect(takeCheckoutRecoveryResumed(now)).toBe("trial")
    expect(takeCheckoutRecoveryResumed(now)).toBeNull()
  })

  test("2 日より前・壊れた値は数えない", () => {
    markCheckoutRecoveryResumed("subscription", now - 3 * DAY)
    expect(takeCheckoutRecoveryResumed(now)).toBeNull()
    store.set("aipictors-checkout-recovery-resumed", "broken")
    expect(takeCheckoutRecoveryResumed(now)).toBeNull()
  })
})
