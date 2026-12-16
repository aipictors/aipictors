import { useLingui } from "@lingui/react/macro"
import { BoxIcon, ScanLineIcon } from "lucide-react"
import { Button } from "~/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { useNavigate } from "~/lib/app/locale-router"
import {
  studioRestoreRequestKey,
  studioRetryFaithfulKey,
  useStudioTaskScenes,
} from "~/routes/($lang).generation_.studio/utils/studio-scene-store"

/**
 * 3D スタジオから出したタスクに付ける小さい「3D」バッジ。
 * 押すと、そのときのシーンのサムネと「このシーンを開く」が出る（このブラウザに残したものだけ）
 */
export function StudioTaskSceneBadge(props: {
  nanoid: string | null | undefined
}) {
  const { t } = useLingui()
  const scenes = useStudioTaskScenes()
  const navigate = useNavigate()
  const record = props.nanoid ? scenes.get(props.nanoid) : undefined
  if (!record || !props.nanoid) return null
  const nanoid = props.nanoid

  const open = (isRetryFaithful = false) => {
    sessionStorage.setItem(studioRestoreRequestKey, nanoid)
    if (isRetryFaithful) sessionStorage.setItem(studioRetryFaithfulKey, "1")
    else sessionStorage.removeItem(studioRetryFaithfulKey)
    if (window.location.pathname.includes("/generation/studio")) {
      // スタジオの中なら、そのまま復元を頼む
      window.dispatchEvent(new Event("studio:restore-requested"))
      return
    }
    navigate("/generation/studio")
  }

  return (
    <Popover>
      <PopoverTrigger asChild>
        <button
          type="button"
          className="absolute top-1 left-1 z-10 flex min-h-6 items-center gap-0.5 rounded bg-fuchsia-600 px-1.5 py-0.5 font-bold text-[10px] text-white shadow"
          aria-label={t`3Dシーンを確認`}
          data-testid="studio-task-scene-badge"
        >
          <BoxIcon className="size-3" />
          3D
        </button>
      </PopoverTrigger>
      <PopoverContent className="w-52 space-y-2 p-2">
        {record.thumbnail && (
          <img
            src={record.thumbnail}
            alt={t`3Dシーンのサムネイル`}
            className="w-full rounded-md bg-muted"
          />
        )}
        <Button size="sm" className="w-full" onClick={() => open()}>
          {t`このシーンを開く`}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          className="w-full"
          onClick={() => open(true)}
          data-testid="studio-retry-faithful-button"
        >
          <ScanLineIcon className="mr-1 size-4" />
          {t`もっとポーズ通りに`}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
