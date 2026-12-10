import { useLingui } from "@lingui/react/macro"
import {
  DownloadIcon,
  FilePlusIcon,
  FolderOpenIcon,
  GlobeIcon,
  SaveIcon,
  Share2Icon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"
import {
  deleteSavedStudioScene,
  listSavedStudioScenes,
  type StudioSavedScene,
  saveNamedStudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-storage"

type Props = {
  scene: StudioScene
  onLoad: (scene: StudioScene) => void
  onNew: () => void
  /** シーンを公開する */
  onPublish?: () => void
  /** みんなのシーンから読み込む */
  onBrowse?: () => void
  /** 制御画像（OpenPose・深度・線画・法線）を PNG で保存する */
  onExportControl?: (kind: StudioControlExportKind) => void
  isCompact?: boolean
}

export type StudioControlExportKind = "pose" | "depth" | "line" | "normal"

/**
 * シーンの保存（ブラウザに保存）・読み込み・新しいシーン
 */
export function StudioSceneMenu(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [name, setName] = useState("")
  const [saved, setSaved] = useState<StudioSavedScene[]>([])

  const refresh = () => setSaved(listSavedStudioScenes(localStorage))

  const save = () => {
    const trimmed = name.trim() || t`シーン`
    if (saveNamedStudioScene(localStorage, trimmed, props.scene)) {
      toast(t`「${trimmed}」をこのブラウザに保存しました`)
      setName("")
      refresh()
    } else {
      toast(
        t`保存できませんでした。ブラウザの保存容量が足りません（背景の画像を外すと保存できることがあります）`,
      )
    }
  }

  return (
    <Popover
      open={isOpen}
      onOpenChange={(open) => {
        setIsOpen(open)
        if (open) refresh()
      }}
    >
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="size-10 max-[400px]:size-9 shrink-0 rounded-full border-white/10 bg-neutral-900/70 p-0 text-white backdrop-blur hover:bg-neutral-800/80 hover:text-white"
          aria-label={t`シーン`}
        >
          <FolderOpenIcon className="size-4" />
                  </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 space-y-3">
        <div className="space-y-1.5">
          <div className="font-medium text-xs">{t`名前を付けて保存（このブラウザ）`}</div>
          <div className="flex gap-1">
            <Input
              value={name}
              maxLength={30}
              placeholder={t`例: 教室で2人`}
              onChange={(event) => setName(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") save()
              }}
              className="h-9"
            />
            <Button size="sm" className="h-9 gap-1" onClick={save}>
              <SaveIcon className="size-4" />
              {t`保存`}
            </Button>
          </div>
          <p className="text-[11px] text-muted-foreground">
            {t`今のシーンは自動でも保存しています。次に開いたときは続きから始まります`}
          </p>
        </div>
        <div className="space-y-1">
          <div className="font-medium text-xs">{t`保存したシーン`}</div>
          {saved.length === 0 ? (
            <p className="text-muted-foreground text-xs">{t`まだありません`}</p>
          ) : (
            <ul className="max-h-56 space-y-1 overflow-y-auto">
              {saved.map((item) => (
                <li key={item.id} className="flex items-center gap-1">
                  <button
                    type="button"
                    className="flex min-w-0 flex-1 flex-col rounded-md px-2 py-1 text-left hover:bg-muted"
                    onClick={() => {
                      props.onLoad(structuredClone(item.scene))
                      setIsOpen(false)
                    }}
                  >
                    <span className="truncate text-sm">{item.name}</span>
                    <span className="text-[11px] text-muted-foreground">
                      {new Date(item.savedAt).toLocaleString()}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="flex size-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
                    aria-label={t`削除`}
                    onClick={() => {
                      deleteSavedStudioScene(localStorage, item.id)
                      refresh()
                    }}
                  >
                    <Trash2Icon className="size-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
        {(props.onPublish || props.onBrowse) && (
          <div className="grid grid-cols-1 gap-1 border-t pt-3">
            {props.onPublish && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  props.onPublish?.()
                  setIsOpen(false)
                }}
              >
                <Share2Icon className="size-4" />
                {t`このシーンを公開する`}
              </Button>
            )}
            {props.onBrowse && (
              <Button
                variant="outline"
                size="sm"
                className="gap-1.5"
                onClick={() => {
                  props.onBrowse?.()
                  setIsOpen(false)
                }}
              >
                <GlobeIcon className="size-4" />
                {t`みんなのシーンから読み込む`}
              </Button>
            )}
          </div>
        )}
        {props.onExportControl && (
          <div className="space-y-1 border-t pt-3">
            <div className="font-medium text-xs">{t`制御画像を PNG で保存`}</div>
            <div className="grid grid-cols-2 gap-1">
              {(
                [
                  ["pose", t`OpenPose`],
                  ["depth", t`深度`],
                  ["line", t`線画（Canny）`],
                  ["normal", t`法線`],
                ] as const
              ).map(([kind, label]) => (
                <Button
                  key={kind}
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() => props.onExportControl?.(kind)}
                  data-testid={`studio-export-${kind}`}
                >
                  <DownloadIcon className="size-4" />
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}
        <Button
          variant="ghost"
          size="sm"
          className="w-full gap-1.5"
          onClick={() => {
            props.onNew()
            setIsOpen(false)
          }}
        >
          <FilePlusIcon className="size-4" />
          {t`新しいシーン`}
        </Button>
      </PopoverContent>
    </Popover>
  )
}
