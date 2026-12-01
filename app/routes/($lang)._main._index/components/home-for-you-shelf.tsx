import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useContext, useEffect, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { useViewerRatings } from "~/hooks/use-viewer-ratings"
import { recommendedFeedWorksQuery } from "~/routes/($lang)._main._index/components/recommended-feed-contents"
import { HomeWorksShelf } from "~/routes/($lang)._main._index/components/home-tag-works-section"
import type { HomeTagWorksRow } from "~/routes/api.home-tag-works/route"
import {
  getTasteChoice,
  isConsentRequiredRegion,
  isTasteEnabled,
  MIN_TASTE_VIEWS,
  rankWorksForTaste,
  readTaste,
  setTasteChoice,
  clearTaste,
  subscribeTaste,
} from "~/utils/local-taste"

type ShelfWork = HomeTagWorksRow["works"][number]

/** 棚に出す作品の数（PC の 6 列で 2 段） */
const FOR_YOU_COUNT = 12

/**
 * ホームの「あなたへのおすすめ」（1 段だけ）。全員共通のホームはそのままキャッシュし、この段だけ表示後に作る。
 * - ログイン中: おすすめの学習（1 日 1 回）で並べた recommendedFeedWorks を表示後に取る
 * - ログインしていない: この端末で見た作品のタグ（utils/local-taste.ts）で、ホームに読み込んである作品を端末の中で並べる。
 *   サーバーへの問い合わせはしない。EU などの同意が要る地域では「オンにする」を押すまで記録しない
 */
export function HomeForYouShelf(props: {
  /** ホームに読み込んである作品（いま人気・ランキング・新着・タグごと）。ログインしていない人の並べ替えに使う */
  pool: ShelfWork[]
}) {
  const authContext = useContext(AuthContext)
  if (authContext.isLoading) return null
  return authContext.isLoggedIn ? (
    <ViewerForYouShelf />
  ) : (
    <GuestForYouShelf pool={props.pool} />
  )
}

function ViewerForYouShelf() {
  const { t } = useLingui()
  const viewerRatings = useViewerRatings()
  const { data } = useQuery(recommendedFeedWorksQuery, {
    skip: !viewerRatings.isReady,
    variables: {
      offset: 0,
      limit: FOR_YOU_COUNT,
      ratings: viewerRatings.normalRatings,
    },
    fetchPolicy: "cache-first",
    ssr: false,
  })
  const works: ShelfWork[] = (data?.recommendedFeedWorks ?? []).map(
    (work) => ({
      id: work.id,
      title: work.title,
      enTitle: work.enTitle ?? null,
      likesCount: work.likesCount,
      smallThumbnailImageURL: work.smallThumbnailImageURL,
      smallThumbnailImageWidth: work.smallThumbnailImageWidth,
      smallThumbnailImageHeight: work.smallThumbnailImageHeight,
      rating: work.rating ?? null,
      user: work.user ? { id: work.user.id } : null,
    }),
  )
  return (
    <HomeWorksShelf
      title={t`あなたへのおすすめ`}
      description={t`いいねやフォローの傾向から選んだ作品`}
      link="/recommended"
      works={works}
    />
  )
}

type GuestState =
  | { kind: "hidden" }
  | { kind: "ask" }
  | { kind: "shelf"; works: ShelfWork[] }

function GuestForYouShelf(props: { pool: ShelfWork[] }) {
  const { t } = useLingui()
  const [state, setState] = useState<GuestState>({ kind: "hidden" })
  const pool = props.pool

  useEffect(() => {
    let isActive = true
    const update = async () => {
      const enabled = await isTasteEnabled()
      if (!isActive) return
      if (!enabled) {
        // 同意の要る地域で、まだ選んでいない人にだけ聞く（オフにした人には聞かない）
        const shouldAsk =
          getTasteChoice() === null && (await isConsentRequiredRegion())
        if (isActive) setState(shouldAsk ? { kind: "ask" } : { kind: "hidden" })
        return
      }
      const taste = readTaste("G")
      if (taste === null || taste.views < MIN_TASTE_VIEWS) {
        setState({ kind: "hidden" })
        return
      }
      const works = rankWorksForTaste(dedupe(pool), taste, FOR_YOU_COUNT)
      setState(works.length > 0 ? { kind: "shelf", works } : { kind: "hidden" })
    }
    update()
    const unsubscribe = subscribeTaste(() => {
      update()
    })
    return () => {
      isActive = false
      unsubscribe()
    }
  }, [pool])

  if (state.kind === "hidden") return null

  if (state.kind === "ask") {
    return (
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border bg-muted/30 px-3 py-2.5 text-sm">
        <p className="min-w-0 flex-1 text-muted-foreground">
          {t`見た作品のタグをこの端末の中だけに覚えて、ホームに「あなたへのおすすめ」を並べますか？サーバーには送りません。いつでもオフにして消せます。`}
        </p>
        <button
          type="button"
          onClick={() => setTasteChoice("on")}
          className="shrink-0 rounded-full bg-primary px-3 py-1 font-medium text-primary-foreground text-xs"
        >
          {t`オンにする`}
        </button>
        <button
          type="button"
          onClick={() => setTasteChoice("off")}
          className="shrink-0 rounded-full px-3 py-1 text-muted-foreground text-xs hover:text-foreground"
        >
          {t`オフのまま`}
        </button>
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <HomeWorksShelf
        title={t`あなたへのおすすめ`}
        description={t`この端末で見た作品のタグから並べています（サーバーには送りません）`}
        link="/new-works?view=popular"
        works={state.works}
      />
      <p className="flex flex-wrap gap-x-3 text-muted-foreground text-xs">
        <button
          type="button"
          onClick={() => clearTaste()}
          className="underline-offset-2 hover:underline"
        >
          {t`覚えた好みを消す`}
        </button>
        <button
          type="button"
          onClick={() => setTasteChoice("off")}
          className="underline-offset-2 hover:underline"
        >
          {t`この機能をオフにする`}
        </button>
      </p>
    </div>
  )
}

const dedupe = (works: ShelfWork[]) => {
  const seen = new Set<string>()
  return works.filter((work) => {
    if (seen.has(work.id)) return false
    seen.add(work.id)
    return true
  })
}
