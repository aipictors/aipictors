import { useLingui } from "@lingui/react/macro"
import { useQueries } from "@tanstack/react-query"
import { InfoIcon } from "lucide-react"
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import { Link } from "~/lib/app/locale-router"
import { fetchUserModel } from "~/lib/user-models/client"
import { requiresCreatorCredit } from "~/lib/user-models/license-notes"
import { extractWorkUserModels } from "~/lib/user-models/work-user-models"

/**
 * 投稿画面: 使ったみんなのモデルの作者が名前の記載を求めているときの案内。
 * 作品ページには生成情報を公開したときだけモデル名・作者名が自動で出る
 */
export function UserModelCreditNotice(props: {
  /** 生成情報（プロンプトやモデル名）。ここから使ったモデルを読み取る */
  texts: (string | null | undefined)[]
  /** 生成情報を公開するか */
  isGenerationPublic: boolean
}) {
  const { t } = useLingui()
  const refs = extractWorkUserModels(props.texts)
  const queries = useQueries({
    queries: refs.map((ref) => ({
      queryKey: userModelsQueryKeys.detail(ref.id),
      queryFn: () => fetchUserModel(ref.id),
      staleTime: 60_000,
      retry: false,
    })),
  })
  const credited = refs.flatMap((ref, index) => {
    const model = queries[index]?.data
    return model && requiresCreatorCredit(model) ? [{ ref, model }] : []
  })
  if (credited.length === 0) return null

  return (
    <div
      role="note"
      className="space-y-1 rounded-xl border border-amber-500/40 bg-amber-500/5 px-3.5 py-3 text-xs leading-relaxed"
    >
      <p className="flex gap-1.5 font-semibold">
        <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
        {t`このモデルは作者名の記載を求めています`}
      </p>
      <ul className="list-disc pl-9">
        {credited.map(({ ref, model }) => (
          <li key={ref.id}>
            <Link
              to={`/models/u/${encodeURIComponent(ref.id)}`}
              className="text-primary hover:underline"
              target="_blank"
            >
              {model.name}
            </Link>
            {model.sourceCreator && ` (${model.sourceCreator})`}
          </li>
        ))}
      </ul>
      <p className="pl-5 text-muted-foreground">
        {props.isGenerationPublic
          ? t`作品ページには使ったモデル名・作者名・リンクが自動で表示されます`
          : t`生成情報を公開すると、作品ページに使ったモデル名・作者名・リンクが自動で表示されます。公開しないときは、キャプションにモデル名と作者名を書いてください`}
      </p>
    </div>
  )
}
