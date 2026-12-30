import { afterEach, beforeEach, describe, expect, test } from "bun:test"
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
import { LikeButton } from "~/components/like-button"
import { AuthContext } from "~/contexts/auth-context"

const renderButton = (options: {
  workId: string
  userId: string | null
  ownerId?: string
  defaultLiked?: boolean
  serverLiked?: boolean
  cache?: InMemoryCache
  isAnonymous?: boolean
  likeInputs?: Record<string, unknown>[]
  likeFetchOptions?: Record<string, unknown>[]
}) => {
  const requests: string[][] = []
  const link = new ApolloLink((operation) => {
    if (operation.variables.input !== undefined) {
      options.likeInputs?.push(operation.variables.input)
      options.likeFetchOptions?.push(operation.getContext().fetchOptions ?? {})
      return new Observable((observer) => {
        observer.next({ data: { createWorkLike: null } })
        observer.complete()
      })
    }
    const ids: string[] | undefined = operation.variables.where?.ids
    if (ids === undefined) {
      return new Observable((observer) => {
        observer.next({ data: {} })
        observer.complete()
      })
    }
    requests.push(ids)
    return new Observable((observer) => {
      observer.next({
        data: {
          works: ids.map((id) => ({
            __typename: "WorkNode",
            id,
            isLiked: options.serverLiked ?? false,
          })),
        },
      })
      observer.complete()
    })
  })
  const client = new ApolloClient({
    cache: options.cache ?? new InMemoryCache(),
    link,
  })
  const auth = {
    isLoading: false,
    isLoggedIn: options.userId !== null,
    isNotLoggedIn: options.userId === null,
    userId: options.userId,
  }
  render(
    <MemoryRouter>
      <ApolloProvider client={client}>
        <AuthContext.Provider value={auth as never}>
          <LikeButton
            targetWorkId={options.workId}
            targetWorkOwnerUserId={options.ownerId ?? "owner"}
            defaultLiked={options.defaultLiked ?? false}
            defaultLikedCount={0}
            isAnonymous={options.isAnonymous}
          />
        </AuthContext.Provider>
      </ApolloProvider>
    </MemoryRouter>,
  )
  return requests
}

const isPressed = () =>
  screen.getByRole("button", { name: "いいね" }).getAttribute("aria-pressed")

beforeEach(() => localStorage.clear())
afterEach(cleanup)

describe("いいねボタンの状態", () => {
  test("未ログインとして取得した一覧でも、いいね済みなら赤くする", async () => {
    const requests = renderButton({
      workId: "1001",
      userId: "viewer",
      serverLiked: true,
    })
    // ファイルの最初の描画は CI で 1 秒を超えることがある（waitFor の既定の 1 秒で落ちていた）
    await waitFor(() => expect(isPressed()).toBe("true"), { timeout: 5000 })
    expect(requests).toEqual([["1001"]])
  })

  test("いいねしていなければ白のまま", async () => {
    const requests = renderButton({
      workId: "1002",
      userId: "viewer",
      serverLiked: false,
    })
    await waitFor(() => expect(requests).toEqual([["1002"]]))
    expect(isPressed()).toBe("false")
  })

  test("端末に残った古い状態よりサーバーを優先する", async () => {
    localStorage.setItem(
      "work_like_1003",
      JSON.stringify({ liked: false, count: 0 }),
    )
    renderButton({
      workId: "1003",
      userId: "viewer",
      defaultLiked: true,
      serverLiked: true,
    })
    await waitFor(() => expect(isPressed()).toBe("true"))
    expect(localStorage.getItem("work_like_1003")).toBeNull()
  })

  test("ブラウザで取得済みの作品は問い合わせない", async () => {
    const cache = new InMemoryCache()
    cache.writeFragment({
      id: "WorkNode:1004",
      fragment: (await import("graphql")).parse(
        "fragment F on WorkNode { isLiked }",
      ),
      data: { __typename: "WorkNode", isLiked: true },
    })
    const requests = renderButton({
      workId: "1004",
      userId: "viewer",
      cache,
    })
    await waitFor(() => expect(isPressed()).toBe("true"))
    expect(requests).toEqual([])
  })

  test("未ログインなら問い合わせない", async () => {
    const requests = renderButton({ workId: "1005", userId: null })
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(requests).toEqual([])
  })

  test("自分の作品は問い合わせない", async () => {
    const requests = renderButton({
      workId: "1006",
      userId: "viewer",
      ownerId: "viewer",
    })
    await new Promise((resolve) => setTimeout(resolve, 60))
    expect(requests).toEqual([])
  })
})

describe("匿名いいね", () => {
  test("指定がなければ匿名かどうかを送らず、サーバーの設定に任せる", async () => {
    const likeInputs: Record<string, unknown>[] = []
    renderButton({ workId: "2001", userId: "viewer", likeInputs })
    fireEvent.click(screen.getByRole("button", { name: "いいね" }))
    await waitFor(() => expect(likeInputs).toEqual([{ workId: "2001" }]))
  })

  test("押した直後にページを離れても送信が続くようにする", async () => {
    const likeFetchOptions: Record<string, unknown>[] = []
    renderButton({ workId: "2003", userId: "viewer", likeFetchOptions })
    fireEvent.click(screen.getByRole("button", { name: "いいね" }))
    await waitFor(() => expect(likeFetchOptions).toEqual([{ keepalive: true }]))
  })

  test("作品画面で設定から決めた匿名を送る", async () => {
    const likeInputs: Record<string, unknown>[] = []
    renderButton({
      workId: "2002",
      userId: "viewer",
      isAnonymous: true,
      likeInputs,
    })
    fireEvent.click(screen.getByRole("button", { name: "いいね" }))
    await waitFor(() =>
      expect(likeInputs).toEqual([{ workId: "2002", isAnonymous: true }]),
    )
  })
})

describe("いいねボタンの見た目", () => {
  const renderLook = (props: Partial<Parameters<typeof LikeButton>[0]>) => {
    const client = new ApolloClient({
      cache: new InMemoryCache(),
      link: ApolloLink.empty(),
    })
    render(
      <MemoryRouter>
        <ApolloProvider client={client}>
          <LikeButton
            targetWorkId="2001"
            targetWorkOwnerUserId="owner"
            defaultLikedCount={0}
            {...props}
          />
        </ApolloProvider>
      </MemoryRouter>,
    )
    return screen.getByRole("button", { name: "いいね" })
  }

  test("作品ページのボタンは、いいね済みのときだけピンクになる", () => {
    const button = renderLook({ size: 40, isEmphasized: true })
    expect(button.className).toContain("bg-secondary")
    expect(button.className).not.toContain("bg-pink")
    cleanup()
    const liked = renderLook({
      size: 40,
      isEmphasized: true,
      defaultLiked: true,
    })
    expect(liked.className).toContain("bg-pink-200")
  })

  test("画像の上のハートにだけ影を付ける", () => {
    const heartOf = (button: HTMLElement) =>
      button.querySelector("svg")?.getAttribute("class") ?? ""
    expect(heartOf(renderLook({ isBackgroundNone: true }))).toContain(
      "drop-shadow",
    )
    cleanup()
    expect(
      heartOf(renderLook({ isBackgroundNone: true, isShadowNone: true })),
    ).not.toContain("drop-shadow")
  })
})
