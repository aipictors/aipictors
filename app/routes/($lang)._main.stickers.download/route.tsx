import { useLingui } from "@lingui/react/macro"
/**
 * ダウンロードしたスタンプの一覧
 */
export default function Sticker() {
  const { t } = useLingui()
  return (
    <div className="flex w-full max-w-lg flex-col space-y-8 p-4">
      <p className="font-bold text-2xl">{t`DL済みスタンプ`}</p>
    </div>
  )
}
