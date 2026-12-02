import { expect, test } from "bun:test"
import { readFileSync } from "node:fs"
import { buildSchema, validate } from "graphql"
import {
  viewerImageGenerationResultsQuery,
  viewerImageGenerationTasksQuery,
} from "../generation-task-list-view"

const schema = buildSchema(readFileSync("schema.graphql", "utf8"))

test("生成履歴の問い合わせがスキーマの検証を通る（無い項目を 1 つでも聞くと履歴が全部出なくなる）", () => {
  for (const query of [
    viewerImageGenerationResultsQuery,
    viewerImageGenerationTasksQuery,
  ]) {
    const errors = validate(schema, query)
    expect(errors.map((error) => error.message)).toEqual([])
  }
})
