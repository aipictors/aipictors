import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { gql, useMutation, useQuery } from "@apollo/client/index"
import { ShieldAlertIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { Link } from "~/lib/app/locale-router"

type AutoModeration = {
  workId: string
  status: "NONE" | "APPLIED" | "REVIEW" | "APPEALED" | "RESOLVED"
  previousRating: string
  appliedRating: string
  moderatorRating: string | null
  isChildRisk: boolean
  isHidden: boolean
  appealMessage: string | null
}

type QueryResult = {
  work: { id: string; autoModeration: AutoModeration | null } | null
}

export const workAutoModerationQuery = gql`
  query WorkAutoModeration($id: ID!) {
    work(id: $id) {
      id
      autoModeration {
        workId
        status
        previousRating
        appliedRating
        moderatorRating
        isChildRisk
        isHidden
        appealMessage
      }
    }
  }
`

const appealMutation = gql`
  mutation AppealWorkAutoModeration($workId: ID!, $message: String) {
    appealWorkAutoModeration(workId: $workId, message: $message)
  }
`

/** 年齢区分の表示名（i18n を渡すと「全年齢」を画面の言語で。管理画面は渡さず日本語） */
export const ratingLabel = (rating: string | null | undefined, i18n?: I18n) => {
  if (rating === "R18G") return "R-18G"
  if (rating === "R18") return "R-18"
  if (rating === "R15") return "R-15"
  return i18n
    ? i18n._(msg({ message: "全年齢", context: "All Ages" }))
    : "全年齢"
}

/**
 * 投稿の直後に、画像の自動判定の結果を知らせる（判定は投稿後に数秒かかるので少し待つ）
 */
export function WorkAutoModerationPostNotice(props: { workId: string | null }) {
  const { t } = useLingui()
  const [isWaiting, setIsWaiting] = useState(true)

  const { data, startPolling, stopPolling } = useQuery<QueryResult>(
    workAutoModerationQuery,
    {
      skip: props.workId === null,
      variables: { id: props.workId },
      fetchPolicy: "network-only",
    },
  )

  const autoModeration = data?.work?.autoModeration ?? null

  useEffect(() => {
    if (props.workId === null) return
    startPolling(3000)
    const timer = setTimeout(() => {
      stopPolling()
      setIsWaiting(false)
    }, 30_000)
    return () => {
      clearTimeout(timer)
      stopPolling()
    }
  }, [props.workId, startPolling, stopPolling])

  useEffect(() => {
    if (autoModeration !== null) {
      stopPolling()
      setIsWaiting(false)
    }
  }, [autoModeration, stopPolling])

  if (autoModeration === null || autoModeration.status === "NONE") {
    if (isWaiting && props.workId !== null) {
      return (
        <p className="text-center text-muted-foreground text-xs">
          {t`画像の年齢区分を自動で確認しています…`}
        </p>
      )
    }
    return null
  }

  return <WorkAutoModerationSummary autoModeration={autoModeration} />
}

function WorkAutoModerationSummary(props: { autoModeration: AutoModeration }) {
  const { t, i18n } = useLingui()
  const { autoModeration } = props
  const isRaised =
    autoModeration.previousRating !== autoModeration.appliedRating

  return (
    <div className="space-y-1 rounded-lg border border-amber-400/60 bg-amber-500/10 p-3 text-sm">
      <p className="flex items-center gap-1.5 font-bold">
        <ShieldAlertIcon className="size-4" />
        {t`画像の自動判定`}
      </p>
      {isRaised && (
        <p>
          {t`年齢区分を「${ratingLabel(autoModeration.previousRating, i18n)}」から「${ratingLabel(autoModeration.appliedRating, i18n)}」に変更しました。`}
        </p>
      )}
      {autoModeration.isHidden && (
        <p>{t`運営が確認するまで、一時的に非公開にしました。`}</p>
      )}
      <p className="text-muted-foreground text-xs">
        {t`自動判定のため間違っていることがあります。違う場合は`}
        <Link to="/my/reports" className="mx-1 underline">
          {t`運営からのお知らせ`}
        </Link>
        {t`の「判定が違う」から運営にお知らせください。`}
      </p>
    </div>
  )
}

/**
 * 運営からのお知らせの中で、自動判定のときだけ「判定が違う」を出す
 */
export function WorkAutoModerationAppeal(props: { workId: string }) {
  const { t, i18n } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [message, setMessage] = useState("")

  const { data, refetch } = useQuery<QueryResult>(workAutoModerationQuery, {
    variables: { id: props.workId },
    fetchPolicy: "cache-and-network",
  })

  const [appeal, { loading }] = useMutation(appealMutation)

  const autoModeration = data?.work?.autoModeration ?? null

  if (autoModeration === null || autoModeration.status === "NONE") {
    return null
  }

  if (autoModeration.status === "RESOLVED") {
    return (
      <p className="text-muted-foreground text-xs">
        {t`自動判定について運営が確認しました（区分: ${ratingLabel(autoModeration.moderatorRating, i18n)}）`}
      </p>
    )
  }

  if (autoModeration.status === "APPEALED") {
    return (
      <p className="text-muted-foreground text-xs">
        {t`「判定が違う」と運営にお知らせしました。確認までお待ちください。`}
      </p>
    )
  }

  const onSubmit = async () => {
    try {
      await appeal({ variables: { workId: props.workId, message } })
      toast.success(t`運営にお知らせしました`)
      setIsOpen(false)
      void refetch()
    } catch (error) {
      toast.error(toDisplayErrorMessage(error, t`送れませんでした`))
    }
  }

  return (
    <div className="space-y-2 rounded-lg bg-background p-2">
      <p className="text-xs">
        {t`このお知らせは画像の自動判定によるものです。`}
      </p>
      {isOpen ? (
        <div className="space-y-2">
          <Textarea
            value={message}
            maxLength={500}
            onChange={(event) => setMessage(event.target.value)}
            placeholder={t`違うと思う理由（任意）。例: 水着ではなく私服です`}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              className="rounded-full"
              disabled={loading}
              onClick={() => void onSubmit()}
            >
              {t`運営に送る`}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              className="rounded-full"
              onClick={() => setIsOpen(false)}
            >
              {t`やめる`}
            </Button>
          </div>
        </div>
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="rounded-full"
          onClick={() => setIsOpen(true)}
        >
          {t`判定が違う`}
        </Button>
      )}
    </div>
  )
}
