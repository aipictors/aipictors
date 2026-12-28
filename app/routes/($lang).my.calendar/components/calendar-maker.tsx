import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { zipSync } from "fflate"
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  DownloadIcon,
  FileTextIcon,
  Loader2Icon,
  PencilIcon,
  RotateCcwIcon,
  ShuffleIcon,
  SparklesIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Switch } from "~/components/ui/switch"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { revokeObjectUrlLater } from "~/routes/($lang).generation._index/utils/download-image-file"
import { CalendarLibraryBar } from "~/routes/($lang).my.calendar/components/calendar-library-bar"
import { CalendarMonthPreview } from "~/routes/($lang).my.calendar/components/calendar-month-preview"
import { CalendarPageEditorDialog } from "~/routes/($lang).my.calendar/components/calendar-page-editor-dialog"
import {
  type CalendarPdf,
  CalendarPdfDialog,
} from "~/routes/($lang).my.calendar/components/calendar-pdf-dialog"
import {
  type CalendarWork,
  calendarWorksQuery,
} from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import { useCalendarLibrary } from "~/routes/($lang).my.calendar/hooks/use-calendar-library"
import { calendarWorksWhere } from "~/routes/($lang).my.calendar/utils/calendar-works-where"
import {
  type CalendarPageState,
  changeLayout,
  createCalendarPage,
  getVisibleCells,
  type SavedCalendar,
  setCellWorks,
} from "~/routes/($lang).my.calendar/utils/calendar-page-state"
import {
  isOfficialCalendarWork,
  OFFICIAL_CALENDAR_WORKS,
} from "~/routes/($lang).my.calendar/utils/official-calendar-works"
import {
  createImagePdf,
  type PdfPageImage,
} from "~/routes/($lang).my.calendar/utils/create-image-pdf"
import {
  CALENDAR_PAGE,
  type CalendarPageOptions,
  renderCalendarPage,
} from "~/routes/($lang).my.calendar/utils/draw-calendar-page"
import { OFFICIAL_LOGO_URL } from "~/routes/($lang).my.calendar/utils/draw-official-logo"
import { toWorkPageUrl } from "~/routes/($lang).my.calendar/utils/draw-qr-code"
import {
  loadCalendarImage,
  loadCalendarPreviewImage,
} from "~/routes/($lang).my.calendar/utils/load-calendar-image"

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

/**
 * 最初に選ぶ年（10 月以降は来年）
 */
function getDefaultYear(now = new Date()): number {
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear()
}

/**
 * start 番目から並べ直す（足りなければ先頭に戻る）
 */
const rotate = <T,>(items: T[], start: number): T[] =>
  items.length === 0
    ? []
    : items.map((_, index) => items[(start + index) % items.length])

/**
 * 公式のぴくたーちゃんの絵を 1 月〜12 月へ入れる
 */
const createOfficialPages = (): CalendarPageState[] =>
  OFFICIAL_CALENDAR_WORKS.map(createCalendarPage)

/**
 * いいねが多い作品から順に 1 月〜12 月へ入れる（12 件より少ないときは繰り返す）。
 * 作品がまだない人は公式のぴくたーちゃんにする
 */
const createPages = (works: CalendarWork[]): CalendarPageState[] =>
  works.length === 0
    ? createOfficialPages()
    : MONTHS.map((_, index) =>
        createCalendarPage(rotate(works.slice(0, 12), index)[0] ?? null),
      )

const createCalendar = (pages: CalendarPageState[]): SavedCalendar => ({
  year: getDefaultYear(),
  weekStart: "SUNDAY",
  showCaption: false,
  showQrCode: false,
  showOfficialLogo: true,
  pages,
})

const isOfficialCell = (cell: CalendarPageState["cells"][number]) =>
  cell.work !== null && isOfficialCalendarWork(cell.work.id)

/**
 * 載せた作品のタイトル（同じ作品は 1 回だけ）
 */
