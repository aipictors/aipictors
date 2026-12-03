import { describe, expect, test } from "bun:test"
import { formatOmissionNumber } from "~/utils/to-omission-number-text"

describe("formatOmissionNumber", () => {
  test("日本語は万・億で短くする", () => {
    expect(formatOmissionNumber(9999, "ja")).toBe("9,999")
    expect(formatOmissionNumber(70000, "ja")).toBe("7万")
    expect(formatOmissionNumber(123456, "ja")).toBe("12.35万")
    expect(formatOmissionNumber(120000000, "ja")).toBe("1.2億")
  })

  test("英語では 7万 を 7K ではなく 70K にする", () => {
    expect(formatOmissionNumber(9999, "en")).toBe("9,999")
    expect(formatOmissionNumber(70000, "en")).toBe("70K")
    expect(formatOmissionNumber(123456, "en")).toBe("123.5K")
    expect(formatOmissionNumber(120000000, "en")).toBe("120M")
  })
})
