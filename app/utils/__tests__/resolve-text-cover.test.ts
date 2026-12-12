import { describe, expect, test } from "bun:test"
import {
  findFirstBodyImageUrl,
  resolveTextCover,
  wrapCoverTitle,
} from "~/utils/resolve-text-cover"

describe("findFirstBodyImageUrl", () => {
  test("Markdown の最初の画像", () => {
    expect(
      findFirstBodyImageUrl(
        "前置き\n![a](https://files.aipictors.com/a.webp)\n![b](https://x/b.png)",
      ),
    ).toBe("https://files.aipictors.com/a.webp")
  })
  test("HTML の img と混在したら先に出てくる方", () => {
    expect(
      findFirstBodyImageUrl(
        `<img class="x" src="https://x/first.png">\n![b](https://x/b.png)`,
      ),
    ).toBe("https://x/first.png")
  })
  test("画像がない・https でないときは null", () => {
    expect(findFirstBodyImageUrl("ただの本文 [link](https://x)")).toBeNull()
    expect(findFirstBodyImageUrl("![a](http://x/a.png)")).toBeNull()
  })
})

describe("wrapCoverTitle", () => {
  test("幅で折り返し、行数を超えたら末尾を … にする", () => {
    const measure = (text: string) => text.length * 10
    expect(wrapCoverTitle("あいうえおかきくけこ", measure, 50, 5)).toEqual([
      "あいうえお",
      "かきくけこ",
    ])
    const lines = wrapCoverTitle("あいうえおかきくけこ", measure, 50, 1)
    expect(lines).toEqual(["あいうえ…"])
  })
})

describe("resolveTextCover", () => {
  test("表紙があればそのまま使う", async () => {
    const result = await resolveTextCover({
      cover: "data:image/png;base64,AAA",
      md: "![a](https://x/a.png)",
      title: "t",
    })
    expect(result).toEqual({
      base64: "data:image/png;base64,AAA",
      source: "cover",
    })
  })
})
