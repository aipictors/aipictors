import { describe, expect, test } from "bun:test"
import type { PostImageFormInputAction } from "~/routes/($lang)._main.new.image/reducers/actions/post-image-form-input-action"
import {
  applyGeneratedContentToPostForm,
  pickGeneratedTagsOnly,
  pickGeneratedTagsToAdd,
} from "~/routes/($lang)._main.new.image/utils/post-form-generated-content"
import { getLinguiI18n } from "~/lib/i18n/lingui"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"

const tagsOf = (count: number) =>
  Array.from({ length: count }, (_, i) => ({ id: String(i), text: `tag${i}` }))

describe("pickGeneratedTagsToAdd", () => {
  test("前後の空白を取り、空のものと今あるものは除く", () => {
    expect(
      pickGeneratedTagsToAdd({
        tags: [" a ", "", "  ", "TAG0"],
        currentTags: tagsOf(1),
      }),
    ).toEqual({ tags: ["a"], isLimitReached: false })
  })

  test("20 個までで止める", () => {
    expect(
      pickGeneratedTagsToAdd({
        tags: ["a", "b", "c"],
        currentTags: tagsOf(18),
      }),
    ).toEqual({ tags: ["a", "b"], isLimitReached: true })
  })

  test("ちょうど 20 個になったときも上限に達した扱いになる", () => {
    expect(
      pickGeneratedTagsToAdd({ tags: ["a"], currentTags: tagsOf(19) }),
    ).toEqual({ tags: ["a"], isLimitReached: true })
  })
})

describe("applyGeneratedContentToPostForm", () => {
  test("日本語・英語の順に入れて、空のものは入れない", () => {
    const actions: PostImageFormInputAction[] = []
    applyGeneratedContentToPostForm({
      i18n: getLinguiI18n(DEFAULT_LOCALE),
      data: {
        title: "題",
        titleEn: "  ",
        description: "説明",
        descriptionEn: "desc",
        tags: ["日本語"],
        tagsEn: ["english"],
      },
      tags: [],
      dispatchInput: (action) => actions.push(action),
    })
    expect(actions.map((action) => action.type)).toEqual([
      "SET_TITLE",
      "SET_CAPTION",
      "SET_EN_CAPTION",
      "ADD_TAG",
      "ADD_TAG",
    ])
  })
})

describe("pickGeneratedTagsOnly", () => {
  test("タイトル・キャプションを落としてタグだけを残す", () => {
    expect(
      pickGeneratedTagsOnly({
        title: "タイトル",
        description: "キャプション",
        titleEn: "Title",
        descriptionEn: "Caption",
        tags: ["a"],
        tagsEn: ["b"],
      }),
    ).toEqual({ tags: ["a"], tagsEn: ["b"] })
  })
})
