import { expect, test } from "bun:test"
import { gql, InMemoryCache } from "@apollo/client/index"
import { evictPostedGenerations } from "~/routes/($lang)._main.new.image/utils/new-image-queries"

const PostedQuery = gql`
  query Posted($nanoids: [String!]!) {
    postedGenerations(nanoids: $nanoids, seeds: []) {
      links {
        nanoid
        workId
      }
    }
  }
`

const ViewerQuery = gql`
  query Viewer {
    viewer {
      id
    }
  }
`

test("つないだあとは生成履歴の「投稿済み」の印を読み直させ、ほかのキャッシュは残す", () => {
  const cache = new InMemoryCache()
  cache.writeQuery({
    query: PostedQuery,
    variables: { nanoids: ["n1", "n2"] },
    data: {
      postedGenerations: {
        __typename: "PostedGenerations",
        links: [
          { __typename: "PostedGenerationLink", nanoid: "n1", workId: "1" },
        ],
      },
    },
  })
  cache.writeQuery({
    query: ViewerQuery,
    data: { viewer: { __typename: "Viewer", id: "v" } },
  })

  evictPostedGenerations(cache)

  expect(
    cache.readQuery({
      query: PostedQuery,
      variables: { nanoids: ["n1", "n2"] },
    }),
  ).toBeNull()
  expect(cache.readQuery({ query: ViewerQuery })).not.toBeNull()
})
