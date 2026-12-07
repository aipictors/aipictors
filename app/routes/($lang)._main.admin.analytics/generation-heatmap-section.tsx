import { useState } from "react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import { countryName, formatCount, formatPercent } from "./analytics-data"
import { GenerationLoadChart } from "./generation-load-chart"

const CARD =
  "rounded-2xl border-white/10 bg-white/5 text-slate-100 shadow-none sm:rounded-[28px]"

/** aipictors-api の /internal/analytics/generation-heatmap（曜日×時間は JST、日曜が 0） */
export type GenerationHeatmapResponse = {
  span: number
  from: string
  to: string
  days: number[]
  average: Record<HeatmapView, number[][]>
  totals: { all: number; jp: number; overseas: number; unknown: number }
  countries: { code: string; n: number }[]
  /** 待ちの件数（5 分ごとの記録の曜日×時間の平均、記録の無い時は null。2026-12-07 から） */
  queue?: {
    waiting: (number | null)[][]
    paid: (number | null)[][]
    free: (number | null)[][]
    oldestSec: (number | null)[][]
    peak: (number | null)[][]
    /** 動いていた生成機の平均台数（2026-12-07 夕方から。それより前の時は null） */
    gpus?: (number | null)[][]
    samples: number
    from: string | null
  } | null
}

type HeatmapView = "all" | "jp" | "overseas"

const VIEWS: { id: HeatmapView; label: string; color: string }[] = [
  { id: "all", label: "全体", color: "192, 132, 252" },
  { id: "jp", label: "日本", color: "244, 114, 182" },
  { id: "overseas", label: "海外", color: "56, 189, 248" },
]

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"]
/** 月曜始まりで並べる */
const ROW_ORDER = [1, 2, 3, 4, 5, 6, 0]
const HOURS = Array.from({ length: 24 }, (_, h) => h)

const mean = (values: number[]) =>
  values.length > 0 ? values.reduce((a, b) => a + b, 0) / values.length : 0

/** 記録のある曜日だけの平均（どれも無ければ null） */
const meanOrNull = (values: (number | null)[]) => {
  const known = values.filter((v): v is number => v !== null)
  return known.length > 0 ? mean(known) : null
}

/** 折れ線で見る日: 平日・土日・各曜日 */
const LINE_DAYS: { id: string; label: string; weekdays: number[] }[] = [
  { id: "weekday", label: "平日", weekdays: [1, 2, 3, 4, 5] },
  { id: "weekend", label: "土日", weekdays: [6, 0] },
  ...ROW_ORDER.map((wd) => ({
    id: `wd${wd}`,
    label: WEEKDAYS[wd],
    weekdays: [wd],
  })),
]

const round = (value: number) =>
  value >= 10 ? Math.round(value).toString() : value.toFixed(1)

/**
 * 生成のリクエスト数の曜日×時間の分布（1 時間あたりの平均）。全体・日本・海外を切り替える。
 * 下に平日・土日の平均の行。色の濃さは表示中の表の最大に対する割合
 */
