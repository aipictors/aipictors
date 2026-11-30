import { describe, expect, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { MemoryRouter } from "react-router"
import { CommentUserLink } from "~/components/comment-user-link"

const render = (isWithdrawn: boolean) =>
  renderToStaticMarkup(
    <MemoryRouter>
      <CommentUserLink userId="123" isWithdrawn={isWithdrawn}>
        名前
      </CommentUserLink>
    </MemoryRouter>,
  )

describe("CommentUserLink", () => {
  test("ふつうの人はユーザーページへのリンクにする", () => {
    expect(render(false)).toContain('href="/users/123"')
  })

  test("退会済みの人はリンクにしない", () => {
    const html = render(true)
    expect(html).not.toContain("href=")
    expect(html).toContain("名前")
  })
})
