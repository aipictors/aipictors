import { describe, expect, test } from "bun:test"
import type { ModelLibraryItem } from "~/components/model-library/model-library-types"
import { sortUsableLorasFirst } from "~/components/model-library/model-library-utils"

const item = (key: string, kind: "LORA" | "CHECKPOINT") =>
  ({ key, kind }) as ModelLibraryItem

describe("sortUsableLorasFirst", () => {
  test("効かない LoRA だけを下に回し、ほかの順番は変えない", () => {
    const items = [
      item("sd15-a", "LORA"),
      item("il-a", "LORA"),
      item("ckpt", "CHECKPOINT"),
      item("sd15-b", "LORA"),
      item("il-b", "LORA"),
    ]
    const sorted = sortUsableLorasFirst(
      items,
      (target) => !target.key.startsWith("sd15"),
    )
    expect(sorted.map((target) => target.key)).toEqual([
      "il-a",
      "ckpt",
      "il-b",
      "sd15-a",
      "sd15-b",
    ])
  })

  test("判定がないとき・分からない（null）ときはそのまま", () => {
    const items = [item("a", "LORA"), item("b", "LORA")]
    expect(sortUsableLorasFirst(items, undefined)).toBe(items)
    expect(sortUsableLorasFirst(items, () => null)).toBe(items)
  })
})