const captionOf = (page: CalendarPageState): string | null =>
  [
    ...new Set(getVisibleCells(page).flatMap((cell) => cell.work?.title ?? [])),
  ].join(" / ") || null

const fileNameOf = (year: number, month: number, extension: "png" | "pdf") =>
  `Calendar_${year}_${String(month).padStart(2, "0")}.${extension}`

function saveBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  revokeObjectUrlLater(url)
}

async function loadWorkImage(work: CalendarWork): Promise<ImageBitmap> {
  try {
    return await loadCalendarImage(work.imageURL)
  } catch {
    // 元の絵が読めないときはサムネイル（大）で描く
    return await loadCalendarImage(work.largeThumbnailImageURL)
  }
}

type PageSettings = Pick<
  CalendarPageOptions,
  "year" | "month" | "weekStart" | "caption"
> & { showQrCode: boolean; showOfficialLogo: boolean; placeholder: string }

/**
 * 原寸（2480×3508）の版下を元の絵で描いて画像にする
 */
async function renderFullSizePage(
  page: CalendarPageState,
  settings: PageSettings,
  type: "image/png" | "image/jpeg",
): Promise<Blob> {
  const images: ImageBitmap[] = []
  const canvas = document.createElement("canvas")
  try {
    const cells: CalendarPageOptions["cells"] = []
    for (const cell of getVisibleCells(page)) {
      const image = cell.work === null ? null : await loadWorkImage(cell.work)
      if (image !== null) images.push(image)
      cells.push({
        image,
        adjust: cell,
        placeholder: settings.placeholder,
        qrText:
          settings.showQrCode && cell.work !== null
            ? toWorkPageUrl(cell.work.id)
            : null,
        // プレビューと同じものを使い回すので close しない
        logo:
          settings.showOfficialLogo && isOfficialCell(cell)
            ? await loadCalendarPreviewImage(OFFICIAL_LOGO_URL)
            : null,
      })
    }
    renderCalendarPage(canvas, { ...page, ...settings, cells })
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, type, 0.93),
    )
    if (blob === null) throw new Error("画像を作れませんでした")
    return blob
  } finally {
    for (const image of images) image.close()
    // 原寸の canvas は約 35MB あるのですぐ解放する
    canvas.width = 0
    canvas.height = 0
  }
}

/**
 * 自分の作品を載せた年間カレンダー（A4 縦の版下 12 か月分）を作る
 */
