import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { CheckIcon, HeartIcon } from "lucide-react"
import { useContext, useState } from "react"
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
import { calendarWorksWhere } from "~/routes/($lang).my.calendar/utils/calendar-works-where"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = Readonly<{
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** 選んでいる月（1〜12。見出しに出す） */
  month: number
  selectedWorkId: string | null
  onSelect: (work: CalendarWork | null) => void
}>

const PER_PAGE = 30

/**
 * その月に入れる自分の作品を選ぶ
 */
export function CalendarWorkPickerDialog(props: Props) {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [page, setPage] = useState(0)
  const [orderBy, setOrderBy] = useState<"LIKES_COUNT" | "DATE_CREATED">(
    "LIKES_COUNT",
  )

  const skip =
    !props.isOpen ||
    authContext.isLoading ||
    authContext.isNotLoggedIn ||
    !authContext.userId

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

  const works = data?.works ?? []
  const maxCount = countData?.worksCount ?? 0

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>{t`${props.month}月に入れる作品を選ぶ`}</DialogTitle>
        </DialogHeader>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Tabs
            value={orderBy}
            onValueChange={(value) => {
              if (value === "LIKES_COUNT" || value === "DATE_CREATED") {
                setPage(0)
                setOrderBy(value)
              }
            }}
          >
            <TabsList>
              <TabsTrigger value="LIKES_COUNT">{t`いいねが多い順`}</TabsTrigger>
              <TabsTrigger value="DATE_CREATED">{t`新しい順`}</TabsTrigger>
            </TabsList>
          </Tabs>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              props.onSelect(null)
              props.onOpenChange(false)
            }}
          >
            {t`絵を入れない`}
          </Button>
        </div>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {loading && works.length === 0
            ? Array.from({ length: 10 }, (_, index) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: 読み込み中の枠
                <Skeleton key={index} className="aspect-square w-full" />
              ))
            : works.map((work) => {
                const isSelected = work.id === props.selectedWorkId
                return (
                  <button
                    key={work.id}
                    type="button"
                    className={cn(
                      "group relative aspect-square overflow-hidden rounded-md border-2",
                      isSelected ? "border-primary" : "border-transparent",
                    )}
                    onClick={() => {
                      props.onSelect(work)
                      props.onOpenChange(false)
                    }}
                  >
                    <img
                      className="size-full object-cover transition-transform group-hover:scale-105"
                      src={toResizedImageUrl(work.smallThumbnailImageURL, 240)}
                      alt={work.title}
                      loading="lazy"
                    />
                    <div className="absolute inset-x-0 bottom-0 flex items-center gap-1 truncate bg-black/50 px-1 text-left text-white text-xs">
                      <HeartIcon className="size-3 shrink-0" />
                      <span>{work.likesCount}</span>
                      <span className="truncate">{work.title}</span>
                    </div>
                    {isSelected && (
                      <div className="absolute top-1 left-1 rounded-full bg-primary p-0.5 text-primary-foreground">
                        <CheckIcon className="size-4" />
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
      </DialogContent>
    </Dialog>
  )
}
