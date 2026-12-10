/**
 * 解説記事の作例の生成の計画（plan.json）を作る。呪文・モデル・seed はここで決める
 *   bun scripts/guide-showcase/make-plan.ts   # plan.json を書き直す
 *
 * - 全年齢だけ。人物は大人の顔立ち（adult woman）にし、服は肌の出ないものにする。版権キャラクターは使わない
 * - 比べる作例（group）は seed を同じにして、変える語だけを変える
 */
import { writeFileSync } from "node:fs"
import { join } from "node:path"

type Model = {
  file: string
  id: string
  name: string
  quality: string
  negative: string
  cfg: number
  steps: number
  sampler: string
  scheduler: string
}

const ANIMAGINE: Model = {
  file: "animagineXL40_v4Opt.safetensors",
  id: "712",
  name: "animagineXL4.0 Opt",
  quality: "masterpiece, high score, great score, absurdres",
  negative:
    "lowres, bad anatomy, bad hands, text, error, missing finger, extra digits, fewer digits, cropped, worst quality, low quality, low score, bad score, average score, signature, watermark, username, blurry",
  cfg: 5,
  steps: 28,
  sampler: "Euler a",
  scheduler: "Automatic",
}

const FLANIME: Model = {
  file: "flanimeIllustriousXL_v16.safetensors",
  id: "722",
  name: "flanimeIllustriousXL",
  quality: "masterpiece, best quality, amazing quality, very aesthetic, absurdres",
  negative:
    "worst quality, low quality, worst aesthetic, displeasing, bad anatomy, bad hands, text, watermark",
  cfg: 5,
  steps: 28,
  sampler: "Euler a",
  scheduler: "Automatic",
}

const BERET_REAL: Model = {
  file: "beretMixReal_v120VAE.safetensors",
  id: "732",
  name: "beret mix Real v12",
  quality: "best quality, high quality, photorealistic",
  negative:
    "worst quality, low quality, bad anatomy, bad hands, text, watermark, child, teen, baby face",
  cfg: 5,
  steps: 28,
  sampler: "DPM++ 2M",
  scheduler: "Karras",
}

const CYBER_REAL: Model = {
  ...BERET_REAL,
  file: "cyberRealisticXL_v10.safetensors",
  id: "789",
  name: "CyberRealistic XL v10",
  quality: "photo, realistic, high quality",
}

/** 人物の作例に足す、大人に見せる語と肌を出さない語 */
const ADULT = "solo, adult woman, slender"
const SAFE_NEGATIVE =
  "child, loli, teen, young girl, cleavage, large breasts, huge breasts, nsfw"

export type PlanJob = {
  id: string
  /** 同じ group の作例は同じ seed で並べて比べる */
  group?: string
  modelFile: string
  modelId: string
  model: string
  prompt: string
  negativePrompt: string
  width: number
  height: number
  cfg: number
  steps: number
  sampler: string
  scheduler: string
  seeds: number[]
}

const job = (
  id: string,
  model: Model,
  prompt: string,
  options: {
    group?: string
    negative?: string
    quality?: boolean
    width?: number
    height?: number
    seeds: number[]
  },
): PlanJob => ({
  id,
  group: options.group,
  modelFile: model.file,
  modelId: model.id,
  model: model.name,
  prompt: options.quality === false ? prompt : `${model.quality}, ${prompt}`,
  negativePrompt: options.negative ?? `${model.negative}, ${SAFE_NEGATIVE}`,
  width: options.width ?? 1024,
  height: options.height ?? 1024,
  cfg: model.cfg,
  steps: model.steps,
  sampler: model.sampler,
  scheduler: model.scheduler,
  seeds: options.seeds,
})

const COVER = { width: 1216, height: 832 }

const SPRING = `1girl, ${ADULT}, long hair, brown hair, white blouse, beige cardigan, long skirt, smile, cherry blossoms, spring, outdoors, soft lighting, upper body`

const CAFE = `${ADULT}, long hair, black hair, beige sweater, sitting in a cafe, holding a coffee cup, window light, smile, upper body`

const CHARACTER = `1girl, ${ADULT}, short hair, silver hair, bob cut, red eyes, black turtleneck, long beige coat, silver earrings, calm expression`

const TAG_BASE = `1girl, ${ADULT}, looking at viewer, smile, upper body`

