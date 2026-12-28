import { describe, expect, test } from "bun:test"
import type { GenerationChatProposal } from "~/routes/($lang).generation_.chat/types/generation-chat"
import {
  buildChatGenerationPlan,
  estimateChatPlanCoins,
  findChatKeepModel,
  isChatSelectableModel,
  removeNsfwTag,
  shouldResetChatModel,
  toChatAspect,
} from "~/routes/($lang).generation_.chat/utils/chat-generation-plan"
import { findBatchSiblings } from "~/routes/($lang).generation_.chat/utils/chat-result-siblings"
import {
  toChatCatalogLoras,
  toChatCatalogModels,
} from "~/routes/($lang).generation_.chat/utils/generation-chat-catalog"

const models = [
  {
    id: "788",
    name: "pieBlueberry_v2.safetensors [0c251b4dca]",
    displayName: "Pie Blueberry v2",
    type: "SDXL",
  },
  {
    id: "720",
    name: "linenillustrious_v10.safetensors [819e09b7d8]",
    displayName: "linenillustrious",
    type: "SDXL",
  },
  {
    id: "1",
    name: "ProfiteroleMix.safetensors [e56958149c]",
    displayName: "ProfiteroleMix",
    type: "SD1",
  },
  {
    id: "728",
    name: "GeminiNanoBanana",
    displayName: "GeminiNanoBanana",
    type: "GEMINI",
  },
  {
    id: "733",
    name: "moss_image.safetensors",
    displayName: "MOSS Image",
    type: "SDXL",
  },
  {
    id: "791",
    name: "unholyDesireMix_v9.safetensors [799831ee75]",
    displayName: "Unholy Desire Mix v9 (R18)",
    type: "SDXL",
  },
  {
    id: "706",
    name: "flux.1 schnell",
    displayName: "flux.1 schnell",
    type: "FLUX",
  },
]

const loras = [
  { name: "flat1", triggerWord: null },
  { name: "boldline", triggerWord: "bold lines" },
  { name: "pictorchan_ilxl20", triggerWord: "pictorchan" },
  { name: "deltamon_beta", triggerWord: null },
]

const proposal = (
  overrides: Partial<GenerationChatProposal> = {},
): GenerationChatProposal => ({
  mode: "text",
  title: "白髪の女の子",
  prompt: "1girl, white hair, red eyes, night city",
  negativePrompt: "",
  modelId: "keep",
  loras: [],
  aspect: "keep",
  strength: 0.5,
  changes: [],
  ...overrides,
})

const base = {
  models,
  loras,
  currentModelId: "720",
  currentSizeType: "SD3_1024_1024",
  maxLoras: 3,
  hasSourceImage: false,
  sourceAspectRatio: null,
}

describe("対話で選べるモデル", () => {
  test("SD1.5・SDXL のモデル（Gemini・DiT・FLUX は外す。R18 向けも選べる）", () => {
    expect(models.filter(isChatSelectableModel).map((m) => m.id)).toEqual([
      "788",
      "720",
      "1",
      "791",
    ])
  })

  test("今のモデルのまま: 設定で選んだモデルを使う。FLUX だけはイラストの代表モデルに代える", () => {
    expect(findChatKeepModel(models, "728")?.id).toBe("728")
    expect(findChatKeepModel(models, "706")?.id).toBe("788")
    expect(findChatKeepModel(models, "nope")?.id).toBe("788")
  })
})

