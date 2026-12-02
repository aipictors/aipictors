import { useSearchParams } from "@remix-run/react"
import { useEffect, useRef } from "react"
import {
  STYLE_GALLERY_MODELS,
  STYLE_PRESET_MAP,
} from "~/lib/style-presets/style-presets"
import { useApplyStyle } from "~/routes/($lang).generation._index/hooks/use-apply-style"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"

/**
 * ?style=<slug>&styleModel=<illust|semi|real> でスタイル見本のモデルとプロンプトを入れる
 * （スタイル見本ギャラリーの「このスタイルで生成」）
 */
export function GenerationStyleFromUrl() {
  const [searchParams, setSearchParams] = useSearchParams()
  const slug = searchParams.get("style")
  const modelParam = searchParams.get("styleModel")
  const context = useGenerationContext()
  const applyStyle = useApplyStyle()
  const appliedRef = useRef<string | null>(null)

  useEffect(() => {
    if (!slug || context.imageModels.length === 0) return
    const key = `${slug}:${modelParam}`
    if (appliedRef.current === key) return
    appliedRef.current = key
    const style = STYLE_PRESET_MAP[slug]
    const model =
      STYLE_GALLERY_MODELS.find((item) => item.id === modelParam) ??
      STYLE_GALLERY_MODELS[0]
    if (style && model) applyStyle(style, model)
    const next = new URLSearchParams(searchParams)
    next.delete("style")
    next.delete("styleModel")
    setSearchParams(next, { replace: true, preventScrollReset: true })
  }, [slug, modelParam, context.imageModels.length])

  return null
}
