import { getLinguiI18n } from "~/lib/i18n/lingui"
import { afterAll, afterEach, beforeEach, expect, mock, test } from "bun:test"

type CreateWorkArgs = {
  variables: { input: { imageUrls: string[]; rating?: string } }
}

const toastMock = mock((_message: string) => {})
const createWork = mock(
  async (_args: CreateWorkArgs): Promise<unknown> => ({
    data: { createWork: { id: "new", uuid: "new-uuid" } },
  }),
)
const linkWorkToGenerations = mock(
  async (_args: {
    variables: { workId: string; generationNanoids: string[] }
  }): Promise<unknown> => ({ data: { linkWorkToGenerations: 1 } }),
)
const checkWorkByImageHash = mock(
  async (): Promise<{ data?: unknown; error?: Error }> => ({
    data: { workByImageHash: null },
  }),
)
const lazyQueryOptions: unknown[] = []

const sonner = await import("sonner")
mock.module("sonner", () => ({ ...sonner, toast: toastMock }))
const apolloClient = await import("@apollo/client/index")
mock.module("@apollo/client/index", () => ({
  ...apolloClient,
  useMutation: (query: { definitions?: { name?: { value?: string } }[] }) => [
    query.definitions?.[0]?.name?.value === "LinkWorkToGenerations"
      ? linkWorkToGenerations
      : createWork,
    { loading: false },
  ],
  useLazyQuery: (_query: unknown, options: unknown) => {
    lazyQueryOptions.push(options)
    return [checkWorkByImageHash]
  },
}))
const resizeModule = await import("~/utils/resize-image")
mock.module("~/utils/resize-image", () => ({
  ...resizeModule,
  resizeThumbnail: async () => ({
    base64: "data:image/webp;base64,AAAA",
    width: 1,
    height: 1,
  }),
  resizeImage: async () => ({
    base64: "data:image/jpeg;base64,AAAA",
    width: 1,
    height: 1,
  }),
}))
const sizeModule = await import("~/utils/get-size-from-base64")
mock.module("~/utils/get-size-from-base64", () => ({
  ...sizeModule,
  getSizeFromBase64: async () => ({ width: 1, height: 1 }),
}))
const draftModule = await import(
  "~/routes/($lang)._main.new.image/utils/post-image-draft"
)
mock.module("~/routes/($lang)._main.new.image/utils/post-image-draft", () => ({
  ...draftModule,
  clearPersistedPostDrafts: async () => {},
}))

let suggestedCount = 0
const autoMosaicModule = await import(
  "~/routes/($lang)._main.new.image/utils/post-auto-mosaic"
)
mock.module("~/routes/($lang)._main.new.image/utils/post-auto-mosaic", () => ({
  ...autoMosaicModule,
  countSuggestedMosaicImages: () => suggestedCount,
}))
let confirmAnswers: boolean[] = []
const confirmMessages: string[] = []
const fakeConfirm = (message?: string) => {
  confirmMessages.push(message ?? "")
  return confirmAnswers.shift() ?? false
}
// 他のテストのファイルと同じ window を使うので、confirm だけ差し替えて戻す
const realWindow = Reflect.get(globalThis, "window") as
  | (Window & typeof globalThis)
  | undefined
const realConfirm = realWindow?.confirm

const { usePostImageSubmit } = await import(
  "~/routes/($lang)._main.new.image/hooks/use-post-image-submit"
)

type Props = Parameters<typeof usePostImageSubmit>[0]
type Action = { type: string; payload?: unknown }

let actions: Action[] = []
let uploadCount = 0
let failUploadAt: number | null = null
const realFetch = globalThis.fetch
const realSetTimeout = globalThis.setTimeout
const realConsole = { log: console.log, error: console.error }

/** リトライの待ち時間を飛ばす */
const flushRetries = async () => {
  for (let i = 0; i < 200; i++) {
    await new Promise((resolve) => realSetTimeout(resolve, 0))
  }
}

const post = async (options: { rating?: string; items?: unknown[] } = {}) => {
  const isPostingRef = { current: false }
  const onPost = usePostImageSubmit({
    state: {
      items: options.items ?? [{ content: "data:image/png;base64,AAAA" }],
      ogpBase64: null,
      pngInfo: null,
      videoFile: null,
    },
    inputState: {
      tags: [],
      reservationDate: null,
      reservationTime: null,
      ratingRestriction: options.rating ?? "G",
    },
    dispatch: (action: Action) => actions.push(action),
    mediaType: "image",
    events: [],
    formResult: {
      success: true,
      output: {
        title: "title",
        enTitle: "",
        caption: "",
        enCaption: "",
        thumbnailBase64: "data:image/png;base64,AAAA",
      },
    },
    token: "token",
    userId: "1",
    isNotLoggedIn: false,
    isPostingRef,
    i18n: getLinguiI18n("ja"),
  } as unknown as Props)
  await onPost()
  await flushRetries()
  return isPostingRef
}

const doneActions = () =>
  actions.filter((action) => action.type === "MARK_AS_DONE")

