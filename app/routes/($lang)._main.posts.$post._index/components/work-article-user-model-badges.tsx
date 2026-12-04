import { useLingui } from "@lingui/react/macro"
import { useQueries } from "@tanstack/react-query"
import { Badge } from "~/components/ui/badge"
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import { Link } from "~/lib/app/locale-router"
import { fetchUserModel } from "~/lib/user-models/client"
import {
  civitaiCreatorUrl,
  requiresCreatorCredit,
  sourceSiteName,
} from "~/lib/user-models/license-notes"
import type { WorkUserModelRef } from "~/lib/user-models/work-user-models"

/**
 * 作品の生成に使った「みんなのモデル」（チェックポイント・LoRA）のバッジと、作者のクレジット。
 * バッジはモデルのページへのリンク。クレジットは使ったモデルの作者・出典（分かる範囲）を自動で出す。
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

  const models = props.refs.flatMap((ref, index) => {
    const model = queries[index]?.data
    return model && model.status === "READY" ? [{ ref, model }] : []
  })

  return (
    <>
      {models.map(({ ref, model }) => (
        <Link key={ref.id} to={`/models/u/${encodeURIComponent(ref.id)}`}>
          <Badge variant="secondary" className="flex items-center space-x-2">
            <span className="text-md">
              {ref.kind === "CHECKPOINT" ? t`生成モデル` : "LoRA"}
              {":"}
            </span>
            <span className="text-md">{model.name}</span>
            {model.sourceCreator && (
              <span className="text-md">
                {t`（作者: ${model.sourceCreator}）`}
              </span>
            )}
          </Badge>
        </Link>
      ))}
      {models.length > 0 && (
        <ul className="w-full space-y-0.5 text-muted-foreground text-xs">
          {models.map(({ ref, model }) => {
            const creator = model.sourceCreator || null
            const creatorUrl = creator
              ? civitaiCreatorUrl(model.sourceUrl, creator)
              : null
            const modelName = model.name
            return (
              <li key={ref.id}>
                <Link
                  to={`/models/u/${encodeURIComponent(ref.id)}`}
                  className="font-medium text-foreground hover:underline"
                >
                  {modelName}
                </Link>
                {creator && (
                  <>
                    {" / "}
                    {t`作者`}:{" "}
                    {creatorUrl ? (
                      <a
                        href={creatorUrl}
                        target="_blank"
                        rel="noopener noreferrer nofollow ugc"
                        className="hover:underline"
                      >
                        {creator}
                      </a>
                    ) : (
                      creator
                    )}
                  </>
                )}
                {model.sourceUrl && (
                  <>
                    {" / "}
                    <a
                      href={model.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer nofollow ugc"
                      className="hover:underline"
                    >
                      {sourceSiteName(model.sourceUrl)}
                    </a>
                  </>
                )}
                {requiresCreatorCredit(model) && (
                  <span className="ml-1 text-amber-700 dark:text-amber-400">
                    {t`（作者がモデル名と作者名の記載を求めています）`}
                  </span>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </>
  )
}
