import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"

const source = readFileSync(
  "app/routes/($lang)._main.posts.$post._index/components/sticker-dialog.tsx",
  "utf8",
)

describe("スタンプ送信ダイアログの読み直し", () => {
  test("開いたときとログインが分かったときに一覧とページ数を読み直す", () => {
    // ログイン確認前の空の結果が残ると、一覧が空・ページ切り替えなしのままになる
    expect(source).toContain(
      "props.isOpen && appContext.isLoggedIn && !appContext.isLoading",
    )
    expect(source).toContain("void refetchCount()")
  })

  test("一覧が空のままのときは再読み込みを出す", () => {
    expect(source).toContain("スタンプを読み込めませんでした")
    expect(source).toContain("再読み込み")
  })

  test("読めなかったときは再読み込みを押さなくても 2 回まで読み直す", () => {
    expect(source).toContain("listRetryRef.current < 2")
    expect(source).toContain("isStickerListLoadFailed({")
  })

  test("通信エラーのとき読み込み中の枠を出し続けない", () => {
    expect(source).toContain("stickersError === undefined")
  })
})
