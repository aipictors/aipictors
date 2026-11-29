import { useLingui } from "@lingui/react/macro"
import { Card, CardContent } from "~/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

type Props = {
  imageStyle: IntrospectionEnum<"ImageStyle">
  setImageStyle: (value: IntrospectionEnum<"ImageStyle">) => void
}

/**
 * テイスト入力
 */
export function PostFormItemTaste(props: Props) {
  const { t } = useLingui()

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`テイスト`}</p>
        <Select
          value={props.imageStyle}
          onValueChange={(value) => {
            props.setImageStyle(value as IntrospectionEnum<"ImageStyle">)
          }}
        >
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="w-full">
            <SelectItem value={"ILLUSTRATION"}>{t`イラスト`}</SelectItem>
            <SelectItem value={"SEMI_REAL"}>{t`セミリアル`}</SelectItem>
            <SelectItem value={"REAL"}>{t`リアル`}</SelectItem>
          </SelectContent>
        </Select>
      </CardContent>
    </Card>
  )
}
