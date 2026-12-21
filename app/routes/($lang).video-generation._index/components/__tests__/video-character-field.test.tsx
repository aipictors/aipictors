import { afterEach, expect, test } from "bun:test"
import { cleanup, fireEvent, render } from "@testing-library/react"
import { VideoCharacterField } from "~/routes/($lang).video-generation._index/components/video-character-field"
import type { VideoCharacter } from "~/routes/($lang).video-generation._index/utils/video-characters-api"

afterEach(() => {
  cleanup()
})

const mio: VideoCharacter = {
  id: "mio000001",
  name: "ミオ",
  imageUrl: "https://generative-files.aipictors.com/video-characters/1/a.png",
  description: "銀髪ロング",
  descriptionEn: "long silver hair",
  rating: "G",
  createdAt: "",
}
const rin: VideoCharacter = { ...mio, id: "rin000001", name: "リン" }

const renderField = (props: {
  selectedIds?: string[]
  onSelected?: (ids: string[]) => void
}) =>
  render(
    <VideoCharacterField
      characters={[mio, rin]}
      onCharactersChange={() => {}}
      selectedIds={props.selectedIds ?? []}
      onSelectedIdsChange={props.onSelected ?? (() => {})}
      videoImageUrls={[]}
      storyImageUrls={[]}
      uploadImage={async () => null}
      note="説明"
    />,
  )

test("人物を選んでいないときは「人物を追加」だけを出す", () => {
  const view = renderField({})
  expect(view.getByTestId("video-character-add")).not.toBeNull()
  expect(view.queryAllByTestId("video-character-chip")).toHaveLength(0)
})

test("選んだ人物は名前つきのチップになり、×で外せる", () => {
  const changed: string[][] = []
  const view = renderField({
    selectedIds: [mio.id],
    onSelected: (ids) => changed.push(ids),
  })
  expect(view.getAllByTestId("video-character-chip")).toHaveLength(1)
  fireEvent.click(view.getByLabelText("ミオ を外す"))
  expect(changed).toEqual([[]])
})

test("追加を押すと、登録した人物の一覧から選べる", () => {
  const changed: string[][] = []
  const view = renderField({ onSelected: (ids) => changed.push(ids) })
  fireEvent.click(view.getByTestId("video-character-add"))
  const cards = view.getAllByTestId("video-character-card")
  expect(cards).toHaveLength(2)
  fireEvent.click(cards[0].querySelector("button") as HTMLButtonElement)
  expect(changed).toEqual([[mio.id]])
})
