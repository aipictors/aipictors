import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { gql, useMutation } from "@apollo/client/index"
import { FlagIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"

type Props = {
  eventId: string
}

/** reportText は運営に送る文（表示の言語によらず日本語のまま） */
const REASONS = [
  {
    value: "HARASSMENT",
    reportText: "特定の人への誹謗中傷・名指し",
    label: msg({
      message: `特定の人への誹謗中傷・名指し`,
      context: "Harassment",
    }),
  },
  {
    value: "SPAM",
    reportText: "宣伝・勧誘・スパム・同じお題の乱立",
    label: msg`宣伝・勧誘・スパム・同じお題の乱立`,
  },
  {
    value: "PROHIBITED",
    reportText: "禁止されている内容",
    label: msg`禁止されている内容`,
  },
  {
    value: "OTHER",
    reportText: "その他",
    label: msg({ message: `その他`, context: "Other" }),
  },
]

/**
 * ユーザー主催のお題（ユーザー企画）を運営に通報するダイアログ
 */
export function UserEventReportDialog(props: Props) {
  const authContext = useContext(AuthContext)
  const { t: tl, i18n } = useLingui()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")
  const [mutation, { loading }] = useMutation(reportUserEventMutation)

  const onReport = async () => {
    if (authContext.isNotLoggedIn) {
      toast(tl`ログインしてください`)
      return
    }
    const selected = REASONS.find((item) => item.value === reason)
    if (!selected) {
      toast(tl`通報の理由を選択してください`)
      return
    }
    try {
      await mutation({
        variables: {
          input: {
            eventId: props.eventId,
            reason: [selected.reportText, details.trim()]
              .filter(Boolean)
              .join("\n"),
          },
        },
      })
      toast(tl`通報しました。ご協力ありがとうございます。`)
      setReason("")
      setDetails("")
      setOpen(false)
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          size="lg"
          variant="ghost"
          className="gap-2 text-muted-foreground"
          aria-label={tl`通報`}
        >
          <FlagIcon className="size-4" />
          <span className="sr-only md:not-sr-only">{tl`通報`}</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{tl`このお題を通報する`}</DialogTitle>
          <DialogDescription>
            {tl`運営が確認します。複数の方から通報があったお題は、確認するまで非表示になります。`}
          </DialogDescription>
        </DialogHeader>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger>
            <SelectValue placeholder={tl`理由を選択`} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              {REASONS.map((item) => (
                <SelectItem key={item.value} value={item.value}>
                  {i18n._(item.label)}
                </SelectItem>
              ))}
            </SelectGroup>
          </SelectContent>
        </Select>
        <Textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder={tl`必要であれば詳細を入力してください`}
          maxLength={900}
          className="min-h-28 resize-none"
        />
        <DialogFooter>
          <Button onClick={onReport} disabled={loading}>
            {tl({ message: `送信`, context: "Submit" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const reportUserEventMutation = gql`
  mutation ReportUserEvent($input: ReportUserEventInput!) {
    reportUserEvent(input: $input)
  }
`
