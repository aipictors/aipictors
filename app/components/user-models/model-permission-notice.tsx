import { AlertTriangleIcon, ShieldAlertIcon } from "lucide-react"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"

/**
 * モデルを上げる・取り込む前の「作者の許諾を確かめてください」の注意。
 * 取り込みの確認画面では、Civitai の許可（有料の画像生成サービスでの利用＝ Rent）が許されていないときに強い注意を出す
 */
export function ModelPermissionNotice(props: {
  /** 取り込みの確認画面のとき、作者が有料の画像生成サービスでの利用（Rent・Sell）を許可しているか（null は不明） */
  allowsOtherServices?: boolean | null
  /** 取り込みの確認画面か（アップロードのページは false） */
  isImport?: boolean
  className?: string
}) {
  const t = useContentText()
  const forbidden = props.isImport && props.allowsOtherServices === false
  const unknown = props.isImport && props.allowsOtherServices == null
  return (
    <div className={props.className}>
      {forbidden && (
        <div
          role="alert"
          className="mb-2 space-y-1 rounded-lg border border-red-500/40 bg-red-500/10 px-3 py-2.5 text-red-800 text-xs leading-relaxed dark:text-red-300"
        >
          <p className="flex gap-1.5 font-bold">
            <ShieldAlertIcon className="mt-0.5 size-3.5 shrink-0" />
            {t.pick(
              "このモデルは、作者が「有料の画像生成サービスでの利用」を許可していません",
              "The author does not allow this model on paid image generation services",
            )}
          </p>
          <p>
            {t.pick(
              "Civitai の許可に「Run on services that generate images for money（有料の画像生成サービスでの利用）」が含まれていません。Aipictors には有料のプランがあります。作者から別に許諾を得ている場合を除き、取り込まないでください。作者や権利者から申請があれば、モデルは公開停止になります。",
              "The author's Civitai permissions do not include \"Run on services that generate images for money\". Aipictors has paid plans. Unless you have separate permission from the author, please do not import it. If the author or rights holder files a notice, the model will be suspended.",
            )}
          </p>
        </div>
      )}
      <div className="space-y-1 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-amber-800 text-xs leading-relaxed dark:text-amber-300">
        <p className="flex gap-1.5 font-semibold">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
          {t.pick(
            "上げる前に、作者の許諾を確かめてください",
            "Check the author's permission before you upload",
          )}
        </p>
        <p>
          {t.pick(
            "他の人が作ったモデルは、作者が「再配布」と「有料の画像生成サービスでの利用」を許可しているかを、ご自身で確かめてから上げてください。権利者からの申請があれば、モデルは公開停止になります。",
            "If someone else made the model, check yourself that the author allows redistribution and use on paid image generation services before uploading. If a rights holder files a notice, the model will be suspended.",
          )}
          {unknown && !forbidden
            ? t.pick(
                "（このモデルは作者の許可を読み取れませんでした。モデルページで確かめてください）",
                " (We could not read this model's permissions. Check the model page.)",
              )
            : ""}{" "}
          <Link to="/copyright" className="underline" target="_blank">
            {t.pick("著作権ポリシー", "Copyright policy")}
          </Link>
        </p>
      </div>
    </div>
  )
}