beforeEach(() => {
  actions = []
  suggestedCount = 0
  confirmAnswers = []
  confirmMessages.length = 0
  if (realWindow) realWindow.confirm = fakeConfirm
  else
    globalThis.window = { confirm: fakeConfirm } as unknown as Window &
      typeof globalThis
  uploadCount = 0
  failUploadAt = null
  toastMock.mockClear()
  createWork.mockClear()
  linkWorkToGenerations.mockClear()
  createWork.mockImplementation(async () => ({
    data: { createWork: { id: "new", uuid: "new-uuid" } },
  }))
  checkWorkByImageHash.mockClear()
  checkWorkByImageHash.mockImplementation(async () => ({
    data: { workByImageHash: null },
  }))
  console.log = () => {}
  console.error = () => {}
  globalThis.setTimeout = ((handler: () => void, ms?: number) =>
    realSetTimeout(
      handler,
      ms === 45_000 ? ms : 0,
    )) as unknown as typeof setTimeout
  globalThis.fetch = (async () => {
    uploadCount += 1
    if (uploadCount === failUploadAt) {
      return Response.json(
        { error: "upload failed", data: null },
        { status: 500 },
      )
    }
    return Response.json({
      error: null,
      data: {
        fileId: `f${uploadCount}`,
        url: `https://images.test/${uploadCount}`,
      },
    })
  }) as unknown as typeof fetch
})

// mock.module はほかのテストファイルにも残るので、全部本物に戻す
afterAll(() => {
  mock.module("sonner", () => sonner)
  mock.module("@apollo/client/index", () => apolloClient)
  mock.module("~/utils/resize-image", () => resizeModule)
  mock.module("~/utils/get-size-from-base64", () => sizeModule)
  mock.module(
    "~/routes/($lang)._main.new.image/utils/post-image-draft",
    () => draftModule,
  )
  mock.module(
    "~/routes/($lang)._main.new.image/utils/post-auto-mosaic",
    () => autoMosaicModule,
  )
})

afterEach(() => {
  if (realWindow && realConfirm) realWindow.confirm = realConfirm
  else if (!realWindow) Reflect.deleteProperty(globalThis, "window")
  globalThis.fetch = realFetch
  globalThis.setTimeout = realSetTimeout
  console.log = realConsole.log
  console.error = realConsole.error
})

test("成功すると画像の URL を付けて作品を 1 回だけ作る", async () => {
  await post()

  expect(createWork).toHaveBeenCalledTimes(1)
  expect(createWork.mock.calls[0][0].variables.input.imageUrls).toEqual([
    "https://images.test/4",
  ])
  expect(doneActions()).toHaveLength(1)
})

test("生成履歴から選んだ画像は、投稿した作品に全部つなぐ（投稿済みの印を全部に付ける）", async () => {
  await post({
    items: [
      { content: "data:image/png;base64,AAAA", generationNanoid: "n1" },
      { content: "data:image/png;base64,BBBB", generationNanoid: "n2" },
      { content: "data:image/png;base64,CCCC" },
      { content: "data:image/png;base64,DDDD", generationNanoid: "n3" },
    ],
  })

  expect(linkWorkToGenerations).toHaveBeenCalledTimes(1)
  expect(linkWorkToGenerations.mock.calls[0][0].variables).toEqual({
    workId: "new",
    generationNanoids: ["n1", "n2", "n3"],
  })
})

test("リトライで見つけた自分の作品にも、生成履歴の画像をつなぐ", async () => {
  createWork.mockImplementationOnce(async () => {
    throw new Error("response lost")
  })
  checkWorkByImageHash.mockImplementation(async () => ({
    data: {
      workByImageHash: {
        id: "made",
        uuid: "made-uuid",
        createdAt: Math.floor(Date.now() / 1000),
        user: { id: "1" },
      },
    },
  }))

  await post({
    items: [{ content: "data:image/png;base64,AAAA", generationNanoid: "n1" }],
  })

  expect(linkWorkToGenerations.mock.calls[0][0].variables).toEqual({
    workId: "made",
    generationNanoids: ["n1"],
  })
})

test("生成履歴の画像がなければつなぐ処理を呼ばない", async () => {
  await post()

  expect(linkWorkToGenerations).not.toHaveBeenCalled()
})

test("つなぐ処理が失敗しても投稿は完了する", async () => {
  linkWorkToGenerations.mockImplementationOnce(async () => {
    throw new Error("link failed")
  })

  await post({
    items: [{ content: "data:image/png;base64,AAAA", generationNanoid: "n1" }],
  })

  expect(doneActions()).toHaveLength(1)
})

test("どのアップロードで失敗しても createWork を送らず、失敗をそのまま出す", async () => {
  // サムネイル 2 枚・AI 評価用・本体の 4 回（OGP なし）
  for (const failAt of [1, 2, 3, 4]) {
    actions = []
    uploadCount = 0
    failUploadAt = failAt
    toastMock.mockClear()
    createWork.mockClear()

    const isPostingRef = await post()

    expect(createWork).not.toHaveBeenCalled()
    // アップロードは同時に始めるので、失敗しても 4 回とも送っている
    expect(uploadCount).toBe(4)
    expect(toastMock).toHaveBeenCalledWith("upload failed")
    expect(actions.at(-1)).toEqual({ type: "SET_PROGRESS", payload: 0 })
    expect(doneActions()).toHaveLength(0)
    expect(isPostingRef.current).toBe(false)
  }
})

