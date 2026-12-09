import { useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import { Card, CardContent } from "~/components/ui/card"
import { Checkbox } from "~/components/ui/checkbox"

type Props = {
  isTagEditableChecked?: boolean
  onTagEditableChange: (value: boolean) => void
  isCommentsEditableChecked?: boolean
  onCommentsEditableChange: (value: boolean) => void
}

/**
 * 許可設定
 */
export function PostFormPermissionSetting(props: Props) {
  const [isTagEditableChecked, setIsTagEditableChecked] = useState(
    props.isTagEditableChecked,
  )

  const [isCommentsEditableChecked, setIsCommentsEditableChecked] = useState(
    props.isCommentsEditableChecked,
  )

  const { t } = useLingui()

  useEffect(() => {
    setIsTagEditableChecked(props.isTagEditableChecked)
    setIsCommentsEditableChecked(props.isCommentsEditableChecked)
  }, [props.isTagEditableChecked, props.isCommentsEditableChecked])

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`許可の設定`}</p>
        <div className="flex items-center space-x-2">
          <Checkbox
            onCheckedChange={(_value: boolean) => {
              setIsTagEditableChecked(!isTagEditableChecked)
              props.onTagEditableChange(!isTagEditableChecked)
            }}
            id="tag-editable"
            checked={!isTagEditableChecked}
          />
          <label
            className="inline-flex min-h-6 items-center text-sm"
            htmlFor="tag-editable"
          >
            {t`タグの編集を許可しない`}
          </label>
        </div>
        <div className="flex items-center space-x-2">
          <Checkbox
            onCheckedChange={(_value: boolean) => {
              setIsCommentsEditableChecked(!isCommentsEditableChecked)
              props.onCommentsEditableChange(!isCommentsEditableChecked)
            }}
            id="comments-editable"
            checked={!isCommentsEditableChecked}
          />
          <label
            className="inline-flex min-h-6 items-center text-sm"
            htmlFor="comments-editable"
          >
            {t`コメントを許可しない`}
          </label>
        </div>
      </CardContent>
    </Card>
  )
}