export const PLAN: PlanJob[] = [
  // prompt-basics: 短い呪文 → 品質の語なし → 全部（同じ seed）
  job("pb-cover", ANIMAGINE, `${SPRING}, wind, petals, blue sky`, {
    ...COVER,
    seeds: [11, 12],
  }),
  job("pb-short", ANIMAGINE, `1girl, ${ADULT}, smile`, {
    group: "pb-formula",
    seeds: [101, 102, 103, 104, 105, 106],
  }),
  job("pb-full", ANIMAGINE, SPRING, {
    group: "pb-formula",
    seeds: [101, 102, 103, 104, 105, 106],
  }),
  job("pb-noquality", ANIMAGINE, SPRING, {
    group: "pb-formula",
    quality: false,
    negative: SAFE_NEGATIVE,
    seeds: [101, 102, 103, 104, 105, 106],
  }),

  // negative-prompt: ネガティブありとなし（同じ seed・同じ呪文）
  job(
    "np-cover",
    FLANIME,
    `1girl, ${ADULT}, painting on a canvas, art studio, paint brush, apron over sweater, bright window, plants, smile`,
    { ...COVER, seeds: [21, 22] },
  ),
  // SD1.5（nextgenmix）も試したが、顔立ちが幼く見えたので作例から外した
  job("np-il-off", FLANIME, SPRING, {
    group: "np-il",
    negative: "",
    seeds: [211, 212, 213],
  }),
  job("np-il-on", FLANIME, SPRING, {
    group: "np-il",
    seeds: [211, 212, 213],
  }),

  // choose-model: 同じ内容を 3 つのモデルで
  job(
    "cm-cover",
    ANIMAGINE,
    "no humans, scenery, fantasy city on floating islands, waterfalls, sunset, golden clouds, birds, wide shot",
    { ...COVER, seeds: [31, 32] },
  ),
  job("cm-animagine", ANIMAGINE, `1girl, ${CAFE}`, {
    group: "cm-models",
    seeds: [301, 302],
  }),
  // Hassaku XL も試したが、幼く見える顔と胸の強調が出たので比べる作例から外した
  job("cm-beret", BERET_REAL, `1woman, 30 years old, ${CAFE}`, {
    group: "cm-models",
    seeds: [301, 302],
  }),
  job("cm-cyber", CYBER_REAL, `1woman, 30 years old, ${CAFE}`, {
    group: "cm-models",
    seeds: [301, 302],
  }),

  // character-prompts: キャラクターの語は固定して場面だけ変える
  job("cp-cover", FLANIME, `${CHARACTER}, sitting by a cafe window, rain outside, warm light`, {
    ...COVER,
    seeds: [41, 42],
  }),
  ...(
    [
      ["cp-library", "reading a book in a library, bookshelves"],
      ["cp-rain", "walking on a city street, rain, holding a transparent umbrella, night"],
      ["cp-sea", "standing by the sea, sunset, wind, cowboy shot"],
    ] as const
  ).map(([id, scene]) =>
    job(id, FLANIME, `${CHARACTER}, ${scene}`, {
      group: "cp-scenes",
      seeds: [401, 402, 403],
    }),
  ),

  // danbooru-tags: 1 つのカテゴリのタグだけ変える
  job(
    "dt-cover",
    FLANIME,
    `1girl, ${ADULT}, sitting at a desk, notebooks, colorful sticky notes, cozy room, desk lamp, night, smile`,
    { ...COVER, seeds: [51, 52] },
  ),
  ...(
    [
      ["dt-hair-ponytail", "dt-hair", "long hair, ponytail, black hair, white shirt, simple background"],
      ["dt-hair-bob", "dt-hair", "short hair, bob cut, black hair, white shirt, simple background"],
      ["dt-hair-braid", "dt-hair", "long hair, single braid, black hair, white shirt, simple background"],
      ["dt-outfit-hoodie", "dt-outfit", "brown hair, medium hair, hoodie, simple background"],
      ["dt-outfit-kimono", "dt-outfit", "brown hair, medium hair, kimono, simple background"],
      ["dt-outfit-suit", "dt-outfit", "brown hair, medium hair, business suit, simple background"],
      ["dt-light-sunset", "dt-light", "brown hair, medium hair, sweater, sunset, backlighting, golden hour, outdoors"],
      ["dt-light-neon", "dt-light", "brown hair, medium hair, sweater, night, neon lights, city, outdoors"],
      ["dt-light-rain", "dt-light", "brown hair, medium hair, sweater, rain, overcast, wet, outdoors"],
    ] as const
  ).map(([id, group, tags]) =>
    job(id, FLANIME, `${TAG_BASE}, ${tags}`, {
      group,
      seeds: [501, 502, 503],
    }),
  ),

  // generate-and-post / enjoy-together: 人物なしのカバー
  job(
    "gp-cover",
    ANIMAGINE,
    "no humans, cozy desk, laptop showing a colorful anime illustration, drawing tablet, coffee mug, potted plants, morning sunlight, window",
    { ...COVER, seeds: [61, 62] },
  ),
  job(
    "et-cover",
    ANIMAGINE,
    "no humans, small cozy art gallery, framed colorful illustrations on walls, warm lighting, wooden floor, potted plants, bench",
    { ...COVER, seeds: [71, 72] },
  ),

  // features: Aipictors でできること（カバーだけ。機能の画像は本番の画面写真）
  job(
    "ft-cover",
    FLANIME,
    `1girl, ${ADULT}, short hair, black hair, oversized sweater, sitting at a desk, looking at a large monitor showing colorful anime illustrations, wooden mannequin figure on desk, drawing tablet, smartphone, plants, morning light, cozy room, from side`,
    { ...COVER, seeds: [81, 82, 83, 84] },
  ),
]

if (import.meta.main) {
  writeFileSync(
    join(import.meta.dir, "plan.json"),
    `${JSON.stringify(PLAN, null, 2)}\n`,
  )
  console.log(
    "jobs",
    PLAN.length,
    "images",
    PLAN.reduce((sum, item) => sum + item.seeds.length, 0),
  )
}
