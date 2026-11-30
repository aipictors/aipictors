import { useLingui } from "@lingui/react/macro"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"

type Props = {
  value: number
  onChange(value: number): void
}

/**
 * 枚数指定
 */
export function GenerationTaskCountSelect(props: Props) {
  const { t } = useLingui()
  return (
    <Select
      value={props.value.toString()}
      onValueChange={(value: string) => {
        props.onChange(value === "" ? 50 : Number.parseInt(value, 10))
      }}
    >
      <SelectTrigger className="w-16">
        <SelectValue placeholder={t`枚数`} />
      </SelectTrigger>
      <SelectContent>
        <SelectGroup>
          <SelectLabel>{"枚数選択"}</SelectLabel>
          <SelectItem value="50">{"50"}</SelectItem>
          <SelectItem value="100">{"100"}</SelectItem>
          <SelectItem value="200">{"200"}</SelectItem>
        </SelectGroup>
      </SelectContent>
    </Select>
  )
}
