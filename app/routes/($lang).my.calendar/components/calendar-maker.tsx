import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { zipSync } from "fflate"
import {
  CalendarDaysIcon,
  ChevronLeftIcon,
  DownloadIcon,
  ImageIcon,
  Loader2Icon,
  ShuffleIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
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
import { CalendarMonthPreview } from "~/routes/($lang).my.calendar/components/calendar-month-preview"
import {
  type CalendarWork,
  calendarWorksQuery,
} from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import { CalendarWorkPickerDialog } from "~/routes/($lang).my.calendar/components/calendar-work-picker-dialog"
import type { WeekStart } from "~/routes/($lang).my.calendar/utils/calendar-month-grid"
import { calendarWorksWhere } from "~/routes/($lang).my.calendar/utils/calendar-works-where"
import {
  type CalendarImageFit,
  type CalendarPageOptions,
  renderCalendarPage,
} from "~/routes/($lang).my.calendar/utils/draw-calendar-page"
import { loadCalendarImage } from "~/routes/($lang).my.calendar/utils/load-calendar-image"

const MONTHS = Array.from({ length: 12 }, (_, index) => index + 1)

/**
 * 最初に選ぶ年（10 月以降は来年）
 */
function getDefaultYear(now = new Date()): number {
  return now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear()
}

/**
 * 作品を 12 か月に割り当てる（12 件より少ないときは繰り返す）
 */
function assignWorks(works: CalendarWork[]): (CalendarWork | null)[] {
  return MONTHS.map((_, index) =>
    works.length === 0 ? null : works[index % works.length],
  )
}

const fileNameOf = (year: number, month: number) =>
  `Calendar_${year}_${String(month).padStart(2, "0")}.png`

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

/**
 * 原寸（2480×3508）の版下を元の絵で描いて PNG にする
 */
async function renderFullSizePng(
  options: Omit<CalendarPageOptions, "image" | "imageWidth" | "imageHeight">,
  work: CalendarWork | null,
): Promise<Blob> {
  let image: ImageBitmap | null = null
  const canvas = document.createElement("canvas")
  try {
    if (work !== null) {
      try {
        image = await loadCalendarImage(work.imageURL)
      } catch {
        // 元の絵が読めないときはサムネイル（大）で描く
        image = await loadCalendarImage(work.largeThumbnailImageURL)
      }
    }
    renderCalendarPage(canvas, {
      ...options,
      image,
      imageWidth: image?.width ?? 0,
      imageHeight: image?.height ?? 0,
    })
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/png"),
    )
    if (blob === null) throw new Error("PNG を作れませんでした")
    return blob
  } finally {
    image?.close()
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
  const [year, setYear] = useState(getDefaultYear)
  const [weekStart, setWeekStart] = useState<WeekStart>("SUNDAY")
  const [fit, setFit] = useState<CalendarImageFit>("AUTO")
  const [showCaption, setShowCaption] = useState(false)
  const [assignments, setAssignments] = useState<(CalendarWork | null)[]>(() =>
    MONTHS.map(() => null),
  )
  const [isInitialized, setIsInitialized] = useState(false)
  const [pickerMonth, setPickerMonth] = useState<number | null>(null)
  const [exportingMonth, setExportingMonth] = useState<number | null>(null)
  const [zipProgress, setZipProgress] = useState<number | null>(null)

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

  // 最初は、いいねが多い作品から順に 1 月〜12 月へ入れておく
  useEffect(() => {
    if (isInitialized || data === undefined) return
    setAssignments(assignWorks(data.works.slice(0, 12)))
    setIsInitialized(true)
  }, [data, isInitialized])

  const shuffle = () => {
    const pool = [...topWorks]
    for (let index = pool.length - 1; index > 0; index--) {
      const swap = Math.floor(Math.random() * (index + 1))
      ;[pool[index], pool[swap]] = [pool[swap], pool[index]]
    }
    setAssignments(assignWorks(pool.slice(0, 12)))
  }

  const pageOptions = (month: number) => ({
    year,
    month,
    weekStart,
    fit,
    caption: showCaption ? (assignments[month - 1]?.title ?? null) : null,
    placeholder: t`作品を選んでください`,
  })

  const isBusy = exportingMonth !== null || zipProgress !== null

  const downloadMonth = async (month: number) => {
    setExportingMonth(month)
    try {
      const blob = await renderFullSizePng(
        pageOptions(month),
        assignments[month - 1],
      )
      saveBlob(blob, fileNameOf(year, month))
    } catch {
      toast(t`画像を作れませんでした。時間をおいてもう一度お試しください`)
    } finally {
      setExportingMonth(null)
    }
  }

  const downloadZip = async () => {
    setZipProgress(0)
    try {
      const files: Record<string, [Uint8Array, { level: 0 }]> = {}
      for (const month of MONTHS) {
        const blob = await renderFullSizePng(
          pageOptions(month),
          assignments[month - 1],
        )
        // PNG はもう圧縮されているので ZIP では圧縮しない
        files[fileNameOf(year, month)] = [
          new Uint8Array(await blob.arrayBuffer()),
          { level: 0 },
        ]
        setZipProgress(month)
      }
      // Blob に渡せる ArrayBuffer の型にする（fflate は ArrayBufferLike で返す）
      const zipped = new Uint8Array(zipSync(files))
      saveBlob(
        new Blob([zipped], { type: "application/zip" }),
        `Calendar_${year}.zip`,
      )
    } catch {
      toast(t`画像を作れませんでした。時間をおいてもう一度お試しください`)
    } finally {
      setZipProgress(null)
    }
  }

  const years = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2]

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
          {t`自分の作品を載せた年間カレンダー（A4 縦・300dpi、12 か月分）を作れます。祝日入りで、そのまま印刷できる PNG で保存できます。`}
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-4 rounded-lg border p-4">
        <div className="space-y-1">
          <Label>{t`年`}</Label>
          <Select
            value={String(year)}
            onValueChange={(value) => setYear(Number(value))}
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
              if (value === "SUNDAY" || value === "MONDAY") setWeekStart(value)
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
        <div className="space-y-1">
          <Label>{t`絵の入れ方`}</Label>
          <Select
            value={fit}
            onValueChange={(value) => {
              if (
                value === "AUTO" ||
                value === "COVER" ||
                value === "CONTAIN"
              ) {
                setFit(value)
              }
            }}
          >
            <SelectTrigger className="w-44">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="AUTO">{t`おまかせ`}</SelectItem>
              <SelectItem value="COVER">{t`枠いっぱいに切り抜く`}</SelectItem>
              <SelectItem value="CONTAIN">{t`絵の全体を入れる`}</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex h-10 items-center gap-2">
          <Switch
            id="calendar-caption"
            checked={showCaption}
            onCheckedChange={setShowCaption}
          />
          <Label htmlFor="calendar-caption">{t`作品のタイトルを入れる`}</Label>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <Button
            variant="secondary"
            onClick={shuffle}
            disabled={topWorks.length === 0 || isBusy}
          >
            <ShuffleIcon className="mr-1 size-4" />
            {t`作品を入れ替える`}
          </Button>
          <Button onClick={downloadZip} disabled={isBusy || loading}>
            {zipProgress !== null ? (
              <Loader2Icon className="mr-1 size-4 animate-spin" />
            ) : (
              <DownloadIcon className="mr-1 size-4" />
            )}
            {zipProgress !== null
              ? t`作成中 ${zipProgress}/12`
              : t`12か月分をZIPで保存`}
          </Button>
        </div>
      </div>

      {isInitialized && topWorks.length === 0 && (
        <p className="rounded-lg border border-dashed p-6 text-center text-muted-foreground text-sm">
          {t`カレンダーに入れられる作品がまだありません。画像の作品（全年齢・R15）を投稿すると使えます。`}
        </p>
      )}

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
        {MONTHS.map((month) => (
          <div key={month} className="flex flex-col gap-2">
            <CalendarMonthPreview
              year={year}
              month={month}
              weekStart={weekStart}
              fit={fit}
              showCaption={showCaption}
              work={assignments[month - 1]}
              placeholder={t`作品を選んでください`}
              loadingText={t`読み込み中…`}
            />
            <div className="flex gap-1">
              <Button
                variant="secondary"
                size="sm"
                className="flex-1"
                onClick={() => setPickerMonth(month)}
                disabled={isBusy}
              >
                <ImageIcon className="mr-1 size-4" />
                {t`${month}月の作品`}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => downloadMonth(month)}
                disabled={isBusy}
                aria-label={t`${month}月を PNG で保存`}
              >
                {exportingMonth === month ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : (
                  <DownloadIcon className="size-4" />
                )}
              </Button>
            </div>
          </div>
        ))}
      </div>

      <p className="text-muted-foreground text-xs">
        {t`保存される画像は 2480×3508px（A4 縦・300dpi）です。祝日は法律の決まりから計算しているため、特別な祝日の変更には対応していません。カレンダーはこの端末の中で作られ、どこにも公開されません。`}
      </p>

      {pickerMonth !== null && (
        <CalendarWorkPickerDialog
          isOpen={pickerMonth !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setPickerMonth(null)
          }}
          month={pickerMonth}
          selectedWorkId={assignments[pickerMonth - 1]?.id ?? null}
          onSelect={(work) => {
            const month = pickerMonth
            setAssignments((previous) =>
              previous.map((current, index) =>
                index === month - 1 ? work : current,
              ),
            )
          }}
        />
      )}
    </div>
  )
}
