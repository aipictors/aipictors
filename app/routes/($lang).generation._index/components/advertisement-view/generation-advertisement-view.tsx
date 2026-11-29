import { useLingui } from "@lingui/react/macro"
import { XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Link } from "~/lib/app/locale-router"

/**
 * 広告（× で閉じると再表示しない）
 */
export function GenerationAdvertisementView() {
  const { t } = useLingui()
  const [hidden, setHidden] = useState(false)

  // 初回マウント時に「閉じた履歴」があれば非表示
  useEffect(() => {
    if (typeof window !== "undefined") {
      const closed = localStorage.getItem("hideGenerationAd")
      if (closed === "true") setHidden(true)
    }
  }, [])

  // × を押したとき
  const handleClose = () => {
    setHidden(true)
    if (typeof window !== "undefined") {
      localStorage.setItem("hideGenerationAd", "true")
    }
  }

  if (hidden) return null

  return (
    <div className="relative mx-3 mb-2 block rounded-2xl border bg-card px-3 pb-2 sm:hidden">
      {/* 閉じるボタン */}
      <Button
        aria-label={t`閉じる`}
        onClick={handleClose}
        variant="ghost"
        size="icon"
        className="absolute top-0 right-0 p-2 text-gray-500 text-lg leading-none"
      >
        <XIcon className="size-6" />
      </Button>

      {/* 広告リンク本体 */}
      <Link to="/plus" target="_blank" className="block pr-8">
        <p className="mt-2 text-left text-sm">
          {t`生成速度と生成枚数を上げるには、`}
          <span className="text-blue-700 dark:text-blue-400">Aipictors+</span>
          {t`に登録してください。`}
        </p>
      </Link>
    </div>
  )
}
