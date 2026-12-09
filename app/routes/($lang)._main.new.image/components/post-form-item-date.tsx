import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { Input } from "~/components/ui/input"

type Props = {
  date: string | null
  time: string | null
  setDate: (value: string | null) => void
  setTime: (value: string | null) => void
}

/**
 * 日付入力
 */
export function PostFormItemDate(props: Props) {
  const { t } = useLingui()
  const hasValue = props.date || props.time

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <p className="font-bold text-sm">{t`予約投稿`}</p>
        <div className="flex flex-col gap-2 md:flex-row">
          <Input
            type="date"
            aria-label={t`予約投稿の日付`}
            value={props.date ?? ""}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              props.setDate(event.target.value || null)
            }
            className="w-40"
          />
          <Input
            type="time"
            aria-label={t`予約投稿の時刻`}
            value={props.time ?? ""}
            onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
              props.setTime(event.target.value || null)
            }
            className="w-24"
          />
          {hasValue && (
            <div className="flex justify-end">
              <Button
                onClick={() => {
                  props.setDate(null)
                  props.setTime(null)
                }}
                variant={"secondary"}
              >
                {t`予約入力削除`}
              </Button>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
