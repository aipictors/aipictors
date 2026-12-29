import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { ReportDialog } from "~/routes/($lang)._main.posts.$post._index/components/report-dialog"
import { gql, useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  DownloadIcon,
  MoreHorizontal,
  SendIcon,
  ShieldAlert,
  ShoppingBagIcon,
} from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import { useContext, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { toast } from "sonner"
import { ModerationRatingReportDialog } from "~/routes/($lang)._main.posts.$post._index/components/moderation-rating-report-dialog"
import { ModerationStyleReportDialog } from "~/routes/($lang)._main.posts.$post._index/components/moderation-style-report-dialog"
import { DeleteWorkConfirmDialog } from "~/routes/($lang)._main.posts.$post._index/components/delete-work-confirm-dialog"

/**
 * メニュー内のダイアログ（z-[90]）より下に出す。ポップオーバーの既定の z-[100] のままだと、
 * ダイアログを開いてもメニューが手前に残り、幅の狭い画面で入力欄・送信ボタンに重なって送れない
 */
export const WORK_ACTION_MENU_CONTENT_CLASS_NAME = "z-[89] w-80"

type Props = {
  onDownload: () => void
  onZipDownload: () => void
  disabledZipDownload: boolean
  isEnabledDelete: boolean
  postId: string
  targetWorkOwnerUserId: string
}

/**
 * 作品のポップオーバーメニュー
 */
export function WorkActionMenu(props: Props) {
  const [changeWorkSettingsWithAdmin, { loading: isUpdatingWork }] =
    useMutation(ChangeWorkSettingsWithAdminMutation)
  const [createMessage, { loading: isSendingMessage }] = useMutation(
    CreateModeratorMessageMutation,
  )
  const [moderatorMessage, setModeratorMessage] = useState("")
  const [isModeratorMessageOpen, setIsModeratorMessageOpen] = useState(false)

  const { t } = useLingui()

  const onHideWorkByModerator = async () => {
    try {
      await changeWorkSettingsWithAdmin({
        variables: {
          input: {
            workId: props.postId,
            accessType: "PRIVATE",
          },
        },
      })

      toast(t`作品をモデレーター権限で非公開にしました`)
    } catch (error) {
      toast(toDisplayErrorMessage(error, t`非公開化に失敗しました`))
    }
  }

  const onSendModeratorMessage = async () => {
    const trimmedMessage = moderatorMessage.trim()
    if (trimmedMessage.length < 5) {
      toast(t`通知内容を入力してください`)
      return
    }

    try {
      await createMessage({
        variables: {
          input: {
            recipientId: props.targetWorkOwnerUserId,
            text: trimmedMessage,
          },
        },
      })

      toast(t`投稿者に通知を送信しました`)
      setModeratorMessage("")
      setIsModeratorMessageOpen(false)
    } catch (error) {
      toast(toDisplayErrorMessage(error, t`通知送信に失敗しました`))
    }
  }

  const authContext = useContext(AuthContext)

  const { data: isModeratorData } = useQuery(IsModeratorQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          size={"icon"}
          variant="secondary"
          aria-label={t`その他のメニュー`}
        >
          <MoreHorizontal />
        </Button>
      </PopoverTrigger>
      <PopoverContent className={WORK_ACTION_MENU_CONTENT_CLASS_NAME}>
        <div className="grid gap-4">
          <div className="grid gap-2">
            <Button
              onClick={props.onDownload}
              className="flex items-center gap-2"
              variant="outline"
            >
              <DownloadIcon />
              {t`ダウンロード`}
            </Button>
            {!props.disabledZipDownload && (
              <Button
                onClick={props.onZipDownload}
                className="flex items-center gap-2"
                variant="outline"
              >
                <DownloadIcon />
                {t`一括ダウンロード`}
              </Button>
            )}
            <ReportDialog postId={props.postId} />
            {isModeratorData?.viewer?.isModerator && (
              <ModerationRatingReportDialog postId={props.postId} />
            )}
            {isModeratorData?.viewer?.isModerator && (
              <ModerationStyleReportDialog postId={props.postId} />
            )}
            {isModeratorData?.viewer?.isModerator && (
              <Button
                onClick={onHideWorkByModerator}
                className="flex items-center gap-2"
                variant="outline"
                disabled={isUpdatingWork}
              >
                <ShieldAlert className="size-4" />
                {t`モデレーター: 作品を非公開`}
              </Button>
            )}
            {isModeratorData?.viewer?.isModerator && (
              <Button
                onClick={() =>
                  setIsModeratorMessageOpen((previous) => !previous)
                }
                className="flex items-center gap-2"
                variant="outline"
              >
                <SendIcon className="size-4" />
                {t`モデレーター: 投稿者へ通知`}
              </Button>
            )}
            {isModeratorData?.viewer?.isModerator && isModeratorMessageOpen && (
              <div className="space-y-2 rounded-md border p-3">
                <Textarea
                  value={moderatorMessage}
                  onChange={(event) => setModeratorMessage(event.target.value)}
                  placeholder={t`作品の非公開理由や修正依頼を入力してください`}
                  className="min-h-28 resize-none"
                />
                <Button
                  onClick={onSendModeratorMessage}
                  className="w-full"
                  disabled={isSendingMessage}
                >
                  {t`通知を送信`}
                </Button>
              </div>
            )}
            {/* 自分の作品: この作品の画像・タイトル・タグを入れた状態でマーケットの出品を始める */}
            {props.isEnabledDelete && (
              <Button
                asChild
                className="flex items-center gap-2"
                variant="outline"
              >
                <Link
                  to={`/market?to=${encodeURIComponent(`/sell?fromWork=${props.postId}`)}`}
                >
                  <ShoppingBagIcon className="size-4" />
                  {t`マーケットで販売する`}
                </Link>
              </Button>
            )}
            {props.isEnabledDelete && (
              <DeleteWorkConfirmDialog postId={props.postId} />
            )}
          </div>
        </div>
      </PopoverContent>
    </Popover>
  )
}

const IsModeratorQuery = graphql(
  `query ViewerIsModerator {
    viewer {
      id
      isModerator
    }
  }`,
)

const ChangeWorkSettingsWithAdminMutation = gql`
  mutation ChangeWorkSettingsWithAdminForMenu($input: WorkSettingsWithAdminInput!) {
    changeWorkSettingsWithAdmin(input: $input)
  }
`

const CreateModeratorMessageMutation = graphql(
  `mutation CreateModeratorMessage($input: CreateMessageInput!) {
    createMessage(input: $input) {
      id
    }
  }`,
)
