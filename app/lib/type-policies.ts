import type { TypePolicies } from "@apollo/client/index"

export const typePolicies: TypePolicies = {
  // みんなのモデルで生成した履歴は、モデルの名前だけ違って id は既定のモデルと同じ 23 で返ってくる。
  // id でまとめてキャッシュすると最後に読んだ名前で全部が上書きされるので、親の履歴の値として持つ
  ImageGeneratorNode: {
    keyFields: false,
  },
  Query: {
    fields: {},
  },
  Viewer: {
    fields: {
      // imageGenerationTasks: offsetLimitPagination(["where"]),
    },
  },
}
