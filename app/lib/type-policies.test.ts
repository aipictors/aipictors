import { describe, expect, test } from "bun:test"
import { InMemoryCache, gql } from "@apollo/client/index"
import { typePolicies } from "~/lib/type-policies"

const query = gql`
  query Tasks {
    tasks {
      id
      model {
        id
        name
        type
      }
    }
  }
`

describe("typePolicies ImageGeneratorNode", () => {
  test("同じ id のモデルでも名前が履歴ごとに別々に残る", () => {
    const cache = new InMemoryCache({ typePolicies })
    cache.writeQuery({
      query,
      data: {
        tasks: [
          {
            __typename: "ImageGenerationTaskNode",
            id: "t1",
            model: {
              __typename: "ImageGeneratorNode",
              id: "23",
              name: "cocoamix MOSS ver1",
              type: "SDXL",
            },
          },
          {
            __typename: "ImageGenerationTaskNode",
            id: "t2",
            model: {
              __typename: "ImageGeneratorNode",
              id: "23",
              name: "別のみんなのモデル",
              type: "SDXL",
            },
          },
        ],
      },
    })
    const result = cache.readQuery<{
      tasks: { model: { name: string } }[]
    }>({ query })
    expect(result?.tasks.map((task) => task.model.name)).toEqual([
      "cocoamix MOSS ver1",
      "別のみんなのモデル",
    ])
  })
})
