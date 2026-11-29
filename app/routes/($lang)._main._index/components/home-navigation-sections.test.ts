import { describe, expect, test } from "bun:test"
import { getHomeNavigationSections } from "~/routes/($lang)._main._index/components/home-navigation-sections"

const findPlus = (
  plusStatus: "unknown" | "guest" | "free" | "member",
  liteOffer?: "unknown" | "trial" | "half" | "none",
) =>
  getHomeNavigationSections({
    isSensitive: false,
    isModerator: false,
    plusStatus,
    liteOffer,
  })
    .flatMap((section) =>
      section.items.map((item) => ({ ...item, section: section.key })),
    )
    .filter((item) => item.href === "/plus")

describe("getHomeNavigationSections の Aipictors+", () => {
  test("未ログイン・プランなしの人には上のほうに出す。印はお試しの対象なら 7 日間無料、対象外なら初月半額、確認中は出さない", () => {
    for (const status of ["guest", "free"] as const) {
      const [item, ...rest] = findPlus(status, "trial")
      expect(rest).toHaveLength(0)
      expect(item.section).toBe("main")
      expect(item.label.message).toBe("Aipictors+")
      // メニューは幅が狭いので短く書く（長いとサービス名が切れる）
      expect(item.badge?.message).toBe("7日間無料")
      expect(item.growthEvent).toBe("plus_nav_click")
    }
    expect(findPlus("free", "half")[0].badge?.message).toBe("初月半額")
    expect(findPlus("free", "unknown")[0].badge).toBeUndefined()
  })

  test("加入中の人には案内を出さず、「その他」に管理の入口だけ置く", () => {
    const [item, ...rest] = findPlus("member")
    expect(rest).toHaveLength(0)
    expect(item.section).toBe("more")
    expect(item.label.message).toBe("プランの管理")
    expect(item.badge).toBeUndefined()
    expect(item.growthEvent).toBeUndefined()
  })

  test("確認中は出さない（加入中の人に一瞬だけ案内が出ないように）", () => {
    expect(findPlus("unknown")).toHaveLength(0)
  })
})

describe("getHomeNavigationSections の小説・コラム", () => {
  const findHref = (isSensitive: boolean, key: string) =>
    getHomeNavigationSections({ isSensitive, isModerator: false })
      .flatMap((section) => section.items)
      .find((item) => item.key === key)?.href

  test("全年齢では /novels・/notes、R18 では R18 の一覧へ（R18 でもリンクを消さない）", () => {
    expect(findHref(false, "novels")).toBe("/novels")
    expect(findHref(false, "notes")).toBe("/notes")
    expect(findHref(true, "novels")).toBe("/r/novels")
    expect(findHref(true, "notes")).toBe("/r/notes")
  })
})
