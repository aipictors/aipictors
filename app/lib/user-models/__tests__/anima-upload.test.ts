import { describe, expect, test } from "bun:test"
import {
  USER_MODEL_BASE_MODELS,
  userModelBaseModelsFor,
} from "~/lib/user-models/constants"
import {
  baseModelSupportsKind,
  isBaseModelGenerable,
  isLoraUsableWith,
  loraFamilyLabel,
  userCheckpointLoraFamily,
  userModelLoraFamily,
} from "~/lib/user-models/lora-compat"
import type { UserModelBaseModel } from "~/lib/user-models/types"
import {
  isAnimaKeys,
  parseSafetensorsHeader,
} from "~/lib/user-models/upload-engine"

// 「グル(GL) ver 2.0 for Anima v2.0」（LoRA、kohya 形式）の実物と同じキー・メタデータ
const animaLora = {
  __metadata__: {
    ss_base_model_version: "anima",
    "modelspec.architecture": "anima-preview/lora",
  },
  "lora_te_layers_0_mlp_down_proj.lora_down.weight": {},
  "lora_unet_blocks_0_cross_attn_k_proj.lora_down.weight": {},
  "lora_unet_blocks_0_mlp_layer1.lora_up.weight": {},
  "lora_unet_blocks_0_self_attn_q_proj.lora_down.weight": {},
}
// 「MiaoMiao Harem Anima_1.6」（チェックポイント）の実物と同じキー（メタデータなし）
const animaCheckpoint = {
  "net.blocks.0.cross_attn.k_proj.weight": {},
  "net.blocks.0.mlp.layer1.weight": {},
  "net.blocks.0.self_attn.q_proj.weight": {},
  "net.llm_adapter.embed.weight": {},
}

describe("Anima のみんなのモデル", () => {
  test("LoRA は中身から Anima と判定する（「その他」にしない）", () => {
    const info = parseSafetensorsHeader(animaLora)
    expect(info.kind).toBe("LORA")
    expect(info.baseModel).toBe("ANIMA")
  })

  test("メタデータがなくてもキーの名前で判定する", () => {
    const { __metadata__: _, ...keysOnly } = animaLora
    expect(parseSafetensorsHeader(keysOnly).baseModel).toBe("ANIMA")
  })

  test("チェックポイントも Anima と判定し、種類は CHECKPOINT", () => {
    const info = parseSafetensorsHeader(animaCheckpoint)
    expect(info.kind).toBe("CHECKPOINT")
    expect(info.baseModel).toBe("ANIMA")
  })

  test("SDXL・Wan・Flux・Z-Image のキーは Anima と間違えない", () => {
    expect(
      isAnimaKeys([
        "lora_unet_input_blocks_4_1_transformer_blocks_0_attn1_to_k.lora_down.weight",
        "lora_te2_text_model_encoder_layers_0_mlp_fc1.lora_down.weight",
      ]),
    ).toBe(false)
    expect(
      isAnimaKeys([
        "diffusion_model.blocks.0.self_attn.q.lora_A.weight",
        "diffusion_model.blocks.0.ffn.0.lora_A.weight",
      ]),
    ).toBe(false)
    expect(
      isAnimaKeys(["lora_unet_double_blocks_0_img_attn_proj.lora_down.weight"]),
    ).toBe(false)
    expect(
      parseSafetensorsHeader({
        __metadata__: { ss_base_model_version: "animagine-xl-3.1" },
        "lora_unet_input_blocks_4_1_transformer_blocks_0_attn1_to_k.lora_down.weight":
          {},
        "lora_te2_text_model_encoder_layers_0_mlp_fc1.lora_down.weight": {},
      }).baseModel,
    ).toBe("SDXL")
  })

  test("Anima の LoRA は Anima だけで効き、SDXL・Z-Image・SD1.5 では効かない", () => {
    const lora = userModelLoraFamily("ANIMA")
    expect(lora).toBe("ANIMA")
    expect(isLoraUsableWith(lora, userCheckpointLoraFamily("ANIMA"))).toBe(true)
    for (const base of [
      "SDXL",
      "ILLUSTRIOUS",
      "SD1.5",
      "ZIMAGE",
      "MOSS",
    ] as const) {
      expect(isLoraUsableWith(lora, userCheckpointLoraFamily(base))).toBe(false)
    }
    // 系統が分からない（その他）ものは今までどおり隠さない
    expect(isLoraUsableWith(lora, userCheckpointLoraFamily("OTHER"))).toBeNull()
    expect(loraFamilyLabel("ANIMA").message).toBe("Anima")
  })

  test("登録できる種類は LoRA・チェックポイントの両方。生成できるのは LoRA だけ", () => {
    expect(baseModelSupportsKind("ANIMA", "LORA")).toBe(true)
    expect(baseModelSupportsKind("ANIMA", "CHECKPOINT")).toBe(true)
    expect(isBaseModelGenerable("ANIMA", "LORA")).toBe(true)
    expect(isBaseModelGenerable("ANIMA", "CHECKPOINT")).toBe(false)
    expect(isBaseModelGenerable("OTHER", "LORA")).toBe(false)
    expect(isBaseModelGenerable("ZIMAGE", "LORA")).toBe(true)
    expect(userModelBaseModelsFor("LORA").map((i) => i.value)).toContain(
      "ANIMA",
    )
    expect(userModelBaseModelsFor("CHECKPOINT").map((i) => i.value)).toContain(
      "ANIMA",
    )
  })
})

describe("ベースモデルの表", () => {
  test("画面の選択肢にあるベースモデルは、すべて系統が決まっている（足し忘れ防止）", () => {
    const all: UserModelBaseModel[] = [
      "SD1.5",
      "SDXL",
      "PONY",
      "ILLUSTRIOUS",
      "NOOBAI",
      "MOSS",
      "ZIMAGE",
      "ANIMA",
      "OTHER",
    ]
    for (const base of all) {
      expect(USER_MODEL_BASE_MODELS.some((item) => item.value === base)).toBe(
        true,
      )
    }
    expect(USER_MODEL_BASE_MODELS.length).toBe(all.length)
  })

  test("画面がまだ知らないベースモデルが API から来ても「その他」として扱い、落ちない", () => {
    const unknown = "FUTURE" as UserModelBaseModel
    expect(userModelLoraFamily(unknown)).toBeNull()
    expect(userCheckpointLoraFamily(unknown)).toBeNull()
    expect(baseModelSupportsKind(unknown, "LORA")).toBe(true)
  })
})
