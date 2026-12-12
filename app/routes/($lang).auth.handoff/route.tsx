import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { useNavigate } from "~/lib/app/locale-router"
import { getAuth, signInWithCustomToken } from "firebase/auth"
import { Loader2Icon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { MarketLayout } from "~/components/market/market-layout"

export const meta: MetaFunction = () => [
  { title: "ログイン - Aipictors マーケット" },
  { name: "robots", content: "noindex" },
]

/** 行き先はマーケットの中のパスだけ（外のサイトへ飛ばさない） */
const toSafePath = (value: string | null) =>
  value && /^\/(?!\/)/.test(value) ? value : "/"

/**
 * www でログインした人を、マーケットでもログインさせる（/market/login が URL のフラグメントでトークンを渡す）。
 * フラグメントはサーバーに送られず、アクセスの記録にも残らない
 */
export default function MarketAuthHandoffPage() {
  const { t } = useLingui()
  const navigate = useNavigate()
  const [failed, setFailed] = useState(false)
  const started = useRef(false)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const hash = new URLSearchParams(window.location.hash.slice(1))
    const token = hash.get("token")
    const to = toSafePath(hash.get("to"))
    // トークンを履歴に残さない
    window.history.replaceState(null, "", window.location.pathname)
    if (!token) {
      navigate(to, { replace: true })
      return
    }
    signInWithCustomToken(getAuth(), token)
      .then(() => navigate(to, { replace: true }))
      .catch(() => setFailed(true))
  }, [navigate])

  return (
    <MarketLayout hideAgeGate>
      <div className="flex flex-col items-center gap-3 py-20 text-center">
        {failed ? (
          <p className="font-bold">
            {t`ログインできませんでした。もう一度お試しください`}
          </p>
        ) : (
          <>
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground text-sm">{t`ログインしています…`}</p>
          </>
        )}
      </div>
    </MarketLayout>
  )
}
