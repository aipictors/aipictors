import { useLingui } from "@lingui/react/macro"
import { DownloadIcon, ExternalLinkIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"

export type CalendarPdf = { url: string; fileName: string }

type Props = Readonly<{ pdf: CalendarPdf; onClose(): void }>

/**
 * できた PDF を見て、保存する
 */
export function CalendarPdfDialog(props: Props) {
  const { t } = useLingui()

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) props.onClose()
      }}
    >
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>{t`PDF ができました`}</DialogTitle>
        </DialogHeader>
        {/* スマホの埋め込みは 1 ページ目しか出ない・何も出ないので、新しいタブで開いてもらう */}
        <iframe
          src={props.pdf.url}
          title={props.pdf.fileName}
          className="hidden h-[65dvh] w-full rounded-md border md:block"
        />
        <p className="text-muted-foreground text-sm md:hidden">
          {t`「PDF を表示」で中身を確かめられます。`}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <Button asChild variant="secondary">
            <a href={props.pdf.url} target="_blank" rel="noopener">
              <ExternalLinkIcon className="mr-1 size-4" />
              {t`PDF を表示`}
            </a>
          </Button>
          <Button asChild>
            <a href={props.pdf.url} download={props.pdf.fileName}>
              <DownloadIcon className="mr-1 size-4" />
              {t`PDF を保存`}
            </a>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
