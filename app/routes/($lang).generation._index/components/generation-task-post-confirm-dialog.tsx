import { useLingui } from "@lingui/react/macro"
import { FileUp } from "lucide-react"
import { useEffect, useState } from "react"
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
import { GenerationMenuButton } from "~/routes/($lang).generation._index/components/generation-menu-button"

type Props = {
  onPost: () => void
}

export function GenerationTaskPostConfirmDialog(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const cookieKey = "generation_post"

  useEffect(() => {
    const cookieExists = document.cookie
      .split("; ")
      .some((item) => item.startsWith(`${cookieKey}=`))
    if (cookieExists) {
      setIsOpen(false)
    }
  }, [])

  const handleNext = () => {
    props.onPost()
    setIsOpen(false)
  }

  return (
    <AlertDialog open={isOpen} onOpenChange={setIsOpen}>
      <AlertDialogTrigger asChild>
        <GenerationMenuButton
          title={t`投稿する`}
          onClick={() => setIsOpen(true)}
          text={t`投稿`}
          icon={FileUp}
        />
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t`投稿する`}</AlertDialogTitle>
          <AlertDialogDescription>
            {t`投稿サイトAipictorsに作品を投稿しますか？`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel onClick={() => setIsOpen(false)}>
            {t`キャンセル`}
          </AlertDialogCancel>
          <AlertDialogAction onClick={handleNext}>{t`投稿`}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