describe("提案を設定にする", () => {
  test("今のモデルのまま・品質タグを先頭に・サイズはそのまま・Seed はランダムで作る", () => {
    const plan = buildChatGenerationPlan({ ...base, proposal: proposal() })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.model.id).toBe("720")
    expect(plan.isModelChanged).toBe(false)
    expect(plan.sizeType).toBe("SD3_1024_1024")
    expect(plan.promptText.startsWith("masterpiece, best quality")).toBe(true)
    expect(plan.promptText).toContain("1girl, white hair, red eyes, night city")
    expect(plan.negativePromptText).toContain("worst quality")
    expect(plan.reference).toEqual({ kind: "none" })
  })

  test("モデルを変えるときはそのモデルのおすすめの設定を使う。知らないモデル・選べないモデルは使わない", () => {
    let plan = buildChatGenerationPlan({
      ...base,
      proposal: proposal({ modelId: "1", aspect: "portrait" }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.model.id).toBe("1")
    expect(plan.isModelChanged).toBe(true)
    expect(plan.sizeType).toBe("SD1_512_768")
    expect(plan.settings.steps).toBe(25)
    plan = buildChatGenerationPlan({
      ...base,
      proposal: proposal({ modelId: "728" }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.model.id).toBe("720")
  })

  test("LoRA はモデルの系統に合うものだけ・上限まで。トリガーワードとタグを足す", () => {
    const plan = buildChatGenerationPlan({
      ...base,
      maxLoras: 1,
      proposal: proposal({
        loras: [
          { name: "flat1", weight: 0.6 },
          { name: "pictorchan_ilxl20", weight: 3 },
          { name: "deltamon_beta", weight: 0.5 },
          { name: "unknown", weight: 0.5 },
        ],
      }),
    })
    if (typeof plan === "string") throw new Error(plan)
    // flat1 は SD1.5 の LoRA なので SDXL のモデルでは外す。上限 1 なので deltamon_beta も外す
    expect(plan.loras).toEqual([{ name: "pictorchan_ilxl20", weight: 1 }])
    expect(plan.droppedLoras).toEqual(["flat1", "deltamon_beta", "unknown"])
    expect(plan.promptText).toContain("pictorchan")
    expect(plan.promptText.endsWith("<lora:pictorchan_ilxl20:1>")).toBe(true)
  })

  test("Gemini のモデルでは LoRA を使わない", () => {
    const plan = buildChatGenerationPlan({
      ...base,
      currentModelId: "728",
      proposal: proposal({ loras: [{ name: "deltamon_beta", weight: 0.5 }] }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.loras).toEqual([])
  })

  test("線画から: ControlNet（canny）、サイズは元画像の向きに合わせる", () => {
    const plan = buildChatGenerationPlan({
      ...base,
      hasSourceImage: true,
      sourceAspectRatio: 1216 / 832,
      proposal: proposal({ mode: "lineart_to_image" }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.reference).toEqual({
      kind: "controlnet",
      module: "canny",
      model: "diffusers_xl_canny_mid [112a778d]",
      weight: 1,
    })
    expect(plan.sizeType).toBe("SD3_1216_832")
  })

  test("ラフから: scribble。絵から線画: 線画のタグと色を消すネガティブ", () => {
    let plan = buildChatGenerationPlan({
      ...base,
      hasSourceImage: true,
      proposal: proposal({ mode: "sketch_to_image" }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.reference.kind === "controlnet" && plan.reference.module).toBe(
      "scribble_pidinet",
    )
    plan = buildChatGenerationPlan({
      ...base,
      hasSourceImage: true,
      proposal: proposal({ mode: "image_to_lineart" }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.promptText).toContain("lineart, monochrome")
    expect(plan.negativePromptText).toContain("colorful")
  })

  test("元の絵を元に: img2img（変える強さは 0.2〜0.85）", () => {
    const plan = buildChatGenerationPlan({
      ...base,
      hasSourceImage: true,
      proposal: proposal({ mode: "edit_image", strength: 0.99 }),
    })
    if (typeof plan === "string") throw new Error(plan)
    expect(plan.reference).toEqual({ kind: "i2i", strength: 0.85 })
  })

  test("画像が要るモードで画像が無ければ作らない。Gemini では線画から作れない", () => {
    expect(
      buildChatGenerationPlan({
        ...base,
        proposal: proposal({ mode: "lineart_to_image" }),
      }),
    ).toBe("needs_image")
    expect(
      buildChatGenerationPlan({
        ...base,
        currentModelId: "728",
        hasSourceImage: true,
        proposal: proposal({ mode: "lineart_to_image" }),
      }),
    ).toBe("controlnet_unsupported")
  })

  test("コインの見込みは生成ボタンと同じ関数（2 枚目から割引、ControlNet は 1 回）", () => {
    const plan = buildChatGenerationPlan({ ...base, proposal: proposal() })
    if (typeof plan === "string") throw new Error(plan)
    const one = estimateChatPlanCoins({
      plan,
      imagesPerRequest: 1,
      generationCount: 1,
      upscaleSize: null,
      currentSteps: 28,
      canImageToImage: false,
    })
    const four = estimateChatPlanCoins({
      plan,
      imagesPerRequest: 4,
      generationCount: 1,
      upscaleSize: null,
      currentSteps: 28,
      canImageToImage: false,
    })
    expect(one.total).toBe(one.perImage)
    expect(four.total).toBeLessThan(one.perImage * 4)
    expect(four.total).toBeGreaterThan(one.perImage)
  })

  test("向き", () => {
    expect(toChatAspect(0.6)).toBe("portrait")
    expect(toChatAspect(1)).toBe("square")
    expect(toChatAspect(1.5)).toBe("landscape")
  })
})

describe("AI に渡す一覧", () => {
  const sources = models.map((m) => ({
    ...m,
    category: "ILLUSTRATION_GIRL",
    style: "ILLUSTRATION",
  }))
  test("モデルは対話で選べるものだけ（R18 向けは印を付けて渡す）", () => {
    const catalog = toChatCatalogModels(sources)
    expect(catalog.map((m) => m.id)).toEqual(["788", "720", "1", "791"])
    expect(catalog.find((m) => m.id === "791")?.note).toContain("R18")
    expect(catalog.find((m) => m.id === "788")?.note).not.toContain("R18")
  })
  test("LoRA は今のモデルで効くものだけ（Gemini なら無し）", () => {
    const loraSources = [
      { name: "flat1", description: "フラットな絵になります１", genre: "絵柄" },
      {
        name: "pictorchan_ilxl20",
        description: "ぴくたーちゃん",
        genre: "キャラクター",
      },
    ]
    expect(
      toChatCatalogLoras({
        loras: loraSources,
        models: sources,
        currentModelId: "1",
      }),
    ).toEqual([{ name: "flat1", note: "絵柄 フラットな絵" }])
    expect(
      toChatCatalogLoras({
        loras: loraSources,
        models: sources,
        currentModelId: "720",
      }).map((l) => l.name),
    ).toEqual(["pictorchan_ilxl20"])
    expect(
      toChatCatalogLoras({
        loras: loraSources,
        models: sources,
        currentModelId: "728",
      }),
    ).toEqual([])
  })
})

describe("1 回の依頼の 2 枚目から", () => {
  test("同じプロンプト・モデルで Seed が続くものを探す", () => {
    const main = { nanoid: "a", prompt: "p", seed: 100, modelId: "720" }
    const recent = [
      main,
      { nanoid: "b", prompt: "p", seed: 101, modelId: "720" },
      { nanoid: "c", prompt: "p", seed: 103, modelId: "720" },
      { nanoid: "d", prompt: "q", seed: 102, modelId: "720" },
      { nanoid: "e", prompt: "p", seed: 150, modelId: "720" },
      { nanoid: "f", prompt: "p", seed: 102, modelId: "1" },
    ]
    expect(
      findBatchSiblings({ main, recent, known: new Set(["a", "c"]) }),
    ).toEqual(["b"])
  })
})

describe("成人向け（R18）の提案", () => {
  test("ネガティブから nsfw のタグだけを外す", () => {
    expect(
      removeNsfwTag("nsfw, worst quality, low quality, (nsfw:1.2), bad hands"),
    ).toBe("worst quality, low quality, bad hands")
    expect(removeNsfwTag("worst quality")).toBe("worst quality")
  })
})

describe("みんなのモデルを選んでいるとき", () => {
  test("裏の公式モデルが提案と同じでも、モデルを入れ直してみんなのモデルを外す", () => {
    expect(shouldResetChatModel({ isModelChanged: false }, true)).toBe(true)
    expect(shouldResetChatModel({ isModelChanged: true }, false)).toBe(true)
    expect(shouldResetChatModel({ isModelChanged: false }, false)).toBe(false)
  })
})
