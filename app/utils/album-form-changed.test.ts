import { describe, expect, test } from "bun:test"
import {
  type AlbumFormValues,
  isAlbumFormChanged,
} from "~/utils/album-form-changed"

const empty: AlbumFormValues = {
  title: "",
  description: "",
  rating: "G",
  workIds: [],
  thumbnail: "",
}

describe("isAlbumFormChanged", () => {
  test("開いたままなら変わっていない", () => {
    expect(isAlbumFormChanged({ ...empty }, empty)).toBe(false)
  })

  test("タイトル・説明を入れたら変わった", () => {
    expect(isAlbumFormChanged({ ...empty, title: "a" }, empty)).toBe(true)
    expect(isAlbumFormChanged({ ...empty, description: "a" }, empty)).toBe(true)
  })

  test("作品・年齢制限・カバーを変えたら変わった", () => {
    expect(isAlbumFormChanged({ ...empty, workIds: ["1"] }, empty)).toBe(true)
    expect(isAlbumFormChanged({ ...empty, rating: "R18" }, empty)).toBe(true)
    expect(isAlbumFormChanged({ ...empty, thumbnail: "data:x" }, empty)).toBe(
      true,
    )
    expect(
      isAlbumFormChanged({ ...empty, isThumbnailCleared: true }, empty),
    ).toBe(true)
  })

  test("作品の並びが変わったら変わった", () => {
    const initial = { ...empty, workIds: ["1", "2"] }
    expect(
      isAlbumFormChanged({ ...initial, workIds: ["2", "1"] }, initial),
    ).toBe(true)
    expect(
      isAlbumFormChanged({ ...initial, workIds: ["1", "2"] }, initial),
    ).toBe(false)
  })
})
