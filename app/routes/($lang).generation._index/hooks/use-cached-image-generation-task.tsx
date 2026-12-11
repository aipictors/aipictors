import { useApolloClient } from "@apollo/client/index"
import { graphql } from "gql.tada"

export function useCachedImageGenerationTask(id: string) {
  const client = useApolloClient()

  const data = client.cache.readFragment({
    id: `ImageGenerationTaskNode:${id}`,
    fragment: graphql(
      `fragment ImageGenerationTaskFields on ImageGenerationTaskNode @_unmask {
        id
        model {
          id
          type
        }
        nanoid
        prompt
        promptsText
        negativePrompt
        upscaleSize
        seed
        steps
        scale
        sampler
        scheduler
        noisePreset
        noiseStrength
        clipSkip
        imageUrl
        sizeType
        width
        height
        vae
        controlNetModule
        controlNetWeight
        t2tImageUrl
        t2tDenoisingStrengthSize
        thumbnailUrl
        status
        completedAt
        isProtected
        userCheckpointModelId
        completedAt
        rating
        model {
          id
          name
        }
      }`,
    ),
  })

  return data
}
