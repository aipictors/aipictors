import { describe, expect, test } from "bun:test"
import { userModelBaseModelsFor } from "~/lib/user-models/constants"
import {
  isZImageLoraKeys,
  parseSafetensorsHeader,
} from "~/lib/user-models/upload-engine"

describe("Z-Image の LoRA", () => {
  test("学習ツールのメタデータから Z-Image と判定する（「その他」にしない）", () => {
    const info = parseSafetensorsHeader({
      __metadata__: {
        "modelspec.architecture": "Z-Image/lora",
        ss_base_model_version: "z_image",
        ss_sd_model_name: "z_image_de_turbo_v1_bf16.safetensors",
      },
      "lora_unet_layers_0_attention_to_k.lora_down.weight": {},
    })
    expect(info.kind).toBe("LORA")
    expect(info.baseModel).toBe("ZIMAGE")
  })

  test("メタデータがなくてもキーの名前で判定する", () => {
    const info = parseSafetensorsHeader({
      "lora_unet_layers_0_attention_to_k.lora_down.weight": {},
      "lora_unet_layers_0_feed_forward_w1.lora_up.weight": {},
    })
    expect(info.baseModel).toBe("ZIMAGE")
    expect(
      isZImageLoraKeys([
        "lora_unet_input_blocks_4_1_transformer_blocks_0_attn1_to_k.lora_down.weight",
        "lora_te2_text_model_encoder_layers_0_mlp_fc1.lora_down.weight",
      ]),
    ).toBe(false)
    // Anima の LoRA（テキストエンコーダーの layers_N_mlp）は Z-Image ではない
    expect(
      isZImageLoraKeys(["lora_te_layers_0_mlp_down_proj.lora_down.weight"]),
    ).toBe(false)
  })

  test("ベースモデルの候補: Z-Image は LoRA だけ、MOSS はチェックポイントだけ", () => {
    const lora = userModelBaseModelsFor("LORA").map((item) => item.value)
    const checkpoint = userModelBaseModelsFor("CHECKPOINT").map(
      (item) => item.value,
    )
    expect(lora).toContain("ZIMAGE")
    expect(lora).not.toContain("MOSS")
    expect(checkpoint).toContain("MOSS")
    expect(checkpoint).not.toContain("ZIMAGE")
  })
})
