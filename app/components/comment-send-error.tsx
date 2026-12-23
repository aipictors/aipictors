import { useLingui } from "@lingui/react/macro"
import { XIcon } from "lucide-react"
import {
  getOriginalErrorMessage,
  knownServerError,
} from "~/lib/server-error-messages"

export function CommentSendError(props: {
  failure: { error: unknown } | null
  dismiss: () => void
}) {
  const { t, i18n } = useLingui()
  if (!props.failure) return null
  const descriptor = knownServerError(
    getOriginalErrorMessage(props.failure.error),
  )
  return (
    <div
      role="alert"
      className="flex items-center justify-between gap-2 rounded-md border border-destructive/40 p-2 text-destructive text-sm"
    >
      {descriptor
        ? i18n._(descriptor)
        : t`送信に失敗しました。しばらくしてから再度お試しください。`}
      <button
        type="button"
        aria-label={t`閉じる`}
        onClick={props.dismiss}
        className="shrink-0 rounded p-2 hover:bg-destructive/10"
      >
        <XIcon className="size-4" />
      </button>
    </div>
  )
}
