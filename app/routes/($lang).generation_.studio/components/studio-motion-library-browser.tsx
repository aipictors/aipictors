import { useLingui } from "@lingui/react/macro"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "~/lib/utils"
import {
  decodeStudioMotionFrame,
  filterStudioMotionClips,
  findStudioMotionFrameAt,
  formatStudioMotionName,
  loadStudioMotionClip,
  loadStudioMotionManifest,
  type StudioMotionClip,
  type StudioMotionClipEntry,
  type StudioMotionFrame,
  type StudioMotionManifest,
  stepStudioMotionFrame,
} from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"
import {
  computeStudioPoseThumbShape,
  drawStudioPoseThumbShape,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-thumb-shape"

type ChipCategory = { id: string | null; ja: string; en: string; count: number }

type Props = {
  /** コマを一時的に当てる（履歴に残さない）。null で元のポーズに戻す */
  onPreview: (frame: StudioMotionFrame | null) => void
  /** このコマで決める（履歴 1 回分） */
  onCommit: (frame: StudioMotionFrame) => void
}

const pageSize = 60
const controlClass =
  "flex size-11 shrink-0 items-center justify-center rounded-md border bg-background text-base transition-colors hover:bg-muted disabled:opacity-40"

/**
 * モーション集。タブを開いたときに manifest だけ読み、クリップは選んだ 1 本だけ読む。
 * 選んだ人物にコマを当てて見られる（確定するまで履歴に残さない）
 */
export function StudioMotionLibraryBrowser(props: Props) {
  const { t, i18n } = useLingui()
  const [manifest, setManifest] = useState<StudioMotionManifest | null>(null)
  const [error, setError] = useState(false)
  const [categoryId, setCategoryId] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [limit, setLimit] = useState(pageSize)
  const [entry, setEntry] = useState<StudioMotionClipEntry | null>(null)
  const [clip, setClip] = useState<StudioMotionClip | null>(null)
  const [clipError, setClipError] = useState(false)
  const [frameIndex, setFrameIndex] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isCreditOpen, setIsCreditOpen] = useState(false)

  const previewRef = useRef(props.onPreview)
  previewRef.current = props.onPreview

  useEffect(() => {
    let isAlive = true
    loadStudioMotionManifest()
      .then((value) => {
        if (isAlive) setManifest(value)
      })
      .catch(() => {
        if (isAlive) setError(true)
      })
    return () => {
      isAlive = false
    }
  }, [])

  // 閉じたらプレビューをやめて元に戻す
  useEffect(() => () => previewRef.current(null), [])

  const clips = useMemo(
    () =>
      manifest === null
        ? []
        : filterStudioMotionClips(manifest, { categoryId, query }),
    [manifest, categoryId, query],
  )
  useEffect(() => {
    setLimit(pageSize)
  }, [categoryId, query])

  // 選んだクリップだけ読む（別のを選んだら前の読み込みは中断）
  useEffect(() => {
    if (entry === null) return
    const controller = new AbortController()
    setClip(null)
    setClipError(false)
    setIsPlaying(false)
    loadStudioMotionClip(entry, controller.signal)
      .then((value) => {
        if (controller.signal.aborted) return
        setClip(value)
        setFrameIndex(Math.floor(value.frameCount / 2))
      })
      .catch(() => {
        if (!controller.signal.aborted) setClipError(true)
      })
    return () => controller.abort()
  }, [entry])

  const frame = useMemo(
    () => (clip === null ? null : decodeStudioMotionFrame(clip, frameIndex)),
    [clip, frameIndex],
  )

  useEffect(() => {
    if (frame !== null) previewRef.current(frame)
  }, [frame])

  // 再生（15fps。最後まで行ったら最初から）
  useEffect(() => {
    if (!isPlaying || clip === null) return
    const startedAt = performance.now()
    const startFrame = frameIndex
    let handle = 0
    const tick = (now: number) => {
      setFrameIndex(
        findStudioMotionFrameAt({
          startFrame,
          elapsedMs: now - startedAt,
          fps: clip.fps,
          frameCount: clip.frameCount,
        }),
      )
      handle = window.requestAnimationFrame(tick)
    }
    handle = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(handle)
    // frameIndex は始めたときの値だけ使う
  }, [isPlaying, clip])

  const cancel = () => {
    setIsPlaying(false)
    setEntry(null)
    setClip(null)
    props.onPreview(null)
  }

  const commit = () => {
    if (frame === null) return
    setIsPlaying(false)
    props.onCommit(frame)
    setEntry(null)
    setClip(null)
  }

  if (error && manifest === null) {
    return (
      <p className="text-muted-foreground text-xs">
        {t`モーションを読み込めませんでした。時間をおいて開き直してください`}
      </p>
    )
  }
  if (manifest === null) {
    return (
      <p className="text-muted-foreground text-xs">{t`モーションを読み込み中…`}</p>
    )
  }

  const seconds = (frames: number) => (frames / (manifest.fps || 15)).toFixed(1)

  return (
    <div
      className="flex flex-col gap-2"
      data-testid="studio-motion-library-browser"
    >
      {entry !== null && (
        <div
          className="flex flex-col gap-2 rounded-md border border-fuchsia-500/50 bg-fuchsia-500/5 p-2"
          data-testid="studio-motion-player"
        >
          <div className="flex items-center gap-2">
            <div className="size-16 shrink-0 rounded-md bg-muted/60">
              {frame !== null && <FrameCanvas frame={frame} size={64} />}
            </div>
            <div className="min-w-0 flex-1 text-xs">
              <p className="truncate font-semibold">
                {formatStudioMotionName(entry, i18n.locale)}
              </p>
              <p className="text-muted-foreground">
                {clipError
                  ? t`読み込めませんでした`
                  : clip === null
                    ? t`読み込み中…`
                    : t`コマ ${frameIndex + 1} / ${clip.frameCount}`}
              </p>
            </div>
          </div>
          <input
            type="range"
            min={0}
            max={Math.max(0, (clip?.frameCount ?? 1) - 1)}
            value={frameIndex}
            disabled={clip === null}
            onChange={(event) => {
              setIsPlaying(false)
              setFrameIndex(Number(event.target.value))
            }}
            aria-label={t`コマ`}
            className="h-11 w-full accent-fuchsia-500"
            data-testid="studio-motion-slider"
          />
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={clip === null}
              onClick={() => {
                setIsPlaying(false)
                setFrameIndex((value) =>
                  stepStudioMotionFrame(value, -1, clip?.frameCount ?? 0),
                )
              }}
              aria-label={t`前のコマ`}
              className={controlClass}
              data-testid="studio-motion-prev"
            >
              ‹
            </button>
            <button
              type="button"
              disabled={clip === null}
              onClick={() => setIsPlaying(!isPlaying)}
              aria-label={isPlaying ? t`一時停止` : t`再生`}
              className={controlClass}
              data-testid="studio-motion-play"
            >
              {isPlaying ? "❚❚" : "▶"}
            </button>
            <button
              type="button"
              disabled={clip === null}
              onClick={() => {
                setIsPlaying(false)
                setFrameIndex((value) =>
                  stepStudioMotionFrame(value, 1, clip?.frameCount ?? 0),
                )
              }}
              aria-label={t`次のコマ`}
              className={controlClass}
              data-testid="studio-motion-next"
            >
              ›
            </button>
            <button
              type="button"
              onClick={cancel}
              className="h-11 shrink-0 rounded-md border bg-background px-3 text-xs hover:bg-muted"
              data-testid="studio-motion-cancel"
            >
              {t`キャンセル`}
            </button>
            <button
              type="button"
              disabled={frame === null}
              onClick={commit}
              className="h-11 min-w-0 flex-1 rounded-md bg-fuchsia-600 px-2 font-semibold text-white text-xs hover:bg-fuchsia-700 disabled:opacity-40"
              data-testid="studio-motion-commit"
            >
              {t`このコマで決める`}
            </button>
          </div>
        </div>
      )}
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t`モーションを探す（例: 歩く、jump、ダンス）`}
        className="h-9 rounded-md border bg-background px-2 text-xs"
        data-testid="studio-motion-search"
      />
      <div
        className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
        role="tablist"
        aria-label={t`モーションのカテゴリ`}
      >
        {[
          { id: null, ja: "", en: "", count: manifest.clips.length },
          ...manifest.categories,
        ].map((category: ChipCategory) => (
          <button
            key={category.id ?? "all"}
            type="button"
            role="tab"
            aria-selected={category.id === categoryId}
            onClick={() => setCategoryId(category.id)}
            className={cn(
              "h-8 shrink-0 rounded-full border px-2.5 text-[11px] transition-colors",
              category.id === categoryId
                ? "border-fuchsia-500 bg-fuchsia-500/10 font-semibold text-fuchsia-600"
                : "bg-background text-muted-foreground hover:bg-muted",
            )}
            data-testid={`studio-motion-category-${category.id ?? "all"}`}
          >
            {category.id === null
              ? t`すべて`
              : i18n.locale === "ja"
                ? category.ja
                : category.en}
            <span className="ml-1 opacity-60">{category.count}</span>
          </button>
        ))}
      </div>
      {query.trim() !== "" && (
        <p className="text-[11px] text-muted-foreground">
          {clips.length === 0 ? t`見つかりませんでした` : t`${clips.length} 件`}
        </p>
      )}
      <ul
        className="flex max-h-[min(48vh,420px)] flex-col gap-1 overflow-y-auto overscroll-contain"
        data-testid="studio-motion-list"
      >
        {clips.slice(0, limit).map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => setEntry(item)}
              className={cn(
                "flex min-h-11 w-full items-center gap-2 rounded-md border bg-background px-2.5 text-left text-xs transition-colors hover:border-fuchsia-400",
                entry?.id === item.id && "border-fuchsia-500 bg-fuchsia-500/10",
              )}
              data-testid="studio-motion-item"
            >
              <span className="min-w-0 flex-1 truncate">
                {formatStudioMotionName(item, i18n.locale)}
              </span>
              <span className="shrink-0 text-[10px] text-muted-foreground">
                {t`${item.frames} コマ・${seconds(item.frames)} 秒`}
              </span>
            </button>
          </li>
        ))}
        {clips.length > limit && (
          <li>
            <button
              type="button"
              onClick={() => setLimit(limit + pageSize)}
              className="h-11 w-full rounded-md text-muted-foreground text-xs underline underline-offset-2"
              data-testid="studio-motion-more"
            >
              {t`もっと見る（残り ${clips.length - limit} 件）`}
            </button>
          </li>
        )}
      </ul>
      <p className="text-[10px] text-muted-foreground leading-snug">
        {t`モーションキャプチャの動きから、好きなコマをポーズとして選べます。決めたあとも部位を曲げて直せます`}{" "}
        <button
          type="button"
          onClick={() => setIsCreditOpen(!isCreditOpen)}
          className="underline underline-offset-2"
          data-testid="studio-motion-credit-toggle"
        >
          {t`出典`}
        </button>
      </p>
      {isCreditOpen && (
        <ul
          className="flex flex-col gap-1 rounded-md bg-muted/50 p-2 text-[10px] text-muted-foreground leading-snug"
          data-testid="studio-motion-credits"
        >
          {manifest.sources.map((source) => (
            <li key={source.name}>
              <a
                href={source.url}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {source.name}
              </a>{" "}
              （
              <a
                href={source.licenseUrl}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {source.license}
              </a>
              ）{source.credit}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/** いまのコマの形（canvas） */
function FrameCanvas(props: { frame: StudioMotionFrame; size: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (canvas === null) return
    const context = canvas.getContext("2d")
    if (context === null) return
    const ratio = Math.min(2, window.devicePixelRatio || 1)
    const pixels = Math.max(1, Math.round(props.size * ratio))
    canvas.width = pixels
    canvas.height = pixels
    drawStudioPoseThumbShape(
      context,
      computeStudioPoseThumbShape(props.frame.pose),
      { pixels, color: getComputedStyle(canvas).color },
    )
  }, [props.frame, props.size])
  return (
    <canvas
      ref={ref}
      className="block text-foreground"
      style={{ width: props.size, height: props.size }}
    />
  )
}
