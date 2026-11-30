import { useLingui } from "@lingui/react/macro"
import { RotateCcw } from "lucide-react"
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

type Props = {
  onReset: () => void
}

export function GenerationConfigResetConfirmDialog(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)

  const handleNext = () => {
    props.onReset()
    setIsOpen(false)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <div
          role="button"
          tabIndex={0}
          className="flex w-full flex-col gap-y-2"
          onClick={() => setIsOpen(true)}
          onKeyUp={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              setIsOpen(true)
            }
          }}
        >
          <Button variant="secondary">
            <RotateCcw className="w-4" />
            {t`リセット`}
          </Button>
        </div>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t`確認`}</AlertDialogTitle>
          <AlertDialogDescription>
            {t`本当にリセットしますか？`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsOpen(false)}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction
            onClick={handleNext}
          >{t`リセット`}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
