import { describe, expect, test } from "bun:test"
import { toLibraryItemGenerationCost } from "~/components/model-library/model-library-items"
import {
  fromOfficialCheckpoint,
  fromOfficialLora,
  fromUserModel,
} from "~/components/model-library/model-library-utils"
import type { UserModel } from "~/lib/user-models/types"

const official = (name: string, type: string) =>
  fromOfficialCheckpoint(
    {
      id: name,
      name,
      displayName: name,
      type,
      thumbnailImageURL: null,
      prompts: [],
    },
    [],
  )

const userCheckpoint = (baseModel: UserModel["baseModel"]) =>
  fromUserModel(
    {
      id: "u",
      userId: "me",
      kind: "CHECKPOINT",
      name: "my model",
      description: "",
      baseModel,
      triggerWords: "",
      recommendedWeight: 1,
      rating: "G",
      tags: [],
      thumbnailUrl: null,
      sampleImageUrls: [],
      sha256: "x",
      sizeBytes: 100,
      status: "READY",
      useCount: 0,
      lastUsedAt: null,
      createdAt: 1,
      updatedAt: 1,
    },
    "me",
  )

describe("toLibraryItemGenerationCost", () => {
  test("公式のチェックポイントはモデルごとのコインと生成時間", () => {
    expect(toLibraryItemGenerationCost(official("moss_image", "SDXL"))).toEqual(
      {
        coins: 60,
        seconds: 160,
      },
    )
    expect(
      toLibraryItemGenerationCost(official("z_image_turbo", "SDXL")),
    ).toEqual({ coins: 30, seconds: 80 })
    expect(
      toLibraryItemGenerationCost(official("moss_jibmix_v3", "SDXL")),
    ).toEqual({ coins: 20, seconds: 45 })
    expect(
      toLibraryItemGenerationCost(official("visionaryIllustrious_v3", "SDXL")),
    ).toEqual({ coins: 10, seconds: 25 })
    expect(toLibraryItemGenerationCost(official("kimix", "SD1"))).toEqual({
      coins: 10,
      seconds: 10,
    })
  })

  test("みんなのモデルはベースモデル、LoRA・外部モデルは出さない", () => {
    expect(toLibraryItemGenerationCost(userCheckpoint("MOSS"))).toEqual({
      coins: 60,
      seconds: 175,
    })
    expect(toLibraryItemGenerationCost(userCheckpoint("ILLUSTRIOUS"))).toEqual({
      coins: 10,
      seconds: 25,
    })
    expect(
      toLibraryItemGenerationCost(official("flux.1 pro", "FLUX")),
    ).toBeNull()
    expect(
      toLibraryItemGenerationCost(
        fromOfficialLora({
          id: "2",
          name: "flat1",
          description: null,
          thumbnailImageURL: null,
        }),
      ),
    ).toBeNull()
  })
})
