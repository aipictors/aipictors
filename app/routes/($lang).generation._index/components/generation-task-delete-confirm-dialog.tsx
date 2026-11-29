import { useLingui } from "@lingui/react/macro"
import { XIcon } from "lucide-react"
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

type Props = {
  onDelete: () => void
}

export function GenerationTaskDeleteConfirmDialog(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <div
          onClick={() => setIsOpen(true)}
          onKeyUp={(e) => {
            if (e.key === "Enter") setIsOpen(true)
          }}
        >
          <XIcon color="black" className="fill-white" />
        </div>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t`確認`}</AlertDialogTitle>
          <AlertDialogDescription>
            {t`本当に削除しますか？`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsOpen(false)}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={() => {
              props.onDelete()
              setIsOpen(false)
            }}
          >
            {t`削除`}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
