import { useLingui } from "@lingui/react/macro"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import type { StudioViewMode } from "~/routes/($lang).generation_.studio/components/studio-engine.client"

export type StudioPreviews = {
  composite: string | null
  pose: string | null
  depth: string | null
  region: string | null
  lineart: string | null
}

type PreviewKey = keyof StudioPreviews

type Props = {
  previews: StudioPreviews
  viewMode: StudioViewMode
  aspect: number
  onChangeViewMode: (mode: StudioViewMode) => void
  className?: string
}

/**
 * 生成に渡すものの見本（表示（合成）/ ポーズ / 奥行き / 領域 / 線画ガイド）。押すと 3D の画面の見え方を切り替える
 */
export function StudioPreviewStrip(props: Props) {
  const { t } = useLingui()

  const items: {
    key: PreviewKey
    label: string
    mode: StudioViewMode | null
    note?: string
  }[] = [
    { key: "composite", label: t`表示（合成）`, mode: "model" },
    { key: "pose", label: t`ポーズ（人物）`, mode: "pose" },
    { key: "depth", label: t`奥行き（深度）`, mode: "depth" },
    { key: "region", label: t`領域（セグメント）`, mode: "region" },
    { key: "lineart", label: t`線画ガイド`, mode: null, note: t`準備中` },
  ]

  return (
    <div className={cn("flex gap-2 overflow-x-auto", props.className)}>
      {items.map((item) => {
        const url = props.previews[item.key]
        const isActive = item.mode !== null && props.viewMode === item.mode
        return (
          <button
            key={item.key}
            type="button"
            disabled={item.mode === null}
            onClick={() => item.mode && props.onChangeViewMode(item.mode)}
            className={cn(
              "flex w-24 shrink-0 flex-col gap-1 rounded-lg border p-1 text-left md:w-28",
              isActive
                ? configAccentSelected
                : "border-border bg-background hover:bg-muted",
              item.mode === null && "cursor-default",
            )}
            aria-pressed={isActive}
          >
            <span
              className="block w-full overflow-hidden rounded bg-[#1f2430]"
              style={{ aspectRatio: String(props.aspect) }}
            >
              {url && (
                <img src={url} alt="" className="size-full object-contain" />
              )}
            </span>
            <span className="truncate text-[11px]">
              {item.label}
              {item.note && (
                <span className="ml-1 text-muted-foreground">
                  ({item.note})
                </span>
              )}
            </span>
          </button>
        )
      })}
    </div>
  )
}
