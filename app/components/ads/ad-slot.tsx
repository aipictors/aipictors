import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import type React from "react"
import { useContext, useEffect, useRef, useState } from "react"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { AD_FREE_STORAGE_KEY } from "~/utils/ad-free-state"

type Props = {
  /**
   * AdSense の広告ユニット ID（config.googleAdsense.slots から渡す）
   */
  slot: string
  /**
   * 広告が出るまで取っておく高さ（px）。広告が後から差し込まれてページがずれないようにする
   */
  minHeight: number
  /**
   * 全年齢の内容のときだけ true にする（R15/R18 の作品や一覧には Google 広告を出せない）
   */
  enabled: boolean
  format?: "auto" | "rectangle" | "horizontal"
  /**
   * 大きさを固定する（PC の右列など、上の方に出る枠はずれないように固定する）
   */
  fixedSize?: { width: number; height: number }
  /**
   * 広告が付かなかったときに同じ場所に出すもの。無ければ枠ごと消す
   * （画面の上の方にある枠は、消すとページがずれるので代わりを出す）
   */
  fallback?: React.ReactNode
  className?: string
}

const SCRIPT_ID = "aipictors-adsbygoogle"

const AD_FREE_REMEMBER_MS = 3 * 24 * 60 * 60 * 1000

const rememberAdFree = () => {
  try {
    window.localStorage.setItem(
      AD_FREE_STORAGE_KEY,
      String(Date.now() + AD_FREE_REMEMBER_MS),
    )
  } catch (_error) {
    // 保存できなくても広告の判定はできる
  }
}

const isRememberedAdFree = () => {
  try {
    const until = window.localStorage.getItem(AD_FREE_STORAGE_KEY)
    return until !== null && Number(until) > Date.now()
  } catch (_error) {
    return false
  }
}

/**
 * 広告のスクリプトを 1 回だけ読む。
 * 最初の表示を遅くしないよう、広告枠が画面に近づいてから読む
 */
