import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { CheckIcon, HeartIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { ResponsivePagination } from "~/components/responsive-pagination"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Skeleton } from "~/components/ui/skeleton"
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import {
  type CalendarWork,
  calendarWorksCountQuery,
  calendarWorksQuery,
} from "~/routes/($lang).my.calendar/components/calendar-work-fragment"
import { OFFICIAL_CALENDAR_WORKS } from "~/routes/($lang).my.calendar/utils/official-calendar-works"
import { calendarWorksWhere } from "~/routes/($lang).my.calendar/utils/calendar-works-where"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = Readonly<{
  title: string
  /** 1 のときは押した作品にすぐ決まる。2 以上は選んだ順に番号を付けて、まとめて決める */
  maxCount: number
  selectedWorks: CalendarWork[]
  onSelect(works: CalendarWork[]): void
  onClose(): void
}>

const PER_PAGE = 30

/**
 * カレンダーに入れる自分の作品を選ぶ（開くときに作り、閉じたら捨てる）
 */
export function CalendarWorkPickerDialog(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [page, setPage] = useState(0)
  const [orderBy, setOrderBy] = useState<"LIKES_COUNT" | "DATE_CREATED">(
    "LIKES_COUNT",
  )
  const [isOfficial, setIsOfficial] = useState(false)
  const [selectedWorks, setSelectedWorks] = useState(props.selectedWorks)
  const isMultiple = props.maxCount > 1

  const submit = (works: CalendarWork[]) => {
    props.onSelect(works)
    props.onClose()
  }

  const onClickWork = (work: CalendarWork) => {
    if (!isMultiple) {
      submit([work])
      return
    }
    if (selectedWorks.some((selected) => selected.id === work.id)) {
      setSelectedWorks(selectedWorks.filter(({ id }) => id !== work.id))
    } else if (selectedWorks.length < props.maxCount) {
      setSelectedWorks([...selectedWorks, work])
    } else {
      toast(t`選べるのは ${props.maxCount} 枚までです`)
    }
  }

  const skip =
    authContext.isLoading || authContext.isNotLoggedIn || !authContext.userId

  const where = calendarWorksWhere(authContext.userId ?? "")

  const { data, loading } = useQuery(calendarWorksQuery, {
    skip,
    variables: {
      offset: page * PER_PAGE,
      limit: PER_PAGE,
      where: { ...where, orderBy, sort: "DESC" },
    },
  })

  const { data: countData } = useQuery(calendarWorksCountQuery, {
    skip,
    variables: { where },
  })

  const works = isOfficial ? OFFICIAL_CALENDAR_WORKS : (data?.works ?? [])
  const maxCount = isOfficial ? works.length : (countData?.worksCount ?? 0)

  return (
    <Dialog
      open
      onOpenChange={(isOpen) => {
        if (!isOpen) props.onClose()
      }}
    >
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{props.title}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs
            value={isOfficial ? "OFFICIAL" : orderBy}
            onValueChange={(value) => {
              setIsOfficial(value === "OFFICIAL")
              if (value === "LIKES_COUNT" || value === "DATE_CREATED") {
                setPage(0)
                setOrderBy(value)
              }
            }}
          >
            <TabsList>
              <TabsTrigger value="LIKES_COUNT">{t`いいねが多い順`}</TabsTrigger>
              <TabsTrigger value="DATE_CREATED">{t`新しい順`}</TabsTrigger>
              <TabsTrigger value="OFFICIAL">{t`公式ぴくたーちゃん`}</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button variant="secondary" size="sm" onClick={() => submit([])}>
            {t`絵を入れない`}
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {loading && works.length === 0
            ? Array.from({ length: 10 }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
                <Skeleton key={index} className="aspect-square w-full" />
              ))
            : works.map((work, index) => {
                const order = selectedWorks.findIndex(
                  (selected) => selected.id === work.id,
                )
                const isSelected = order >= 0
                return (
                  <button
                    key={work.id}
                    type="button"
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-md border-2",
                      isSelected ? "border-primary" : "border-transparent",
                    )}
                    aria-pressed={isSelected}
                    onClick={() => onClickWork(work)}
                  >
                    <img
                      className="size-full object-cover transition-transform group-hover:scale-105"
                      src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                      alt={work.title}
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 truncate bg-black/50 px-1 text-left text-white text-xs">
                      {isOfficial ? (
                        <span>{t`${index + 1}月`}</span>
                      ) : (
                        <>
                          <HeartIcon className="size-3 shrink-0" />
                          <span>{work.likesCount}</span>
                          <span className="truncate">{work.title}</span>
                        </>
                      )}
                    </div>
                    {isSelected && (
                      <div className="absolute top-1 left-1 flex size-6 items-center justify-center rounded-full bg-primary font-bold text-primary-foreground text-xs">
                        {isMultiple ? (
                          order + 1
                        ) : (
                          <CheckIcon className="size-4" />
                        )}
                      </div>
                    )}
                  </button>
                )
              })}
        </div>
        {!loading && works.length === 0 && (
          <p className="text-center text-muted-foreground text-sm">
            {t`入れられる作品がありません（全年齢・R15 の画像の作品が対象です）`}
          </p>
        )}
        {maxCount > PER_PAGE && (
          <ResponsivePagination
            maxCount={maxCount}
            perPage={PER_PAGE}
            currentPage={page}
            onPageChange={setPage}
            disableScrollToTop
          />
        )}
        {isMultiple && (
          <div className="sticky bottom-0 flex items-center justify-between gap-2 border-t bg-background pt-3">
            <span className="text-muted-foreground text-sm">
              {t`${selectedWorks.length} / ${props.maxCount} 枚（選んだ順に入ります）`}
            </span>
            <Button onClick={() => submit(selectedWorks)}>{t`決定`}</Button>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