export function CalendarMaker() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)

  const currentYear = new Date().getFullYear()
  const {
    calendar,
    setCalendar,
    library,
    isSaveFailed,
    initialize,
    ...libraryActions
  } = useCalendarLibrary(() =>
    createCalendar(MONTHS.map(() => createCalendarPage(null))),
  )
  const {
    year,
    weekStart,
    showCaption,
    showQrCode,
    showOfficialLogo,
    pages,
  } = calendar
  const hasOfficialWork = pages.some((page) =>
    getVisibleCells(page).some(isOfficialCell),
  )
  const updateCalendar = (patch: Partial<SavedCalendar>) =>
    setCalendar((previous) => ({ ...previous, ...patch }))
  const setPages = (
    update: (previous: CalendarPageState[]) => CalendarPageState[],
  ) =>
    setCalendar((previous) => ({ ...previous, pages: update(previous.pages) }))
  const isInitialized = library !== null
  const [editingMonth, setEditingMonth] = useState<number | null>(null)
  const [exportingMonth, setExportingMonth] = useState<number | null>(null)
  /** まとめて作っているときの、できた月の数 */
  const [progress, setProgress] = useState<{
    type: "ZIP" | "PDF"
    count: number
  } | null>(null)
  const [pdf, setPdf] = useState<CalendarPdf | null>(null)

  const { data, loading } = useQuery(calendarWorksQuery, {
    skip:
      authContext.isLoading || authContext.isNotLoggedIn || !authContext.userId,
    variables: {
      offset: 0,
      limit: 36,
      where: {
        ...calendarWorksWhere(authContext.userId ?? ""),
        orderBy: "LIKES_COUNT",
        sort: "DESC",
      },
    },
  })

  const topWorks = data?.works ?? []

  const userId = authContext.userId ?? null

  // 前に編集した内容があればその続きから。なければ、いいねが多い作品から順に入れておく
  useEffect(() => {
    if (isInitialized || data === undefined || userId === null) return
    initialize(userId, () => createCalendar(createPages(data.works)))
  }, [data, isInitialized, userId])

  const updatePage = (month: number, page: CalendarPageState) =>
    setPages((previous) =>
      previous.map((current, index) => (index === month - 1 ? page : current)),
    )

  /** 空いたコマに入れる作品の順番（月ごとにずらして、同じ作品ばかりにならないようにする） */
  const candidatesOf = (month: number, cellCount: number) =>
    rotate(topWorks, (month - 1) * cellCount)

  const applyToAll = (source: CalendarPageState) => {
    const { layout, margin, marginColor, gap, gapColor } = source
    const cellCount = getVisibleCells(source).length
    setPages((previous) =>
      previous.map((page, index) => ({
        ...changeLayout(page, layout, candidatesOf(index + 1, cellCount)),
        margin,
        marginColor,
        gap,
        gapColor,
      })),
    )
  }

  const shuffle = () => {
    const pool = [...topWorks]
    for (let index = pool.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1))
      ;[pool[index], pool[swap]] = [pool[swap], pool[index]]
    }
    let start = 0
    setPages((previous) =>
      previous.map((page) => {
        const works = rotate(pool, start)
        start += getVisibleCells(page).length
        return setCellWorks(page, works)
      }),
    )
  }

  const reset = () => {
    if (!window.confirm(t`編集した内容を消して、最初の状態に戻しますか？`)) {
      return
    }
    setPages(() => createPages(topWorks))
  }

  const fillWithOfficial = () => {
    if (
      !window.confirm(
        t`12か月分を公式ぴくたーちゃんの絵に入れ替えます。今の編集内容は消えます。よろしいですか？`,
      )
    ) {
      return
    }
    setPages(createOfficialPages)
  }

  const renderMonth = (month: number, type: "image/png" | "image/jpeg") => {
    const page = pages[month - 1]
    return renderFullSizePage(
      page,
      {
        year,
        month,
        weekStart,
        caption: showCaption ? captionOf(page) : null,
        showQrCode,
        showOfficialLogo,
        placeholder: t`作品を選んでください`,
      },
      type,
    )
  }

  const renderPdfPage = async (month: number): Promise<PdfPageImage> => {
    const blob = await renderMonth(month, "image/jpeg")
    return {
      jpeg: new Uint8Array(await blob.arrayBuffer()),
      width: CALENDAR_PAGE.width,
      height: CALENDAR_PAGE.height,
    }
  }

  const showPdf = (images: PdfPageImage[], fileName: string) =>
    setPdf({ url: URL.createObjectURL(createImagePdf(images)), fileName })

  const isBusy = !isInitialized || exportingMonth !== null || progress !== null

  const showExportError = () =>
    toast(t`画像を作れませんでした。時間をおいてもう一度お試しください`)

  const exportMonth = async (month: number, type: "png" | "pdf") => {
    setExportingMonth(month)
    try {
      const fileName = fileNameOf(year, month, type)
      if (type === "png") {
        saveBlob(await renderMonth(month, "image/png"), fileName)
      } else {
        showPdf([await renderPdfPage(month)], fileName)
      }
    } catch {
      showExportError()
    } finally {
      setExportingMonth(null)
    }
  }

  const downloadZip = async () => {
    setProgress({ type: "ZIP", count: 0 })
    try {
      const files: Record<string, [Uint8Array, { level: 0 }]> = {}
      for (const month of MONTHS) {
        const blob = await renderMonth(month, "image/png")
        // PNG はもう圧縮されているので ZIP では圧縮しない
        files[fileNameOf(year, month, "png")] = [
          new Uint8Array(await blob.arrayBuffer()),
          { level: 0 },
        ]
        setProgress({ type: "ZIP", count: month })
      }
      // Blob に渡せる ArrayBuffer の型にする（fflate は ArrayBufferLike で返す）
      const zipped = new Uint8Array(zipSync(files))
      saveBlob(
        new Blob([zipped], { type: "application/zip" }),
        `Calendar_${year}.zip`,
      )
    } catch {
      showExportError()
    } finally {
      setProgress(null)
    }
  }

  const createYearPdf = async () => {
    setProgress({ type: "PDF", count: 0 })
    try {
      const images: PdfPageImage[] = []
      for (const month of MONTHS) {
        images.push(await renderPdfPage(month))
        setProgress({ type: "PDF", count: month })
      }
      showPdf(images, `Calendar_${year}.pdf`)
    } catch {
      showExportError()
    } finally {
      setProgress(null)
    }
  }

  // 前に作ったカレンダーの年も選べるようにしておく
  const years = [
    ...new Set([
      year,
      currentYear - 1,
      currentYear,
      currentYear + 1,
      currentYear + 2,
    ]),
  ].sort((a, b) => a - b)

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="space-y-2">
        <Link
          to="/my/perks"
          className="inline-flex items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
        >
          <ChevronLeftIcon className="size-4" />
          {t`特典の一覧`}
        </Link>
        <h1 className="flex items-center gap-2 font-bold text-xl">
          <CalendarDaysIcon className="size-6" />
          {t`カレンダーを作る`}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t`自分の作品を載せた年間カレンダー（A4 縦・300dpi、12 か月分）を作れます。祝日入りで、そのまま印刷できる PDF か PNG で保存できます。`}
        </p>
      </div>

      <CalendarLibraryBar
        library={library}
        year={year}
        isSaveFailed={isSaveFailed}
        isDisabled={isBusy}
        onSelect={libraryActions.select}
        onCreate={(name) =>
          libraryActions.add(createCalendar(createPages(topWorks)), name)
        }
        onCopy={(name) => libraryActions.add(calendar, name)}
        onRename={libraryActions.rename}
        onRemove={() =>
          libraryActions.remove(() => createCalendar(createPages(topWorks)))
        }
      />

      <div className="flex flex-wrap items-end gap-4 rounded-lg border p-4">
        <div className="space-y-1">
          <Label>{t`年`}</Label>
          <Select
            value={String(year)}
            onValueChange={(value) => updateCalendar({ year: Number(value) })}
          >
            <SelectTrigger className="w-28">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {t`${option}年`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1">
          <Label>{t`週のはじまり`}</Label>
          <Select
            value={weekStart}
            onValueChange={(value) => {
              if (value === "SUNDAY" || value === "MONDAY") {
                updateCalendar({ weekStart: value })
              }
            }}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="SUNDAY">{t`日曜日`}</SelectItem>
              <SelectItem value="MONDAY">{t`月曜日`}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex h-10 items-center gap-2">
          <Switch
            id="calendar-caption"
            checked={showCaption}
            onCheckedChange={(value) => updateCalendar({ showCaption: value })}
          />
          <Label htmlFor="calendar-caption">{t`作品のタイトルを入れる`}</Label>
        </div>
        <div className="flex h-10 items-center gap-2">
          <Switch
            id="calendar-qr-code"
            checked={showQrCode}
            onCheckedChange={(value) => updateCalendar({ showQrCode: value })}
          />
          <Label htmlFor="calendar-qr-code">{t`作品のQRコードを入れる`}</Label>
        </div>
        {hasOfficialWork && (
          <div className="flex h-10 items-center gap-2">
            <Switch
              id="calendar-official-logo"
              checked={showOfficialLogo}
              onCheckedChange={(value) =>
                updateCalendar({ showOfficialLogo: value })
              }
            />
            <Label htmlFor="calendar-official-logo">
              {t`公式の絵にロゴを入れる`}
            </Label>
          </div>
        )}
        <div className="ml-auto flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={shuffle}
            disabled={topWorks.length === 0 || isBusy}
          >
            <ShuffleIcon className="mr-1 size-4" />
            {t`作品を入れ替える`}
          </Button>
          <Button
            variant="secondary"
            onClick={fillWithOfficial}
            disabled={isBusy}
          >
            <SparklesIcon className="mr-1 size-4" />
            {t`公式ぴくたーちゃんで作る`}
          </Button>
          <Button variant="ghost" onClick={reset} disabled={isBusy}>
            <RotateCcwIcon className="mr-1 size-4" />
            {t`最初に戻す`}
          </Button>
          <Button variant="secondary" onClick={downloadZip} disabled={isBusy}>
            {progress?.type === "ZIP" ? (
              <Loader2Icon className="mr-1 size-4 animate-spin" />
            ) : (
              <DownloadIcon className="mr-1 size-4" />
            )}
            {progress?.type === "ZIP"
              ? t`作成中 ${progress.count}/12`
              : t`PNGをZIPで保存`}
          </Button>
          <Button onClick={createYearPdf} disabled={isBusy}>
            {progress?.type === "PDF" ? (
              <Loader2Icon className="mr-1 size-4 animate-spin" />
            ) : (
              <FileTextIcon className="mr-1 size-4" />
            )}
            {progress?.type === "PDF"
              ? t`作成中 ${progress.count}/12`
              : t`12か月分のPDFを作る`}
          </Button>
        </div>
      </div>

      {isInitialized && !loading && topWorks.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground text-sm">
          {t`公式ぴくたーちゃんのカレンダーを用意しました。画像の作品（全年齢・R15）を投稿すると、自分の作品でも作れます。`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {MONTHS.map((month) => (
          <div key={month} className="flex flex-col gap-2">
            <CalendarMonthPreview
              year={year}
              month={month}
              weekStart={weekStart}
              page={pages[month - 1]}
              caption={showCaption ? captionOf(pages[month - 1]) : null}
              showQrCode={showQrCode}
              showOfficialLogo={showOfficialLogo}
            />
            <div className="flex gap-1">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => setEditingMonth(month)}
                disabled={isBusy}
              >
                <PencilIcon className="mr-1 size-4" />
                {t`${month}月を編集`}
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={isBusy}
                    aria-label={t`${month}月を保存`}
                  >
                    {exportingMonth === month ? (
                      <Loader2Icon className="size-4 animate-spin" />
                    ) : (
                      <DownloadIcon className="size-4" />
                    )}
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem onSelect={() => exportMonth(month, "png")}>
                    {t`PNG で保存`}
                  </DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => exportMonth(month, "pdf")}>
                    {t`PDF を作る`}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        ))}
      </div>

      <p className="text-muted-foreground text-xs">
        {t`保存される画像は 2480×3508px（A4 縦・300dpi）です。祝日は法律の決まりから計算しているため、特別な祝日の変更には対応していません。カレンダーはこの端末の中で作られ、どこにも公開されません。保存したカレンダーもこの端末（ブラウザ）にだけ残り、ほかの端末には引き継がれません。`}
      </p>

      {editingMonth !== null && (
        <CalendarPageEditorDialog
          key={editingMonth}
          month={editingMonth}
          page={pages[editingMonth - 1]}
          showQrCode={showQrCode}
          showOfficialLogo={showOfficialLogo}
          candidates={candidatesOf(editingMonth, 1)}
          onChange={(page) => updatePage(editingMonth, page)}
          onApplyToAll={() => applyToAll(pages[editingMonth - 1])}
          onClose={() => setEditingMonth(null)}
        />
      )}

      {pdf !== null && (
        <CalendarPdfDialog
          pdf={pdf}
          onClose={() => {
            // 新しいタブで開いた・保存している途中かもしれないので、少し待ってから捨てる
            revokeObjectUrlLater(pdf.url)
            setPdf(null)
          }}
        />
      )}
    </div>
  )
}
