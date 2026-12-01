import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  CoinsIcon,
  HistoryIcon,
  Redo2Icon,
  Undo2Icon,
} from "lucide-react"
import { useContext, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { useStudioCoinBalance } from "~/routes/($lang).generation_.studio/components/studio-bottom-bar"
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { GenerationModeSwitch } from "~/routes/($lang).generation._index/components/generation-mode-switch"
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
 * 「テキストから生成 ／ 構図から生成」の切り替え（生成画面と共通）
 */
export function StudioModeSwitch(props: { isCompact?: boolean }) {
  return <GenerationModeSwitch current="studio" isCompact={props.isCompact} />
}

/**
 * 残りのコイン（ログインしていなければ「ログイン」。押すとログインのダイアログ）
 */
export function StudioCoinChip(props: { isCompact?: boolean }) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const balance = useStudioCoinBalance()
  if (authContext.isNotLoggedIn) {
    return (
      <LoginDialogButton
        label={t`ログイン`}
        variant="outline"
        className={props.isCompact ? "h-9 px-3 text-xs" : "h-10 px-3 text-sm"}
      />
    )
  }
  return (
    <span
      className={cn(
        "flex shrink-0 items-center gap-1 rounded-full border bg-background px-2.5 font-semibold tabular-nums",
        props.isCompact ? "h-9 text-xs" : "h-10 text-sm",
      )}
      title={t`残りのコイン`}
      data-testid="studio-coin-balance"
    >
      <CoinsIcon className="size-4 text-amber-500" />
      {balance === null ? "…" : balance.toLocaleString()}
    </span>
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
        <StudioCoinChip isCompact />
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
          className="flex h-9 items-center gap-1 rounded-md px-1.5 text-xs"
          data-testid="studio-history-button"
        >
          <HistoryIcon className="size-5" />
          {t`履歴`}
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
        <StudioCoinChip />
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
