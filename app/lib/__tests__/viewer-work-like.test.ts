import { expect, test } from "bun:test"
import {
  ApolloClient,
  ApolloLink,
  InMemoryCache,
  Observable,
} from "@apollo/client/index"
import { fetchViewerWorkLike } from "~/lib/viewer-work-like"

const toClient = (liked: boolean, requests: string[][]) =>
  new ApolloClient({
    cache: new InMemoryCache(),
    link: new ApolloLink((operation) => {
      const ids: string[] = operation.variables.where.ids
      requests.push(ids)
      return new Observable((observer) => {
        observer.next({
          data: {
            works: ids.map((id) => ({
              __typename: "WorkNode",
              id,
              isLiked: liked,
            })),
          },
        })
        observer.complete()
      })
    }),
  })

test("接続が変わったら、前の接続の問い合わせに混ぜない", async () => {
  const before: string[][] = []
  const after: string[][] = []
  const first = fetchViewerWorkLike(toClient(false, before), "u1", "9001")
  const second = fetchViewerWorkLike(toClient(true, after), "u1", "9002")
  expect(await second).toBe(true)
  expect(await first).toBe(false)
  expect(before).toEqual([["9001"]])
  expect(after).toEqual([["9002"]])
})

test("同じ接続の作品は 1 回の問い合わせにまとめる", async () => {
  const requests: string[][] = []
  const client = toClient(true, requests)
  await Promise.all([
    fetchViewerWorkLike(client, "u1", "9003"),
    fetchViewerWorkLike(client, "u1", "9004"),
  ])
  expect(requests).toEqual([["9003", "9004"]])
})
