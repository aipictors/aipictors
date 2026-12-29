import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { gql, useLazyQuery, useMutation, useQuery } from "@apollo/client/index"
import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  addDays,
  addMonths,
  format,
  isBefore,
  parseISO,
  startOfDay,
  startOfMonth,
} from "date-fns"
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckCircle2Icon,
  ChevronLeftIcon,
  ChevronRightIcon,
  HeartIcon,
  Loader2Icon,
  PlusIcon,
  SendIcon,
} from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Avatar, AvatarFallback, AvatarImage } from "~/components/ui/avatar"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Switch } from "~/components/ui/switch"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useLocale } from "~/hooks/use-locale"
import { useContentText } from "~/hooks/use-content-text"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE, type SupportedLocale } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import { createCalendarCells } from "~/routes/($lang)._main.themes._index/utils/create-calendar-cells"
import { getJstDate } from "~/utils/jst-date"
import {
  toCalendarDateText,
  toWeekdayText,
} from "~/utils/to-calendar-date-text"

type MutationData = {
  createThemeProposal: {
    id: string
    title: string
    targetDate: string
  }
}

type DailyTheme = {
  id: string
  title: string
  enTitle: string | null
  dateText: string
  year: number
  month: number
  day: number
}

type DailyThemesQueryData = {
  dailyThemes: DailyTheme[]
}

type DuplicateCheckQueryData = {
  themeProposalDuplicateThemes: DailyTheme[]
}

type CalendarThemeProposal = {
  id: string
  inputTheme: string
  title: string
  enTitle: string
  targetDate: string
  status: string
  proposerUserId: string
  proposerName: string
  createdAt: number
  likesCount: number
  allowOtherDate: boolean
  note?: string | null
}

type CalendarThemeProposalsQueryData = {
  themeProposals: CalendarThemeProposal[]
}

type DayState = "official" | "open" | "proposed" | "adopted" | "closed"

/** 日付と曜日（日本語は「11月28日（土）」、英語は「Sat, 11/28」） */
const toDayLabel = (i18n: I18n, locale: SupportedLocale, dateText: string) => {
  const date = parseISO(dateText)
  const month = date.getMonth() + 1
  const day = date.getDate()
  const weekDayText = toWeekdayText(locale, date)
  return i18n._(msg`${month}月${day}日（${weekDayText}）`)
}

type CalendarDay = {
  day: number
  dateText: string
  theme?: DailyTheme
  proposals: CalendarThemeProposal[]
  state: DayState
  /** 提案できる最後の日より先（まだ受付前） */
  isTooLate: boolean
  isSelectable: boolean
}

const PICTOR_CHAN_ICON_URL = "https://assets.aipictors.com/pictorchanicon.webp"

const MAX_THEME_LENGTH = 80

/** お題の日の何日前に提案を締め切って選ぶか（aipictors-system の THEME_PROPOSAL_DEADLINE_DAYS と同じ） */
const THEME_PROPOSAL_DEADLINE_DAYS = 30

/** 何か月先の日まで提案できるか（aipictors-system の THEME_PROPOSAL_MAX_MONTHS_AHEAD と同じ） */
const THEME_PROPOSAL_MAX_MONTHS_AHEAD = 3

