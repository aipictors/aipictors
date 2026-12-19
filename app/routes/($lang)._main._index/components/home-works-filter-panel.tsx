import { useLingui } from "@lingui/react/macro"
import { ArrowDownWideNarrow } from "lucide-react"
import { Checkbox } from "~/components/ui/checkbox"
import { getCurrentSearchParams } from "~/hooks/use-update-query-params"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { HomePageState } from "~/routes/($lang)._main._index/hooks/use-home-page-state"
import { toWorkTypeText } from "~/utils/work/to-work-type-text"

/**
 * 新着タブの絞り込み欄
 */
export function HomeWorksFilterPanel(
  props: Pick<
    HomePageState,
    | "handlePromptChange"
    | "handleSortTypeChange"
    | "handleTimeRangeChange"
    | "handleWorkTypeChange"
    | "isOneWorkPerUser"
    | "isPromptPublic"
    | "location"
    | "searchParams"
    | "setIsOneWorkPerUser"
    | "sortType"
    | "timeRange"
    | "updateQueryParams"
    | "workType"
  > & { checkboxId: string },
) {
  const { t } = useLingui()
  const {
    checkboxId,
    handlePromptChange,
    handleSortTypeChange,
    handleTimeRangeChange,
    handleWorkTypeChange,
    isOneWorkPerUser,
    isPromptPublic,
    location,
    searchParams,
    setIsOneWorkPerUser,
    sortType,
    timeRange,
    updateQueryParams,
    workType,
  } = props

  return (
    <div className="space-y-2 rounded-2xl border bg-muted/30 p-3">
      {/* フィルター行1: 種類、プロンプト、ソート */}
      <div className="grid grid-cols-3 gap-2">
        {/* 種類 */}
        <Select
          value={workType ? workType : ""}
          onValueChange={handleWorkTypeChange}
        >
          <SelectTrigger
            className="h-8 w-full min-w-0 font-medium text-xs"
            aria-label={t`種類`}
          >
            <SelectValue
              placeholder={
                workType
                  ? toWorkTypeText({
                      type: workType,
                      lang: location,
                    })
                  : t`種類`
              }
            >
              {/* SSR 時も選択中の値を表示し、ハイドレーション後のレイアウトシフトを防ぐ */}
              {workType
                ? toWorkTypeText({
                    type: workType,
                    lang: location,
                  })
                : t`種類`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t`種類`}</SelectItem>
            <SelectItem value="WORK">
              {t({ message: `画像`, context: "Image" })}
            </SelectItem>
            <SelectItem value="VIDEO">
              {t({ message: `動画`, context: "Video" })}
            </SelectItem>
            <SelectItem value="NOVEL">{t`小説`}</SelectItem>
            <SelectItem value="COLUMN">
              {t({ message: `コラム`, context: "Column" })}
            </SelectItem>
          </SelectContent>
        </Select>

        {/* プロンプト有無 */}
        <Select
          value={
            isPromptPublic === null
              ? "ALL"
              : isPromptPublic
                ? "prompt"
                : "no-prompt"
          }
          onValueChange={handlePromptChange}
        >
          <SelectTrigger
            className="h-8 w-full min-w-0 font-medium text-xs"
            aria-label={t`プロンプト`}
          >
            <SelectValue
              placeholder={
                isPromptPublic === null
                  ? t`プロンプト`
                  : isPromptPublic
                    ? t`あり`
                    : t`なし`
              }
            >
              {isPromptPublic === null
                ? t`プロンプト`
                : isPromptPublic
                  ? t`あり`
                  : t`なし`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="ALL">{t`プロンプト`}</SelectItem>
            <SelectItem value="prompt">{t`あり`}</SelectItem>
            <SelectItem value="no-prompt">{t`なし`}</SelectItem>
          </SelectContent>
        </Select>

        {/* ソート */}
        <Select
          value={sortType ? sortType : ""}
          onValueChange={handleSortTypeChange}
        >
          <SelectTrigger
            className="h-8 w-full min-w-0 font-medium text-xs"
            aria-label={t`並び順`}
          >
            <ArrowDownWideNarrow className="h-3.5 w-3.5" />
            <SelectValue placeholder={sortType ? sortType : t`最新`}>
              {sortType === "LIKES_COUNT"
                ? t`人気`
                : sortType === "COMMENTS_COUNT"
                  ? t`コメント`
                  : t`最新`}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="DATE_CREATED">{t`最新`}</SelectItem>
            <SelectItem value="LIKES_COUNT">{t`人気`}</SelectItem>
            <SelectItem value="COMMENTS_COUNT">{t`コメント`}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* フィルター行2: 期間指定とチェックボックス */}
      <div className="flex flex-wrap items-center gap-2">
        {/* 左側: 期間指定とチェックボックス */}
        <div className="flex flex-wrap items-center gap-2">
          {/* 期間指定 */}
          <Select value={timeRange} onValueChange={handleTimeRangeChange}>
            <SelectTrigger
              className="h-8 w-full font-medium text-xs sm:w-auto sm:min-w-[130px]"
              aria-label={t`期間`}
            >
              <SelectValue
                placeholder={timeRange === "ALL" ? t`全期間` : timeRange}
              >
                {timeRange === "TODAY"
                  ? t`本日`
                  : timeRange === "YESTERDAY"
                    ? t`昨日`
                    : timeRange === "WEEK"
                      ? t`先週`
                      : t`全期間`}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">{t`全期間`}</SelectItem>
              <SelectItem value="TODAY">{t`本日`}</SelectItem>
              <SelectItem value="YESTERDAY">{t`昨日`}</SelectItem>
              <SelectItem value="WEEK">{t`先週`}</SelectItem>
            </SelectContent>
          </Select>

          {/* ユーザー毎に1作品フィルター */}
          <div className="flex items-center gap-2 rounded-md border bg-background px-2 py-1.5">
            <Checkbox
              id={checkboxId}
              checked={isOneWorkPerUser}
              onCheckedChange={(checked) => {
                const newValue = checked === true
                setIsOneWorkPerUser(newValue)
                const newSearchParams = getCurrentSearchParams(searchParams)
                if (newValue) {
                  newSearchParams.set("isOneWorkPerUser", "true")
                } else {
                  newSearchParams.delete("isOneWorkPerUser")
                }
                updateQueryParams(newSearchParams)
              }}
            />
            <label
              htmlFor={checkboxId}
              className="cursor-pointer font-medium text-xs leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
            >
              {t`ユーザー毎に1作品`}
            </label>
          </div>
        </div>
      </div>
    </div>
  )
}
