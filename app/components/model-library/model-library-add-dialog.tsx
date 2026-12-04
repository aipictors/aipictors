import { useLingui } from "@lingui/react/macro"
import { LinkIcon, PlusIcon, SparklesIcon, UploadCloudIcon } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { ModelLibraryUsageMeter } from "~/components/model-library/model-library-usage-meter"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import {
  extractDroppedUrl,
  isImportableModelUrl,
} from "~/lib/user-models/import-utils"
import { cn } from "~/lib/utils"

type Usage = {
  used: number
  limit: number
  resetsAt?: number
  planType: string | null
}

type Props = {
  isOpen: boolean
  onOpenChange(isOpen: boolean): void
  isLoggedIn: boolean
  /** 今月の登録容量（読み込み前は null） */
  usage: Usage | null
  /** 今月の登録容量を使い切っている */
  isLimitFull: boolean
  /** ファイルを選んだ・ドロップした（.safetensors 以外の扱いは呼び出し側） */
  onFiles(files: File[]): void
  /** URL を入れた（確認と取り込みは URL のダイアログで続ける） */
  onUrl(url: string): void
  /** プランの案内を開く */
  onShowUpgrade(): void
  linkTarget?: string
}

/**
 * モデルライブラリの「＋」で開く、その場でモデルを追加するダイアログ。
 * ファイルはラベルで包んだ input を直接タップして選ぶ（メニューから隠れた input を click() すると、
 * ダイアログの中や iPhone ではファイル選択が開かないことがあったため）。ドロップと URL の貼り付けもここでできる
 */
export function ModelLibraryAddDialog(props: Props) {
  const { t } = useLingui()

  const [url, setUrl] = useState("")
  const [isDragging, setIsDragging] = useState(false)
  const dragDepthRef = useRef(0)

  useEffect(() => {
    if (!props.isOpen) {
      setUrl("")
      setIsDragging(false)
      dragDepthRef.current = 0
    }
  }, [props.isOpen])

  const trimmedUrl = url.trim()
  const isUrlValid = isImportableModelUrl(trimmedUrl)

  const submitUrl = () => {
    if (!isUrlValid) return
    props.onUrl(trimmedUrl)
  }

  const onDrop = (event: React.DragEvent) => {
    event.preventDefault()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (event.dataTransfer.files.length > 0) {
      props.onFiles([...event.dataTransfer.files])
      return
    }
    const dropped = extractDroppedUrl(event.dataTransfer)
    if (dropped) props.onUrl(dropped)
  }

  const renderBody = () => {
    if (!props.isLoggedIn) {
      return (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed p-6 text-center">
          <p className="text-muted-foreground text-sm">
            {t`モデルを追加するにはログインしてください`}
          </p>
          <LoginDialogButton label={t`ログイン`} />
        </div>
      )
    }

    if (props.isLimitFull) {
      return (
        <div
          className="space-y-3 rounded-2xl border border-fuchsia-500/30 bg-gradient-to-br from-fuchsia-500/10 to-violet-500/10 p-4"
          data-testid="model-add-limit"
        >
          <p className="font-semibold text-sm">
            {t`今月の登録容量を使い切りました`}
          </p>
          <p className="text-muted-foreground text-xs">
            {t`プランに入ると、毎月もっと多くのモデルを登録できます。容量は毎月 1 日に戻ります。`}
          </p>
          <Button
            type="button"
            className="w-full rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white hover:opacity-90"
            onClick={props.onShowUpgrade}
          >
            <SparklesIcon className="mr-1.5 size-4" />
            {t`プランを見る`}
          </Button>
        </div>
      )
    }

    return (
      <div className="space-y-4">
        {/* ファイル: ラベル全体が押せる（input は見えないが display:none にはしない） */}
        <label
          className={cn(
            "group relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed px-4 py-7 text-center transition-colors",
            isDragging
              ? "border-fuchsia-500 bg-fuchsia-500/10"
              : "border-border hover:border-fuchsia-400 hover:bg-fuchsia-500/5",
          )}
          data-testid="model-add-dropzone"
          onDragEnter={(event) => {
            event.preventDefault()
            dragDepthRef.current += 1
            setIsDragging(true)
          }}
          onDragLeave={() => {
            dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
            if (dragDepthRef.current === 0) setIsDragging(false)
          }}
          onDragOver={(event) => {
            event.preventDefault()
            event.dataTransfer.dropEffect = "copy"
          }}
          onDrop={onDrop}
        >
          <input
            type="file"
            accept=".safetensors"
            multiple
            className="sr-only"
            data-testid="model-add-file-input"
            onChange={(event) => {
              const files = [...(event.target.files ?? [])]
              event.target.value = ""
              if (files.length > 0) props.onFiles(files)
            }}
          />
          <span className="flex size-12 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white shadow-md transition-transform group-hover:scale-105">
            <UploadCloudIcon className="size-6" />
          </span>
          <span className="font-semibold text-sm">
            {isDragging ? t`ここにドロップ` : t`ファイルを選ぶ`}
          </span>
          <span className="text-muted-foreground text-xs">
            {t`.safetensors（LoRA・チェックポイント）。ドラッグ＆ドロップもできます`}
          </span>
        </label>

        <div className="flex items-center gap-3 text-muted-foreground text-xs">
          <span className="h-px flex-1 bg-border" />
          {t`または URL から`}
          <span className="h-px flex-1 bg-border" />
        </div>

        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            submitUrl()
          }}
        >
          <div className="relative min-w-0 flex-1">
            <LinkIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3 size-4 text-muted-foreground" />
            <Input
              type="url"
              inputMode="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder={t`Civitai のモデルの URL`}
              className="h-10 rounded-full pl-9 text-base sm:text-sm"
              aria-label={t`URL から追加`}
              data-testid="model-add-url"
            />
          </div>
          <Button
            type="submit"
            className="h-10 shrink-0 rounded-full px-4"
            disabled={!isUrlValid}
          >
            {t`追加`}
          </Button>
        </form>
        {trimmedUrl !== "" && !isUrlValid && (
          <p className="text-destructive text-xs">
            {t`Civitai のモデルページの URL を貼ってください`}
          </p>
        )}

        {props.usage && (
          <div className="rounded-xl bg-muted/50 px-3 py-2.5">
            <p className="mb-1.5 font-medium text-xs">{t`今月の登録容量`}</p>
            <ModelLibraryUsageMeter
              compact
              used={props.usage.used}
              limit={props.usage.limit}
              resetsAt={props.usage.resetsAt}
              planType={props.usage.planType}
              linkTarget={props.linkTarget}
            />
          </div>
        )}
      </div>
    )
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-md rounded-2xl">
        <DialogHeader className="pr-10 text-left">
          <DialogTitle className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-full bg-gradient-to-br from-fuchsia-500 to-violet-500 text-white">
              <PlusIcon className="size-4" />
            </span>
            {t`モデルを追加`}
          </DialogTitle>
          <DialogDescription className="text-xs sm:text-sm">
            {t`LoRA やチェックポイントを登録すると、Aipictors の生成ですぐ使えます。`}
          </DialogDescription>
        </DialogHeader>
        {renderBody()}
      </DialogContent>
    </Dialog>
  )
}
