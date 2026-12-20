import { useLingui } from "@lingui/react/macro"
import {
  ArrowLeftIcon,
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
  /** 「AIで構図」のボタン（上のバーのすぐ下。スマホは左の縦のバーと重ならないよう右、PC は左） */
  aiCompose?: React.ReactNode
  isCompact?: boolean
}

/**
 * 「テキストから生成 ／ 構図から生成」の切り替え（生成画面と共通）
 */
export function StudioModeSwitch(props: { isCompact?: boolean }) {
  return (
    <GenerationModeSwitch
      current="studio"
      layout="dropdown"
      className="h-9 gap-2 px-3 text-sm"
    />
  )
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
        className="h-10 max-[400px]:h-9 rounded-full border-white/10 bg-neutral-900/70 px-4 max-[400px]:px-2.5 text-white text-xs backdrop-blur hover:bg-neutral-800/80 hover:text-white"
      />
    )
  }
  return (
    <span
      className={cn(
        "flex h-10 max-[400px]:h-9 shrink-0 items-center gap-1 rounded-full bg-neutral-900/70 px-3 max-[400px]:px-2 font-semibold text-white text-xs tabular-nums ring-1 ring-white/10 backdrop-blur",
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
 * 3Dスタジオの上の最小の 1 行（戻る・テキスト⇄構図の切り替え・コイン・履歴・メニュー）。3D の画面の上に重ねる
 */
export function StudioTopBar(props: Props) {
  const { t } = useLingui()
  const round =
    "flex size-10 max-[400px]:size-9 shrink-0 items-center justify-center rounded-full bg-neutral-900/70 text-white ring-1 ring-white/10 backdrop-blur hover:bg-neutral-800/80"
  return (
    <header
      className="pointer-events-none absolute inset-x-0 top-0 z-20 flex items-center gap-1 p-2 pt-[max(0.5rem,env(safe-area-inset-top))]"
      data-testid="studio-top-bar"
    >
      <Link
        to="/generation"
        aria-label={t`生成画面に戻る`}
        className={cn(round, "pointer-events-auto")}
      >
        <ArrowLeftIcon className="size-5" />
      </Link>
      <div className="pointer-events-auto">
        <StudioModeSwitch isCompact />
      </div>
      <div className="flex-1" />
      <div className="pointer-events-auto">
        <StudioCoinChip isCompact />
      </div>
      <button
        type="button"
        onClick={props.onOpenHistory}
        aria-label={t`生成履歴`}
        title={t`生成履歴`}
        className={cn(round, "pointer-events-auto")}
        data-testid="studio-history-button"
      >
        <HistoryIcon className="size-5" />
      </button>
      <div className="pointer-events-auto">{props.sceneMenu}</div>
      {props.aiCompose ? (
        <div className="-mt-0.5 pointer-events-auto absolute top-full right-2 md:right-auto md:left-2">
          {props.aiCompose}
        </div>
      ) : null}
    </header>
  )
}
