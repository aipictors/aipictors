import { useLingui } from "@lingui/react/macro"
import {
  CopyIcon,
  MessageSquareIcon,
  XIcon,
  HandIcon,
  Settings2Icon,
  EyeIcon,
  EyeOffIcon,
  Maximize2Icon,
  MoveIcon,
  RotateCwIcon,
  Trash2Icon,
} from "lucide-react"
import { cn } from "~/lib/utils"
import { StudioPoseIcon } from "~/routes/($lang).generation_.studio/components/studio-pose-icon"
import { StudioExpressionIcon } from "~/routes/($lang).generation_.studio/components/studio-expression-icon"
import {
  findExpressionWord,
  setExpressionWords,
  studioExpressionWords,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"

export type StudioGizmoTool = "translate" | "rotate" | "scale"

type Props = {
  /** 選んだ物の頭の上（3D の画面の左上からの px） */
  anchor: { x: number; y: number }
  /** 3D の画面の大きさ（はみ出さないように） */
  bounds: { width: number; height: number }
  tool: StudioGizmoTool | null
  onChangeTool: (tool: StudioGizmoTool) => void
  onDuplicate: () => void
  onDelete: () => void
  isVisible: boolean
  onToggleVisible: () => void
  /** 人物のとき: 吹き出し（見た目・表情の言葉） */
  bubble?: {
    prompt: string
    onChangePrompt: (prompt: string, mergeKey?: string) => void
    onOpenDetail: () => void
    onClose?: () => void
  }
  isCompact?: boolean
  isBubbleHidden?: boolean
  onToggleBubble?: () => void
  /** スマホ: 選択中の名前と、詳細・手を開くボタン */
  name?: string
  onOpenDetail?: () => void
  onOpenPose?: () => void
  onOpenHands?: () => void
  onDeselect?: () => void
  /** ペアポーズの人物のとき: 役を入れ替える */
  onSwapPair?: () => void
}

/**
 * 選んだ物の上に浮かぶツールバー（移動・回転・拡大縮小・複製・削除・表示）と、人物の吹き出し
 */
export function StudioFloatingToolbar(props: Props) {
  const { t } = useLingui()
  if (props.isCompact) return <StudioMobileSelectionBar {...props} />
  const width = props.bubble && !props.isBubbleHidden ? 200 : 252
  const left = Math.min(
    Math.max(props.anchor.x - width / 2, 8),
    props.bounds.width - width - 8,
  )
  const estimatedHeight = props.bubble && !props.isBubbleHidden ? 132 : 80
  // 上の「見た目・ポーズ・奥行き」の切り替えに重ならないように
  const top = Math.max(62, props.anchor.y - estimatedHeight - 10)
  const tools: { id: StudioGizmoTool; label: string; icon: typeof MoveIcon }[] =
    [
      { id: "translate", label: t`移動`, icon: MoveIcon },
      { id: "rotate", label: t`回転`, icon: RotateCwIcon },
      { id: "scale", label: t`拡大縮小`, icon: Maximize2Icon },
    ]
  const button =
    "flex size-8 items-center justify-center rounded-full text-white/85 hover:bg-white/15 hover:text-white"
  const expression = props.bubble
    ? findExpressionWord(props.bubble.prompt)
    : null

  return (
    <div
      className="pointer-events-none absolute z-10 flex flex-col items-center gap-1.5"
      style={{ left, top, width }}
      data-testid="studio-floating-toolbar"
    >
      <div className="pointer-events-auto flex items-center gap-0.5 rounded-full bg-neutral-900/90 p-1 shadow-lg ring-1 ring-white/10 backdrop-blur">
        {tools.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => props.onChangeTool(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-pressed={props.tool === item.id}
              className={cn(
                button,
                props.tool === item.id &&
                  "bg-fuchsia-500 text-white hover:bg-fuchsia-500",
              )}
            >
              <Icon className="size-4" />
            </button>
          )
        })}
        <span className="mx-0.5 h-5 w-px bg-white/20" />
        {props.onSwapPair && (
          <button
            type="button"
            onClick={props.onSwapPair}
            title={t`役を入れ替え`}
            aria-label={t`役を入れ替え`}
            data-testid="studio-floating-pair-swap"
            className={cn(button, "text-base text-fuchsia-300")}
          >
            ⇄
          </button>
        )}
        <button
          type="button"
          onClick={props.onDuplicate}
          title={t`複製`}
          aria-label={t`複製`}
          className={button}
        >
          <CopyIcon className="size-4" />
        </button>
        <button
          type="button"
          onClick={props.onToggleVisible}
          title={props.isVisible ? t`隠す` : t`表示する`}
          aria-label={props.isVisible ? t`隠す` : t`表示する`}
          className={button}
        >
          {props.isVisible ? (
            <EyeIcon className="size-4" />
          ) : (
            <EyeOffIcon className="size-4" />
          )}
        </button>
        <button
          type="button"
          onClick={props.onDelete}
          title={t`削除`}
          aria-label={t`削除`}
          className={cn(button, "hover:bg-red-500/80")}
        >
          <Trash2Icon className="size-4" />
        </button>
        {props.onToggleBubble && (
          <button
            type="button"
            onClick={props.onToggleBubble}
            title={props.isBubbleHidden ? t`吹き出しを表示` : t`吹き出しを隠す`}
            aria-label={
              props.isBubbleHidden ? t`吹き出しを表示` : t`吹き出しを隠す`
            }
            aria-pressed={!props.isBubbleHidden}
            className={cn(button, !props.isBubbleHidden && "text-fuchsia-300")}
          >
            <MessageSquareIcon className="size-4" />
          </button>
        )}
      </div>
      <StudioDeselectButton onClick={props.onDeselect} />
      {props.bubble && !props.isBubbleHidden && (
        <div
          className="pointer-events-auto relative w-full rounded-xl bg-white/80 p-1.5 text-neutral-900 shadow-md backdrop-blur"
          data-testid="studio-character-bubble"
        >
          <input
            value={props.bubble.prompt}
            onChange={(event) =>
              props.bubble?.onChangePrompt(event.target.value, "bubble")
            }
            placeholder={t`見た目・表情（例: 銀髪ロング、笑顔）`}
            maxLength={400}
            className="h-6 w-full rounded-md bg-neutral-100/80 px-1.5 pr-5 text-[11px] outline-none placeholder:text-neutral-400 focus:ring-2 focus:ring-fuchsia-400"
          />
          {props.bubble.onClose && (
            <button
              type="button"
              onClick={props.bubble.onClose}
              aria-label={t`吹き出しを消す`}
              title={t`吹き出しを消す`}
              className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full text-neutral-500 hover:bg-neutral-200"
            >
              <XIcon className="size-3" />
            </button>
          )}
          <div className="mt-1 flex items-center justify-between gap-0.5">
            {studioExpressionWords.slice(0, 6).map((item) => (
              <button
                key={item.id}
                type="button"
                title={t(item.label)}
                aria-label={t(item.label)}
                onClick={() =>
                  props.bubble?.onChangePrompt(
                    setExpressionWords(
                      props.bubble.prompt,
                      expression?.id === item.id ? null : item.id,
                    ),
                  )
                }
                className={cn(
                  "rounded-full p-0.5 hover:bg-fuchsia-100",
                  expression?.id === item.id && "bg-fuchsia-200",
                )}
              >
                <StudioExpressionIcon icon={item.icon} className="size-5" />
              </button>
            ))}
            <button
              type="button"
              onClick={props.bubble.onOpenDetail}
              className="rounded-full px-1.5 text-[10px] text-fuchsia-600 hover:bg-fuchsia-50"
            >
              {t`もっと`}
            </button>
          </div>
          <span className="absolute -bottom-1.5 left-1/2 size-3 -translate-x-1/2 rotate-45 bg-white" />
        </div>
      )}
    </div>
  )
}