function loadAdsenseScript() {
  if (document.getElementById(SCRIPT_ID)) return
  const script = document.createElement("script")
  script.id = SCRIPT_ID
  script.async = true
  script.crossOrigin = "anonymous"
  script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${config.googleAdsense.client}`
  document.head.appendChild(script)
}

/**
 * 広告を出すか。サブスク（ライト以上）の人には出さない。
 * ログイン状態やプランを確認中は "unknown"
 */
export function useAdVisibility(): "show" | "hide" | "unknown" {
  const authContext = useContext(AuthContext)

  const { data, loading } = useQuery(viewerAdFreePassQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const type = data?.viewer?.currentPass?.type
  const isSubscribed =
    type === "LITE" || type === "STANDARD" || type === "PREMIUM"

  useEffect(() => {
    if (isSubscribed) rememberAdFree()
  }, [isSubscribed])

  if (!config.googleAdsense.enabled) return "hide"
  if (authContext.isLoading) return "unknown"
  if (authContext.isNotLoggedIn) return "show"
  if (loading || data === undefined || !data.viewer) return "unknown"
  if (isSubscribed) return "hide"
  // プランの取得が一時的に失敗すると「パスなし」で返ることがあるので、最近サブスクだった人には出さない
  return isRememberedAdFree() ? "hide" : "show"
}

/**
 * Google 広告の枠
 * - サブスクの人には出さない
 * - 画面に近づいてから読み込む（スクリプトも初回表示では読まない）
 * - 場所を先に取っておき、広告が出てもページがずれないようにする
 * - 画面を移ると新しい枠に作り直す（ページ全体を読み直さない作りのため）
 */
export function AdSlot(props: Props) {
  const { pathname } = useLocation()

  return <AdSlotInner key={pathname} {...props} />
}

function AdSlotInner(props: Props) {
  const visibility = useAdVisibility()

  const { t } = useLingui()

  const ref = useRef<HTMLDivElement>(null)

  const [isNear, setIsNear] = useState(false)

  const [isUnfilled, setIsUnfilled] = useState(false)

  const insRef = useRef<HTMLModElement>(null)

  const isActive = visibility === "show" && props.enabled

  useEffect(() => {
    if (!isActive || isNear) return
    const element = ref.current
    if (element === null) return
    if (!("IntersectionObserver" in window)) {
      setIsNear(true)
      return
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsNear(true)
          observer.disconnect()
        }
      },
      { rootMargin: "400px 0px" },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [isActive, isNear])

  useEffect(() => {
    if (!isActive || !isNear) return
    try {
      loadAdsenseScript()
      window.adsbygoogle = window.adsbygoogle ?? []
      window.adsbygoogle.push({})
    } catch (_error) {
      // 広告ブロッカーなどで失敗しても画面は壊さない
    }
  }, [isActive, isNear])

  // 広告が付かなかったか（AdSense が data-ad-status="unfilled" を付ける）
  useEffect(() => {
    const ins = insRef.current
    if (!isNear || ins === null) return
    const check = () => {
      if (ins.getAttribute("data-ad-status") === "unfilled") setIsUnfilled(true)
    }
    check()
    const observer = new MutationObserver(check)
    observer.observe(ins, {
      attributes: true,
      attributeFilter: ["data-ad-status"],
    })
    return () => observer.disconnect()
  }, [isNear])

  // 大きさを固定した枠（画面の上の方）は、確認中も場所を取っておく（出てからずれないように）。
  // 最近サブスクだった人は描画前に隠す（app/utils/ad-free-state.ts）
  if (visibility === "unknown" && props.enabled && props.fixedSize) {
    return (
      <div
        className={cn(props.className, "aip-ad-free-hide")}
        style={{ height: props.fixedSize.height + 20 }}
      />
    )
  }

  // ログインの確認中も、広告と同じ高さの場所を取っておく（未ログインの人は確認が済むと広告が出るので、
  // 何もない状態から 300px ほどの枠が差し込まれて下が押し下げられていた。作品ページのスマホの CLS）。
  // 最近サブスクだった人は描画前に隠す（app/utils/ad-free-state.ts）
  if (visibility === "unknown" && props.enabled) {
    return (
      <div
        aria-hidden="true"
        className={cn(props.className, "aip-ad-free-hide")}
      >
        <div className="invisible mb-1 flex items-center justify-between text-[10px]">
          <span>{t`広告`}</span>
        </div>
        <div style={{ minHeight: props.minHeight }} />
      </div>
    )
  }

  if (!isActive) return null

  if (isUnfilled && props.fallback === undefined) return null

  return (
    <aside
      ref={ref}
      aria-label={t({ message: `広告`, context: "Advertisement" })}
      className={props.className}
    >
      <div className="mb-1 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>{t`広告`}</span>
        {/* 押せる高さは 24px、上下の負の余白で行の高さ（広告枠の高さ）は変えない */}
        <Link
          to="/plus"
          className="-my-1.5 inline-flex min-h-6 items-center hover:underline"
        >
          {t`広告を非表示にする`}
        </Link>
      </div>
      {/* 広告と同じ升に高さだけの空の要素を重ねて、枠の高さを保つ。AdSense は広告が付かないとき、
          付かなかった印（data-ad-status）を付ける 1 秒ほど前に <ins> と親の高さの指定（min-height も）を
          消して枠を 0 にするため、代わりの表示が出るまでのあいだ下が 250px 上がり、また下がっていた（CLS） */}
      <div className="grid overflow-hidden rounded-md bg-muted/40">
        <div
          aria-hidden="true"
          style={{
            gridArea: "1 / 1",
            height: props.fixedSize?.height ?? props.minHeight,
          }}
        />
        {isUnfilled && <div style={{ gridArea: "1 / 1" }}>{props.fallback}</div>}
        {isNear && !isUnfilled && (
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={
              props.fixedSize
                ? {
                    gridArea: "1 / 1",
                    display: "block",
                    margin: "0 auto",
                    width: props.fixedSize.width,
                    height: props.fixedSize.height,
                  }
                : {
                    gridArea: "1 / 1",
                    display: "block",
                    minHeight: props.minHeight,
                  }
            }
            data-ad-client={config.googleAdsense.client}
            data-ad-slot={props.slot}
            data-ad-format={
              props.fixedSize ? undefined : (props.format ?? "auto")
            }
            data-full-width-responsive={props.fixedSize ? undefined : "true"}
            data-adtest={import.meta.env.PROD ? undefined : "on"}
          />
        )}
      </div>
    </aside>
  )
}

const viewerAdFreePassQuery = graphql(
  `query ViewerAdFreePass {
    viewer {
      id
      currentPass {
        id
        type
      }
    }
  }`,
)
