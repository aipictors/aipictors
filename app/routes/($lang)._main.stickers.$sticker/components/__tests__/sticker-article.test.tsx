import { afterEach, expect, test } from "bun:test"
import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable,
} from "@apollo/client/index"
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { AuthContext } from "~/contexts/auth-context"
import { StickerArticle } from "~/routes/($lang)._main.stickers.$sticker/components/sticker-article"
import { writeStickerDownloadedCache } from "~/utils/write-sticker-downloaded-cache"

const toSticker = (id: string) => ({
  id,
  title: `スタンプ${id}`,
  enTitle: null,
  imageUrl: null,
  userId: "1",
  downloadsCount: 0,
  usesCount: 0,
  likesCount: 0,
  accessType: "PUBLIC",
  isDeleted: false,
  createdAt: 0,
  categories: [],
  user: { login: "creator", name: "作者", iconUrl: null },
})

const setup = () => {
  const added: string[] = []
  const link = new ApolloLink(
    (operation) =>
      new Observable((observer) => {
        const input = operation.variables.input
        if (input !== undefined) added.push(input.stickerId)
        observer.next({
          data:
            input !== undefined
              ? {
                  createUserSticker: {
                    __typename: "StickerNode",
                    id: input.stickerId,
                  },
                }
              : {
                  sticker: {
                    __typename: "StickerNode",
                    id: operation.variables.id,
                    isDownloaded: false,
                  },
                },
        })
        observer.complete()
      }),
  )
  const client = new ApolloClient({ cache: new InMemoryCache(), link })
  const view = (id: string) => (
    <MemoryRouter>
      <ApolloProvider client={client}>
        <AuthContext.Provider
          value={
            {
              isLoading: false,
              isLoggedIn: true,
              isNotLoggedIn: false,
              userId: "viewer",
            } as never
          }
        >
          <StickerArticle sticker={toSticker(id) as never} />
        </AuthContext.Provider>
      </ApolloProvider>
    </MemoryRouter>
  )
  return { added, client, view }
}

const button = () =>
  screen.getByRole("button", { name: /マイスタンプに追加/ }) as HTMLButtonElement

const waitForAdded = (isAdded: boolean) =>
  waitFor(
    () => {
      expect(button().disabled).toBe(isAdded)
      expect(button().textContent?.includes("追加済み")).toBe(isAdded)
    },
    { timeout: 5000 },
  )

afterEach(cleanup)

test("続けて別のスタンプを追加でき、戻っても追加済みのまま", async () => {
  const { added, view } = setup()
  const { rerender } = render(view("101"))
  await waitForAdded(false)
  fireEvent.click(button())
  await waitForAdded(true)

  rerender(view("102"))
  await waitForAdded(false)
  fireEvent.click(button())
  await waitForAdded(true)
  expect(added).toEqual(["101", "102"])

  rerender(view("101"))
  await waitForAdded(true)
})

test("ページを開き直しても追加済みのままで、外したら追加できる", async () => {
  const { client, view } = setup()
  const { unmount } = render(view("201"))
  await waitForAdded(false)
  fireEvent.click(button())
  await waitForAdded(true)
  unmount()

  const reopened = render(view("201"))
  await waitForAdded(true)
  reopened.unmount()

  writeStickerDownloadedCache(client.cache, "201", false)
  render(view("201"))
  await waitForAdded(false)
})
