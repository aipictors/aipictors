import { afterEach, expect, test } from "bun:test"
import { act, renderHook, render, fireEvent } from "@testing-library/react"
import { setupI18n } from "@lingui/core"
import { I18nProvider } from "@lingui/react"
import { CommentSendError } from "~/components/comment-send-error"
import { useCommentDraft } from "./use-comment-draft"

afterEach(() => window.localStorage.clear())

const open = () =>
  renderHook(({ user, target }) => useCommentDraft(user, target), {
    initialProps: { user: "a", target: "reply:1" },
  })

test("通信失敗・空の応答でも閉じて開き直せる。成功後だけ消える", async () => {
  const { result, unmount } = open()
  act(() => result.current.edit("  本文\n続き  "))
  await act(async () => {
    await result.current.send(async () => {
      throw new Error("Failed to fetch")
    })
  })
  expect(result.current.text).toBe("  本文\n続き  ")
  expect(result.current.failure).not.toBeNull()
  act(() => result.current.dismiss())
  expect(result.current.failure).toBeNull()
  await act(async () => {
    await result.current.send(async () => null)
  })
  expect(result.current.failure).not.toBeNull()
  unmount()
  const next = open()
  expect(next.result.current.text).toBe("  本文\n続き  ")
  await act(async () => {
    await next.result.current.send(async () => ({ id: "42" }))
  })
  expect(next.result.current.text).toBe("")
  expect(open().result.current.text).toBe("")
})

test("ユーザーと返信先を分離する", () => {
  const { result, rerender } = open()
  act(() => result.current.edit("A"))
  rerender({ user: "b", target: "reply:1" })
  expect(result.current.text).toBe("")
  rerender({ user: "a", target: "reply:2" })
  expect(result.current.text).toBe("")
  rerender({ user: "a", target: "reply:1" })
  expect(result.current.text).toBe("A")
})

test("二重送信を防ぎ、送信中の追記を保持する", async () => {
  const { result } = open()
  act(() => result.current.edit("送信"))
  let count = 0
  const submit = async () => ({ id: String(++count) })
  await act(async () => {
    const pending = result.current.send(submit)
    result.current.edit("追記")
    await result.current.send(submit)
    await pending
  })
  expect(count).toBe(1)
  expect(result.current.text).toBe("追記")
  expect(open().result.current.text).toBe("追記")
})

test("生の英文を表示せず、閉じる操作でエラーだけを消す", () => {
  const i18n = setupI18n({ locale: "ja", messages: { ja: {} } })
  let closed = false
  const view = render(
    <I18nProvider i18n={i18n}>
      <CommentSendError
        failure={{ error: new Error("Failed to fetch") }}
        dismiss={() => {
          closed = true
        }}
      />
    </I18nProvider>,
  )
  expect(view.getByRole("alert").textContent).toContain("送信に失敗しました")
  fireEvent.click(view.getByRole("button", { name: "閉じる" }))
  expect(closed).toBe(true)
})
