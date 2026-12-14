import { useLingui } from "@lingui/react/macro"
import { Layers3Icon } from "lucide-react"
import { useState } from "react"
import type { ModelLibraryItem } from "~/components/model-library/model-library-types"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { useUserModel } from "~/components/user-models/use-user-models"
import type { UserModelVersion } from "~/lib/user-models/types"
import {
  hasVersions,
  resolveSelectedVersion,
  sortVersionsNewestFirst,
  usableVersions,
} from "~/lib/user-models/versions"

/**
 * まとまったモデル（バージョンが 2 つ以上）の、生成に使えるバージョン。詳細は 1 件ずつ取る（一覧には入っていない）。
 * まとまっていないモデルは空
 */
export function useLibraryItemVersions(item: ModelLibraryItem | null): {
  versions: UserModelVersion[]
  isLoading: boolean
} {
  const model = item?.userModel ?? null
  const query = useUserModel(model && hasVersions(model) ? model.id : null)
  if (!model || !hasVersions(model)) return { versions: [], isLoading: false }
  const versions = sortVersionsNewestFirst(
    usableVersions(query.data?.versions ?? [], item?.isOwn === true),
  )
  return { versions, isLoading: query.isLoading }
}

/**
 * バージョンのセレクト（既定は代表、なければ新しいもの）
 */
export function ModelLibraryVersionSelect(props: {
  versions: readonly UserModelVersion[]
  value: string
  onChange(id: string): void
  className?: string
}) {
  const { t } = useLingui()
  return (
    <Select value={props.value} onValueChange={props.onChange}>
      <SelectTrigger
        aria-label={t`バージョン`}
        data-testid="model-library-version-select"
        className={props.className}
      >
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {props.versions.map((version) => (
          <SelectItem key={version.id} value={version.id}>
            {version.versionName || version.name}
            {version.isPrimary ? ` (${t`代表`})` : ""}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

/**
 * 一覧でまとまったモデルを選んだとき（詳細パネルが無い画面）に、使うバージョンを選ぶダイアログ
 */
export function ModelLibraryVersionDialog(props: {
  item: ModelLibraryItem | null
  isSelectedKey(key: string): boolean
  onClose(): void
  onUse(item: ModelLibraryItem, versionId: string): void
}) {
  const { t } = useLingui()
  const { versions, isLoading } = useLibraryItemVersions(props.item)
  const [selectedId, setSelectedId] = useState("")
  const current = resolveSelectedVersion(versions, selectedId)
  const item = props.item

  return (
    <Dialog
      open={item !== null}
      onOpenChange={(open) => {
        if (!open) {
          props.onClose()
          setSelectedId("")
        }
      }}
    >
      <DialogContent className="sm:max-w-sm" data-testid="model-library-version-dialog">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-1.5">
            <Layers3Icon className="size-4" />
            {t`バージョンを選ぶ`}
          </DialogTitle>
          <DialogDescription className="break-words">
            {item?.name}
          </DialogDescription>
        </DialogHeader>
        {isLoading || !current ? (
          <p className="py-4 text-center text-muted-foreground text-sm">
            {isLoading ? t`読み込み中…` : t`使えるバージョンがありません`}
          </p>
        ) : (
          <ModelLibraryVersionSelect
            versions={versions}
            value={current.id}
            onChange={setSelectedId}
          />
        )}
        <DialogFooter>
          <Button
            type="button"
            className="rounded-full"
            disabled={!current}
            onClick={() => {
              if (item && current) props.onUse(item, current.id)
              props.onClose()
              setSelectedId("")
            }}
          >
            {current && props.isSelectedKey(`user:${current.id}`)
              ? t`使用中`
              : t`使う`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