test("createWork の失敗はアップロードし直さずリトライし、同じ URL を送る", async () => {
  createWork.mockImplementationOnce(async () => {
    throw new Error("network")
  })

  await post()

  expect(uploadCount).toBe(4)
  expect(createWork).toHaveBeenCalledTimes(2)
  expect(createWork.mock.calls[1][0].variables.input.imageUrls).toEqual([
    "https://images.test/4",
  ])
  expect(doneActions()).toHaveLength(1)
  expect(lazyQueryOptions.at(-1)).toEqual({ fetchPolicy: "network-only" })
})

test("前回の createWork で自分の作品ができていたらリトライで作らない", async () => {
  createWork.mockImplementationOnce(async () => {
    throw new Error("response lost")
  })
  checkWorkByImageHash.mockImplementation(async () => ({
    data: {
      workByImageHash: {
        id: "made",
        uuid: "made-uuid",
        createdAt: Math.floor(Date.now() / 1000),
        user: { id: "1" },
      },
    },
  }))

  await post()

  expect(createWork).toHaveBeenCalledTimes(1)
  expect(doneActions()[0]?.payload).toEqual({
    uploadedWorkId: "made",
    uploadedWorkUuid: "made-uuid",
  })
})

test("投稿を始める前からある自分の作品（コラムの表紙に同じ画像など）は投稿済みにしない", async () => {
  createWork.mockImplementation(async () => {
    throw new Error("同じ画像が既に投稿されています")
  })
  checkWorkByImageHash.mockImplementation(async () => ({
    data: {
      workByImageHash: {
        id: "old-column",
        uuid: "old-column-uuid",
        createdAt: Math.floor(Date.now() / 1000) - 86400,
        user: { id: "1" },
      },
    },
  }))

  await post()

  expect(doneActions()).toHaveLength(0)
  expect(toastMock).toHaveBeenCalledWith("同じ画像が既に投稿されています")
})

test("作品の有無を確かめられないときは createWork を送らない", async () => {
  createWork.mockImplementationOnce(async () => {
    throw new Error("response lost")
  })
  checkWorkByImageHash.mockImplementation(async () => ({
    error: new Error("check failed"),
  }))

  const isPostingRef = await post()

  expect(createWork).toHaveBeenCalledTimes(1)
  expect(checkWorkByImageHash).toHaveBeenCalledTimes(3)
  expect(doneActions()).toHaveLength(0)
  expect(toastMock).toHaveBeenCalledWith("check failed")
  expect(isPostingRef.current).toBe(false)
})

test("同じハッシュが他人の作品なら投稿済みにせず、断られた理由を出す", async () => {
  createWork.mockImplementation(async () => {
    throw new Error("同じ画像が既に投稿されています")
  })
  checkWorkByImageHash.mockImplementation(async () => ({
    data: {
      workByImageHash: { id: "other", uuid: "other-uuid", user: { id: "2" } },
    },
  }))

  await post()

  expect(doneActions()).toHaveLength(0)
  expect(createWork).toHaveBeenCalledTimes(4)
  expect(toastMock).toHaveBeenCalledWith("同じ画像が既に投稿されています")
})

test("全年齢の投稿は画像を確かめず、聞かずに全年齢のまま投稿する（年齢種別を勝手に変えない）", async () => {
  suggestedCount = 1
  await post()

  expect(confirmMessages).toHaveLength(0)
  expect(createWork).toHaveBeenCalledTimes(1)
  expect(createWork.mock.calls[0][0].variables.input.rating).toBe("G")
})

test("R18 でおすすめのモザイクが無ければ、聞かずにそのまま投稿する", async () => {
  await post({ rating: "R18" })

  expect(confirmMessages).toHaveLength(0)
  expect(createWork.mock.calls[0][0].variables.input.rating).toBe("R18")
})

test("R18 でおすすめのモザイクをかけていない画像があれば聞き、キャンセルなら投稿しない", async () => {
  suggestedCount = 2
  confirmAnswers = [false]
  const isPostingRef = await post({ rating: "R18" })

  expect(confirmMessages).toHaveLength(1)
  expect(confirmMessages[0]).toContain("2枚")
  expect(createWork).not.toHaveBeenCalled()
  expect(uploadCount).toBe(0)
  expect(isPostingRef.current).toBe(false)
})

test("R18 でおすすめのモザイクをかけずに「このまま投稿」を選ぶと、画像を変えずに投稿する", async () => {
  suggestedCount = 1
  confirmAnswers = [true]
  await post({ rating: "R18" })

  expect(createWork).toHaveBeenCalledTimes(1)
  expect(actions.filter((action) => action.type === "REPLACE_ITEM")).toEqual([])
})
