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
import { XIcon } from "lucide-react"

type Props = {
  onDelete: () => void
}

export function DeleteStickerConfirmDialog(props: Props) {
  const { t } = useLingui()

  const [isOpen, setIsOpen] = useState(false)

  const onDelete = () => {
    props.onDelete()
    setIsOpen(false)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="secondary"
          size="icon"
          className="absolute top-1 right-1 rounded-full"
          onClick={() => setIsOpen(true)}
        >
          <XIcon className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t({ message: `確認`, context: "Confirmation" })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t({
              message: `スタンプを削除しますか？`,
              context: "Do you want to delete this stamp?",
            })}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsOpen(false)}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction onClick={onDelete}>{t`削除`}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
