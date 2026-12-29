import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { Loader2Icon, StickyNoteIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import {
  useProtectedGenerationResults,
  viewerProtectedImageGenerationResultsQuery,
} from "~/routes/($lang).generation._index/hooks/use-protected-generation-results"

/** aipictors-system の IMAGE_GENERATION_RESULT_MEMO_MAX_LENGTH と同じ */
export const GENERATION_RESULT_MEMO_MAX_LENGTH = 200

type Props = {
  nanoid: string
}

/**
 * 保護した画像のメモ（保護した理由などをあとで思い出せるように。本人だけが見る）
 */
export function GenerationResultMemo(props: Props) {
  const { t } = useLingui()
  const { results } = useProtectedGenerationResults({
    fetchPolicy: "cache-first",
  })
  const savedMemo =
    results.find((result) => result.nanoid === props.nanoid)?.memo ?? ""
  const [memo, setMemo] = useState(savedMemo)
  const [updateMemo, { loading }] = useMutation(updateMemoMutation, {
    refetchQueries: [viewerProtectedImageGenerationResultsQuery],
  })

  // 別の画像に切り替えたとき・保存したメモが届いたときに入れ直す
  useEffect(() => {
    setMemo(savedMemo)
  }, [savedMemo, props.nanoid])

  const length = [...memo.trim()].length
  const isOver = length > GENERATION_RESULT_MEMO_MAX_LENGTH
  const isChanged = memo.trim() !== savedMemo

  const save = async () => {
    if (loading || isOver || !isChanged) return
    try {
      await updateMemo({
        variables: { input: { nanoid: props.nanoid, memo: memo.trim() } },
        awaitRefetchQueries: true,
      })
      toast(memo.trim() === "" ? t`メモを消しました` : t`メモを保存しました`)
    } catch (error) {
      toast(
        toDisplayErrorMessage(error, t`メモを保存できませんでした`),
      )
    }
  }

  return (
    <div className="space-y-2 pt-3">
      <label
        htmlFor={`generation-memo-${props.nanoid}`}
        className="flex items-center gap-1.5 font-medium text-sm"
      >
        <StickyNoteIcon className="size-4" />
        {t`メモ`}
        <span className="font-normal text-muted-foreground text-xs">
          {t`保護した理由など（自分だけに表示）`}
        </span>
      </label>
      <Textarea
        id={`generation-memo-${props.nanoid}`}
        value={memo}
        onChange={(event) => setMemo(event.target.value)}
        placeholder={t`例: 手の形がきれい・背景の参考にする`}
        rows={2}
        className="resize-y text-sm"
      />
      <div className="flex items-center justify-end gap-2">
        <span
          className={
            isOver
              ? "text-destructive text-xs"
              : "text-muted-foreground text-xs"
          }
        >
          {length}/{GENERATION_RESULT_MEMO_MAX_LENGTH}
        </span>
        <Button
          size="sm"
          variant="secondary"
          onClick={save}
          disabled={loading || isOver || !isChanged}
        >
          {loading && <Loader2Icon className="mr-1 size-4 animate-spin" />}
          {t`メモを保存`}
        </Button>
      </div>
    </div>
  )
}

const updateMemoMutation = graphql(
  `mutation UpdateImageGenerationResultMemo($input: UpdateImageGenerationResultMemoInput!) {
    updateImageGenerationResultMemo(input: $input) {
      id
      nanoid
    }
  }`,
)
