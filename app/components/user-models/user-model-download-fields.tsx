import { useLingui } from "@lingui/react/macro"
import { DownloadIcon } from "lucide-react"
import { Checkbox } from "~/components/ui/checkbox"
import { Label } from "~/components/ui/label"
import { Switch } from "~/components/ui/switch"
import type { UserModelEditableFields } from "~/lib/user-models/types"

type DownloadValue = Pick<
  UserModelEditableFields,
  "isDownloadAllowed" | "downloadConsent"
>

type Props = {
  value: DownloadValue
  onChange(value: DownloadValue): void
  /**
   * ダウンロードを許可できるモデルか（自分で作った・学習で作ったモデルだけ）
   */
  eligible: boolean
  /**
   * すでに許可済みか（許可済みなら同意をもう一度求めない）
   */
  alreadyAllowed?: boolean
}

/**
 * ダウンロードの許可（アップロード・編集で共通）。許可できるのは自分で作ったモデルだけで、ON にするときは同意が要る
 */
export function UserModelDownloadFields(props: Props) {
  const { t } = useLingui()
  const isOn = props.eligible && props.value.isDownloadAllowed === true

  return (
    <div className="space-y-3 rounded-xl border p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <Label
            htmlFor="user-model-download-allowed"
            className="flex items-center gap-1.5 font-semibold text-sm"
          >
            <DownloadIcon className="size-4" />
            {t`ダウンロードを許可する`}
          </Label>
          <p className="text-muted-foreground text-xs leading-relaxed">
            {t`ONにすると、ログインしたユーザーがこのモデルのファイルをダウンロードできます。いつでもOFFに戻せます。`}
          </p>
        </div>
        <Switch
          id="user-model-download-allowed"
          checked={isOn}
          disabled={!props.eligible}
          onCheckedChange={(checked) =>
            props.onChange({
              isDownloadAllowed: checked,
              downloadConsent: checked ? props.value.downloadConsent : false,
            })
          }
        />
      </div>
      {!props.eligible && (
        <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground text-xs">
          {t`ダウンロードを許可できるのは、自分で作ったモデルだけです（他の人のモデル・他のサイトから取り込んだモデルは許可できません）。`}
        </p>
      )}
      {isOn && !props.alreadyAllowed && (
        <div className="flex items-start gap-2">
          <Checkbox
            id="user-model-download-consent"
            checked={props.value.downloadConsent === true}
            onCheckedChange={(checked) =>
              props.onChange({
                isDownloadAllowed: true,
                downloadConsent: checked === true,
              })
            }
          />
          <Label
            htmlFor="user-model-download-consent"
            className="text-sm leading-snug"
          >
            {t`自分が作成し、配布する権利を持つモデルです`}
            <span className="ml-0.5 text-rose-500">*</span>
          </Label>
        </div>
      )}
    </div>
  )
}

/**
 * 許可を ON にするとき、同意が済んでいるか（すでに許可済み・OFF なら問題なし）
 */
export const isDownloadConsentComplete = (
  value: DownloadValue,
  eligible: boolean,
  alreadyAllowed = false,
) =>
  !eligible ||
  value.isDownloadAllowed !== true ||
  alreadyAllowed ||
  value.downloadConsent === true
