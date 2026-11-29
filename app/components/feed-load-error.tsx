import { useLingui } from "@lingui/react/macro"
import { Button } from "~/components/ui/button"

/**
 * 一覧の読み込みに失敗したとき。「まだありません」と区別して、読み直せるようにする
 */
export function FeedLoadError(props: { onRetry: () => void }) {
  const { t } = useLingui()
  return (
    <div className="space-y-3 py-10 text-center">
      <p className="text-muted-foreground text-sm">
        {t`読み込めませんでした。少し待ってからもう一度お試しください。`}
      </p>
      <Button variant="secondary" onClick={props.onRetry}>
        {t`読み直す`}
      </Button>
    </div>
  )
}

/**
 * ページ送りで最後より先を開いたとき。「フォローしていない」の案内と区別して、先頭へ戻れるようにする
 */
export function FeedPageEnd(props: { onBackToFirstPage: () => void }) {
  const { t } = useLingui()
  return (
    <div className="space-y-3 py-10 text-center">
      <p className="text-muted-foreground text-sm">
        {t`このページに作品はありません。`}
      </p>
      <Button variant="secondary" onClick={props.onBackToFirstPage}>
        {t({ message: `最初のページへ`, context: "Back to first page" })}
      </Button>
    </div>
  )
}
