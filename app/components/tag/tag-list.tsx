import {
  closestCenter,
  DndContext,
  type DragEndEvent,
  MouseSensor,
  TouchSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core"
import {
  rectSortingStrategy,
  SortableContext,
  useSortable,
} from "@dnd-kit/sortable"
import { CSS } from "@dnd-kit/utilities"
import type React from "react"
import type { Tag as TagType } from "~/components/tag/tag-input"
import { cn } from "~/lib/utils"
import { Tag, type TagProps } from "~/components/tag/tag"

export type TagListProps = {
  tags: TagType[]
  customTagRenderer?: (tag: TagType) => React.ReactNode
  direction?: TagProps["direction"]
  onSortEnd: (oldIndex: number, newIndex: number) => void
} & Omit<TagProps, "tagObj">

/**
 * 並び替えできるタグ 1 つ。ドラッグの id はタグ名（同じ名前のタグは付けられないので重ならない）
 */
function SortableTag(props: {
  tagObj: TagType
  children: React.ReactNode
}): React.ReactNode {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: props.tagObj.text })

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Translate.toString(transform),
        transition,
      }}
      {...attributes}
      {...listeners}
      className={cn(
        "cursor-grab touch-manipulation select-none rounded-md [-webkit-touch-callout:none]",
        {
          "relative z-10 cursor-grabbing opacity-80 shadow-lg ring-2 ring-primary":
            isDragging,
        },
      )}
    >
      {props.children}
    </div>
  )
}

/**
 * タグの一覧。draggable のときは PC はドラッグ、スマートフォンは長押しで並び替えられる
 * （ふだんはタグの上でもスクロールでき、× を押すと外せる）
 */
export function TagList({
  tags,
  customTagRenderer,
  direction,
  draggable,
  onSortEnd,
  ...tagListProps
}: TagListProps): React.ReactNode {
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 250, tolerance: 6 },
    }),
  )

  if (tags.length === 0) {
    return null
  }

  const renderTag = (tagObj: TagType) =>
    customTagRenderer ? (
      customTagRenderer(tagObj)
    ) : (
      <Tag key={tagObj.id} tagObj={tagObj} {...tagListProps} />
    )

  const handleDragStart = () => {
    // 持ち上げたことが分かるように短く震わせる（対応している端末だけ）
    navigator.vibrate?.(10)
  }

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event
    if (over === null || active.id === over.id) {
      return
    }
    const oldIndex = tags.findIndex((tag) => tag.text === active.id)
    const newIndex = tags.findIndex((tag) => tag.text === over.id)
    if (oldIndex === -1 || newIndex === -1) {
      return
    }
    onSortEnd(oldIndex, newIndex)
  }

  return (
    <div
      className={cn("rounded-md", {
        "flex flex-wrap gap-2": direction === "row",
        "flex flex-col gap-2": direction === "column",
      })}
    >
      {draggable ? (
        <DndContext
          sensors={sensors}
          collisionDetection={closestCenter}
          onDragStart={handleDragStart}
          onDragEnd={handleDragEnd}
        >
          <SortableContext
            items={tags.map((tag) => tag.text)}
            strategy={rectSortingStrategy}
          >
            <div className="flex flex-wrap gap-2">
              {tags.map((tagObj) => (
                <SortableTag key={tagObj.text} tagObj={tagObj}>
                  {renderTag(tagObj)}
                </SortableTag>
              ))}
            </div>
          </SortableContext>
        </DndContext>
      ) : (
        tags.map(renderTag)
      )}
    </div>
  )
}
