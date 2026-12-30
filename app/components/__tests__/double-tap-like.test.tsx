import { afterEach, beforeEach, describe, expect, test } from "bun:test"
import {
  ApolloClient,
  ApolloLink,
  ApolloProvider,
  InMemoryCache,
  Observable,
} from "@apollo/client/index"
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react"
import { MemoryRouter } from "react-router-dom"
import { ImagesPreview } from "~/components/images-preview"
import { LikeButton } from "~/components/like-button"
import { AuthContext } from "~/contexts/auth-context"
import { REPLAY_TAP_EVENT } from "~/lib/replay-pending-click"

const wait = (ms: number) =>
  act(() => new Promise<void>((resolve) => setTimeout(resolve, ms)))

function renderWork(options: {
  workId: string
  userId?: string
  isLoading?: boolean
  liked?: boolean
}) {
  const mutations: string[] = []
  const link = new ApolloLink((operation) => {
    const isMutation = operation.operationName.endsWith("WorkLike")
    if (isMutation) mutations.push(operation.operationName)
    return new Observable((observer) => {
      observer.next({
        data: isMutation
          ? {
              [operation.operationName === "CreateWorkLike"
                ? "createWorkLike"
                : "deleteWorkLike"]: {
                __typename: "WorkNode",
                id: options.workId,
                likesCount: 1,
                isLiked: operation.operationName === "CreateWorkLike",
              },
            }
          : {
              works: [
                {
                  __typename: "WorkNode",
                  id: options.workId,
                  isLiked: options.liked ?? false,
                },
              ],
            },
      })
      observer.complete()
    })
  })
  const client = new ApolloClient({ cache: new InMemoryCache(), link })
  const view = (isLoading: boolean) => {
    const userId = isLoading ? null : (options.userId ?? "viewer")
    return (
      <MemoryRouter>
        <ApolloProvider client={client}>
          <AuthContext.Provider
            value={
              {
                isLoading,
                isLoggedIn: userId !== null,
                isNotLoggedIn: false,
                userId,
              } as never
            }
          >
            <ImagesPreview
              imageURLs={["https://example.com/1.png"]}
              thumbnailUrl="https://example.com/1.png"
              currentIndex={0}
              setCurrentIndex={() => {}}
              alt="作品の絵"
              doubleTapLikeWorkId={options.workId}
            />
            <LikeButton
              targetWorkId={options.workId}
              targetWorkOwnerUserId="owner"
              defaultLiked={options.liked ?? false}
              defaultLikedCount={0}
              isUsedShortcutKey
            />
          </AuthContext.Provider>
        </ApolloProvider>
      </MemoryRouter>
    )
  }
  const { rerender } = render(view(options.isLoading ?? false))
  return { mutations, finishLoading: () => rerender(view(false)) }
}

const image = () => screen.getByAltText("作品の絵")

const tap = (x = 100, y = 100) => {
  fireEvent.touchStart(image(), { touches: [{ clientX: x, clientY: y }] })
  fireEvent.touchEnd(image(), { changedTouches: [{ clientX: x, clientY: y }] })
  // 指のタップのあとにブラウザが起こすもの
  fireEvent.mouseDown(image(), { clientX: x, clientY: y })
  fireEvent.mouseUp(image(), { clientX: x, clientY: y })
}

/** 拡大表示が開くと、背景のスクロールを止める */
const isViewerOpen = () => document.body.style.overflow === "hidden"
const hasHeart = () =>
  document.querySelector("[data-double-tap-heart]") !== null

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe("画像のダブルタップでいいね", () => {
  test("続けて 2 回タップするといいねし、拡大表示は開かない", async () => {
    const { mutations } = renderWork({ workId: "double-tap-1" })
    tap()
    tap()
    await waitFor(() => expect(mutations).toEqual(["CreateWorkLike"]))
    expect(hasHeart()).toBe(true)
    await wait(350)
    expect(isViewerOpen()).toBe(false)
  })

  test("1 回のタップは今までどおり拡大表示を開く", async () => {
    const { mutations } = renderWork({ workId: "double-tap-2" })
    tap()
    expect(isViewerOpen()).toBe(false)
    await wait(350)
    expect(isViewerOpen()).toBe(true)
    expect(mutations).toEqual([])
  })

  test("マウスのクリックは待たずに拡大表示を開く", () => {
    renderWork({ workId: "double-tap-3" })
    fireEvent.mouseDown(image(), { clientX: 5, clientY: 5 })
    fireEvent.mouseUp(image(), { clientX: 5, clientY: 5 })
    expect(isViewerOpen()).toBe(true)
  })

  test("いいね済みの作品は取り消さず、ハートだけ出す", async () => {
    const { mutations } = renderWork({ workId: "double-tap-4", liked: true })
    tap()
    tap()
    await wait(50)
    expect(hasHeart()).toBe(true)
    expect(mutations).toEqual([])
  })

  test("自分の作品は待たずに拡大表示を開く", () => {
    const { mutations } = renderWork({ workId: "double-tap-5", userId: "owner" })
    tap()
    expect(isViewerOpen()).toBe(true)
    expect(mutations).toEqual([])
  })

  test("画面の準備・ログインの確認が終わる前のダブルタップも、終わってからいいねする", async () => {
    const { mutations, finishLoading } = renderWork({
      workId: "double-tap-6",
      isLoading: true,
    })
    const event = new CustomEvent(REPLAY_TAP_EVENT, {
      bubbles: true,
      cancelable: true,
      detail: { at: Date.now(), x: 1, y: 1, isDouble: true },
    })
    act(() => {
      image().dispatchEvent(event)
    })
    expect(event.defaultPrevented).toBe(true)
    expect(mutations).toEqual([])
    finishLoading()
    await waitFor(() => expect(mutations).toEqual(["CreateWorkLike"]))
  })
})
