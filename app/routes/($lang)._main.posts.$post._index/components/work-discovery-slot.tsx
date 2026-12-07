import { useEffect, useState } from "react"
import { useLocale } from "~/hooks/use-locale"
import { useSsrOnlyData } from "~/lib/ssr-only-data"
import { WorkDiscoverySections } from "~/routes/($lang)._main.posts.$post._index/components/work-discovery-sections"
import {
  WORK_DISCOVERY_SSR_KEY,
  type WorkDiscovery,
  type WorkDiscoveryTarget,
} from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"

/** 最初の HTML に入れた一覧の枠（hydration で中身をそのまま残す） */
const STATIC_ID = "work-discovery-static"

/** ページを開いてから最初の描画（hydration）か。最初の一覧の effect で false にする */
let isInitialRender = true

/**
 * 作品ページの下の一覧。
 *
 * サーバーは最初の HTML に一覧を描くが、データはページに埋め込まない（app/lib/ssr-only-data.tsx。埋め込むデータの 9 割近くが
 * この一覧で、HTML が gzip で約 50KB 重くなり、スマホの表示（LCP）が遅れていた）。
 * ブラウザの hydration では枠を dangerouslySetInnerHTML にして HTML の中身をそのまま残し（React は中身を突き合わせない）、
 * /api/work-discovery で同じ一覧を取り直して、いいね・リンク・計測の動く一覧に差し替える。
 * 取れなかったときは HTML の一覧のまま（リンクはふつうのページ移動で動く）。
 * 別の作品へページ内で移ったときは最初の HTML がないので、取れてから出す（画面の下なので見えるまでに間に合う）
 */
export function WorkDiscoverySlot(props: {
  post: string
  target: WorkDiscoveryTarget
  isSensitive?: boolean
}) {
  const ssrDiscovery = useSsrOnlyData<WorkDiscovery>(WORK_DISCOVERY_SSR_KEY)
  const locale = useLocale()
  const [hasStaticHtml] = useState(
    () =>
      isInitialRender &&
      typeof document !== "undefined" &&
      document.getElementById(STATIC_ID)?.getAttribute("data-post") ===
        props.post,
  )
  const [discovery, setDiscovery] = useState<WorkDiscovery | null>(null)

  const targetJson = JSON.stringify(props.target)

  useEffect(() => {
    isInitialRender = false
    const controller = new AbortController()
    const params = new URLSearchParams({ locale, t: targetJson })
    fetch(`/api/work-discovery?${params.toString()}`, {
      signal: controller.signal,
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((body: { discovery: WorkDiscovery | null } | null) => {
        if (body?.discovery) setDiscovery(body.discovery)
      })
      .catch(() => undefined)
    return () => controller.abort()
  }, [locale, targetJson])

  // サーバー: 最初の HTML に一覧を描く
  if (ssrDiscovery) {
    return (
      <div id={STATIC_ID} data-post={props.post} className="space-y-6">
        <WorkDiscoverySections
          discovery={ssrDiscovery}
          isSensitive={props.isSensitive}
        />
      </div>
    )
  }

  if (discovery) {
    return (
      <div key="live" className="space-y-6">
        <WorkDiscoverySections
          discovery={discovery}
          isSensitive={props.isSensitive}
        />
      </div>
    )
  }

  if (hasStaticHtml) {
    return (
      <div
        key="static"
        id={STATIC_ID}
        data-post={props.post}
        className="space-y-6"
        suppressHydrationWarning
        // biome-ignore lint/security/noDangerouslySetInnerHtml: 空の文字列で、サーバーの HTML を hydration で残すためだけに使う
        dangerouslySetInnerHTML={{ __html: "" }}
      />
    )
  }

  return null
}
