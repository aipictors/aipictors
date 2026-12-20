import { useLingui } from "@lingui/react/macro"
import { StarIcon } from "lucide-react"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"

type Props = {
  onChange(value: number): void
  defaultValue?: number
}

/**
 * お気に入り（星の数）で絞る
 */
export function GenerationTaskRatingSelect(props: Props) {
  const { t } = useLingui()

  return (
    <Select
      onValueChange={(value: string) => {
        props.onChange(Number.parseInt(value))
      }}
      defaultValue={props.defaultValue?.toString()}
    >
      <SelectTrigger
        // スマホは履歴の操作を 1 行に収めるため ▼ を省いて詰める（押すと選択肢が開くのは同じ）
        className="h-9 w-auto gap-1 px-2 md:px-3 [&>svg:last-child]:hidden md:[&>svg:last-child]:block"
        title={t`お気に入り（星の数）で絞る`}
        aria-label={t`お気に入り（星の数）で絞る`}
      >
        <StarIcon className="w-4 shrink-0" />
        <SelectValue placeholder={t`すべて`} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectItem value="-1">{t`すべて`}</SelectItem>
          <SelectItem value="0">{t`星なし`}</SelectItem>
          <SelectItem value="1">★1</SelectItem>
          <SelectItem value="2">★2</SelectItem>
          <SelectItem value="3">★3</SelectItem>
          <SelectItem value="4">★4</SelectItem>
          <SelectItem value="5">★5</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
