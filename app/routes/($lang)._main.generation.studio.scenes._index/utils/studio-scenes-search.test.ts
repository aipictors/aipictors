import { expect, test } from "bun:test"
import {
  parseStudioScenesSearch,
  toStudioScenesWhere,
} from "~/routes/($lang)._main.generation.studio.scenes._index/utils/studio-scenes-search"

test("URL の条件を読む（知らない値は既定）", () => {
  expect(parseStudioScenesSearch(new URLSearchParams(""))).toEqual({
    q: "",
    tags: [],
    sort: "NEW",
    rating: "all-ages",
    kind: null,
    page: 0,
  })
  const search = parseStudioScenesSearch(
    new URLSearchParams("q=教室&tags=%23座り,ＰＯＳＥ&sort=USED&rating=r18&kind=POSE&page=3"),
  )
  expect(search).toEqual({
    q: "教室",
    tags: ["座り", "pose"],
    sort: "USED",
    rating: "r18",
    kind: "POSE",
    page: 2,
  })
  expect(toStudioScenesWhere(search)).toEqual({
    search: "教室",
    tags: ["座り", "pose"],
    ratings: ["R18", "R18G"],
    kinds: ["POSE"],
    sort: "USED",
  })
  expect(parseStudioScenesSearch(new URLSearchParams("sort=x&rating=y&kind=z&page=-1"))).toMatchObject({
    sort: "NEW",
    rating: "all-ages",
    kind: null,
    page: 0,
  })
})
