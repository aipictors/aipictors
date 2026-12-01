import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { HistoryIcon, Loader2Icon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { GenerationTaskListItemFragment } from "~/routes/($lang).generation._index/components/task-view/generation-task-list"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

export const StudioRecentResultsQuery = graphql(
  `query StudioRecentResults($limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: 0, limit: $limit) {
        ...GenerationTaskListItem
      }
    }
  }`,
  [GenerationTaskListItemFragment],
)

type Props = {
  /** 生成を頼んだ時刻（変わったら、しばらく取り直して結果を待つ） */
  requestedAt: number | null
  /** grid: 4 列 ／ strip: 下のバーの横並び ／ panel: 生成履歴のパネル（多め） */
  variant?: "grid" | "strip" | "panel"
  className?: string
}

/**
 * 最近の生成結果（3Dスタジオで作った絵をすぐ見られるように。押すと拡大）
 */
export function StudioRecentResults(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [openUrl, setOpenUrl] = useState<string | null>(null)
  const [now, setNow] = useState(() => Date.now())
  const variant = props.variant ?? "grid"

  const { data, refetch, loading } = useQuery(StudioRecentResultsQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    variables: { limit: variant === "panel" ? 40 : 12 },
    fetchPolicy: "cache-and-network",
  })

  // 生成を頼んでから 3 分ほどは、少しずつ取り直す（生成画面の履歴の仕組みはここに無いので）
  useEffect(() => {
    if (props.requestedAt === null) return
    const timer = window.setInterval(() => {
      setNow(Date.now())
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
  const isWaiting =
    props.requestedAt !== null && now - props.requestedAt < 60_000

  if (authContext.isNotLoggedIn) {
    return variant === "panel" ? (
      <p className="p-4 text-muted-foreground text-sm">
        {t`ログインすると、生成した絵がここに出ます`}
      </p>
    ) : null
  }

  const thumbnail = (result: (typeof results)[number]) => (
    <button
      key={result.id}
      type="button"
      onClick={() =>
        setOpenUrl(normalizeGenerativeFileUrl(result.imageUrl ?? ""))
      }
      className={cn(
        "overflow-hidden rounded-md bg-muted hover:opacity-80",
        variant === "strip" ? "size-12 shrink-0" : "aspect-square",
      )}
      aria-label={t`この生成結果を表示`}
    >
      <img
        src={toResizedImageUrl(
          normalizeGenerativeFileUrl(
            result.thumbnailUrl || result.imageUrl || "",
          ),
          variant === "strip" ? 160 : 480,
        )}
        alt=""
        loading="lazy"
        className="size-full object-cover"
      />
    </button>
  )

  const dialog = (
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
  )

  if (variant === "strip") {
    return (
      <div
        className={cn(
          "flex min-w-0 items-center gap-1 overflow-x-auto",
          props.className,
        )}
        data-testid="studio-recent-strip"
      >
        {isWaiting && (
          <span className="flex size-12 shrink-0 items-center justify-center rounded-md bg-muted">
            <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
          </span>
        )}
        {results.slice(0, 12).map(thumbnail)}
        {dialog}
      </div>
    )
  }

  if (variant === "panel") {
    return (
      <div className={cn("space-y-3", props.className)}>
        {results.length === 0 ? (
          <p className="text-muted-foreground text-sm">
            {loading ? t`読み込んでいます` : t`まだありません`}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-1.5">
            {results.map(thumbnail)}
          </div>
        )}
        <Link
          to="/generation"
          className="block text-center text-muted-foreground text-xs underline"
        >
          {t`生成画面で全部の履歴を見る`}
        </Link>
        {dialog}
      </div>
    )
  }

  return (
    <section className={cn("space-y-2", props.className)}>
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-1.5 font-semibold text-muted-foreground text-xs">
          <HistoryIcon className="size-3.5" />
          {t`最近の生成`}
        </h2>
      </div>
      {results.length === 0 ? (
        <p className="text-muted-foreground text-xs">{t`まだありません`}</p>
      ) : (
        <div className="grid grid-cols-4 gap-1">
          {results.slice(0, 8).map(thumbnail)}
        </div>
      )}
      {dialog}
    </section>
  )
}
