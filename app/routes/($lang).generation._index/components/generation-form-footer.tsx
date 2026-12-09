import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"

/**
 * 画像生成
 */
export function GenerationFormFooter() {
  const { t } = useLingui()

  return (
    <footer className="flex justify-start space-x-4 pb-2 opacity-80">
      <Link className="inline-flex min-h-6 items-center text-sm" to="/generation/terms">
        {t`利用規約`}
      </Link>
      <Link className="inline-flex min-h-6 items-center text-sm" to="/generation/plans">
        {t`プラン一覧`}
      </Link>
      <Link className="inline-flex min-h-6 items-center text-sm" to="/generation/about">
        {t`生成機能について`}
      </Link>
    </footer>
  )
}
