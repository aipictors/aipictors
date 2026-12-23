import { expect, test } from "bun:test"
import {
  ApolloClient,
  ApolloProvider,
  InMemoryCache,
} from "@apollo/client/index"
import type { ReactElement } from "react"
import { renderToStaticMarkup as renderMarkup } from "react-dom/server"
import { WorkCreatorNote } from "../work-creator-note"

// useMutation を mock.module で差し替えるとほかのテストファイルにも残るので、本物の Apollo で描く
const client = new ApolloClient({ cache: new InMemoryCache() })
const renderToStaticMarkup = (element: ReactElement) =>
  renderMarkup(<ApolloProvider client={client}>{element}</ApolloProvider>)

test("作者コメントがあれば誰にでも表示する（作者以外に編集は出さない）", () => {
  const html = renderToStaticMarkup(
    <WorkCreatorNote
      workId="1"
      note={"雪の日の駅を描きました"}
      isOwner={false}
    />,
  )
  expect(html).toContain("作者コメント")
  expect(html).toContain("雪の日の駅を描きました")
  expect(html).not.toContain("編集")
})

test("作者には編集ボタンを出す", () => {
  const html = renderToStaticMarkup(
    <WorkCreatorNote workId="1" note={"裏話"} isOwner={true} />,
  )
  expect(html).toContain("編集")
})

test("書いていなければ作者以外には何も出さない", () => {
  expect(
    renderToStaticMarkup(
      <WorkCreatorNote workId="1" note={null} isOwner={false} />,
    ),
  ).toBe("")
})

test("書いていなければ作者にだけ書くボタンを出す", () => {
  const html = renderToStaticMarkup(
    <WorkCreatorNote workId="1" note={null} isOwner={true} />,
  )
  expect(html).toContain("作者コメントを書く")
})
