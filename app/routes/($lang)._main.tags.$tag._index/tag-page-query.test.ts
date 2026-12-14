import { describe, expect, test } from "bun:test"
import {
  isTagPageDefaultView,
  isTagPageNarrowed,
  parseTagPageQuery,
  TAG_PAGE_MAX_PAGE,
  TAG_PAGE_OFFSET_MAX,
  TAG_PAGE_SIZE,
  toPeriodStartDate,
  toRatings,
  toTagPageSearch,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"

const parse = (search: string) => parseTagPageQuery(new URLSearchParams(search))

describe("isTagPageDefaultView", () => {
  test("並び替え・絞り込みのない一覧（ページ送りを含む）は既定の表示", () => {
    expect(isTagPageDefaultView(parse(""))).toBe(true)
    expect(isTagPageDefaultView(parse("page=3"))).toBe(true)
    expect(isTagPageDefaultView(parse("orderBy=LIKES_COUNT"))).toBe(true)
  })

  test("並び替え・絞り込みの付いた一覧は既定の表示ではない", () => {
    expect(isTagPageDefaultView(parse("orderBy=DATE_CREATED"))).toBe(false)
    expect(isTagPageDefaultView(parse("sort=ASC"))).toBe(false)
    expect(isTagPageDefaultView(parse("rating=all"))).toBe(false)
    expect(isTagPageDefaultView(parse("rating=R15"))).toBe(false)
    expect(isTagPageDefaultView(parse("prompt=1&page=2"))).toBe(false)
  })
})

describe("parseTagPageQuery の年齢区分", () => {
  test("指定がなければ全年齢（G）だけ", () => {
    expect(parse("").rating).toBe("G")
    expect(parse("rating=unknown").rating).toBe("G")
    expect(toRatings(parse("").rating)).toEqual(["G"])
  })

  test("rating=all は全年齢と R15", () => {
    expect(parse("rating=all").rating).toBe("all")
    expect(toRatings(parse("rating=all").rating)).toEqual(["G", "R15"])
  })

  test("既定の全年齢は URL に出さず、すべては rating=all にする", () => {
    expect(toTagPageSearch({ rating: "G" })).toBe("")
    expect(toTagPageSearch({ rating: "all" })).toBe("?rating=all")
    expect(toTagPageSearch({ rating: "R15" })).toBe("?rating=R15")
  })
})

describe("TAG_PAGE_MAX_PAGE", () => {
  test("最後のページの offset が API の上限を超えない（超えると前のページと同じ作品がくり返し出る）", () => {
    expect(TAG_PAGE_MAX_PAGE * TAG_PAGE_SIZE).toBeLessThanOrEqual(
      TAG_PAGE_OFFSET_MAX,
    )
    expect((TAG_PAGE_MAX_PAGE + 1) * TAG_PAGE_SIZE).toBeGreaterThan(
      TAG_PAGE_OFFSET_MAX,
    )
  })

  test("上限より後ろのページの URL は最後のページとして読む", () => {
    expect(parse("page=60").page).toBe(TAG_PAGE_MAX_PAGE)
    expect(parse(`page=${TAG_PAGE_MAX_PAGE}`).page).toBe(TAG_PAGE_MAX_PAGE)
  })
})

describe("期間・種類の絞り込み", () => {
  test("period・type を読み、知らない値は全期間・すべてにする", () => {
    expect(parse("period=week&type=VIDEO")).toMatchObject({
      period: "week",
      workType: "VIDEO",
    })
    expect(parse("period=year&type=COLUMN")).toMatchObject({
      period: null,
      workType: null,
    })
  })

  test("絞った一覧は既定の表示ではなく（検索に載せない）、件数の代わりに「もっと見る」にする", () => {
    expect(isTagPageNarrowed(parse("period=month"))).toBe(true)
    expect(isTagPageNarrowed(parse("type=NOVEL"))).toBe(true)
    expect(isTagPageNarrowed(parse("orderBy=DATE_CREATED"))).toBe(false)
    expect(isTagPageDefaultView(parse("period=week"))).toBe(false)
    expect(isTagPageDefaultView(parse("type=WORK"))).toBe(false)
  })

  test("URL に出し、全期間・すべては省く", () => {
    expect(toTagPageSearch({ period: "week", workType: "NOVEL" })).toBe(
      "?period=week&type=NOVEL",
    )
    expect(toTagPageSearch({ period: null, workType: null })).toBe("")
  })

  test("期間の始まりは日本時間の日付（時刻を入れると API の使い回しが効かない）", () => {
    // 2026-12-10 01:00 JST = 2026-12-09 16:00 UTC
    const now = Date.UTC(2026, 11, 9, 16, 0)
    expect(toPeriodStartDate("week", now)).toBe("2026-12-03")
    expect(toPeriodStartDate("month", now)).toBe("2026-11-10")
  })
})

describe("絵柄・フォロー中の絞り込み", () => {
  test("style・following を読み、知らない値はすべてにする", () => {
    expect(parse("style=SEMI_REAL&following=1")).toMatchObject({
      style: "SEMI_REAL",
      isFollowing: true,
    })
    expect(parse("style=ANIME&following=yes")).toMatchObject({
      style: null,
      isFollowing: false,
    })
  })

  test("絞った一覧は既定の表示ではなく、件数の代わりに「もっと見る」にする", () => {
    expect(isTagPageNarrowed(parse("style=REAL"))).toBe(true)
    expect(isTagPageNarrowed(parse("following=1"))).toBe(true)
    expect(isTagPageDefaultView(parse("style=ILLUSTRATION"))).toBe(false)
  })

  test("URL に出し、すべては省く", () => {
    expect(toTagPageSearch({ style: "REAL", isFollowing: true })).toBe(
      "?style=REAL&following=1",
    )
    expect(toTagPageSearch({ style: null, isFollowing: false })).toBe("")
  })
})
