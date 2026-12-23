import { expect, mock, test } from "bun:test"
import { renderToStaticMarkup } from "react-dom/server"
import { WorkCreatorNote } from "../work-creator-note"

// 本物のモジュールを残して一部だけ差し替える（mock.module はテストファイルをまたいで残るため）
const apolloActual = await import("@apollo/client/index")

mock.module("@apollo/client/index", () => ({
  ...apolloActual,
  useMutation: () => [async () => ({}), { loading: false }],
}))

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
