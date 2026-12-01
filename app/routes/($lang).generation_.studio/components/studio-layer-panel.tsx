import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import { useLingui } from "@lingui/react/macro"
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BoxIcon,
  CopyIcon,
  EyeIcon,
  EyeOffIcon,
  GripVerticalIcon,
  ImageIcon,
  LockIcon,
  type LucideIcon,
  PencilIcon,
  SparklesIcon,
  Trash2Icon,
  UnlockIcon,
  UserRoundIcon,
} from "lucide-react"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import type {
  StudioLayer,
  StudioLayerKind,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layers: StudioLayer[]
  selectedId: string | null
  onSelect: (id: string) => void
  onToggleVisible: (id: string) => void
  onToggleLock: (id: string) => void
  /** 上から何番目に置くか */
  onMove: (id: string, toIndex: number) => void
  onDuplicate: (id: string) => void
  onDelete: (id: string) => void
  className?: string
}

export const studioLayerIcons: Record<StudioLayerKind, LucideIcon> = {
  person: UserRoundIcon,
  object: BoxIcon,
  drawing: PencilIcon,
  background: ImageIcon,
}

type RowProps = {
  layer: StudioLayer
  isSelected: boolean
  isSortable: boolean
  onSelect: () => void
  onToggleVisible: () => void
  onToggleLock: () => void
}

function LayerRow(props: RowProps) {
  const { t } = useLingui()
  const sortable = useSortable({
    id: props.layer.id,
    disabled: !props.isSortable,
  })
  const Icon = studioLayerIcons[props.layer.kind]
  const iconButtonClass =
    "flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"

  return (
    <li
      ref={sortable.setNodeRef}
      style={{
        transform: CSS.Transform.toString(sortable.transform),
        transition: sortable.transition,
      }}
      className={cn(
        "flex items-center gap-1 rounded-lg border bg-background py-0.5 pr-0.5 pl-1",
        props.isSelected ? configAccentSelected : "border-transparent",
        !props.layer.isVisible && "opacity-60",
      )}
    >
      {props.isSortable ? (
        <button
          type="button"
          className="flex size-8 shrink-0 cursor-grab touch-none items-center justify-center rounded-md text-muted-foreground hover:bg-muted"
          aria-label={t`レイヤーの順番を変える`}
          {...sortable.attributes}
          {...sortable.listeners}
        >
          <GripVerticalIcon className="size-4" />
        </button>
      ) : (
        <span className="size-8 shrink-0" />
      )}
      <button
        type="button"
        onClick={props.onSelect}
        className="flex min-w-0 flex-1 items-center gap-2 py-1.5 text-left text-sm"
      >
        <Icon className="size-4 shrink-0" />
        <span className="truncate">{props.layer.name}</span>
        {props.layer.isUsedForGeneration && props.layer.isVisible && (
          <SparklesIcon
            className="size-3 shrink-0 text-fuchsia-500"
            aria-label={t`生成に使用`}
          />
        )}
      </button>
      <button
        type="button"
        onClick={props.onToggleVisible}
        className={iconButtonClass}
        aria-label={props.layer.isVisible ? t`隠す` : t`表示する`}
        title={props.layer.isVisible ? t`隠す` : t`表示する`}
      >
        {props.layer.isVisible ? (
          <EyeIcon className="size-4" />
        ) : (
          <EyeOffIcon className="size-4" />
        )}
      </button>
      <button
        type="button"
        onClick={props.onToggleLock}
        className={iconButtonClass}
        aria-label={props.layer.isLocked ? t`ロックを外す` : t`ロックする`}
        title={props.layer.isLocked ? t`ロックを外す` : t`ロックする`}
      >
        {props.layer.isLocked ? (
          <LockIcon className="size-4 text-amber-500" />
        ) : (
          <UnlockIcon className="size-4" />
        )}
      </button>
    </li>
  )
}

/**
 * レイヤーの一覧（上が手前）。つまんで並べ替え、目で表示、鍵でロック
 */
export function StudioLayerPanel(props: Props) {
  const { t } = useLingui()

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 150, tolerance: 6 },
    }),
  )

  const sortableIds = props.layers
    .filter((layer) => layer.kind !== "background")
    .map((layer) => layer.id)

  const onDragEnd = (event: DragEndEvent) => {
    const overId = event.over?.id
    if (overId === undefined || overId === event.active.id) return
    const toIndex = props.layers.findIndex((layer) => layer.id === overId)
    if (toIndex === -1) return
    props.onMove(String(event.active.id), toIndex)
  }

  const selectedIndex = props.layers.findIndex(
    (layer) => layer.id === props.selectedId,
  )
  const selected = props.layers[selectedIndex] ?? null
  const actionButtonClass =
    "flex h-9 flex-1 items-center justify-center rounded-md border bg-background text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40"

  return (
    <section className={cn("flex min-h-0 flex-col gap-2", props.className)}>
      {props.layers.length === 0 ? (
        <p className="py-6 text-center text-muted-foreground text-sm">
          {t`素材からシーン・人物・物を置いてください`}
        </p>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragEnd={onDragEnd}
        >
          <SortableContext
            items={sortableIds}
            strategy={verticalListSortingStrategy}
          >
            <ul className="flex min-h-0 flex-col gap-0.5 overflow-y-auto">
              {props.layers.map((layer) => (
                <LayerRow
                  key={layer.id}
                  layer={layer}
                  isSelected={layer.id === props.selectedId}
                  isSortable={layer.kind !== "background"}
                  onSelect={() => props.onSelect(layer.id)}
                  onToggleVisible={() => props.onToggleVisible(layer.id)}
                  onToggleLock={() => props.onToggleLock(layer.id)}
                />
              ))}
            </ul>
          </SortableContext>
        </DndContext>
      )}
      <div className="flex gap-1">
        <button
          type="button"
          className={actionButtonClass}
          disabled={selected === null || selected.kind === "background" || selectedIndex <= 0}
          onClick={() =>
            selected && props.onMove(selected.id, selectedIndex - 1)
          }
          aria-label={t`上へ`}
          title={t`上へ`}
        >
          <ArrowUpIcon className="size-4" />
        </button>
        <button
          type="button"
          className={actionButtonClass}
          disabled={selected === null || selected.kind === "background"}
          onClick={() =>
            selected && props.onMove(selected.id, selectedIndex + 1)
          }
          aria-label={t`下へ`}
          title={t`下へ`}
        >
          <ArrowDownIcon className="size-4" />
        </button>
        <button
          type="button"
          className={actionButtonClass}
          disabled={selected === null || selected.kind === "background"}
          onClick={() => selected && props.onDuplicate(selected.id)}
          aria-label={t`複製`}
          title={t`複製`}
        >
          <CopyIcon className="size-4" />
        </button>
        <button
          type="button"
          className={actionButtonClass}
          disabled={selected === null}
          onClick={() => selected && props.onDelete(selected.id)}
          aria-label={t`削除`}
          title={t`削除`}
        >
          <Trash2Icon className="size-4" />
        </button>
      </div>
    </section>
  )
}
