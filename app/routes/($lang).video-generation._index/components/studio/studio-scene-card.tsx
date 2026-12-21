import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  FolderOpenIcon,
  ImageIcon,
  Loader2Icon,
  PlusIcon,
  RefreshCwIcon,
  SparklesIcon,
  Trash2Icon,
  VideoIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { StudioImagePickerDialog } from "~/routes/($lang).video-generation._index/components/studio/studio-image-picker-dialog"
import type { KeyframeError } from "~/routes/($lang).video-generation._index/hooks/use-studio-keyframes"
import {
  STUDIO_MAX_MIDS,
  type StudioCharacter,
  type StudioFrameKind,
  type StudioMotionMode,
  type StudioScene,
  type StudioWorldEntry,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

export type StudioScenePatch = Partial<
  Pick<
    StudioScene,
    | "summary"
    | "motion"
    | "line"
    | "imageTags"
    | "endImageTags"
    | "cast"
    | "motionMode"
    | "midFrames"
    | "location"
    | "items"
  >
>

type Props = {
  index: number
  scene: StudioScene
  characters: StudioCharacter[]
  /** 作品の場所・持ち物（シーンで選ぶ） */
  locations: StudioWorldEntry[]
  items: StudioWorldEntry[]
  aspectRatio: string
  isDrawing: boolean
  /** 最後の絵を作っている */
  isDrawingEnd: boolean
  /** そのコマを作っている（順番待ち・生成中） */
  isFrameBusy: (kind: StudioFrameKind) => boolean
  /** 高品質（最初と最後の絵を使う） */
  usesEndFrame: boolean
  /** 動きのモード・中割りを使える（Studio（H3）で最後の絵を使うとき） */
  usesModes: boolean
  drawError: KeyframeError | null
  /** 作品全体が動画を作っている・結合している（直せるが、絵や動画は頼めない） */
  isLocked: boolean
  isBusy: boolean
  canRemove: boolean
  imageCoins: number | null
  videoCoins: number
  /** このシーンの動画を作り直すと作り直しになるシーンの数（シーンをつなげる作品では、このシーン以降の全部。普通は 1） */
  redoCount?: number
  onSave: (patch: StudioScenePatch) => Promise<void>
  onDraw: (redraw: boolean) => void
  onDrawEnd: (redraw: boolean) => void
  onDrawFrame: (kind: StudioFrameKind, redraw: boolean) => void
  onPickFrame: (
    kind: StudioFrameKind,
    image: { url: string; nanoid: string | null },
  ) => void
  onAddMid: () => void
  onRewrite: (instruction: string) => Promise<void>
  onRerender: () => void
  onRemove: () => void
}

const isVideoRunning = (status: string | undefined) =>
  status === "wait" || status === "generating"

/**
 * 長い動画の 1 シーン（絵・動画・内容の編集・AI で書き直し・描き直し）
 */
export function StudioSceneCard(props: Props) {
  const { t } = useLingui()
  const { scene } = props
  const [summary, setSummary] = useState(scene.summary)
  const [motion, setMotion] = useState(scene.motion)
  const [line, setLine] = useState(scene.line)
  const [imageTags, setImageTags] = useState(scene.imageTags)
  const [endImageTags, setEndImageTags] = useState(scene.endImageTags)
  const [isDetailOpen, setIsDetailOpen] = useState(false)
  const [instruction, setInstruction] = useState("")
  const [isRewriteOpen, setIsRewriteOpen] = useState(false)
  const [isRewriting, setIsRewriting] = useState(false)
  /** 生成履歴から選ぶコマ（開いていなければ null） */
  const [pickKind, setPickKind] = useState<StudioFrameKind | null>(null)

  // AI の書き直しなどでサーバーの内容が変わったら入れ直す
  useEffect(() => {
    setSummary(scene.summary)
    setMotion(scene.motion)
    setLine(scene.line)
    setImageTags(scene.imageTags)
    setEndImageTags(scene.endImageTags)
  }, [
    scene.summary,
    scene.motion,
    scene.line,
    scene.imageTags,
    scene.endImageTags,
  ])

  const save = (patch: StudioScenePatch) => {
    const changed = Object.entries(patch).some(
      ([key, value]) => scene[key as keyof StudioScene] !== value,
    )
    if (changed) void props.onSave(patch)
  }

  const videoRunning = isVideoRunning(scene.video?.status)
  const videoDone = scene.video?.status === "done" && !scene.video.stale
  const videoFailed =
    scene.video?.status === "error" || scene.video?.status === "canceled"

  const rewrite = async () => {
    setIsRewriting(true)
    try {
      await props.onRewrite(instruction.trim())
      setInstruction("")
      setIsRewriteOpen(false)
    } finally {
      setIsRewriting(false)
    }
  }

  const drawErrorText =
    props.drawError === "coins"
      ? t`コインが足りません`
      : props.drawError === "model"
        ? t`この画風のモデルが見つかりません`
        : props.drawError === "timeout"
          ? t`時間がかかっています。もう一度お試しください`
          : props.drawError
            ? t`絵を作れませんでした`
            : null

  const modes: { value: StudioMotionMode; label: string; hint: string }[] = [
    {
      value: "steady",
      label: t`堅実`,
      hint: t`最初と最後だけ固定。崩れにくい`,
    },
    {
      value: "smooth",
      label: t`ぬるぬる`,
      hint: t`中割りも固定してなめらかに（ダンス向け）`,
    },
    {
      value: "anime",
      label: t`作画風`,
      hint: t`原画で止めて間は2コマ打ち（手描き風）`,
    },
  ]
  // 堅実では中割りを使わない（薄く表示）
  const midsUnused = !props.usesModes || scene.motionMode === "steady"
  const frames: {
    kind: StudioFrameKind
    label: string
    imageUrl: string | null
    midId?: string
    isUnused?: boolean
  }[] = [
    { kind: "start", label: t`最初`, imageUrl: scene.image?.url ?? null },
    ...scene.midFrames.map((mid, i) => ({
      kind: `mid:${mid.id}` as StudioFrameKind,
      label: t`中割り${i + 1}`,
      imageUrl: mid.image?.url ?? null,
      midId: mid.id,
      isUnused: midsUnused,
    })),
    { kind: "end", label: t`最後`, imageUrl: scene.endImage?.url ?? null },
  ]

  return (
    <div
      className="flex flex-col overflow-hidden rounded-2xl border bg-card"
      data-testid="studio-scene"
    >
      <div
        className="relative w-full bg-muted"
        style={{ aspectRatio: props.aspectRatio }}
      >
        {videoDone && scene.video?.resultUrl ? (
          <video
            src={scene.video.resultUrl}
            poster={scene.image?.url}
            className="size-full object-contain"
            controls
            playsInline
            preload="metadata"
          >
            <track kind="captions" />
          </video>
        ) : scene.image ? (
          <img
            src={scene.image.url}
            alt=""
            className="size-full object-contain"
            loading="lazy"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-8 opacity-40" />
          </div>
        )}
        <span className="absolute top-2 left-2 rounded-full bg-black/60 px-2 py-0.5 font-bold text-white text-xs">
          {props.index + 1}
        </span>
        {(props.isDrawing || videoRunning) && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/45 text-sm text-white">
            <Loader2Icon className="size-6 animate-spin" />
            {props.isDrawing ? t`絵を作っています` : t`動画を作っています`}
          </div>
        )}
        {scene.cascade && (
          <span
            className="absolute right-2 bottom-2 rounded-full bg-amber-500/90 px-2 py-0.5 text-white text-xs"
            data-testid="studio-scene-cascade"
          >
            {t`前のシーンから作り直し`}
          </span>
        )}
        {videoDone && (
          <span className="absolute top-2 right-2 rounded-full bg-emerald-500/90 px-2 py-0.5 text-white text-xs">
            {t`動画OK`}
          </span>
        )}
      </div>

      {props.usesEndFrame && (
        <div className="flex flex-col gap-2 border-b bg-muted/40 px-3 py-2 text-xs">
          {props.usesModes && (
            <div
              className="flex flex-wrap items-center gap-1"
              data-testid="studio-motion-mode"
            >
              {modes.map((mode) => (
                <button
                  key={mode.value}
                  type="button"
                  title={mode.hint}
                  aria-pressed={scene.motionMode === mode.value}
                  disabled={props.isLocked || props.isBusy}
                  onClick={() => save({ motionMode: mode.value })}
                  className={cn(
                    "rounded-full border px-2.5 py-0.5",
                    scene.motionMode === mode.value
                      ? "border-transparent bg-violet-600 font-semibold text-white"
                      : "bg-background text-muted-foreground",
                  )}
                >
                  {mode.label}
                </button>
              ))}
              <span className="ml-1 text-[11px] text-muted-foreground">
                {modes.find((mode) => mode.value === scene.motionMode)?.hint}
              </span>
            </div>
          )}
          {/* コマ: 最初・中割り（時刻の順）・最後。それぞれ描くか生成履歴から選ぶ */}
          <div
            className="flex items-stretch gap-1.5 overflow-x-auto pb-1"
            data-testid="studio-frames"
          >
            {frames.map((frame) => (
              <FrameTile
                key={frame.kind}
                label={frame.label}
                imageUrl={frame.imageUrl}
                aspectRatio={props.aspectRatio}
                isBusy={props.isFrameBusy(frame.kind)}
                isDimmed={frame.isUnused}
                canDraw={
                  frame.kind === "start" ||
                  (scene.image !== null && !props.isFrameBusy("start"))
                }
                isDisabled={props.isLocked || props.isBusy}
                onDraw={() =>
                  props.onDrawFrame(frame.kind, frame.imageUrl !== null)
                }
                onPick={() => setPickKind(frame.kind)}
                onRemove={
                  frame.midId
                    ? () =>
                        save({
                          midFrames: scene.midFrames.filter(
                            (m) => m.id !== frame.midId,
                          ),
                        })
                    : undefined
                }
              />
            ))}
            {props.usesModes && scene.midFrames.length < STUDIO_MAX_MIDS && (
              <button
                type="button"
                onClick={props.onAddMid}
                disabled={props.isLocked || props.isBusy || !scene.image}
                className="flex w-14 shrink-0 flex-col items-center justify-center gap-0.5 rounded-lg border-2 border-dashed text-[10px] text-muted-foreground hover:border-violet-400 hover:text-violet-600 disabled:opacity-50"
                data-testid="studio-add-mid"
              >
                <PlusIcon className="size-4" />
                {t`中割り`}
              </button>
            )}
          </div>
        </div>
      )}
      <StudioImagePickerDialog
        isOpen={pickKind !== null}
        onOpenChange={(open) => {
          if (!open) setPickKind(null)
        }}
        title={t`「${frames.find((f) => f.kind === pickKind)?.label ?? ""}」に使う画像を選ぶ`}
        onPick={(image) => {
          if (pickKind) props.onPickFrame(pickKind, image)
        }}
      />

      <div className="flex flex-col gap-2 p-3">
        <Textarea
          value={summary}
          rows={2}
          maxLength={200}
          onChange={(event) => setSummary(event.target.value)}
          onBlur={() => save({ summary })}
          aria-label={t`シーンの内容`}
          className="min-h-0 resize-none text-sm"
        />
        <Input
          value={motion}
          maxLength={300}
          onChange={(event) => setMotion(event.target.value)}
          onBlur={() => save({ motion })}
          placeholder={t`動き（例: 振り返って手を振る）`}
          aria-label={t`動き`}
          className="text-sm"
        />
        <Input
          value={line}
          maxLength={40}
          onChange={(event) => setLine(event.target.value)}
          onBlur={() => save({ line })}
          placeholder={t`セリフ（任意）`}
          aria-label={t`セリフ`}
          className="text-sm"
        />

        <button
          type="button"
          className="flex items-center gap-1 self-start text-muted-foreground text-xs"
          onClick={() => setIsDetailOpen((open) => !open)}
        >
          <ChevronDownIcon
            className={cn(
              "size-3 transition-transform",
              isDetailOpen && "rotate-180",
            )}
          />
          {t`絵の指示（英語のタグ）・登場人物・場所・持ち物`}
        </button>
        {isDetailOpen && (
          <div className="flex flex-col gap-2 rounded-xl bg-muted/50 p-2">
            <Textarea
              value={imageTags}
              rows={3}
              maxLength={600}
              onChange={(event) => setImageTags(event.target.value)}
              onBlur={() => save({ imageTags })}
              aria-label={t`絵の指示`}
              className="min-h-0 resize-none font-mono text-xs"
            />
            {props.usesEndFrame && (
              <Textarea
                value={endImageTags}
                rows={2}
                maxLength={600}
                onChange={(event) => setEndImageTags(event.target.value)}
                onBlur={() => save({ endImageTags })}
                placeholder={t`最後の絵の指示（英語のタグ）`}
                aria-label={t`最後の絵の指示`}
                className="min-h-0 resize-none font-mono text-xs"
              />
            )}
            {props.usesModes &&
              scene.midFrames.map((mid, i) => (
                <MidTagsInput
                  key={mid.id}
                  label={t`中割り${i + 1}の指示（英語のタグ）・${Math.round(mid.t * scene.durationSec * 10) / 10}秒`}
                  value={mid.tags}
                  onSave={(tags) =>
                    save({
                      midFrames: scene.midFrames.map((m) =>
                        m.id === mid.id ? { ...m, tags } : m,
                      ),
                    })
                  }
                />
              ))}
            {props.locations.length > 0 && (
              <label className="flex items-center gap-1.5 text-xs">
                <span className="shrink-0 text-muted-foreground">{t`場所`}</span>
                <select
                  value={scene.location}
                  onChange={(event) => save({ location: event.target.value })}
                  className="min-w-0 flex-1 rounded border bg-background px-1.5 py-1"
                  data-testid="studio-scene-location"
                >
                  <option value="">{t`（指定なし）`}</option>
                  {props.locations.map((place) => (
                    <option key={place.id} value={place.id}>
                      {place.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {props.items.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <span className="text-muted-foreground">{t`持ち物`}</span>
                {props.items.map((item) => {
                  const on = scene.items.includes(item.id)
                  return (
                    <button
                      key={item.id}
                      type="button"
                      title={item.tags}
                      onClick={() =>
                        save({
                          items: on
                            ? scene.items.filter((id) => id !== item.id)
                            : [...scene.items, item.id],
                        })
                      }
                      className={cn(
                        "rounded-full border px-2.5 py-0.5",
                        on
                          ? "border-amber-500 bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {item.name}
                    </button>
                  )
                })}
              </div>
            )}
            {props.characters.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {props.characters.map((character) => {
                  const on = scene.cast.includes(character.id)
                  return (
                    <button
                      key={character.id}
                      type="button"
                      onClick={() =>
                        save({
                          cast: on
                            ? scene.cast.filter((id) => id !== character.id)
                            : [...scene.cast, character.id],
                        })
                      }
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-xs",
                        on
                          ? "border-violet-500 bg-violet-500/15 text-violet-700 dark:text-violet-300"
                          : "text-muted-foreground",
                      )}
                    >
                      {character.name}
                    </button>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {isRewriteOpen && (
          <div className="flex gap-1.5">
            <Input
              value={instruction}
              maxLength={300}
              onChange={(event) => setInstruction(event.target.value)}
              placeholder={t`どう直す？（任意。例: 夕方の場面にして）`}
              className="text-sm"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  void rewrite()
                }
              }}
            />
            <Button
              size="sm"
              onClick={() => void rewrite()}
              disabled={isRewriting}
            >
              {isRewriting ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : (
                t`直す`
              )}
            </Button>
          </div>
        )}

        {drawErrorText && (
          <p className="text-destructive text-xs">{drawErrorText}</p>
        )}
        {videoFailed && scene.video?.error && (
          <p className="text-destructive text-xs">{scene.video.error}</p>
        )}

        <div className="flex flex-wrap gap-1.5">
          <Button
            size="sm"
            variant={scene.image ? "outline" : "default"}
            disabled={props.isDrawing || props.isLocked || props.isBusy}
            onClick={() => props.onDraw(scene.image !== null)}
          >
            {scene.image ? (
              <RefreshCwIcon className="mr-1 size-3.5" />
            ) : (
              <ImageIcon className="mr-1 size-3.5" />
            )}
            {scene.image ? t`描き直す` : t`絵を作る`}
            {props.imageCoins !== null && (
              <span className="ml-1 opacity-70">{props.imageCoins}</span>
            )}
          </Button>
          <Button
            size="sm"
            variant="outline"
            disabled={isRewriting || props.isBusy}
            onClick={() => setIsRewriteOpen((open) => !open)}
          >
            <SparklesIcon className="mr-1 size-3.5" />
            {t`AIで直す`}
          </Button>
          {videoDone && (
            <Button
              size="sm"
              variant="outline"
              disabled={props.isLocked || props.isBusy}
              onClick={props.onRerender}
            >
              <VideoIcon className="mr-1 size-3.5" />
              {(props.redoCount ?? 1) > 1
                ? t`このシーン以降 ${props.redoCount} シーンを作り直す`
                : t`動画を作り直す`}
              <span className="ml-1 opacity-70">
                {props.videoCoins * (props.redoCount ?? 1)}
              </span>
            </Button>
          )}
          {props.canRemove && (
            <Button
              size="sm"
              variant="ghost"
              className="ml-auto text-muted-foreground"
              disabled={props.isLocked || props.isBusy}
              onClick={props.onRemove}
              aria-label={t`シーンを消す`}
            >
              <Trash2Icon className="size-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}

/** コマ 1 枚（サムネ・描く・生成履歴から選ぶ・中割りは消す） */
function FrameTile(props: {
  label: string
  imageUrl: string | null
  aspectRatio: string
  isBusy: boolean
  isDimmed?: boolean
  canDraw: boolean
  isDisabled: boolean
  onDraw: () => void
  onPick: () => void
  onRemove?: () => void
}) {
  const { t } = useLingui()
  return (
    <div
      className={cn(
        "flex w-24 shrink-0 flex-col gap-1",
        props.isDimmed && "opacity-50",
      )}
    >
      <div
        className="relative overflow-hidden rounded-lg bg-muted"
        style={{ aspectRatio: props.aspectRatio }}
      >
        {props.imageUrl ? (
          <img
            src={props.imageUrl}
            alt=""
            className="size-full object-cover"
            loading="lazy"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <ImageIcon className="size-4 opacity-40" />
          </div>
        )}
        {props.isBusy && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/45">
            <Loader2Icon className="size-4 animate-spin text-white" />
          </div>
        )}
        <span className="absolute bottom-0.5 left-0.5 rounded bg-black/60 px-1 text-[10px] text-white">
          {props.label}
        </span>
        {props.onRemove && (
          <button
            type="button"
            onClick={props.onRemove}
            disabled={props.isDisabled}
            aria-label={t`この中割りを消す`}
            className="absolute top-0.5 right-0.5 rounded-full bg-black/60 p-0.5 text-white"
          >
            <XIcon className="size-3" />
          </button>
        )}
      </div>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={props.onDraw}
          disabled={props.isDisabled || props.isBusy || !props.canDraw}
          className="flex flex-1 items-center justify-center rounded border bg-background py-0.5 text-[10px] disabled:opacity-50"
          title={props.imageUrl ? t`描き直す` : t`絵を作る`}
        >
          {props.imageUrl ? <RefreshCwIcon className="size-3" /> : t`描く`}
        </button>
        <button
          type="button"
          onClick={props.onPick}
          disabled={props.isDisabled || props.isBusy}
          className="flex flex-1 items-center justify-center rounded border bg-background py-0.5 disabled:opacity-50"
          title={t`生成履歴から選ぶ`}
          aria-label={t`生成履歴から選ぶ`}
        >
          <FolderOpenIcon className="size-3" />
        </button>
      </div>
    </div>
  )
}

/** 中割りの指示（英語のタグ） */
function MidTagsInput(props: {
  label: string
  value: string
  onSave: (value: string) => void
}) {
  const [value, setValue] = useState(props.value)
  useEffect(() => setValue(props.value), [props.value])
  return (
    <Textarea
      value={value}
      rows={2}
      maxLength={600}
      onChange={(event) => setValue(event.target.value)}
      onBlur={() => {
        if (value !== props.value) props.onSave(value)
      }}
      placeholder={props.label}
      aria-label={props.label}
      className="min-h-0 resize-none font-mono text-xs"
    />
  )
}
