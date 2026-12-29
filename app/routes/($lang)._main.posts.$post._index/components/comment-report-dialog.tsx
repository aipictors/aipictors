import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { gql, useMutation } from "@apollo/client/index"
import { FlagIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogClose,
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
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import { markCommentReported } from "~/routes/($lang)._main.posts.$post._index/hooks/use-reported-comment"

type Props = {
  commentId: string
  buttonClassName?: string
  iconOnly?: boolean
}

export function CommentReportDialog(props: Props) {
  const authContext = useContext(AuthContext)
  const { t } = useLingui()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [details, setDetails] = useState("")
  const [mutation, { loading }] = useMutation(reportCommentMutation)

  const onReport = async () => {
    if (authContext.isNotLoggedIn) {
      toast(t`ログインしてください`)
      return
    }

    if (reason.length === 0) {
      toast(t`報告理由を選択してください`)
      return
    }

    try {
      await mutation({
        variables: {
          input: {
            commentId: props.commentId,
            reason,
            comment: details.trim() || null,
          },
        },
      })

      markCommentReported(props.commentId)
      toast(
        t`コメントを報告しました。あなたの画面では非表示にしました。ご協力ありがとうございます。`,
      )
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
          className={cn(
            props.iconOnly ? "size-7 px-0" : undefined,
            props.buttonClassName,
          )}
          aria-label={t`問題を報告`}
          title={t`問題を報告`}
        >
          <FlagIcon className={cn("size-3", !props.iconOnly && "mr-1")} />
          {!props.iconOnly && t`問題を報告`}
        </Button>
      </DialogTrigger>
      {/* 開いた瞬間に理由の選択へフォーカスを当てない（スマホで太い枠が出て、押す前から選択中に見えた） */}
      <DialogContent onOpenAutoFocus={(event) => event.preventDefault()}>
        <DialogHeader>
          <DialogTitle>{t`コメントを報告する`}</DialogTitle>
          <DialogDescription>
            {t`報告は運営だけに届き、相手には知らせません。報告したコメントはあなたの画面で非表示になります。`}
          </DialogDescription>
        </DialogHeader>
        <Select value={reason} onValueChange={setReason}>
          <SelectTrigger aria-label={t`報告の理由`}>
            <SelectValue placeholder={t`理由を選択`} />
          </SelectTrigger>
          <SelectContent>
            <SelectGroup>
              <SelectLabel>{t`理由`}</SelectLabel>
              <SelectItem value="COMMERCIAL_CONTENT">
                {t`宣伝・勧誘・スパム`}
              </SelectItem>
              <SelectItem value="PRIVACY_VIOLATION">
                {t`プライバシー侵害`}
              </SelectItem>
              <SelectItem value="EXCESSIVE_GORE">
                {t`過度に暴力的・グロテスク`}
              </SelectItem>
              <SelectItem value="ILLEGAL_CONTENT">
                {t`禁止コンテンツへの誘導`}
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
          aria-label={t`詳細（任意）`}
          className="min-h-28 resize-none"
        />
        <DialogFooter className="gap-2">
          <DialogClose asChild>
            <Button variant="secondary">
              {t`キャンセル`}
            </Button>
          </DialogClose>
          {/* 理由を選ぶまでは送れない（押してからトーストで知らせるより分かりやすい） */}
          <Button onClick={onReport} disabled={loading || reason.length === 0}>
            {t({ message: `送信`, context: "Submit" })}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

const reportCommentMutation = gql`
  mutation ReportCommentDialog($input: ReportCommentInput!) {
    reportComment(input: $input)
  }
`
