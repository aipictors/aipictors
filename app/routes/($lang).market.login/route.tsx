import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import type { MetaFunction } from "@remix-run/cloudflare"
import { useSearchParams } from "@remix-run/react"
import { graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { toMarketUrl } from "~/lib/market/market-host"
import { buildLocalePath, getPathLocale } from "~/utils/locale-path"

export const meta: MetaFunction = () => [
  { title: "マーケットへログイン - Aipictors" },
  { name: "robots", content: "noindex" },
]

const toSafePath = (value: string | null) =>
  value && /^\/(?!\/)/.test(value) ? value : "/"

/**
 * マーケット（market.aipictors.com）へログインを引き継ぐ（www の画面）。/market（www）もここへ来る。
 * 未ログインならログイン画面へ回し、戻ってきたらトークンを作ってマーケットの /auth/handoff へフラグメントで渡す
 */
export default function MarketLoginPage() {
  const { t } = useLingui()
  const auth = useContext(AuthContext)
  const [searchParams] = useSearchParams()
  const to = toSafePath(searchParams.get("to"))
  // optional=1: ログインしていなければ、ログイン画面へ回さずそのままマーケットへ（サイドメニューなどの入口）
  const optional = searchParams.get("optional") === "1"
  const [failed, setFailed] = useState(false)
  const [createToken] = useMutation(createLoginHandoffTokenMutation)
  const started = useRef(false)

  useEffect(() => {
    if (auth.isLoading || started.current) return
    started.current = true
    if (auth.isNotLoggedIn && optional) {
      window.location.replace(
        toMarketUrl(
          buildLocalePath(getPathLocale(window.location.pathname), to),
        ),
      )
      return
    }
    if (auth.isNotLoggedIn) {
      const next = `/market/login?to=${encodeURIComponent(to)}`
      window.location.replace(`/login?next=${encodeURIComponent(next)}`)
      return
    }
    createToken()
      .then((result) => {
        const token = result.data?.createLoginHandoffToken.token
        if (!token) throw new Error("no token")
        const hash = new URLSearchParams({ token, to })
        window.location.replace(
          `${toMarketUrl(
            // 今の言語のまま、マーケットでもログインする（/en/market/login → market の /en/auth/handoff）
            buildLocalePath(
              getPathLocale(window.location.pathname),
              "/auth/handoff",
            ),
          )}#${hash.toString()}`,
        )
      })
      .catch(() => setFailed(true))
  }, [auth.isLoading, auth.isNotLoggedIn, createToken, to, optional])

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-6 text-center">
      {failed ? (
        <>
          <p className="font-bold">{t`マーケットへログインできませんでした`}</p>
          <a href={toMarketUrl(to)} className="text-primary underline">
            {t`マーケットへ戻る`}
          </a>
        </>
      ) : (
        <>
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          <p className="text-muted-foreground text-sm">
            {t`マーケットへ移動しています…`}
          </p>
        </>
      )}
    </div>
  )
}

const createLoginHandoffTokenMutation = graphql(
  `mutation CreateLoginHandoffToken {
    createLoginHandoffToken {
      token
    }
  }`,
)
