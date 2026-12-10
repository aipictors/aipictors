import { describe, expect, test } from "bun:test"
import {
  selectStudioComposeLibrary,
  type StudioComposeLibraryItem,
} from "~/routes/($lang).generation_.studio/utils/studio-compose-library"

const item = (
  id: string,
  ja: string,
  aliases: string[],
): StudioComposeLibraryItem => ({
  id,
  ja,
  en: ja,
  aliases,
  dims: [0.4, 0.5, 0.8],
  seat: false,
  placement: "floor",
})

const items = [
  item("animal/dog-cube", "イヌ", ["犬", "いぬ"]),
  item("animal/corgi", "コーギー", ["犬", "いぬ"]),
  item("animal/shiba-inu", "柴犬", ["犬", "いぬ"]),
]

describe("selectStudioComposeLibrary", () => {
  test("「犬」だけならブロック風の犬は渡さない", () => {
    const ids = selectStudioComposeLibrary("犬と散歩する男の子", items).map(
      (i) => i.id,
    )
    expect(ids).toContain("animal/corgi")
    expect(ids).not.toContain("animal/dog-cube")
  })

  test("ちび・ブロック・かわいいの指定ならブロック風も渡す", () => {
    for (const text of ["ちびの犬", "ブロック風の犬", "かわいい犬"]) {
      const ids = selectStudioComposeLibrary(text, items).map((i) => i.id)
      expect(ids).toContain("animal/dog-cube")
    }
  })
})
