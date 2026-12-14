import { useLingui } from "@lingui/react/macro"
import { ImageOffIcon, XIcon } from "lucide-react"
import { KindIcon } from "~/components/model-library/model-library-kind-help"
import { ModelLibraryScrollRow } from "~/components/model-library/model-library-scroll-row"
import type { ModelLibraryItem } from "~/components/model-library/model-library-types"
import { fromUserModel } from "~/components/model-library/model-library-utils"
import { useUserModel } from "~/components/user-models/use-user-models"
import { modelDisplayName } from "~/lib/user-models/versions"
import { cn } from "~/lib/utils"

function SelectedChip(props: {
  item: ModelLibraryItem
  onRemove?(item: ModelLibraryItem): void
}) {
  const { t } = useLingui()
  const { item } = props
  // まとまったモデルのバージョンは「モデル名 v2」と出す
  const itemName = modelDisplayName({
    name: item.name,
    versionName: item.versionName,
  })
  return (
    <span
      data-testid={
        item.kind === "LORA"
          ? "model-library-selected-lora"
          : "model-library-selected-checkpoint"
      }
      className={cn(
        "flex h-8 max-w-[14rem] shrink-0 items-center gap-1.5 rounded-full border bg-background py-0.5 pr-1 pl-0.5 text-xs",
        item.kind === "LORA" ? "border-violet-500/40" : "border-sky-500/40",
        !props.onRemove && "pr-3"
      )}
    >
      <span className="relative size-7 shrink-0 overflow-hidden rounded-full bg-muted">
        {item.thumbnailUrl ? (
          <img
            src={item.thumbnailUrl}
            alt=""
            draggable={false}
            className="size-full object-cover"
          />
        ) : (
          <span className="flex size-full items-center justify-center text-muted-foreground/60">
            <ImageOffIcon className="size-3.5" />
          </span>
        )}
      </span>
      <KindIcon
        kind={item.kind}
        className={cn(
          "size-3",
          item.kind === "LORA" ? "text-violet-500" : "text-sky-500"
        )}
      />
      <span className="min-w-0 truncate font-medium" title={itemName}>
        {itemName}
      </span>
      {props.onRemove && (
        <button
          type="button"
          onClick={() => props.onRemove?.(item)}
          aria-label={t`LoRA「${itemName}」を外す`}
          title={t`LoRA から外す`}
          className="flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <XIcon className="size-3.5" />
        </button>
      )}
    </span>
  )
}

/**
 * 一覧にまだ出ていないみんなのモデルを、id から取って出す
 */
function UserSelectedChip(props: {
  id: string
  viewerUserId: string | null
  onRemove?(item: ModelLibraryItem): void
}) {
  const query = useUserModel(props.id)
  if (!query.data) return null
  return (
    <SelectedChip
      item={fromUserModel(query.data, props.viewerUserId)}
      onRemove={query.data.kind === "LORA" ? props.onRemove : undefined}
    />
  )
}

/**
 * ライブラリの上に固定して出す「いま使っているモデル」（チェックポイント 1 つと LoRA）。
 * LoRA は外すボタン付き
 */
export function ModelLibrarySelectedBar(props: {
  keys: string[]
  resolve(key: string): ModelLibraryItem | null
  viewerUserId: string | null
  onRemoveLora?(item: ModelLibraryItem): void
}) {
  const { t } = useLingui()
  const entries = props.keys.map((key) => ({
    key,
    item: props.resolve(key),
  }))
  if (entries.length === 0) return null
  // チェックポイントを先に
  const ordered = [...entries].sort(
    (a, b) =>
      Number(b.item?.kind === "CHECKPOINT" || b.key.includes("checkpoint")) -
      Number(a.item?.kind === "CHECKPOINT" || a.key.includes("checkpoint"))
  )
  return (
    <div
      className="flex items-center gap-2 border-b bg-muted/30 px-3 py-1.5 md:px-5"
      data-testid="model-library-selected-bar"
    >
      <span className="shrink-0 font-medium text-muted-foreground text-xs">
        {t`使用中`}
      </span>
      <ModelLibraryScrollRow testId="model-library-selected-chips">
        {ordered.map(({ key, item }) =>
          item ? (
            <SelectedChip
              key={key}
              item={item}
              onRemove={item.kind === "LORA" ? props.onRemoveLora : undefined}
            />
          ) : key.startsWith("user:") ? (
            <UserSelectedChip
              key={key}
              id={key.slice("user:".length)}
              viewerUserId={props.viewerUserId}
              onRemove={props.onRemoveLora}
            />
          ) : null
        )}
      </ModelLibraryScrollRow>
    </div>
  )
}
