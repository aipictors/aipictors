import { describe, expect, test } from "bun:test"
import { isPayoutAccountRequired } from "~/lib/creator-rewards"

const base = (
  balances: {
    holdingYen?: number
    availableYen?: number
    inPayoutYen?: number
  },
  opts: { joined?: boolean; payoutReady?: boolean } = {},
) => ({
  joined: opts.joined ?? true,
  profile:
    opts.joined === false
      ? null
      : ({ payoutReady: opts.payoutReady ?? false } as never),
  config: { minYen: 3000 },
  balances: {
    holdingYen: balances.holdingYen ?? 0,
    availableYen: balances.availableYen ?? 0,
    inPayoutYen: balances.inPayoutYen ?? 0,
    paidYen: 0,
    reversedYen: 0,
    totalCoins: 0,
  },
})

describe("isPayoutAccountRequired", () => {
  test("振込の最低額に届くまでは口座の登録を求めない", () => {
    expect(isPayoutAccountRequired(base({}))).toBe(false)
    expect(isPayoutAccountRequired(base({ holdingYen: 2999 }))).toBe(false)
  })

  test("確認期間中も含めて最低額に届いたら登録を求める", () => {
    expect(isPayoutAccountRequired(base({ holdingYen: 3000 }))).toBe(true)
    expect(
      isPayoutAccountRequired(base({ holdingYen: 1000, availableYen: 2000 })),
    ).toBe(true)
  })

  test("登録済み・未参加なら求めない", () => {
    expect(
      isPayoutAccountRequired(
        base({ availableYen: 5000 }, { payoutReady: true }),
      ),
    ).toBe(false)
    expect(
      isPayoutAccountRequired(base({ availableYen: 5000 }, { joined: false })),
    ).toBe(false)
  })
})