/**
 * スマホ: 選んだ物の名前と主な操作だけの細いバー。シートは開かず、「詳細」を押したときだけ開く
 */
function StudioMobileSelectionBar(props: Props) {
  const { t } = useLingui()
  const button =
    "flex size-10 shrink-0 items-center justify-center rounded-full text-white/90 active:bg-white/20"
  return (
    <div
      className="pointer-events-none absolute top-16 right-2 left-16 z-10 flex flex-col items-center gap-1.5"
      data-testid="studio-floating-toolbar"
    >
      <div className="pointer-events-auto flex max-w-full items-center gap-0.5 rounded-full bg-neutral-900/90 py-0.5 pr-1 pl-3 shadow-lg ring-1 ring-white/10 backdrop-blur">
        <span className="max-w-[3.5rem] truncate text-white text-xs">
          {props.name}
        </span>
        {props.onOpenHands && (
          <button
            type="button"
            onClick={props.onOpenPose ?? props.onOpenDetail}
            title={t`ポーズ`}
            aria-label={t`ポーズ`}
            className={button}
          >
            <StudioPoseIcon className="size-5" />
          </button>
        )}
        {props.onOpenHands && (
          <button
            type="button"
            onClick={props.onOpenHands}
            title={t`手`}
            aria-label={t`手`}
            className={button}
          >
            <HandIcon className="size-5" />
          </button>
        )}
        <button
          type="button"
          onClick={props.onOpenDetail}
          title={t`詳細`}
          aria-label={t`詳細`}
          data-testid="studio-open-detail"
          className={button}
        >
          <Settings2Icon className="size-5" />
        </button>
        {props.onSwapPair && (
          <button
            type="button"
            onClick={props.onSwapPair}
            title={t`役を入れ替え`}
            aria-label={t`役を入れ替え`}
            data-testid="studio-floating-pair-swap"
            className={cn(button, "text-lg text-fuchsia-300")}
          >
            ⇄
          </button>
        )}
        <button
          type="button"
          onClick={props.onDuplicate}
          title={t`複製`}
          aria-label={t`複製`}
          className={button}
        >
          <CopyIcon className="size-5" />
        </button>
        <button
          type="button"
          onClick={props.onDelete}
          title={t`削除`}
          aria-label={t`削除`}
          className={cn(button, "active:bg-red-500/80")}
        >
          <Trash2Icon className="size-5" />
        </button>
      </div>
      <StudioDeselectButton onClick={props.onDeselect} />
    </div>
  )
}

/** 選択中に出す、文字付きの「選択を外す」ボタン（アイコンだけにしない） */
export function StudioDeselectButton(props: { onClick?: () => void }) {
  const { t } = useLingui()
  if (!props.onClick) return null
  return (
    <button
      type="button"
      onClick={props.onClick}
      data-testid="studio-deselect"
      className="pointer-events-auto flex h-10 items-center gap-1.5 rounded-full bg-neutral-900 px-4 font-semibold text-sm text-white shadow-lg ring-2 ring-white/70 active:bg-neutral-700"
    >
      <XIcon className="size-4" />
      {t`選択を外す`}
    </button>
  )
}
