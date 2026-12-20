import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  ImageIcon,
  Loader2Icon,
  RefreshCwIcon,
  SparklesIcon,
  Trash2Icon,
  VideoIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import type { KeyframeError } from "~/routes/($lang).video-generation._index/hooks/use-studio-keyframes"
import type {
  StudioCharacter,
  StudioScene,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

export type StudioScenePatch = Partial<
  Pick<
    StudioScene,
    "summary" | "motion" | "line" | "imageTags" | "endImageTags" | "cast"
  >
>

type Props = {
  index: number
  scene: StudioScene
  characters: StudioCharacter[]
  aspectRatio: string
  isDrawing: boolean
  /** 最後の絵を作っている */
  isDrawingEnd: boolean
  /** 高品質（最初と最後の絵を使う） */
  usesEndFrame: boolean
  drawError: KeyframeError | null
  /** 作品全体が動画を作っている・結合している（直せるが、絵や動画は頼めない） */
  isLocked: boolean
  isBusy: boolean
  canRemove: boolean
  imageCoins: number | null
  videoCoins: number
  onSave: (patch: StudioScenePatch) => Promise<void>
  onDraw: (redraw: boolean) => void
  onDrawEnd: (redraw: boolean) => void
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
        {videoDone && (
          <span className="absolute top-2 right-2 rounded-full bg-emerald-500/90 px-2 py-0.5 text-white text-xs">
            {t`動画OK`}
          </span>
        )}
      </div>

      {props.usesEndFrame && (
        <div className="flex items-center gap-2 border-b bg-muted/40 px-3 py-2 text-xs">
          <span className="text-muted-foreground">{t`最後の絵`}</span>
          <div
            className="relative h-12 overflow-hidden rounded bg-muted"
            style={{ aspectRatio: props.aspectRatio }}
          >
            {scene.endImage ? (
              <img
                src={scene.endImage.url}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            ) : null}
            {props.isDrawingEnd && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/45">
                <Loader2Icon className="size-4 animate-spin text-white" />
              </div>
            )}
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="ml-auto h-7 px-2 text-xs"
            disabled={
              !scene.image ||
              props.isDrawing ||
              props.isDrawingEnd ||
              props.isLocked ||
              props.isBusy
            }
            onClick={() => props.onDrawEnd(scene.endImage !== null)}
          >
            {scene.endImage ? t`最後の絵を描き直す` : t`最後の絵を作る`}
          </Button>
        </div>
      )}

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
          {t`絵の指示（英語のタグ）・登場人物`}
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
              {t`動画を作り直す`}
              <span className="ml-1 opacity-70">{props.videoCoins}</span>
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
