"use client"

import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import { Loader2Icon, Trash } from "lucide-react"
import { toast } from "sonner"
import { graphql } from "gql.tada"
import { useMutation } from "@apollo/client/index"

type Props = {
  postId: string
}

export function DeleteWorkConfirmDialog(props: Props) {
  const { t } = useLingui()

  const [deleteWork, { loading: isDeletingWork }] =
    useMutation(DeleteWorkMutation)

  const [isOpen, setIsOpen] = useState(false)

  const [isDeleted, setIsDeleted] = useState(false)

  const onDeleteWork = async (workId: string) => {
    await deleteWork({
      variables: {
        input: {
          workId: workId,
        },
      },
    })
    toast(t`作品を削除しました、しばらくしたらアクセスできなくなります`)
    setIsDeleted(true)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button
          className="flex items-center gap-2"
          variant="destructive"
          disabled={isDeleted || isDeletingWork}
          onClick={() => setIsOpen(true)}
        >
          {isDeletingWork ? (
            <Loader2Icon className="animate-spin" />
          ) : (
            <Trash />
          )}
          {isDeleted ? t`削除済み` : t`削除`}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t`確認`}</AlertDialogTitle>
          <AlertDialogDescription>
            {t({
              message: `本当にこの作品を削除しますか？`,
              context: "Are you sure you want to delete this post?",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsOpen(false)}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction onClick={() => onDeleteWork(props.postId)}>
            {t`削除`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

const DeleteWorkMutation = graphql(
  `mutation DeleteWork($input: DeleteWorkInput!) {
    deleteWork(input: $input) {
      id
    }
  }`,
)