export function GenerationHeatmapSection(props: {
  data: GenerationHeatmapResponse | null | undefined
}) {
  const [view, setView] = useState<HeatmapView>("all")
  const [lineDay, setLineDay] = useState("weekday")
  const data = props.data
  if (!data) {
    return (
      <Card className={CARD}>
        <CardHeader>
          <CardTitle className="text-base">
            生成のリクエスト（曜日 × 時間）
          </CardTitle>
          <CardDescription className="text-slate-400">
            読み込めませんでした。時間をおいて開き直してください。
          </CardDescription>
        </CardHeader>
      </Card>
    )
  }

  const grid = data.average[view]
  const weekday = HOURS.map((h) =>
    mean([1, 2, 3, 4, 5].map((wd) => grid[wd][h])),
  )
  const weekend = HOURS.map((h) => mean([6, 0].map((wd) => grid[wd][h])))
  const max = Math.max(1, ...grid.flat(), ...weekday, ...weekend)
  const color = VIEWS.find((v) => v.id === view)?.color ?? VIEWS[0].color
  const perDay = (wd: number) => grid[wd].reduce((a, b) => a + b, 0)
  const peak = ROW_ORDER.flatMap((wd) =>
    HOURS.map((h) => ({ wd, h, value: grid[wd][h] })),
  ).sort((a, b) => b.value - a.value)[0]
  const known = data.totals.jp + data.totals.overseas

  const row = (label: string, values: number[], key: string) => (
    <tr key={key}>
      <th className="sticky left-0 z-10 bg-slate-950/90 pr-2 text-right font-normal text-slate-300 text-xs">
        {label}
      </th>
      {values.map((value, h) => (
        <td key={HOURS[h]} className="p-[1px]">
          <div
            title={`${label} ${h}時台: 平均 ${round(value)} 回/時`}
            className="flex h-7 items-center justify-center rounded-[4px] text-[10px] tabular-nums"
            style={{
              backgroundColor: `rgba(${color}, ${value > 0 ? 0.08 + (value / max) * 0.85 : 0.03})`,
              color: value / max > 0.55 ? "#0f172a" : "#cbd5e1",
            }}
          >
            {value > 0 ? round(value) : ""}
          </div>
        </td>
      ))}
    </tr>
  )

  return (
    <Card className={CARD}>
      <CardHeader className="space-y-2">
        <CardTitle className="text-base">
          生成のリクエスト（曜日 × 時間）
        </CardTitle>
        <CardDescription className="text-slate-400">
          {data.from} 〜 {data.to}（直近 {data.span} 日、記録は 11/27 から）の 1
          時間あたりの平均リクエスト数（日本時間）。生成画面で依頼が受け付けられた回数で、
          枚数ではありません。国はアクセス元の IP から（操作の記録）。
        </CardDescription>
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              onClick={() => setView(v.id)}
              className={`rounded-full border px-3 py-1 text-xs transition ${
                view === v.id
                  ? "border-white/40 bg-white/15 text-white"
                  : "border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              {v.label}
              <span className="ml-1 text-slate-400">
                {formatCount(data.totals[v.id])}
              </span>
            </button>
          ))}
          {known > 0 && (
            <span className="text-slate-400 text-xs">
              日本 {formatPercent(data.totals.jp, known)}・海外{" "}
              {formatPercent(data.totals.overseas, known)}
            </span>
          )}
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-separate border-spacing-0">
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-slate-950/90" />
                {HOURS.map((h) => (
                  <th
                    key={h}
                    className="pb-1 font-normal text-[10px] text-slate-400"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROW_ORDER.map((wd) => row(WEEKDAYS[wd], grid[wd], `wd${wd}`))}
              <tr>
                <td colSpan={25} className="h-2" />
              </tr>
              {row("平日", weekday, "weekday")}
              {row("土日", weekend, "weekend")}
            </tbody>
          </table>
        </div>

        <LoadComparison
          data={data}
          view={view}
          lineDay={lineDay}
          onLineDay={setLineDay}
        />

        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <div className="space-y-1">
            <p className="text-slate-400 text-xs">1 日あたりの平均（曜日別）</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {ROW_ORDER.map((wd) => (
                <span key={wd} className="tabular-nums">
                  {WEEKDAYS[wd]} {formatCount(perDay(wd))}
                </span>
              ))}
            </div>
            {peak && peak.value > 0 && (
              <p className="text-slate-400 text-xs">
                いちばん多い時間: {WEEKDAYS[peak.wd]}曜 {peak.h}時台（平均{" "}
                {round(peak.value)} 回/時）
              </p>
            )}
          </div>
          <div className="space-y-1">
            <p className="text-slate-400 text-xs">国別（期間の合計）</p>
            <div className="flex flex-wrap gap-x-3 gap-y-1">
              {data.countries.slice(0, 10).map((c) => (
                <span key={c.code} className="tabular-nums">
                  {countryName(c.code)} {formatCount(c.n)}
                </span>
              ))}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}

/** 時間ごとのリクエスト数（左）と待ちの件数（右）の折れ線。平日・土日・曜日を選ぶ */
function LoadComparison(props: {
  data: GenerationHeatmapResponse
  view: HeatmapView
  lineDay: string
  onLineDay: (id: string) => void
}) {
  const day = LINE_DAYS.find((d) => d.id === props.lineDay) ?? LINE_DAYS[0]
  const requests = props.data.average[props.view]
  const queue = props.data.queue
  const at = (grid: (number | null)[][] | undefined, h: number) =>
    grid ? meanOrNull(day.weekdays.map((wd) => grid[wd][h])) : null
  const color = VIEWS.find((v) => v.id === props.view)?.color ?? VIEWS[0].color
  const viewLabel = VIEWS.find((v) => v.id === props.view)?.label ?? "全体"
  return (
    <div className="space-y-3 rounded-2xl border border-white/10 bg-black/10 p-3 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-sm">
          リクエスト数・待ちの件数・生成機の台数（時間ごと）
        </p>
        <div className="flex flex-wrap gap-1">
          {LINE_DAYS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => props.onLineDay(d.id)}
              className={`rounded-full border px-2.5 py-0.5 text-xs transition ${
                d.id === day.id
                  ? "border-white/40 bg-white/15 text-white"
                  : "border-white/10 text-slate-300 hover:bg-white/10"
              }`}
            >
              {d.label}
            </button>
          ))}
        </div>
      </div>
      <GenerationLoadChart
        lines={[
          {
            label: `リクエスト数/時（${viewLabel}）`,
            color: `rgb(${color})`,
            values: HOURS.map((h) =>
              meanOrNull(day.weekdays.map((wd) => requests[wd][h])),
            ),
          },
          {
            label: "待ちの件数（平均）",
            color: "#fb923c",
            right: true,
            values: HOURS.map((h) => at(queue?.waiting, h)),
          },
          {
            label: "うち有料",
            color: "#facc15",
            right: true,
            dashed: true,
            values: HOURS.map((h) => at(queue?.paid, h)),
          },
          {
            label: "動いている生成機（台）",
            color: "#34d399",
            right: true,
            values: HOURS.map((h) => at(queue?.gpus, h)),
          },
        ]}
      />
      <p className="text-slate-400 text-xs">
        待ちの件数は 5
        分ごとに数えた「順番待ち」の件数の平均（生成中は含まない、日本・海外の区別なし）。生成機の台数は同じ
        5 分ごとに数えた、依頼を受けている GPU
        の台数の平均（右の目盛り。準備中・止める途中の台は含まない、12/7
        夕方から）。
        {queue?.from
          ? `記録は ${queue.from} から（${formatCount(queue.samples)} 回分）。記録の無い時間は線が切れます。日がたつほど正確になります。`
          : "記録を始めたばかりで、まだ数字がありません。"}
      </p>
    </div>
  )
}
