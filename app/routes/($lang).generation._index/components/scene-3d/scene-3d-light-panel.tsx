import { useLingui } from "@lingui/react/macro"
import { CopyIcon, EyeIcon, EyeOffIcon, Trash2Icon } from "lucide-react"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import {
  SceneLightEditor,
  useLightingNote,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-light-editor"
import type { Scene3dLight } from "~/routes/($lang).generation._index/utils/scene-3d-state"
import {
  createDefaultLight,
  maxSceneLights,
  type SceneLightKind,
  type SceneLightVector,
  toDirectionPosition,
} from "~/routes/($lang).generation._index/utils/scene-light"

type Props = {
  lights: Scene3dLight[]
  selectedId: string | null
  cameraAzimuth: number
  subject: SceneLightVector
  onChange: (lights: Scene3dLight[], selectedId: string | null) => void
}

let counter = 0

/**
 * 「3Dで構図」の光源（追加・色・強さ・向き・見本の窓）。見た目の陰影と影、生成の照明のプロンプトに効く
 */
export function Scene3dLightPanel(props: Props) {
  const { t } = useLingui()
  const selected =
    props.lights.find((item) => item.id === props.selectedId) ?? null
  const note = useLightingNote(
    props.lights.filter((item) => item.isVisible),
    props.cameraAzimuth,
    props.subject,
  )
  const kindLabels: Record<SceneLightKind, string> = {
    sun: t`太陽`,
    spot: t`スポット`,
    point: t`点光源`,
    ambient: t`環境光`,
  }
  const add = (kind: SceneLightKind) => {
    if (props.lights.length >= maxSceneLights) return
    counter += 1
    const light = createDefaultLight(kind)
    light.target = { ...props.subject }
    const index = props.lights.length
    light.position = toDirectionPosition(
      index % 2 === 0 ? "left" : "right",
      {
        ...light,
        position: {
          x: props.subject.x + 2.1,
          y: props.subject.y + 0.8,
          z: props.subject.z,
        },
      },
      props.cameraAzimuth,
      props.subject,
    )
    const id = `light-${Date.now().toString(36)}-${counter}`
    props.onChange([...props.lights, { ...light, id, isVisible: true }], id)
  }
  const update = (id: string, patch: Partial<Scene3dLight>) =>
    props.onChange(
      props.lights.map((item) =>
        item.id === id ? { ...item, ...patch } : item,
      ),
      props.selectedId,
    )
  const remove = (id: string) => {
    const rest = props.lights.filter((item) => item.id !== id)
    props.onChange(rest, rest[0]?.id ?? null)
  }
  const duplicate = (item: Scene3dLight) => {
    if (props.lights.length >= maxSceneLights) return
    counter += 1
    const id = `light-${Date.now().toString(36)}-${counter}`
    props.onChange(
      [
        ...props.lights,
        {
          ...structuredClone(item),
          id,
          position: { ...item.position, x: item.position.x + 0.6 },
        },
      ],
      id,
    )
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1">
        <div className="grid grid-cols-4 gap-1">
          {(["sun", "spot", "point", "ambient"] as const).map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="outline"
              className="h-8 px-1 text-[11px]"
              disabled={props.lights.length >= maxSceneLights}
              onClick={() => add(kind)}
            >
              +{kindLabels[kind]}
            </Button>
          ))}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {t`光源を足すと、見た目に陰影と影が出て、生成に照明の言葉が足されます（最大4つ）`}
        </p>
      </div>
      {note !== null && (
        <p
          data-testid="scene-3d-lighting-note"
          className="rounded-md bg-muted px-2 py-1 text-xs"
        >
          {note}
        </p>
      )}
      {props.lights.length > 0 && (
        <ul className="flex flex-col gap-1">
          {props.lights.map((item, index) => (
            <li
              key={item.id}
              className={cn(
                "flex items-center gap-1 rounded-md border px-1.5 py-1 text-xs",
                item.id === props.selectedId
                  ? "border-primary bg-primary/5"
                  : "",
                !item.isVisible && "opacity-60",
              )}
            >
              <button
                type="button"
                className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                onClick={() => props.onChange(props.lights, item.id)}
              >
                <span
                  className="size-3.5 shrink-0 rounded-full border"
                  style={{ backgroundColor: item.color }}
                />
                <span className="truncate">
                  {t`光源`} {index + 1}・{kindLabels[item.kind]}
                </span>
              </button>
              <button
                type="button"
                className="flex size-7 items-center justify-center rounded-md hover:bg-muted"
                aria-label={item.isVisible ? t`非表示` : t`表示`}
                onClick={() => update(item.id, { isVisible: !item.isVisible })}
              >
                {item.isVisible ? (
                  <EyeIcon className="size-3.5" />
                ) : (
                  <EyeOffIcon className="size-3.5" />
                )}
              </button>
              <button
                type="button"
                className="flex size-7 items-center justify-center rounded-md hover:bg-muted"
                aria-label={t`複製`}
                onClick={() => duplicate(item)}
              >
                <CopyIcon className="size-3.5" />
              </button>
              <button
                type="button"
                className="flex size-7 items-center justify-center rounded-md hover:bg-muted"
                aria-label={t`削除`}
                onClick={() => remove(item.id)}
              >
                <Trash2Icon className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected !== null && (
        <SceneLightEditor
          light={selected}
          cameraAzimuth={props.cameraAzimuth}
          subject={props.subject}
          onChange={(next) => update(selected.id, next)}
        />
      )}
    </div>
  )
}
