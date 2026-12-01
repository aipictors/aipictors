import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { HistoryIcon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { GenerationTaskListItemFragment } from "~/routes/($lang).generation._index/components/task-view/generation-task-list"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const StudioRecentResultsQuery = graphql(
  `query StudioRecentResults {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: 8) {
        ...GenerationTaskListItem
      }
    }
  }`,
  [GenerationTaskListItemFragment],
)

type Props = {
  /** 生成を頼んだ時刻（変わったら、しばらく取り直して結果を待つ） */
  requestedAt: number | null
}

/**
 * 最近の生成結果（3Dスタジオで作った絵をすぐ見られるように。全部の履歴は生成画面で見る）
 */
export function StudioRecentResults(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [openUrl, setOpenUrl] = useState<string | null>(null)

  const { data, refetch } = useQuery(StudioRecentResultsQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    fetchPolicy: "cache-and-network",
  })

  // 生成を頼んでから 3 分ほどは、少しずつ取り直す（生成画面の履歴の仕組みはここに無いので）
  useEffect(() => {
    if (props.requestedAt === null) return
    const timer = window.setInterval(() => {
      if (Date.now() - (props.requestedAt ?? 0) > 180_000) {
        window.clearInterval(timer)
        return
      }
      void refetch()
    }, 6000)
    return () => window.clearInterval(timer)
  }, [props.requestedAt, refetch])

  const results = (data?.viewer?.imageGenerationResults ?? []).filter(
    (result) => result.imageUrl !== null,
  )

  if (authContext.isNotLoggedIn) return null

  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 font-semibold text-muted-foreground text-xs">
          <HistoryIcon className="size-3.5" />
          {t`最近の生成`}
        </h2>
        <Link
          to="/generation"
          className="text-muted-foreground text-xs underline"
        >
          {t`生成画面で履歴を見る`}
        </Link>
      </div>
      {results.length === 0 ? (
        <p className="text-muted-foreground text-xs">{t`まだありません`}</p>
      ) : (
        <div className="grid grid-cols-4 gap-1">
          {results.map((result) => (
            <button
              key={result.id}
              type="button"
              onClick={() =>
                setOpenUrl(normalizeGenerativeFileUrl(result.imageUrl ?? ""))
              }
              className="aspect-square overflow-hidden rounded-md bg-muted hover:opacity-80"
              aria-label={t`この生成結果を表示`}
            >
              <img
                src={toResizedImageUrl(
                  normalizeGenerativeFileUrl(
                    result.thumbnailUrl || result.imageUrl || "",
                  ),
                  480,
                )}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
      <Dialog
        open={openUrl !== null}
        onOpenChange={(open) => !open && setOpenUrl(null)}
      >
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">{t`生成結果`}</DialogTitle>
          {openUrl && (
            <img
              src={openUrl}
              alt=""
              className="max-h-[85vh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </section>
  )
}
