import { describe, expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"

const base = join(import.meta.dir, "..", "..")

const read = (path: string) => readFileSync(join(base, path), "utf8")

describe("設定の再利用でみんなのモデルも戻す", () => {
  test.each([
    "components/generation-task-sheet-view.tsx",
    "components/generation-view/generation-canvas-actions.tsx",
    "components/generation-config-restoration.tsx",
  ])("%s は公式モデルと一緒にみんなのモデルの選択も戻す", (path) => {
    const source = read(path)
    expect(source).toContain("useRestoreUserCheckpoint()")
    expect(source).toMatch(
      /restoreUserCheckpoint\(\s*[\s\S]{0,80}userCheckpointModelId/,
    )
  })

  test("履歴を 1 件読む問い合わせにもみんなのモデルの id を含める", () => {
    for (const path of [
      "components/generation-view/generation-canvas-actions.tsx",
      "components/generation-config-restoration.tsx",
    ]) {
      const source = read(path)
      const query = source.slice(
        source.indexOf("imageGenerationResult(id: $id)"),
      )
      expect(query.slice(0, 800)).toContain("userCheckpointModelId")
    }
  })
})
