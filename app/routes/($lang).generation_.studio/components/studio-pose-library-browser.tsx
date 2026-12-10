import { useLingui } from "@lingui/react/macro"
import { useEffect, useMemo, useRef, useState } from "react"
import { cn } from "~/lib/utils"
import {
  formatStudioPoseName,
  loadStudioPoseCategory,
  loadStudioPoseIndex,
  loadStudioPoseManifest,
  type StudioLibraryPose,
  type StudioPoseIndexEntry,
  type StudioPoseManifest,
  searchStudioPoses,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import {
  computeStudioPoseThumbShape,
  drawStudioPoseThumbShape,
  type StudioPoseThumbShape,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-thumb-shape"

type Props = {
  selectedId: string | null
  onSelect: (pose: StudioLibraryPose, manifest: StudioPoseManifest) => void
}

/** 一覧の 1 マス（カテゴリと番号。数値はカテゴリの塊を読んでから） */
type Cell = { categoryId: string; index: number }

/** サムネの形のキャッシュ（描いた絵ではなく形の数値を持つ。1 件 数百バイト） */
const shapeCache = new Map<string, StudioPoseThumbShape>()
const shapeCacheMax = 3000

const findShape = (pose: StudioLibraryPose) => {
  const cached = shapeCache.get(pose.id)
  if (cached) return cached
  const shape = computeStudioPoseThumbShape(pose.pose)
  if (shapeCache.size >= shapeCacheMax) {
    const first = shapeCache.keys().next().value
    if (first !== undefined) shapeCache.delete(first)
  }
  shapeCache.set(pose.id, shape)
  return shape
}

const minTile = 76
const labelHeight = 18
const overscanRows = 3

/**
 * ポーズ集（7,000 種以上）。カテゴリを開いたときにそのカテゴリだけ読み、見えている分だけ canvas に描く（仮想スクロール）。
 * 検索は小さな索引（1 件 8 バイト）を読んでこの端末で探す
 */
export function StudioPoseLibraryBrowser(props: Props) {
  const { t, i18n } = useLingui()
  const [manifest, setManifest] = useState<StudioPoseManifest | null>(null)
  const [error, setError] = useState(false)
  const [categoryId, setCategoryId] = useState("stand")
  const [query, setQuery] = useState("")
  const [results, setResults] = useState<StudioPoseIndexEntry[] | null>(null)
  const [chunks, setChunks] = useState<Record<string, StudioLibraryPose[]>>({})
  const [isCreditOpen, setIsCreditOpen] = useState(false)

  useEffect(() => {
    let isAlive = true
    loadStudioPoseManifest()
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

  // 検索（少し待ってから。索引は最初の検索で 1 回だけ読む）
  useEffect(() => {
    if (manifest === null) return
    const text = query.trim()
    if (text === "") {
      setResults(null)
      return
    }
    let isAlive = true
    const timer = window.setTimeout(() => {
      loadStudioPoseIndex()
        .then((entries) => {
          if (isAlive) setResults(searchStudioPoses(manifest, entries, text))
        })
        .catch(() => {
          if (isAlive) setError(true)
        })
    }, 200)
    return () => {
      isAlive = false
      window.clearTimeout(timer)
    }
  }, [manifest, query])

  const cells: Cell[] = useMemo(() => {
    if (manifest === null) return []
    if (results !== null) {
      return results.map((entry) => ({
        categoryId: manifest.categories[entry.categoryIndex]?.id ?? "",
        index: entry.index,
      }))
    }
    const category = manifest.categories.find((item) => item.id === categoryId)
    return Array.from({ length: category?.count ?? 0 }, (_, index) => ({
      categoryId,
      index,
    }))
  }, [manifest, results, categoryId])

  const requestChunk = (id: string) => {
    if (chunks[id] !== undefined) return
    loadStudioPoseCategory(id)
      .then((poses) => setChunks((current) => ({ ...current, [id]: poses })))
      .catch(() => setError(true))
  }

  // 仮想スクロール
  const scrollRef = useRef<HTMLDivElement>(null)
  const [viewport, setViewport] = useState({ width: 320, height: 420 })
  const [scrollTop, setScrollTop] = useState(0)
  useEffect(() => {
    const element = scrollRef.current
    if (element === null) return
    const observer = new ResizeObserver(() => {
      setViewport({ width: element.clientWidth, height: element.clientHeight })
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [manifest])
  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 })
    setScrollTop(0)
  }, [categoryId, results])

  const columns = Math.max(3, Math.floor(viewport.width / minTile))
  const tile = viewport.width / columns
  const rowHeight = tile + labelHeight
  const rowCount = Math.ceil(cells.length / columns)
  const firstRow = Math.max(0, Math.floor(scrollTop / rowHeight) - overscanRows)
  const lastRow = Math.min(
    rowCount - 1,
    Math.ceil((scrollTop + viewport.height) / rowHeight) + overscanRows,
  )
  const visible = cells.slice(firstRow * columns, (lastRow + 1) * columns)

  // 見えているマスのカテゴリだけ読む
  const visibleCategories = [...new Set(visible.map((cell) => cell.categoryId))]
  useEffect(() => {
    for (const id of visibleCategories) requestChunk(id)
  })

  const frame = useRef(0)
  const onScroll = () => {
    if (frame.current !== 0) return
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0
      setScrollTop(scrollRef.current?.scrollTop ?? 0)
    })
  }

  if (error && manifest === null) {
    return (
      <p className="text-muted-foreground text-xs">
        {t`ポーズ集を読み込めませんでした。時間をおいて開き直してください`}
      </p>
    )
  }
  if (manifest === null) {
    return (
      <p className="text-muted-foreground text-xs">{t`ポーズ集を読み込み中…`}</p>
    )
  }

  const name = (pose: StudioLibraryPose) =>
    formatStudioPoseName(manifest, pose, i18n.locale)

  return (
    <div
      className="flex flex-col gap-2"
      data-testid="studio-pose-library-browser"
    >
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={t`ポーズを探す（例: 座る 腕組み、jump、ダンス）`}
        className="h-8 rounded-md border bg-background px-2 text-xs"
        data-testid="studio-pose-library-search"
      />
      {results === null ? (
        <div
          className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1"
          role="tablist"
          aria-label={t`ポーズのカテゴリ`}
        >
          {manifest.categories.map((category) => (
            <button
              key={category.id}
              type="button"
              role="tab"
              aria-selected={category.id === categoryId}
              onClick={() => setCategoryId(category.id)}
              className={cn(
                "h-7 shrink-0 rounded-full border px-2.5 text-[11px] transition-colors",
                category.id === categoryId
                  ? "border-fuchsia-500 bg-fuchsia-500/10 font-semibold text-fuchsia-600"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
              data-testid={`studio-pose-library-category-${category.id}`}
            >
              {i18n.locale === "ja" ? category.ja : category.en}
              <span className="ml-1 opacity-60">{category.count}</span>
            </button>
          ))}
        </div>
      ) : (
        <p className="text-[11px] text-muted-foreground">
          {results.length === 0
            ? t`見つかりませんでした`
            : t`${results.length} 件`}
        </p>
      )}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        className="relative h-[min(56vh,460px)] overflow-y-auto overscroll-contain rounded-md"
        data-testid="studio-pose-library-grid"
      >
        <div style={{ height: rowCount * rowHeight }} className="relative">
          {visible.map((cell, offset) => {
            const position = firstRow * columns + offset
            const row = Math.floor(position / columns)
            const column = position % columns
            const pose = chunks[cell.categoryId]?.[cell.index]
            const id = `lib:${cell.categoryId}/${cell.index}`
            return (
              <button
                key={id}
                type="button"
                disabled={pose === undefined}
                onClick={() => pose && props.onSelect(pose, manifest)}
                title={pose ? name(pose) : undefined}
                style={{
                  position: "absolute",
                  top: row * rowHeight,
                  left: column * tile,
                  width: tile,
                  height: rowHeight,
                }}
                className="p-0.5"
                data-testid="studio-pose-library-item"
              >
                <span
                  className={cn(
                    "flex size-full flex-col items-center overflow-hidden rounded-lg border bg-background text-[9px] leading-tight transition-colors hover:border-fuchsia-400",
                    props.selectedId === id &&
                      "border-fuchsia-500 bg-fuchsia-500/10",
                  )}
                >
                  <span className="block w-full flex-1 bg-muted/60">
                    {pose && <PoseCanvas pose={pose} size={tile - 6} />}
                  </span>
                  <span className="w-full truncate px-0.5 py-px">
                    {pose ? name(pose) : ""}
                  </span>
                </span>
              </button>
            )
          })}
        </div>
      </div>
      <p className="text-[10px] text-muted-foreground leading-snug">
        {t`モーションキャプチャから作った ${manifest.total.toLocaleString()} 種のポーズです。選んだあとも部位を曲げて直せます`}{" "}
        <button
          type="button"
          onClick={() => setIsCreditOpen(!isCreditOpen)}
          className="underline underline-offset-2"
          data-testid="studio-pose-library-credit-toggle"
        >
          {t`出典`}
        </button>
      </p>
      {isCreditOpen && (
        <ul
          className="flex flex-col gap-1 rounded-md bg-muted/50 p-2 text-[10px] text-muted-foreground leading-snug"
          data-testid="studio-pose-library-credits"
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

/** 1 つのサムネ（canvas。見えている間だけある） */
function PoseCanvas(props: { pose: StudioLibraryPose; size: number }) {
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
    drawStudioPoseThumbShape(context, findShape(props.pose), {
      pixels,
      color: getComputedStyle(canvas).color,
    })
  }, [props.pose, props.size])
  return (
    <canvas
      ref={ref}
      className="mx-auto block text-foreground"
      style={{ width: props.size, height: props.size }}
    />
  )
}
