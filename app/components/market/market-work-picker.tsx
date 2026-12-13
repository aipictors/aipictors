import { useApolloClient, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import type { MarketRating } from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"

/** 作品から出品の画面へ入れる中身 */
export type MarketWorkPrefill = {
  /** 選んだ作品（購入者が見られる中身として紐づける） */
  workId?: string
  title: string
  description: string
  rating: MarketRating
  tags: string[]
  coverUrl: string
  sampleUrls: string[]
}

const PAGE_SIZE = 24

/**
 * Aipictors に投稿した自分の作品を選んで、表紙・サンプル・タイトル・タグ・年齢区分を出品の画面に入れる。
 * initialWorkId（/sell?fromWork=作品ID）があれば開かずにそのまま入れる
 */
export function MarketWorkPicker(props: {
  open: boolean
  onOpenChange: (open: boolean) => void
  initialWorkId?: string | null
  onPick: (work: MarketWorkPrefill) => void
}) {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const client = useApolloClient()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const [loadingId, setLoadingId] = useState<string | null>(null)
  const initialDone = useRef(false)

  const { data, loading } = useQuery(myWorksQuery, {
    skip: !props.open || !auth.userId,
    variables: {
      limit,
      where: {
        userId: auth.userId ?? "",
        ratings: ["G", "R15", "R18", "R18G"],
        orderBy: "DATE_CREATED",
        sort: "DESC",
        isNowCreatedAt: true,
      },
    },
  })

  const pick = async (workId: string) => {
    setLoadingId(workId)
    try {
      const result = await client.query({
        query: workDetailQuery,
        variables: { id: workId },
        fetchPolicy: "network-only",
      })
      const work = result.data?.work
      if (!work || work.user?.id !== auth.userId) {
        toast.error(t`自分の作品だけ使えます`)
        return
      }
      const subImages = work.subWorks
        .map((sub) => sub.imageUrl)
        .filter((url): url is string => Boolean(url))
      props.onPick({
        workId: work.id,
        title: work.title,
        description: work.description ?? "",
        rating: (work.rating ?? "G") as MarketRating,
        tags: work.tagNames,
        coverUrl: work.largeThumbnailImageURL || work.imageURL,
        sampleUrls: [work.imageURL, ...subImages].slice(0, 20),
      })
      props.onOpenChange(false)
    } catch {
      toast.error(t`作品を読み込めませんでした`)
    } finally {
      setLoadingId(null)
    }
  }

  useEffect(() => {
    if (!props.initialWorkId || initialDone.current || !auth.userId) return
    initialDone.current = true
    pick(props.initialWorkId)
  }, [props.initialWorkId, auth.userId])

  const works = data?.works ?? []

  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t`投稿した作品から作る`}</DialogTitle>
          <DialogDescription>
            {t`選んだ作品の画像を表紙とサンプルに、タイトル・タグ・年齢区分も入れます。販売するファイル（高画質の元データや差分など）は、このあと追加してください。`}
          </DialogDescription>
        </DialogHeader>
        {loading && works.length === 0 ? (
          <div className="flex justify-center py-12">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        ) : works.length === 0 ? (
          <div className="space-y-3 py-10 text-center text-sm">
            <p className="text-muted-foreground">{t`まだ投稿した作品がありません`}</p>
            <Button asChild variant="outline">
              <a href={toWwwUrl("/new/image")}>{t`Aipictors に作品を投稿`}</a>
            </Button>
          </div>
        ) : (
          <>
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
              {works.map((work, index) => (
                <li key={work.id}>
                  <button
                    type="button"
                    onClick={() => pick(work.id)}
                    disabled={loadingId !== null}
                    className="group relative block aspect-square w-full overflow-hidden rounded-lg bg-muted"
                    aria-label={work.title}
                  >
                    <img
                      src={work.smallThumbnailImageURL}
                      alt=""
                      loading={index < 12 ? "eager" : "lazy"}
                      className="size-full object-cover transition-transform group-hover:scale-105"
                    />
                    {work.rating && work.rating !== "G" && (
                      <span className="absolute top-1 left-1 rounded bg-rose-600 px-1 font-bold text-[10px] text-white">
                        {work.rating === "R15"
                          ? "R-15"
                          : work.rating === "R18G"
                            ? "R-18G"
                            : "R-18"}
                      </span>
                    )}
                    <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/70 to-transparent px-1.5 pt-4 pb-1 text-left text-[11px] text-white">
                      {work.title}
                    </span>
                    {loadingId === work.id && (
                      <span className="absolute inset-0 flex items-center justify-center bg-black/40">
                        <Loader2Icon className="size-5 animate-spin text-white" />
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {works.length >= limit && (
              <div className="flex justify-center">
                <Button
                  variant="outline"
                  onClick={() => setLimit((value) => value + PAGE_SIZE)}
                  disabled={loading}
                >
                  {t`もっと見る`}
                </Button>
              </div>
            )}
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}

const myWorksQuery = graphql(
  `query MarketMyWorks($limit: Int!, $where: WorksWhereInput) {
    works(offset: 0, limit: $limit, where: $where) {
      id
      title
      rating
      smallThumbnailImageURL
    }
  }`,
)

const workDetailQuery = graphql(
  `query MarketWorkPrefill($id: ID!) {
    work(id: $id) {
      id
      title
      description
      rating
      tagNames
      imageURL
      largeThumbnailImageURL
      user {
        id
      }
      subWorks {
        id
        imageUrl
      }
    }
  }`,
)
