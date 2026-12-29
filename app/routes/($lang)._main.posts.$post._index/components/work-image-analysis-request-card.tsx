import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { AlertCircle, RefreshCw } from "lucide-react"
import { graphql } from "gql.tada"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { toDateTimeText } from "~/utils/to-date-time-text"

type Props = {
  workId: string
  isOwner: boolean
  canRequestImageAnalysis: boolean
  imageAnalysisRequestReason: string | null
  imageAnalysisRequestAvailableAt: number | null
  imageAnalysisRemainingRequestsToday: number
}

export function WorkImageAnalysisRequestCard(props: Props) {
  const { t } = useLingui()
  const [requestWorkImageAnalysis, { loading }] = useMutation(
    requestWorkImageAnalysisMutation,
  )

  if (!props.isOwner) {
    return null
  }

  const getReasonText = () => {
    if (props.imageAnalysisRequestReason === "ALREADY_ANALYZED") {
      return t`この作品はすでにAI判定済みです。`
    }

    if (props.imageAnalysisRequestReason === "COOLDOWN") {
      if (props.imageAnalysisRequestAvailableAt === null) {
        return t`AI判定の再依頼は前回依頼から24時間後に可能です。`
      }

      return t`AI判定の再依頼は ${toDateTimeText(props.imageAnalysisRequestAvailableAt)} 以降に可能です。`
    }

    if (props.imageAnalysisRequestReason === "DAILY_LIMIT") {
      return t`本日の再依頼回数の上限に達しています。`
    }

    if (props.imageAnalysisRequestReason === "NO_IMAGE") {
      return t`AI判定対象の画像が見つかりません。`
    }

    return t`現在はAI判定を再依頼できません。`
  }

  const onRequest = async () => {
    try {
      await requestWorkImageAnalysis({
        variables: {
          input: {
            workId: props.workId,
          },
        },
      })

      toast.success(t`AI判定の再依頼を送信しました。`)
    } catch (error) {
      if (error instanceof Error) {
        toast.error(toDisplayErrorMessage(error))
        return
      }

      toast.error(t`AI判定の再依頼に失敗しました。`)
    }
  }

  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="mt-0.5 h-5 w-5 text-muted-foreground" />
          <div className="space-y-1">
            <div className="font-medium text-sm">{t`AI判定を再依頼`}</div>
            <p className="text-muted-foreground text-xs leading-5">
              {props.canRequestImageAnalysis
                ? t`本日の残り回数: ${props.imageAnalysisRemainingRequestsToday}`
                : getReasonText()}
            </p>
          </div>
        </div>
        <div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRequest}
            disabled={!props.canRequestImageAnalysis || loading}
            className="gap-2"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            {t`AI判定を再依頼`}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

const requestWorkImageAnalysisMutation =
  graphql(`mutation RequestWorkImageAnalysis($input: RequestWorkImageAnalysisInput!) {
  requestWorkImageAnalysis(input: $input) {
    id
  }
}`)
