import { describe, expect, test } from "bun:test"
import { messageId } from "~/i18n/message-id"
import { i18nTemplate, setCatalog, translate } from "~/i18n/runtime"

setCatalog("ko", {
  [messageId("保存しました", "Saved")]: "저장했어요",
  [messageId("{0} のほかの作品", "More by {0}")]: "{0}의 다른 작품",
})

describe("translate", () => {
  test("日本語と英語はコードの文をそのまま返す", () => {
    expect(translate("ja", "保存しました", "Saved")).toBe("保存しました")
    expect(translate("en", "保存しました", "Saved")).toBe("Saved")
  })

  test("ほかの言語は翻訳ファイルの訳、なければ英語", () => {
    expect(translate("ko", "保存しました", "Saved")).toBe("저장했어요")
    expect(translate("ko", "削除しました", "Deleted")).toBe("Deleted")
    // 翻訳ファイルを読んでいない言語も英語
    expect(translate("es", "保存しました", "Saved")).toBe("Saved")
  })

  test("変数入りの文は、ビルドで付けた ID と値で訳す", () => {
    const name = "Rio"
    const id = messageId("{0} のほかの作品", "More by {0}")
    expect(
      translate(
        "ko",
        `${name} のほかの作品`,
        i18nTemplate(id)`More by ${name}`,
      ),
    ).toBe("Rio의 다른 작품")
    expect(
      translate(
        "en",
        `${name} のほかの作品`,
        i18nTemplate(id)`More by ${name}`,
      ),
    ).toBe("More by Rio")
    expect(
      translate(
        "ja",
        `${name} のほかの作品`,
        i18nTemplate(id)`More by ${name}`,
      ),
    ).toBe("Rio のほかの作品")
    // 覚えた値は 1 回だけ使う（次の固定の文に混ざらない）
    expect(translate("ko", "保存しました", "Saved")).toBe("저장했어요")
  })
})
