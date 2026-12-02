import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"
import { useStudioTaskScenes } from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import {
  type GenerationSourceItem,
  useGenerationSources,
} from "~/routes/($lang).generation._index/utils/generation-source-store"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"

type Props = {
  nanoid: string
  /** サーバーの履歴に残っている img2img の元画像 URL */
  t2tImageUrl?: string | null
  t2tDenoisingStrengthSize?: string | null
}

type Entry = {
  key: string
  label: string
  detail: string
  src: string
}

/**
 * 履歴の詳細の「元にした画像」欄。
 * 3D の構図（サムネ）・ControlNet の各画像・img2img の元画像を、種類名と強さ付きで並べる。
 * 構図と ControlNet はこのブラウザに残したものだけ。img2img の元画像はサーバーの履歴からも出る
 */
export function GenerationSourceImages(props: Props) {
  const { t } = useLingui()
  const scenes = useStudioTaskScenes()
  const record = useGenerationSources(props.nanoid)
  const [zoom, setZoom] = useState<Entry | null>(null)

  const kindLabel = (item: GenerationSourceItem) => {
    if (item.kind === "depth") return t`奥行き`
    if (item.kind === "i2i") return t`img2img の元画像`
    return t`ControlNet`
  }

  const entries: Entry[] = []
  const scene = scenes.get(props.nanoid)
  if (scene?.thumbnail) {
    entries.push({
      key: "scene",
      label: t`3D の構図`,
      detail: "",
      src: scene.thumbnail,
    })
  }
  let hasI2i = false
  for (const [index, item] of (record?.items ?? []).entries()) {
    const src = item.thumbnail ?? item.url
    if (!src) continue
    if (item.kind === "i2i") hasI2i = true
    const parts = [
      item.module,
      item.weight !== null ? `${t`強さ`} ${item.weight}` : null,
      item.strength !== null ? `${t`変更度`} ${item.strength}` : null,
    ].filter(Boolean)
    entries.push({
      key: `${item.kind}-${index}`,
      label: kindLabel(item),
      detail: parts.join(" / "),
      src: item.thumbnail ? src : normalizeGenerativeFileUrl(src),
    })
  }
  // 別の端末で作った履歴でも、サーバーに残っている img2img の元画像は出す
  if (!hasI2i && props.t2tImageUrl) {
    entries.push({
      key: "i2i-server",
      label: t`img2img の元画像`,
      detail: props.t2tDenoisingStrengthSize
        ? `${t`変更度`} ${props.t2tDenoisingStrengthSize}`
        : "",
      src: normalizeGenerativeFileUrl(props.t2tImageUrl),
    })
  }

  if (entries.length === 0) return null

  return (
    <div className="w-full space-y-2" data-testid="generation-source-images">
      <p className="font-bold">{t`元にした画像`}</p>
      <div className="flex flex-wrap items-start gap-3">
        {entries.map((entry) => (
          <button
            key={entry.key}
            type="button"
            className="w-24 shrink-0 space-y-1 text-left"
            onClick={() => setZoom(entry)}
          >
            <img
              src={entry.src}
              alt={entry.label}
              className="block h-24 w-24 rounded-md border bg-muted object-contain"
              loading="lazy"
            />
            <p className="text-xs font-bold leading-tight">{entry.label}</p>
            {entry.detail && (
              <p className="text-muted-foreground text-xs leading-tight">
                {entry.detail}
              </p>
            )}
          </button>
        ))}
      </div>
      <Dialog open={zoom !== null} onOpenChange={(open) => !open && setZoom(null)}>
        <DialogContent className="max-w-[min(92vw,720px)]">
          <DialogTitle>{zoom?.label}</DialogTitle>
          <DialogDescription>{zoom?.detail}</DialogDescription>
          {zoom && (
            <img
              src={zoom.src}
              alt={zoom.label}
              className="max-h-[75vh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
