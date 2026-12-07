import { describe, expect, test } from "bun:test"
import {
  toReadingWorks,
  toReadingWorksVariables,
  toServerReadingRatings,
} from "~/components/works-index/reading-works-query"

const work = (id: string, rating: "G" | "R15" | "R18" | "R18G") => ({
  id,
  title: "t",
  enTitle: "",
  titleTranslations: [],
  sourceLocale: null,
  description: "あらすじ",
  rating,
  likesCount: 0,
  commentsCount: 0,
  createdAt: 1_700_000_000,
  smallThumbnailImageURL: "",
  smallThumbnailImageWidth: 0,
  user: null,
})

describe("toServerReadingRatings", () => {
  test("全年齢の一覧は R-15 も出す", () => {
    expect(toServerReadingRatings(false)).toEqual(["G", "R15"])
  })

  test("R18 の一覧は R18 だけ（R18G は画面で取り直すときだけ）", () => {
    expect(toServerReadingRatings(true)).toEqual(["R18"])
  })
})

describe("toReadingWorksVariables", () => {
  test("年齢制限をそのまま渡し、全年齢に固定する isSensitive は使わない", () => {
    const variables = toReadingWorksVariables({
      kind: "novel",
      page: 2,
      sort: "popular",
      q: "",
      ratings: ["G"],
    })
    expect(variables.where.ratings).toEqual(["G"])
    expect("isSensitive" in variables.where).toBe(false)
    expect(variables.where.orderBy).toBe("LIKES_COUNT")
    expect(variables.offset).toBe(48)
    expect("tagNames" in variables.where).toBe(false)
  })

  test("タグを指定したらそのタグで絞る", () => {
    const variables = toReadingWorksVariables({
      kind: "column",
      page: 0,
      sort: "new",
      q: "",
      tag: "プロンプト",
      ratings: ["G", "R15"],
    })
    expect(variables.where.tagNames).toEqual(["プロンプト"])
    expect(variables.where.workType).toBe("COLUMN")
  })
})

describe("toReadingWorks", () => {
  test("指定した区分以外の作品は外す", () => {
    const works = toReadingWorks(
      [work("1", "G"), work("2", "R15"), work("3", "R18")] as never,
      ["G", "R15"],
    )
    expect(works.map((item) => item.id)).toEqual(["1", "2"])
    expect(works[1]?.rating).toBe("R15")
  })
})
