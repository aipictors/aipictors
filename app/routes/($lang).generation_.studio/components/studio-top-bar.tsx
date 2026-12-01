import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  ChevronDownIcon,
  HistoryIcon,
  Redo2Icon,
  TypeIcon,
  Undo2Icon,
} from "lucide-react"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "~/components/ui/dialog"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { GenerationConfigView } from "~/routes/($lang).generation._index/components/config-view/generation-config-view"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = {
  canUndo: boolean
  canRedo: boolean
  onUndo: () => void
  onRedo: () => void
  onOpenHistory: () => void
  /** シーンの保存・読み込み・公開のメニュー */
  sceneMenu: React.ReactNode
  isCompact?: boolean
}

/**
 * 「テキストから生成 ／ 構図から生成」の切り替え（テキストは今の生成画面に戻る）
 */
export function StudioModeSwitch(props: { isCompact?: boolean }) {
  const { t } = useLingui()
  const itemClass =
    "flex h-full min-w-0 items-center justify-center gap-1.5 rounded-full px-3 font-semibold transition-colors"
  return (
    <nav
      aria-label={t`生成のしかた`}
      className={cn(
        "flex shrink-0 items-center rounded-full border bg-muted/60 p-1",
        props.isCompact ? "h-9 text-xs" : "h-11 text-sm",
      )}
    >
      <Link
        to="/generation"
        className={cn(
          itemClass,
          "text-muted-foreground hover:bg-background hover:text-foreground",
        )}
        data-testid="studio-to-text"
      >
        <TypeIcon className="size-4 shrink-0" />
        <span className="truncate">
          {props.isCompact ? t`テキスト` : t`テキストから生成`}
        </span>
      </Link>
      <span
        aria-current="page"
        className={cn(
          itemClass,
          "bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow",
        )}
      >
        <BoxIcon className="size-4 shrink-0" />
        <span className="truncate">
          {props.isCompact ? t`構図` : t`構図から生成（3Dスタジオ）`}
        </span>
      </span>
    </nav>
  )
}

/**
 * 生成モデルのボタン（今のモデル名とサムネ。押すと生成画面と同じモデル選択）
 */
export function StudioModelButton(props: { className?: string }) {
  const { t } = useLingui()
  const context = useGenerationContext()
  const userModelSelection = useUserModelSelection()
  const [isOpen, setIsOpen] = useState(false)
  const model = context.imageModels.find(
    (item) => item.id === context.config.modelId,
  )
  const name =
    userModelSelection.checkpoint?.name ?? model?.displayName ?? t`モデル`
  const thumbnail = model?.thumbnailImageURL ?? null

  return (
    <>
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className={cn(
          "flex h-10 max-w-52 items-center gap-2 rounded-lg border bg-background py-1 pr-2 pl-1 text-left hover:bg-muted",
          props.className,
        )}
        title={t`生成モデルを変える`}
        data-testid="studio-model-button"
      >
        {thumbnail && userModelSelection.checkpoint === null ? (
          <img
            src={toResizedImageUrl(thumbnail, 96)}
            alt=""
            className="size-8 shrink-0 rounded-md object-cover"
          />
        ) : (
          <span className="size-8 shrink-0 rounded-md bg-muted" />
        )}
        <span className="min-w-0">
          <span className="block text-[10px] text-muted-foreground leading-tight">
            {t`生成モデル`}
          </span>
          <span className="block truncate font-medium text-xs leading-tight">
            {name}
          </span>
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-muted-foreground" />
      </button>
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        <DialogContent className="max-h-[90dvh] max-w-2xl overflow-y-auto">
          <DialogTitle>{t`生成モデル・LoRA`}</DialogTitle>
          <GenerationConfigView part="model" />
        </DialogContent>
      </Dialog>
    </>
  )
}

/**
 * 3Dスタジオの上のバー（左にロゴ、中央に切り替え、右に元に戻す・モデル・履歴・メニュー）
 */
export function StudioTopBar(props: Props) {
  const { t } = useLingui()

  if (props.isCompact) {
    return (
      <header className="flex h-12 shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top)]">
        <StudioModeSwitch isCompact />
        <div className="flex-1" />
        <button
          type="button"
          onClick={props.onUndo}
          disabled={!props.canUndo}
          aria-label={t`元に戻す`}
          className="flex size-9 items-center justify-center rounded-md disabled:opacity-30"
        >
          <Undo2Icon className="size-5" />
        </button>
        <button
          type="button"
          onClick={props.onOpenHistory}
          aria-label={t`生成履歴`}
          className="flex size-9 items-center justify-center rounded-md"
        >
          <HistoryIcon className="size-5" />
        </button>
        {props.sceneMenu}
      </header>
    )
  }

  const iconButton =
    "flex size-9 items-center justify-center rounded-md hover:bg-muted disabled:opacity-30 disabled:hover:bg-transparent"

  return (
    <header className="grid h-16 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-3 border-b px-3">
      <Link to="/generation" className="flex items-center gap-2">
        <img src="/icon.svg" alt="" className="size-7" />
        <span className="font-bold text-lg">Aipictors</span>
        <span className="rounded-md border border-fuchsia-400/60 bg-fuchsia-500/10 px-2 py-0.5 font-semibold text-fuchsia-600 text-xs dark:text-fuchsia-300">
          {t`3Dスタジオ`}
        </span>
      </Link>
      <StudioModeSwitch />
      <div className="flex items-center justify-end gap-1">
        <button
          type="button"
          onClick={props.onUndo}
          disabled={!props.canUndo}
          aria-label={t`元に戻す`}
          title={t`元に戻す（Ctrl+Z）`}
          className={iconButton}
        >
          <Undo2Icon className="size-5" />
        </button>
        <button
          type="button"
          onClick={props.onRedo}
          disabled={!props.canRedo}
          aria-label={t`やり直す`}
          title={t`やり直す（Ctrl+Shift+Z）`}
          className={iconButton}
        >
          <Redo2Icon className="size-5" />
        </button>
        <span className="mx-1 h-6 w-px bg-border" />
        <StudioModelButton />
        <button
          type="button"
          onClick={props.onOpenHistory}
          className="flex h-10 items-center gap-1.5 rounded-lg border px-3 text-sm hover:bg-muted"
          data-testid="studio-history-button"
        >
          <HistoryIcon className="size-4" />
          {t`生成履歴`}
        </button>
        {props.sceneMenu}
      </div>
    </header>
  )
}
