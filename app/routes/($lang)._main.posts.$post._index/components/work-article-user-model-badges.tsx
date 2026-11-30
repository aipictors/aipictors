import { useLingui } from "@lingui/react/macro"
import { useQueries } from "@tanstack/react-query"
import { Badge } from "~/components/ui/badge"
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import { Link } from "~/lib/app/locale-router"
import { fetchUserModel } from "~/lib/user-models/client"
import type { WorkUserModelRef } from "~/lib/user-models/work-user-models"

/**
 * 作品の生成に使った「みんなのモデル」（チェックポイント・LoRA）のバッジ。モデルのページへのリンク。
 * 消された・取れないモデルは出さない
 */
export function WorkArticleUserModelBadges(props: {
  refs: WorkUserModelRef[]
}) {
  const { t } = useLingui()

  const queries = useQueries({
    queries: props.refs.map((ref) => ({
      queryKey: userModelsQueryKeys.detail(ref.id),
      queryFn: () => fetchUserModel(ref.id),
      staleTime: 60_000,
      retry: false,
    })),
  })

  return (
    <>
      {props.refs.map((ref, index) => {
        const model = queries[index]?.data
        if (!model || model.status !== "READY") return null
        return (
          <Link key={ref.id} to={`/models/u/${encodeURIComponent(ref.id)}`}>
            <Badge variant="secondary" className="flex items-center space-x-2">
              <span className="text-md">
                {ref.kind === "CHECKPOINT" ? t`生成モデル` : "LoRA"}
                {":"}
              </span>
              <span className="text-md">{model.name}</span>
            </Badge>
          </Link>
        )
      })}
    </>
  )
}
