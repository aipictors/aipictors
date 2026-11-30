import { expect, test } from "bun:test"
import { extractWorkUserModels } from "~/lib/user-models/work-user-models"

test("PNG info のチェックポイントとプロンプトの LoRA を読み取り、チェックポイントを先にする", () => {
  expect(
    extractWorkUserModels([
      "1girl, <lora:user_mlcgreptxtj1:0.8>, smile",
      "Steps: 28, Model: user/52q2xiorws2e.safetensors, Seed: 1",
    ]),
  ).toEqual([
    { id: "52q2xiorws2e", kind: "CHECKPOINT" },
    { id: "mlcgreptxtj1", kind: "LORA" },
  ])
})

test("同じモデルは 1 回、公式のモデル・空は読まない", () => {
  expect(
    extractWorkUserModels([
      "<lora:user_a1:0.5> <lora:user_a1:0.7> <lora:detail:1>",
      "Model: hakoMayD.safetensors",
      null,
      "",
    ]),
  ).toEqual([{ id: "a1", kind: "LORA" }])
})
