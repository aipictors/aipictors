import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import type { SortType } from "~/types/sort-type"

type Props = {
  sort: SortType
  orderBy: IntrospectionEnum<"AlbumOrderBy">
  rating: IntrospectionEnum<"AlbumRating"> | null
  setRating: (rating: IntrospectionEnum<"AlbumRating"> | null) => void
  onSort: (orderBy: IntrospectionEnum<"AlbumOrderBy">, sort: SortType) => void
}

const SORT_OPTIONS: {
  orderBy: IntrospectionEnum<"AlbumOrderBy">
  sort: SortType
  label: MessageDescriptor
}[] = [
  { orderBy: "DATE_CREATED", sort: "DESC", label: msg`新しい順` },
  { orderBy: "DATE_CREATED", sort: "ASC", label: msg`古い順` },
  {
    orderBy: "DATE_UPDATED",
    sort: "DESC",
    label: msg`更新が新しい順`,
  },
  { orderBy: "NAME", sort: "ASC", label: msg`タイトル順` },
  { orderBy: "MANUAL", sort: "DESC", label: msg`手動で並べる` },
]

/**
 * シリーズの並び順と絞り込み
 */
export function AlbumsSetting(props: Props) {
  const { t: tl, i18n } = useLingui()
  return (
    <div className="mb-3 grid grid-cols-2 gap-2 md:max-w-md">
      <Select
        value={`${props.orderBy}:${props.sort}`}
        onValueChange={(value) => {
          const option = SORT_OPTIONS.find(
            (item) => `${item.orderBy}:${item.sort}` === value,
          )
          if (option) props.onSort(option.orderBy, option.sort)
        }}
      >
        <SelectTrigger
          aria-label={tl`並び順`}
          className="h-9 rounded-lg text-xs md:text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {SORT_OPTIONS.map((option) => (
            <SelectItem
              key={`${option.orderBy}:${option.sort}`}
              value={`${option.orderBy}:${option.sort}`}
            >
              {i18n._(option.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select
        value={props.rating ?? "ALL"}
        onValueChange={(value) =>
          props.setRating(
            value === "ALL"
              ? null
              : (value as IntrospectionEnum<"AlbumRating">),
          )
        }
      >
        <SelectTrigger
          aria-label={tl`年齢制限`}
          className="h-9 rounded-lg text-xs md:text-sm"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{tl`すべての年齢`}</SelectItem>
          <SelectItem value="G">{tl`全年齢`}</SelectItem>
          <SelectItem value="R15">R-15</SelectItem>
          <SelectItem value="R18">R-18</SelectItem>
          <SelectItem value="R18G">R-18G</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )
}
