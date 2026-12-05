import { useLingui } from "@lingui/react/macro"
import { ArrowDownUpIcon } from "lucide-react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { cn } from "~/lib/utils"
import type { WorkCommentSort } from "~/routes/($lang)._main.posts.$post._index/utils/sort-work-comments"

/**
 * コメントの並べ替え（件数の右のアイコンから選ぶ）
 */
export function WorkCommentSortMenu(props: {
  value: WorkCommentSort
  onChange: (value: WorkCommentSort) => void
}) {
  const { t } = useLingui()

  const options: { value: WorkCommentSort; label: string }[] = [
    { value: "DEFAULT", label: t`標準` },
    { value: "NEWEST", label: t`新しい順` },
    { value: "OLDEST", label: t`古い順` },
    { value: "POPULAR", label: t`人気順` },
  ]

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={t`コメントの並べ替え`}
          className={cn(
            "inline-flex size-7 items-center justify-center self-center rounded-md text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
            props.value !== "DEFAULT" && "text-foreground",
          )}
        >
          <ArrowDownUpIcon className="size-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start">
        <DropdownMenuRadioGroup
          value={props.value}
          onValueChange={(value) => props.onChange(value as WorkCommentSort)}
        >
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value}>
              {option.label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
