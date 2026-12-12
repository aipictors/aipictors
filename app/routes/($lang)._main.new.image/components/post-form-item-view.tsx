import { useLingui } from "@lingui/react/macro"
import { Card, CardContent } from "~/components/ui/card"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

type Props = {
  accessType: IntrospectionEnum<"AccessType">
  setAccessType: (value: IntrospectionEnum<"AccessType">) => void
}

/**
 * 公開モード入力
 */
export function PostFormItemView(props: Props) {
  const { t } = useLingui()

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`公開モード`}</p>
        <RadioGroup
          value={props.accessType}
          onValueChange={(value) => {
            props.setAccessType(value as IntrospectionEnum<"AccessType">)
          }}
          className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-5"
        >
          {(
            [
              {
                value: "PUBLIC",
                id: "view-public",
                label: t`公開`,
              },
              {
                value: "PRIVATE",
                id: "view-archive",
                label: t`非公開`,
              },
              {
                value: "LIMITED",
                id: "view-limited",
                label: t`限定公開`,
              },
              {
                value: "SILENT",
                id: "view-silent",
                label: t`新着非公開`,
              },
              { value: "DRAFT", id: "view-draft", label: t`下書き` },
            ] as const
          ).map((option) => (
            <label
              key={option.value}
              htmlFor={option.id}
              className="flex cursor-pointer items-center gap-2 rounded-xl border p-3 text-sm transition-colors hover:bg-muted/60 has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5"
            >
              <RadioGroupItem value={option.value} id={option.id} />
              {option.label}
            </label>
          ))}
        </RadioGroup>
        {props.accessType === "PUBLIC" && (
          <p className="text-muted-foreground text-xs">
            {t`前後30分以内に「公開」の作品を2件以上投稿している場合、3件目からは自動で「新着非公開」（新着一覧には出ず、作品ページやプロフィールには表示）になります。`}
          </p>
        )}
      </CardContent>
    </Card>
  )
}
