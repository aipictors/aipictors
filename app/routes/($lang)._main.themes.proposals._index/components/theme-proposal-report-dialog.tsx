import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { gql, useMutation } from "@apollo/client/index"
import { FlagIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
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
  proposalId: string
}

/**
 * お題提案を運営に通報するダイアログ
 */
export function ThemeProposalReportDialog(props: Props) {
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")
  const [mutation, { loading }] = useMutation(reportThemeProposalMutation)

  const onReport = async () => {
    if (authContext.isNotLoggedIn) {
      toast(t`ログインしてください`)
      return
    }

    if (reason.length === 0) {
      toast(t`通報の理由を選択してください`)
      return
    }

    try {
      await mutation({
        variables: {
          proposalId: props.proposalId,
          reason,
          comment: details.trim() || null,
        },
      })

      toast(t`お題提案を通報しました。ご協力ありがとうございます。`)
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
          size="sm"
          variant="ghost"
          className="size-7 px-0 text-muted-foreground"
          aria-label={t`通報`}
          title={t`通報`}
        >
          <FlagIcon className="size-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t`お題提案を通報する`}</DialogTitle>
        </DialogHeader>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger>
            <SelectValue placeholder={t`理由を選択`} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectItem value="PRIVACY_VIOLATION">
                {t`特定の人への誹謗中傷・名指し`}
              </SelectItem>
              <SelectItem value="COMMERCIAL_CONTENT">
                {t`宣伝・勧誘・スパム`}
              </SelectItem>
              <SelectItem value="ILLEGAL_CONTENT">
                {t`禁止されている内容`}
              </SelectItem>
              <SelectItem value="OTHER">
                {t({ message: `その他`, context: "Other" })}
              </SelectItem>
            </SelectGroup>
          </SelectContent>
        </Select>
        <Textarea
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          placeholder={t`必要であれば詳細を入力してください`}
          maxLength={1000}
          className="min-h-28 resize-none"
        />
        <DialogFooter>
          <Button onClick={onReport} disabled={loading}>
            {t({ message: `送信`, context: "Submit" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const reportThemeProposalMutation = gql`
  mutation ReportThemeProposal(
    $proposalId: ID!
    $reason: ReportReason!
    $comment: String
  ) {
    reportThemeProposal(
      proposalId: $proposalId
      reason: $reason
      comment: $comment
    )
  }
`
