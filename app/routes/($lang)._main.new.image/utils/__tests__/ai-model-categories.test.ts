import { expect, test } from "bun:test"
import {
  groupAiModels,
  isAiModelForMedia,
  parseAiModelUsage,
  parseCollapsedAiModelCategories,
  recordAiModelUsage,
  removeAiModelUsage,
  toAiModelCategory,
  toAiModelMedia,
  toFrequentAiModels,
} from "~/routes/($lang)._main.new.image/utils/ai-model-categories"

const models = [
  { id: "1", name: "NovelAI" },
  { id: "104", name: "Chat GPT" },
  { id: "102", name: "Grok" },
  { id: "130", name: "WAI-illustrious-SDXL v17.0" },
  { id: "119", name: "Pony Diffusion V6 XL" },
  { id: "122", name: "FLUX.2" },
  { id: "146", name: "z-image turbo" },
  { id: "35", name: "AnythingV5" },
  { id: "195", name: "Kling AI" },
  { id: "132", name: "Seedance 2.0" },
  { id: "137", name: "MiniMax H3" },
]

test("名前からまとまりを決める", () => {
  expect(toAiModelCategory("NovelAI")).toBe("service")
  expect(toAiModelCategory("GPT Image 2.5 Flare")).toBe("service")
  expect(toAiModelCategory("WAI-illustrious-SDXL v17.0")).toBe("sdxl")
  expect(toAiModelCategory("NoobAI-XL")).toBe("sdxl")
  expect(toAiModelCategory("Flatbread - IL v6.0")).toBe("sdxl")
  expect(toAiModelCategory("FLUX.2")).toBe("modern")
  expect(toAiModelCategory("Qwen-Image")).toBe("modern")
  expect(toAiModelCategory("AnythingV5")).toBe("other")
  expect(toAiModelCategory("Kling AI")).toBe("video")
  expect(toAiModelCategory("PixAI Tsubaki Video Flash")).toBe("video")
})

test("動画の AI に似た文字が入っていても、画像のモデルは動画にしない", () => {
  // 「Homochi」の mochi、「Image」入りの名前
  expect(toAiModelCategory("Homochi XL")).toBe("sdxl")
  expect(toAiModelMedia("P-H3-Image")).toBe("image")
  expect(toAiModelCategory("WaifuDiffusion")).toBe("other")
})

test("画像も動画もつくれるサービスはどちらの投稿にも出す", () => {
  expect(toAiModelMedia("Grok")).toBe("both")
  expect(toAiModelMedia("Gemini")).toBe("both")
  expect(toAiModelMedia("GeminiNanoBanana")).toBe("image")
  expect(isAiModelForMedia({ id: "102", name: "Grok" }, "image")).toBe(true)
  expect(isAiModelForMedia({ id: "102", name: "Grok" }, "video")).toBe(true)
})

test("画像の投稿では動画の AI を出さない", () => {
  const groups = groupAiModels(models, "image", {
    selectedId: null,
    isSearching: false,
  })
  expect(groups.map((g) => g.category)).toEqual([
    "service",
    "sdxl",
    "modern",
    "other",
  ])
  const ids = groups.flatMap((g) => g.models.map((m) => m.id))
  expect(ids).not.toContain("195")
  expect(ids).toContain("102")
})

test("動画の投稿では動画の AI と、どちらもつくれるサービスだけを出す", () => {
  const groups = groupAiModels(models, "video", {
    selectedId: null,
    isSearching: false,
  })
  expect(groups.map((g) => g.category)).toEqual(["video", "service"])
  expect(groups[1].models.map((m) => m.name)).toEqual(["Grok"])
})

test("検索中と選ばれているモデルは、種類が合わなくても出す", () => {
  const selected = groupAiModels(models, "image", {
    selectedId: "195",
    isSearching: false,
  })
  expect(selected.at(-1)?.category).toBe("video")
  expect(selected.at(-1)?.models.map((m) => m.id)).toEqual(["195"])
  const searching = groupAiModels(models, "image", {
    selectedId: null,
    isSearching: true,
  })
  expect(searching.flatMap((g) => g.models)).toHaveLength(models.length)
})

test("よく使うモデルは回数の多い順、同じなら最近使った順", () => {
  let usage = recordAiModelUsage([], "130", 1)
  usage = recordAiModelUsage(usage, "1", 2)
  usage = recordAiModelUsage(usage, "130", 3)
  usage = recordAiModelUsage(usage, "122", 4)
  expect(toFrequentAiModels(usage, models, "image").map((m) => m.id)).toEqual([
    "130",
    "122",
    "1",
  ])
})

test("よく使うモデルに、種類の合わないもの・一覧にないものは出さない", () => {
  let usage = recordAiModelUsage([], "195", 1)
  usage = recordAiModelUsage(usage, "999", 2)
  usage = recordAiModelUsage(usage, "1", 3)
  expect(toFrequentAiModels(usage, models, "image").map((m) => m.id)).toEqual([
    "1",
  ])
  expect(toFrequentAiModels(usage, models, "video").map((m) => m.id)).toEqual([
    "195",
  ])
})

test("外したモデルはよく使うモデルに出ない", () => {
  const usage = removeAiModelUsage(recordAiModelUsage([], "1", 1), "1")
  expect(toFrequentAiModels(usage, models, "image")).toEqual([])
})

test("壊れた記録は空として読む", () => {
  expect(parseAiModelUsage(null)).toEqual([])
  expect(parseAiModelUsage("{")).toEqual([])
  expect(parseAiModelUsage('[{"id":1}]')).toEqual([])
  expect(parseAiModelUsage('[{"id":"1","count":2,"lastUsedAt":3}]')).toEqual([
    { id: "1", count: 2, lastUsedAt: 3 },
  ])
})

test("畳んでいるまとまりの記録は、知らない名前を除いて読み、無い・壊れているときは未設定", () => {
  expect(parseCollapsedAiModelCategories(null)).toBeNull()
  expect(parseCollapsedAiModelCategories("{")).toBeNull()
  expect(parseCollapsedAiModelCategories('["video","x","sdxl"]')).toEqual([
    "video",
    "sdxl",
  ])
})
