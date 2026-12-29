import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { FolderIcon, Loader2Icon } from "lucide-react"
import { useMutation } from "@apollo/client/index"
import { toast } from "sonner"
import { useContext, useEffect, useState } from "react"
import { graphql } from "gql.tada"
import { AuthContext } from "~/contexts/auth-context"
import { LoginDialogButton } from "~/components/login-dialog-button"

type Props = {
  targetWorkId: string
  bookmarkFolderId: string | null
  defaultBookmarked: boolean
}

/**
 * 作品をブックマーク（ブックマークのコレクション）に追加・削除するボタン
 * 以前は未ログインだと押しても何も起きず、失敗しても印だけ切り替わったままになっていた
 */
export function WorkActionBookmark(props: Props) {
  const [isBookmarked, setIsBookmarked] = useState(props.defaultBookmarked)
  const { t } = useLingui()
  const authContext = useContext(AuthContext)

  const [createFolderWork, { loading: isCreatingFolderWork }] = useMutation(
    createFolderWorkMutation,
  )

  const [deleteFolderWork, { loading: isDeletingFolderWork }] = useMutation(
    deleteFolderWorkMutation,
  )

  const isLoading = isCreatingFolderWork || isDeletingFolderWork

  const onToggleBookmark = async () => {
    if (!props.bookmarkFolderId || isLoading) {
      return
    }
    const next = !isBookmarked
    setIsBookmarked(next)
    const input = {
      folderId: props.bookmarkFolderId,
      workId: props.targetWorkId,
    }
    try {
      if (next) {
        await createFolderWork({ variables: { input } })
        toast(t`ブックマークに追加しました。`)
      } else {
        await deleteFolderWork({ variables: { input } })
        toast(t`ブックマークから削除しました。`)
      }
    } catch (error) {
      setIsBookmarked(!next)
      toast(
        toDisplayErrorMessage(error, t`ブックマークを変更できませんでした`),
      )
    }
  }

  useEffect(() => {
    setIsBookmarked(props.defaultBookmarked)
  }, [props.defaultBookmarked])

  const label = isBookmarked ? t`ブックマークから削除` : t`ブックマークに追加`

  if (authContext.isLoading || authContext.isNotLoggedIn) {
    return (
      <LoginDialogButton
        label={t({ message: `ブックマーク`, context: "Bookmark" })}
        isLoading={authContext.isLoading}
        description={t`ログインして、好きな作品をブックマークしましょう！`}
        triggerChildren={
          <div
            role="button"
            aria-label={label}
            title={label}
            className="inline-flex size-10 cursor-pointer items-center justify-center rounded-md bg-secondary text-secondary-foreground hover:bg-secondary/80"
          >
            <FolderIcon className="size-4" />
          </div>
        }
      />
    )
  }

  return (
    <Button
      aria-label={label}
      aria-pressed={isBookmarked}
      title={label}
      size={"icon"}
      variant="secondary"
      disabled={isLoading || !props.bookmarkFolderId}
      onClick={onToggleBookmark}
    >
      {isLoading ? (
        <Loader2Icon className="size-4 animate-spin" />
      ) : (
        <FolderIcon
          className={
            isBookmarked
              ? "fill-black dark:fill-white"
              : "fill-white dark:fill-black"
          }
        />
      )}
    </Button>
  )
}

const createFolderWorkMutation = graphql(
  `mutation CreateFolderWork($input: CreateFolderWorkInput!) {
    createFolderWork(input: $input) {
      id
    }
  }`,
)

const deleteFolderWorkMutation = graphql(
  `mutation DeleteFolderWork($input: DeleteFolderWorkInput!) {
    deleteFolderWork(input: $input) {
      id
    }
  }`,
)
