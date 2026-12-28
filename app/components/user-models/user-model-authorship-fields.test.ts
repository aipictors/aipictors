import { describe, expect, test } from "bun:test"
import { isAuthorshipComplete } from "~/components/user-models/user-model-authorship-fields"

describe("isAuthorshipComplete", () => {
  test("未申告（モデルライブラリのアップロードで作者を選んでいない）は不可", () => {
    expect(
      isAuthorshipComplete({
        isOriginal: null,
        sourceUrl: null,
        sourceCreator: null,
      }),
    ).toBe(false)
  })

  test("自分で作ったモデルは出典なしで可", () => {
    expect(
      isAuthorshipComplete({
        isOriginal: true,
        sourceUrl: null,
        sourceCreator: null,
      }),
    ).toBe(true)
  })

  test("他の人のモデルは URL と作者名が両方あるときだけ可", () => {
    const base = { isOriginal: false as const }
    expect(
      isAuthorshipComplete({ ...base, sourceUrl: null, sourceCreator: null }),
    ).toBe(false)
    expect(
      isAuthorshipComplete({
        ...base,
        sourceUrl: "https://civitai.com/models/1",
        sourceCreator: " ",
      }),
    ).toBe(false)
    expect(
      isAuthorshipComplete({
        ...base,
        sourceUrl: "https://civitai.com/models/1",
        sourceCreator: "someone",
      }),
    ).toBe(true)
  })
})
