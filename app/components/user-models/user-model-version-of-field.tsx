import { useLingui } from "@lingui/react/macro"
import { Layers3Icon } from "lucide-react"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { UserModel } from "~/lib/user-models/types"
import {
  MAX_VERSION_NAME_LENGTH,
  suggestNextVersionName,
  versionMates,
} from "~/lib/user-models/versions"

/** 「新しいバージョンとして追加しない」を表す選択肢の値 */
const NONE = "__none__"

type Props = {
  /**
   * 追加先に選べる、自分の同じ種類のモデル
   */
  candidates: readonly UserModel[]
  /**
   * 自分のモデルすべて（追加先のまとまりにあるバージョン名を調べる）
   */
  mine: readonly UserModel[]
  versionOfId: string
  versionName: string
  onChange(value: { versionOfId: string; versionName: string }): void
}

/**
 * アップロード画面の「自分の既存のモデルの新しいバージョンとして追加」。
 * 選ぶと、このファイルは選んだモデルのバージョンとして登録され、一覧では 1 つのモデルにまとまる
 */
export function UserModelVersionOfField(props: Props) {
  const { t } = useLingui()
  if (props.candidates.length === 0) return null

  const onSelect = (id: string) => {
    if (id === NONE) {
      props.onChange({ versionOfId: "", versionName: "" })
      return
    }
    const parent = props.candidates.find((item) => item.id === id)
    const names = parent
      ? [parent, ...versionMates(props.mine, parent)]
          .map((item) => item.versionName ?? "")
          .filter(Boolean)
      : []
    props.onChange({
      versionOfId: id,
      versionName: props.versionName || suggestNextVersionName(names),
    })
  }

  return (
    <div
      data-testid="user-model-version-of"
      className="space-y-3 rounded-xl border p-4"
    >
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 font-semibold text-sm">
          <Layers3Icon className="size-4" />
          {t`自分の既存のモデルの新しいバージョンとして追加`}
        </p>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {t`バージョン違いのモデルを、1 つのモデルにまとめて出せます。選ばなければ、新しいモデルとして登録します。`}
        </p>
      </div>
      <Select value={props.versionOfId || NONE} onValueChange={onSelect}>
        <SelectTrigger
          aria-label={t`追加先のモデル`}
          data-testid="user-model-version-of-select"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value={NONE}>{t`新しいモデルとして登録する`}</SelectItem>
          {props.candidates.map((item) => (
            <SelectItem key={item.id} value={item.id}>
              {item.name}
              {item.versionName ? ` (${item.versionName})` : ""}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {props.versionOfId !== "" && (
        <div className="space-y-1.5">
          <Label htmlFor="user-model-version-of-name" className="text-xs">
            {t`このファイルのバージョン名`}
          </Label>
          <Input
            id="user-model-version-of-name"
            value={props.versionName}
            maxLength={MAX_VERSION_NAME_LENGTH}
            placeholder="v2.0"
            onChange={(event) =>
              props.onChange({
                versionOfId: props.versionOfId,
                versionName: event.target.value,
              })
            }
          />
        </div>
      )}
    </div>
  )
}
