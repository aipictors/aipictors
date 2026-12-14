import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { InfoIcon } from "lucide-react"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"

const viewerNameQuery = graphql(
  `query PostFormViewerName($userId: ID!) {
    user(id: $userId) {
      id
      name
    }
  }`,
)

/**
 * 名前が登録時の "guest" のままの人に、投稿画面で出す控えめな案内（投稿は止めない）
 */
export function PostFormGuestNameNotice() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)

  const { data } = useQuery(viewerNameQuery, {
    skip: !authContext.userId || authContext.isNotLoggedIn,
    variables: { userId: authContext.userId?.toString() ?? "" },
    fetchPolicy: "cache-first",
  })

  if (data?.user?.name?.trim().toLowerCase() !== "guest") return null

  return (
    <div className="flex items-start gap-2 rounded-xl border bg-muted/40 px-3 py-2 text-muted-foreground text-xs">
      <InfoIcon className="mt-0.5 size-3.5 shrink-0" />
      <p>
        {t`名前が guest のままです。名前を設定すると、ほかの方と見分けてもらいやすくなります。`}{" "}
        <Link
          to="/settings/profile"
          className="font-medium text-foreground underline underline-offset-2"
        >
          {t`名前を設定する`}
        </Link>
      </p>
    </div>
  )
}
