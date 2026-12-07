import { afterEach, expect, test } from "bun:test"
import { cleanup, render } from "@testing-library/react"
import { useHideFooterWhile, useIsFooterHidden } from "./use-footer-hidden"

afterEach(cleanup)

function List(props: { hasNext: boolean }) {
  useHideFooterWhile(props.hasNext)
  return null
}

function Footer() {
  return <p>{useIsFooterHidden() ? "hidden" : "shown"}</p>
}

test("続きのある一覧がある間だけフッターを隠し、一覧が終わる・なくなると出す", () => {
  const view = render(
    <>
      <List hasNext />
      <Footer />
    </>,
  )
  expect(view.container.textContent).toBe("hidden")
  view.rerender(
    <>
      <List hasNext={false} />
      <Footer />
    </>,
  )
  expect(view.container.textContent).toBe("shown")
  view.rerender(
    <>
      <List hasNext />
      <List hasNext />
      <Footer />
    </>,
  )
  expect(view.container.textContent).toBe("hidden")
  view.rerender(<Footer />)
  expect(view.container.textContent).toBe("shown")
})