export default function NewThemeProposalPage() {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const content = useContentText()
  const navigate = useNavigate()
  const authContext = useContext(AuthContext)
  const today = startOfDay(getJstDate(new Date()))
  const minimumProposalDate = addDays(today, THEME_PROPOSAL_DEADLINE_DAYS + 1)
  const maximumProposalDate = addMonths(today, THEME_PROPOSAL_MAX_MONTHS_AHEAD)
  const [date, setDate] = useState(format(minimumProposalDate, "yyyy-MM-dd"))
  const [theme, setTheme] = useState("")
  const [allowOtherDate, setAllowOtherDate] = useState(true)
  const [note, setNote] = useState("")
  const [isNoteOpen, setIsNoteOpen] = useState(false)
  const [visibleMonth, setVisibleMonth] = useState(
    startOfMonth(minimumProposalDate),
  )
  const [focusedDate, setFocusedDate] = useState<string | null>(null)
  const [checkedTheme, setCheckedTheme] = useState<string | null>(null)
  const [hasPickedDate, setHasPickedDate] = useState(false)

  const [createThemeProposal, { loading }] = useMutation<MutationData>(
    CreateThemeProposalMutation,
  )
  const { data: calendarData, loading: isCalendarLoading } =
    useQuery<DailyThemesQueryData>(DailyThemesQuery, {
      variables: {
        offset: 0,
        limit: 62,
        where: {
          year: visibleMonth.getFullYear(),
          month: visibleMonth.getMonth() + 1,
          orderBy: "DATE_STARTED",
          sort: "ASC",
        },
      },
      fetchPolicy: "cache-and-network",
    })
  const { data: proposalCalendarData, loading: isProposalCalendarLoading } =
    useQuery<CalendarThemeProposalsQueryData>(CalendarThemeProposalsQuery, {
      variables: {
        offset: 0,
        limit: 200,
        year: visibleMonth.getFullYear(),
        month: visibleMonth.getMonth() + 1,
      },
      fetchPolicy: "cache-and-network",
    })
  const [runDuplicateCheck, duplicateCheck] =
    useLazyQuery<DuplicateCheckQueryData>(ThemeProposalDuplicateThemesQuery, {
      fetchPolicy: "no-cache",
    })

  const trimmedTheme = theme.trim()

  // 重複チェックは入力が止まったら自動で行う
  useEffect(() => {
    if (trimmedTheme.length < 2 || authContext.isNotLoggedIn) {
      return
    }
    const timeoutId = window.setTimeout(() => {
      void runDuplicateCheck({ variables: { theme: trimmedTheme } }).then(
        () => {
          setCheckedTheme(trimmedTheme)
        },
      )
    }, 700)
    return () => window.clearTimeout(timeoutId)
  }, [trimmedTheme, authContext.isNotLoggedIn])

  const dailyThemes = calendarData?.dailyThemes ?? []
  const monthThemeProposals = proposalCalendarData?.themeProposals ?? []
  const isDuplicateResultFresh = checkedTheme === trimmedTheme
  const duplicateThemes = isDuplicateResultFresh
    ? (duplicateCheck.data?.themeProposalDuplicateThemes ?? [])
    : []

  const proposalsByDate = monthThemeProposals.reduce((map, proposal) => {
    const items = map.get(proposal.targetDate) ?? []
    items.push(proposal)
    map.set(proposal.targetDate, items)
    return map
  }, new Map<string, CalendarThemeProposal[]>())

  const cells = createCalendarCells(
    visibleMonth.getFullYear(),
    visibleMonth.getMonth() + 1,
  )

  const calendarDays: Array<CalendarDay | null> = cells.map((day) => {
    if (day === null) {
      return null
    }
    const cellDate = new Date(
      visibleMonth.getFullYear(),
      visibleMonth.getMonth(),
      day,
    )
    const dateText = format(cellDate, "yyyy-MM-dd")
    const proposals = proposalsByDate.get(dateText) ?? []
    const isAdopted = proposals.some((item) => item.status === "ADOPTED")
    const isTooEarly = isBefore(cellDate, minimumProposalDate)
    const isTooLate = isBefore(maximumProposalDate, cellDate)
    const themeForDay = dailyThemes.find((item) => item.dateText === dateText)
    const state: DayState = isTooEarly
      ? themeForDay
        ? "official"
        : "closed"
      : isAdopted
        ? "adopted"
        : isTooLate
          ? "closed"
          : proposals.some((item) => item.status === "PENDING")
            ? "proposed"
            : "open"
    return {
      day,
      dateText,
      theme: themeForDay,
      proposals,
      state,
      isTooLate,
      isSelectable: !isTooEarly && !isTooLate && !isAdopted,
    }
  })

  const selectableDays = calendarDays.filter(
    (item): item is CalendarDay => item !== null && item.isSelectable,
  )

  // まだ誰も提案していない日（すぐ選べるように上に出す）
  const openDays = selectableDays
    .filter((item) => item.state === "open")
    .slice(0, 6)

  const isMonthLoaded =
    calendarData !== undefined &&
    proposalCalendarData !== undefined &&
    !isCalendarLoading &&
    !isProposalCalendarLoading

  // 先の日まで採用が決まっていることが多いので、最初は空いている一番早い日を選んでおく
  // （この月に選べる日が無ければ次の月を見る。提案できる最後の月で止める）
  useEffect(() => {
    if (hasPickedDate || !isMonthLoaded) {
      return
    }
    const firstDay =
      selectableDays.find((item) => item.state === "open") ?? selectableDays[0]
    if (firstDay) {
      setDate(firstDay.dateText)
      setHasPickedDate(true)
      return
    }
    if (visibleMonth < startOfMonth(maximumProposalDate)) {
      setVisibleMonth(addMonths(visibleMonth, 1))
    }
  }, [hasPickedDate, isMonthLoaded, visibleMonth])

  const selectedProposals = proposalsByDate.get(date) ?? []
  const selectedDateIsAdopted = selectedProposals.some(
    (item) => item.status === "ADOPTED",
  )
  const focusedDay =
    calendarDays.find((item) => item?.dateText === (focusedDate ?? date)) ??
    null

  const isFormDisabled = authContext.isNotLoggedIn || loading

  const canSubmit =
    !isFormDisabled &&
    hasPickedDate &&
    trimmedTheme.length > 0 &&
    !selectedDateIsAdopted

  const selectDate = (value: string) => {
    setDate(value)
    setFocusedDate(value)
    setHasPickedDate(true)
  }

  const onSubmit = async () => {
    if (!canSubmit) {
      return
    }

    try {
      await createThemeProposal({
        variables: {
          date: date,
          theme: trimmedTheme,
          allowOtherDate: allowOtherDate,
          note: note.trim().length > 0 ? note.trim() : undefined,
        },
      })
      toast(tl`提案を送りました！`)
      navigate("/themes/proposals/mine")
    } catch (error) {
      toast.error(
        toDisplayErrorMessage(error, tl`送信できませんでした`),
      )
    }
  }

  const dateLabel = toDayLabel(i18n, locale, date)
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  // 英語の文は日付をそのまま（yyyy-MM-dd）出す
  const proposalDateText = isDefaultLocale ? dateLabel : date
  const visibleMonthText = format(
    visibleMonth,
    isDefaultLocale ? "yyyy年M月" : "MMM yyyy",
  )

  const submitPanel = (
    <div className="space-y-3 rounded-3xl border bg-card p-4 shadow-sm">
      <div className="flex items-start gap-3">
        <Avatar className="size-10 shrink-0">
          <AvatarImage src={PICTOR_CHAN_ICON_URL} alt="" />
          <AvatarFallback>{tl`ぴ`}</AvatarFallback>
        </Avatar>
        <p className="min-w-0 rounded-2xl rounded-tl-sm bg-muted px-3 py-2 text-sm">
          {trimmedTheme.length > 0
            ? tl`${proposalDateText}のお題に「${trimmedTheme}」だね！`
            : tl`どんなお題にする？上で入力してね`}
        </p>
      </div>
      {authContext.isNotLoggedIn ? (
        <LoginDialogButton
          label={tl({
            message: `ログインして提案する`,
            context: "Sign in to propose",
          })}
          isWidthFull={true}
        />
      ) : (
        <Button
          size="lg"
          onClick={onSubmit}
          disabled={!canSubmit}
          className="h-12 w-full rounded-full bg-linear-to-r from-orange-500 to-rose-500 font-bold text-base text-white shadow-md hover:opacity-95"
        >
          {loading ? (
            <Loader2Icon className="mr-2 size-5 animate-spin" />
          ) : (
            <SendIcon className="mr-2 size-5" />
          )}
          {loading ? tl`送信中` : tl`この内容で提案する`}
        </Button>
      )}
      <p className="text-center text-muted-foreground text-xs">
        {tl`同じ月のお題は1人5件まで提案できます。同じ月に3件採用された方は、ほかの方の案がある日はその案に譲ります。`}
      </p>
    </div>
  )

  return (
    <div className="space-y-5 pb-16">
      <div className="space-y-3">
        <Link
          to="/themes/proposals"
          className="inline-flex items-center gap-1 text-muted-foreground text-sm hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" />
          {tl`みんなの提案`}
        </Link>
        <div>
          <h1 className="font-black text-2xl md:text-3xl">
            {tl`お題を提案する`}
          </h1>
          <p className="text-muted-foreground text-sm">
            {tl`31日後〜3か月先のお題を提案できます。お題の日の30日前に締め切り、それまでに出た案の中から、いいねがいちばん多い案を採用します。採用されると、お題ページにあなたの名前が載ります。`}
          </p>
        </div>
      </div>

      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <div className="space-y-4">
          <StepCard step={1} title={tl`どんなお題？`}>
            <Input
              id="proposal-theme"
              value={theme}
              onChange={(event) =>
                setTheme(event.target.value.slice(0, MAX_THEME_LENGTH))
              }
              disabled={isFormDisabled}
              placeholder={tl`例: 雨上がりの商店街`}
              aria-label={tl`お題`}
              className="h-14 rounded-2xl text-lg"
            />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <DuplicateStatus
                theme={trimmedTheme}
                isChecking={
                  duplicateCheck.loading ||
                  (trimmedTheme.length >= 2 && !isDuplicateResultFresh)
                }
                isChecked={isDuplicateResultFresh}
                error={
                  duplicateCheck.error
                    ? toDisplayErrorMessage(duplicateCheck.error)
                    : null
                }
                duplicates={duplicateThemes}
                isLoggedOut={authContext.isNotLoggedIn}
              />
              <span className="ml-auto text-muted-foreground">
                {theme.length}/{MAX_THEME_LENGTH}
              </span>
            </div>
            <p className="text-muted-foreground text-xs">
              {tl`日本語でも英語でもOK。送信後にタイトルを整えて翻訳します。`}
            </p>
          </StepCard>

          <StepCard step={2} title={tl`いつのお題？`}>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-linear-to-r from-orange-50 to-rose-50 px-4 py-3 dark:from-orange-950/30 dark:to-rose-950/30">
              <div>
                <p className="text-muted-foreground text-xs">
                  {tl`選んでいる日`}
                </p>
                {hasPickedDate ? (
                  <p className="font-bold text-xl">{dateLabel}</p>
                ) : (
                  <p className="flex items-center gap-2 py-1 text-muted-foreground text-sm">
                    <Loader2Icon className="size-4 animate-spin" />
                    {tl`空いている日を探しています`}
                  </p>
                )}
              </div>
              {selectedProposals.length > 0 && !selectedDateIsAdopted && (
                <span className="rounded-full bg-amber-100 px-2.5 py-1 text-amber-800 text-xs dark:bg-amber-950 dark:text-amber-200">
                  {tl`ほかに${selectedProposals.length}件の提案`}
                </span>
              )}
            </div>
            {hasPickedDate && selectedDateIsAdopted && (
              <p className="flex items-center gap-1.5 text-destructive text-sm">
                <AlertTriangleIcon className="size-4" />
                {tl`この日はもうお題が決まっています。別の日を選んでください。`}
              </p>
            )}
            {openDays.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-muted-foreground text-xs">
                  {tl`まだ提案がない日`}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {openDays.map((item) => (
                    <button
                      key={item.dateText}
                      type="button"
                      onClick={() => selectDate(item.dateText)}
                      aria-pressed={item.dateText === date}
                      className={cn(
                        "rounded-full border px-3 py-1 text-sm transition",
                        item.dateText === date
                          ? "border-orange-500 bg-orange-500 font-semibold text-white"
                          : "border-emerald-300 bg-emerald-50 text-emerald-800 hover:border-emerald-500 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200",
                      )}
                    >
                      {`${format(parseISO(item.dateText), "M/d")} (${toWeekdayText(locale, parseISO(item.dateText))})`}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <p className="text-muted-foreground text-xs">
              {tl`カレンダーからも選べます。`}
            </p>
            <label
              htmlFor="proposal-allow-other-date"
              className="flex cursor-pointer items-center justify-between gap-3 rounded-2xl border px-4 py-3"
            >
              <span>
                <span className="block font-medium text-sm">
                  {tl`ほかの日でもOK`}
                </span>
                <span className="block text-muted-foreground text-xs">
                  {tl`この日に選ばれなくても、空いている別の日の候補にします`}
                </span>
              </span>
              <Switch
                id="proposal-allow-other-date"
                checked={allowOtherDate}
                onCheckedChange={setAllowOtherDate}
                disabled={isFormDisabled}
              />
            </label>
          </StepCard>

          <StepCard step={3} title={tl`ひとこと`} optionalLabel={tl`任意`}>
            {isNoteOpen || note.length > 0 ? (
              <>
                <Textarea
                  id="proposal-note"
                  placeholder={tl`例: 秋っぽい雰囲気で。人物なしでも参加しやすいと思います`}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  disabled={isFormDisabled}
                  rows={3}
                  maxLength={500}
                  aria-label={tl({ message: `ひとこと`, context: "Note" })}
                  className="rounded-2xl"
                />
                <p className="text-muted-foreground text-xs">
                  {tl`込めた思いや、描くときのヒントを書けます。お題ページにも表示されます。`}
                </p>
              </>
            ) : (
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-2xl border-dashed"
                onClick={() => setIsNoteOpen(true)}
                disabled={isFormDisabled}
              >
                <PlusIcon className="mr-1 size-4" />
                {tl`意図やヒントを書く`}
              </Button>
            )}
          </StepCard>

          <div className="hidden lg:block">{submitPanel}</div>
        </div>

        <div className="space-y-4 lg:sticky lg:top-20">
          <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={tl`前の月`}
                onClick={() => setVisibleMonth(addMonths(visibleMonth, -1))}
              >
                <ChevronLeftIcon className="size-5" />
              </Button>
              <p className="flex items-center gap-2 font-bold text-lg">
                {visibleMonthText}
                {(isCalendarLoading || isProposalCalendarLoading) && (
                  <Loader2Icon className="size-4 animate-spin text-muted-foreground" />
                )}
              </p>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="rounded-full"
                aria-label={tl`次の月`}
                onClick={() => setVisibleMonth(addMonths(visibleMonth, 1))}
              >
                <ChevronRightIcon className="size-5" />
              </Button>
            </div>

            <div className="flex flex-wrap gap-x-3 gap-y-1 text-muted-foreground text-xs">
              <LegendDot className="bg-emerald-500" label={tl`提案できる`} />
              <LegendDot className="bg-amber-400" label={tl`提案あり`} />
              <LegendDot
                className="bg-rose-500"
                label={tl({ message: `決定`, context: "Decided" })}
              />
              <LegendDot
                className="bg-zinc-300 dark:bg-zinc-600"
                label={tl`公開中・受付前`}
              />
            </div>

            <div className="grid grid-cols-7 gap-1">
              {[
                tl({ message: `日`, context: "S" }),
                tl`月`,
                tl`火`,
                tl`水`,
                tl`木`,
                tl`金`,
                tl`土`,
              ].map((label, index) => (
                <div
                  // biome-ignore lint/suspicious/noArrayIndexKey: 曜日の見出し
                  key={index}
                  className={cn("pb-1 text-center font-semibold text-xs", {
                    "text-rose-500": index === 0,
                    "text-sky-500": index === 6,
                    "text-muted-foreground": index !== 0 && index !== 6,
                  })}
                >
                  {label}
                </div>
              ))}
              {calendarDays.map((item, index) => {
                if (item === null) {
                  // biome-ignore lint/suspicious/noArrayIndexKey: 空のマス
                  return <div key={`empty-${index}`} />
                }
                const isSelected = item.dateText === date
                const isFocused = item.dateText === focusedDay?.dateText
                const pendingCount = item.proposals.filter(
                  (proposal) => proposal.status === "PENDING",
                ).length
                return (
                  <button
                    key={item.dateText}
                    type="button"
                    onClick={() => {
                      if (item.isSelectable) {
                        selectDate(item.dateText)
                      } else {
                        setFocusedDate(item.dateText)
                      }
                    }}
                    aria-pressed={isSelected}
                    aria-label={toCalendarDateText(locale, {
                      month: parseISO(item.dateText).getMonth() + 1,
                      day: parseISO(item.dateText).getDate(),
                    })}
                    className={cn(
                      "relative flex h-14 flex-col items-center justify-start gap-0.5 overflow-hidden rounded-xl border p-1 text-left transition md:h-20 md:items-stretch md:p-1.5",
                      getDayClassName(item.state),
                      isSelected &&
                        "border-orange-500 bg-orange-500 text-white ring-2 ring-orange-300 hover:bg-orange-500 dark:ring-orange-700",
                      !isSelected && isFocused && "ring-2 ring-foreground/20",
                    )}
                  >
                    <span className="flex w-full items-center justify-center gap-1 md:justify-between">
                      <span className="font-bold text-sm">{item.day}</span>
                      <span
                        className={cn(
                          "size-1.5 rounded-full md:size-2",
                          isSelected ? "bg-white" : getDotClassName(item.state),
                        )}
                      />
                    </span>
                    <span
                      className={cn(
                        "hidden w-full text-[10px] leading-tight md:line-clamp-2",
                        isSelected ? "text-white/90" : "text-muted-foreground",
                      )}
                    >
                      {item.state === "official" && item.theme
                        ? (content.tag(item.theme.title, item.theme.enTitle) ??
                          "")
                        : item.state === "adopted"
                          ? (item.proposals.find(
                              (proposal) => proposal.status === "ADOPTED",
                            )?.inputTheme ?? "")
                          : pendingCount > 0
                            ? tl`${pendingCount}件`
                            : ""}
                    </span>
                    {pendingCount > 0 && (
                      <span
                        className={cn(
                          "text-[10px] leading-none md:hidden",
                          isSelected
                            ? "text-white"
                            : "text-amber-700 dark:text-amber-300",
                        )}
                      >
                        {pendingCount}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>

            {focusedDay && (
              <DayDetail
                day={focusedDay}
                isSelected={focusedDay.dateText === date}
                onSelect={() => selectDate(focusedDay.dateText)}
              />
            )}
          </section>
        </div>

        <div className="lg:hidden">{submitPanel}</div>
      </div>
    </div>
  )
}

function StepCard(props: {
  step: number
  title: string
  optionalLabel?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-3 rounded-3xl border bg-card p-4 shadow-sm md:p-5">
      <h2 className="flex items-center gap-2 font-bold text-base">
        <span className="flex size-7 items-center justify-center rounded-full bg-linear-to-br from-orange-400 to-rose-500 font-black text-sm text-white">
          {props.step}
        </span>
        {props.title}
        {props.optionalLabel && (
          <span className="font-normal text-muted-foreground text-xs">
            {props.optionalLabel}
          </span>
        )}
      </h2>
      {props.children}
    </section>
  )
}

function DuplicateStatus(props: {
  theme: string
  isChecking: boolean
  isChecked: boolean
  error: string | null
  duplicates: DailyTheme[]
  isLoggedOut: boolean
}) {
  const { t } = useLingui()

  if (props.theme.length < 2 || props.isLoggedOut) {
    return null
  }

  if (props.error) {
    return <span className="text-destructive">{props.error}</span>
  }

  if (props.isChecking || !props.isChecked) {
    return (
      <span className="inline-flex items-center gap-1 text-muted-foreground">
        <Loader2Icon className="size-3.5 animate-spin" />
        {t`過去のお題と比べています`}
      </span>
    )
  }

  if (props.duplicates.length === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
        <CheckCircle2Icon className="size-3.5" />
        {t`この1年で同じお題はありません`}
      </span>
    )
  }

  return (
    <div className="w-full space-y-1.5 rounded-2xl bg-amber-50 p-3 text-amber-900 dark:bg-amber-950/40 dark:text-amber-100">
      <p className="flex items-center gap-1 font-medium">
        <AlertTriangleIcon className="size-3.5" />
        {t`この1年で${props.duplicates.length}回出ています（このままでも送れます）`}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {props.duplicates.map((item) => (
          <Link
            key={item.id}
            to={`/themes/${item.year}/${item.month}/${item.day}`}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-full bg-white/80 px-2.5 py-0.5 hover:underline dark:bg-zinc-900/60"
          >
            {format(parseISO(item.dateText), "yyyy/M/d")}「{item.title}」
          </Link>
        ))}
      </div>
    </div>
  )
}

function DayDetail(props: {
  day: CalendarDay
  isSelected: boolean
  onSelect(): void
}) {
  const { t: tl, i18n } = useLingui()
  const locale = useLocale()
  const content = useContentText()

  const day = props.day
  const themeTitle = day.theme
    ? content.tag(day.theme.title, day.theme.enTitle)
    : null
  const deadlineText = format(
    addDays(parseISO(day.dateText), -(THEME_PROPOSAL_DEADLINE_DAYS + 1)),
    i18n.locale === DEFAULT_LOCALE ? "M月d日" : "MMM d",
  )

  const visibleProposals = day.proposals.filter(
    (item) => item.status !== "CANCELED",
  )

  return (
    <div className="space-y-2 rounded-2xl bg-muted/50 p-3">
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold">{toDayLabel(i18n, locale, day.dateText)}</p>
        {day.isSelectable && !props.isSelected && (
          <Button
            size="sm"
            className="h-8 rounded-full"
            onClick={props.onSelect}
          >
            {tl`この日にする`}
          </Button>
        )}
        {props.isSelected && (
          <span className="rounded-full bg-orange-500 px-2.5 py-0.5 font-semibold text-white text-xs">
            {tl`選択中`}
          </span>
        )}
      </div>

      {day.state === "official" && day.theme && (
        <Link
          to={`/themes/${day.theme.year}/${day.theme.month}/${day.theme.day}`}
          className="block text-sm hover:underline"
        >
          {tl`お題`}:{" "}
          {themeTitle !== null && (
            <span className="font-semibold">「{themeTitle}」</span>
          )}
        </Link>
      )}

      {day.state === "closed" && (
        <p className="text-muted-foreground text-sm">
          {day.isTooLate
            ? tl`この日はまだ受付前です（3か月先までの日を提案できます）`
            : tl`この日はもう締め切りました（31日後から提案できます）`}
        </p>
      )}

      {(day.state === "open" || day.state === "proposed") && (
        <p className="text-muted-foreground text-xs">
          {tl`${deadlineText}まで受付。それまでに出た案の中から、いいねがいちばん多い案を採用します`}
        </p>
      )}

      {day.state === "open" && (
        <p className="text-emerald-700 text-sm dark:text-emerald-300">
          {tl`まだ誰も提案していません。チャンス！`}
        </p>
      )}

      {visibleProposals.length > 0 && (
        <ul className="max-h-56 space-y-1.5 overflow-y-auto">
          {visibleProposals.map((proposal) => (
            <li
              key={proposal.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-background px-3 py-2 text-sm"
            >
              <span className="min-w-0">
                {content.tag(proposal.inputTheme, null) !== null && (
                  <span className="block truncate font-medium">
                    「{content.tag(proposal.inputTheme, null)}」
                  </span>
                )}
                <span className="block truncate text-muted-foreground text-xs">
                  {proposal.proposerName}
                  {proposal.status === "ADOPTED" && ` ・ ${tl`採用`}`}
                  {proposal.status === "REJECTED" && ` ・ ${tl`見送り`}`}
                </span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-0.5 text-muted-foreground text-xs">
                <HeartIcon className="size-3.5" />
                {proposal.likesCount}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function LegendDot(props: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className={cn("size-2 rounded-full", props.className)} />
      {props.label}
    </span>
  )
}

function getDayClassName(state: DayState) {
  switch (state) {
    case "open":
      return "border-emerald-200 bg-emerald-50/70 hover:border-emerald-400 dark:border-emerald-900 dark:bg-emerald-950/30"
    case "proposed":
      return "border-amber-200 bg-amber-50/70 hover:border-amber-400 dark:border-amber-900 dark:bg-amber-950/30"
    case "adopted":
      return "border-rose-200 bg-rose-50/60 dark:border-rose-900 dark:bg-rose-950/30"
    default:
      return "border-transparent bg-muted/40 text-muted-foreground"
  }
}

function getDotClassName(state: DayState) {
  switch (state) {
    case "open":
      return "bg-emerald-500"
    case "proposed":
      return "bg-amber-400"
    case "adopted":
      return "bg-rose-500"
    default:
      return "bg-zinc-300 dark:bg-zinc-600"
  }
}

const DailyThemesQuery = gql`
  query ProposalCalendarDailyThemes($offset: Int!, $limit: Int!, $where: DailyThemesWhereInput!) {
    dailyThemes(offset: $offset, limit: $limit, where: $where) {
      id
      title
      enTitle
      dateText
      year
      month
      day
    }
  }
`

const ThemeProposalDuplicateThemesQuery = gql`
  query ThemeProposalDuplicateThemes($theme: String!) {
    themeProposalDuplicateThemes(theme: $theme) {
      id
      title
      dateText
      year
      month
      day
    }
  }
`

const CalendarThemeProposalsQuery = gql`
  query ProposalCalendarThemeProposals($offset: Int!, $limit: Int!, $year: Int!, $month: Int!) {
    themeProposals(offset: $offset, limit: $limit, year: $year, month: $month) {
      id
      inputTheme
      title
      enTitle
      targetDate
      status
      proposerUserId
      proposerName
      createdAt
      likesCount
      allowOtherDate
      note
    }
  }
`

const CreateThemeProposalMutation = gql`
  mutation CreateThemeProposal($date: String!, $theme: String!, $allowOtherDate: Boolean, $note: String) {
    createThemeProposal(
      date: $date
      theme: $theme
      allowOtherDate: $allowOtherDate
      note: $note
    ) {
      id
      title
      targetDate
    }
  }
`
