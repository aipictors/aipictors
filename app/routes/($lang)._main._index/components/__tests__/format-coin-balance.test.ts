import { describe, expect, test } from "bun:test"
import { formatCoinBalance } from "~/routes/($lang)._main._index/components/user-navigation-menu-content"

describe("formatCoinBalance", () => {
  test("省略せずカンマ区切りの整数で出す", () => {
    expect(formatCoinBalance(0)).toBe("0")
    expect(formatCoinBalance(7)).toBe("7")
    expect(formatCoinBalance(663)).toBe("663")
    expect(formatCoinBalance(1234)).toBe("1,234")
    expect(formatCoinBalance(95000)).toBe("95,000")
    expect(formatCoinBalance(95396)).toBe("95,396")
    expect(formatCoinBalance(1234567)).toBe("1,234,567")
    expect(formatCoinBalance(12.9)).toBe("12")
  })
})
