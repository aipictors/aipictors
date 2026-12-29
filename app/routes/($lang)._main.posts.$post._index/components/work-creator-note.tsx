import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import { MessageSquareText, Pencil } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { parseTextWithLinks } from "~/routes/($lang)._main.posts.$post._index/components/work-article-description"

/** 作者コメントの最大文字数（API の WORK_CREATOR_NOTE_MAX_LENGTH と同じ） */
export const WORK_CREATOR_NOTE_MAX_LENGTH = 1000

/**
 * 作者コメント（キャプションとは別の制作の裏話・補足など）
 * - 書いてあるときだけ表示する（無ければほかの人には何も出さない）
 * - 作者はこの場で書く・直す・消す（空で保存すると消える）
 */
export function WorkCreatorNote(props: {
  workId: string
  note: string | null
  isOwner: boolean
}) {
  const { t } = useLingui()
  const [note, setNote] = useState(props.note ?? "")
  const [draft, setDraft] = useState(note)
  const [isEditing, setIsEditing] = useState(false)

  // 別の作品へ移ったとき（ダイアログで次の作品を開いたときなど）は入れ替える
  useEffect(() => {
    setNote(props.note ?? "")
    setIsEditing(false)
  }, [props.workId, props.note])

  const [updateNote, { loading }] = useMutation(updateWorkCreatorNoteMutation)

  const length = [...draft.trim()].length
  const isTooLong = length > WORK_CREATOR_NOTE_MAX_LENGTH

  const onSave = async () => {
    if (isTooLong) return
    try {
      const result = await updateNote({
        variables: { input: { workId: props.workId, note: draft } },
      })
      setNote(result.data?.updateWorkCreatorNote.creatorNote ?? "")
      setIsEditing(false)
      toast(t`作者コメントを保存しました`)
    } catch (error) {
      toast(
        toDisplayErrorMessage(error, t`保存できませんでした`),
      )
    }
  }

  if (isEditing) {
    return (
      <div className="space-y-2 rounded-lg border px-3 py-2.5">
        <p className="flex items-center gap-1.5 font-medium text-sm">
          <MessageSquareText className="size-4" />
          {t`作者コメント`}
        </p>
        <Textarea
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder={t`制作の裏話や補足など、キャプションとは別に書けます（空で保存すると消えます）`}
          rows={4}
        />
        <div className="flex items-center justify-between gap-2">
          <span
            className={
              isTooLong
                ? "text-destructive text-xs"
                : "text-muted-foreground text-xs"
            }
          >
            {length} / {WORK_CREATOR_NOTE_MAX_LENGTH}
          </span>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={loading}
              onClick={() => {
                setDraft(note)
                setIsEditing(false)
              }}
            >
              {t`キャンセル`}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={loading || isTooLong}
              onClick={onSave}
            >
              {t`保存`}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (note.trim() === "") {
    if (!props.isOwner) return null
    // 作者にだけ、控えめに書くボタンを出す
    return (
      <button
        type="button"
        className="flex min-h-6 items-center gap-1.5 self-start text-muted-foreground text-sm hover:text-foreground"
        onClick={() => {
          setDraft("")
          setIsEditing(true)
        }}
      >
        <MessageSquareText className="size-4" />
        {t`作者コメントを書く`}
      </button>
    )
  }

  return (
    <div className="space-y-1.5 rounded-lg border px-3 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1.5 font-medium text-muted-foreground text-sm">
          <MessageSquareText className="size-4" />
          {t`作者コメント`}
        </p>
        {props.isOwner && (
          <button
            type="button"
            className="flex min-h-6 items-center gap-1 text-muted-foreground text-xs hover:text-foreground"
            onClick={() => {
              setDraft(note)
              setIsEditing(true)
            }}
          >
            <Pencil className="size-3" />
            {t`編集`}
          </button>
        )}
      </div>
      <p className="whitespace-pre-wrap break-words text-sm leading-relaxed md:text-base">
        {parseTextWithLinks(note)}
      </p>
    </div>
  )
}

const updateWorkCreatorNoteMutation = graphql(
  `mutation UpdateWorkCreatorNote($input: UpdateWorkCreatorNoteInput!) {
    updateWorkCreatorNote(input: $input) {
      id
      creatorNote
    }
  }`,
)
