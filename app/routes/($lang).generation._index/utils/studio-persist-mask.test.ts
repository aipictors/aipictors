import { afterEach, expect, test } from "bun:test"
import {
  applyStudioPersistMask,
  clearStaleStudioFaceFix,
  pickStudioPersistMask,
  setStudioPersistMask,
} from "~/routes/($lang).generation._index/utils/studio-persist-mask"

afterEach(() => setStudioPersistMask(null))

const text = {
  promptText: "1girl",
  sizeType: "SD1_512_768",
  i2iImageBase64: "",
  controlNetModel: "canny",
  controlNetModule: "none",
  controlNetImageBase64: "data:text",
  controlNetWeight: 0.8,
  controlNetEnabled: true,
}
const studio = {
  promptText: "1girl, studio",
  sizeType: "SD1_1024_1536",
  i2iImageBase64: "data:studio-i2i",
  controlNetModel: "openpose",
  controlNetModule: null,
  controlNetImageBase64: "data:studio",
  controlNetWeight: 1,
  controlNetEnabled: true,
}

test("スタジオを開いていないときは保存する状態をそのまま返す", () => {
  const snapshot = { value: "PROMPT_VIEW", context: studio }
  expect(applyStudioPersistMask(snapshot)).toBe(snapshot)
})

test("スタジオで書いた ControlNet・画像から生成・サイズは保存されず、テキスト版の値が残る", () => {
  setStudioPersistMask(pickStudioPersistMask(text))
  const saved = applyStudioPersistMask({ value: "x", context: studio })
  expect(saved.context.controlNetModel).toBe("canny")
  expect(saved.context.controlNetImageBase64).toBe("data:text")
  expect(saved.context.controlNetWeight).toBe(0.8)
  expect(saved.context.i2iImageBase64).toBe("")
  expect(saved.context.sizeType).toBe("SD1_512_768")
  // プロンプト（モデル・LoRA も同様）は共有のまま
  expect(saved.context.promptText).toBe("1girl, studio")
})

test("テキストで ControlNet を空にしている人は、スタジオ後も空のまま保存される", () => {
  setStudioPersistMask(
    pickStudioPersistMask({
      ...text,
      controlNetModel: null,
      controlNetImageBase64: null,
      controlNetEnabled: false,
    }),
  )
  const saved = applyStudioPersistMask({ context: studio })
  expect(saved.context.controlNetImageBase64).toBeNull()
  expect(saved.context.controlNetEnabled).toBe(false)
})

test("スタジオが戻さずに終わっていた顔の自動修正は、次に生成画面を開いたときにオフへ戻る", () => {
  const data = new Map<string, string>([
    ["aipictors-studio-facefix", "1"],
    ["generation.faceFix", "true"],
  ])
  const storage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    removeItem: (k: string) => void data.delete(k),
  } as Storage
  clearStaleStudioFaceFix(storage)
  expect(data.get("generation.faceFix")).toBe("false")
  expect(data.has("aipictors-studio-facefix")).toBe(false)
  // 印が無いなら触らない（自分でオンにした人はそのまま）
  data.set("generation.faceFix", "true")
  clearStaleStudioFaceFix(storage)
  expect(data.get("generation.faceFix")).toBe("true")
})
