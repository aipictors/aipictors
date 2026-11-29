import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import { CircleHelp } from "lucide-react"
import { CoinHelpContent } from "~/components/coin-help-content"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"

type Props = {
  triggerLabel?: string
}

export function CoinHelpDialog(props: Props) {
  const { t } = useLingui()

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm" className="gap-2">
          <CircleHelp className="h-4 w-4" />
          <span>{props.triggerLabel ?? t`コイン・pt・推しとは`}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t`コイン・pt・推しとは`}</DialogTitle>
          <DialogDescription>
            {t`コインの種類、pt の計算、ランキングや使い道をまとめて確認できます。`}
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto pr-1">
          <CoinHelpContent compact />
        </div>
        <div className="pt-2 text-right text-sm">
          <Link className="underline underline-offset-4" to="/help?tab=coins">
            {t`/help の詳しいガイドを見る`}
          </Link>
        </div>
      </DialogContent>
    </Dialog>
  )
}
