import { useLingui } from "@lingui/react/macro"
import { toast } from "sonner"
import { fetchUserModel } from "~/lib/user-models/client"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"

/**
 * 履歴・構成の URL から設定を戻すときに、使っていた「みんなのモデル」（チェックポイント）も選び直す。
 * 公式モデルだけ戻すと、土台の公式モデル（hakomayD など）が選ばれたままになっていた。
 * id が無い（公式モデルで生成した）ときは、今のみんなのモデルの選択を外す。
 */
export function useRestoreUserCheckpoint() {
  const { t } = useLingui()
  const userModelSelection = useUserModelSelection()

  return async (id: string | null | undefined) => {
    if (id === null || id === undefined || id === "") {
      if (userModelSelection.checkpoint) {
        userModelSelection.clearCheckpoint({ restore: false })
      }
      return
    }
    try {
      const model = await fetchUserModel(id)
      if (model.kind === "CHECKPOINT" && model.status === "READY") {
        userModelSelection.selectCheckpoint(model)
        return
      }
    } catch {
      // 読めないときは下で知らせる
    }
    toast(t`使われたモデルを読み込めませんでした。削除された可能性があります`)
  }
}
