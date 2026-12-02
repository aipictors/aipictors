import { useLingui } from "@lingui/react/macro"
import type { StylePreset } from "~/lib/style-presets/style-presets"

/**
 * 日本語のときは日本語、それ以外は英語のスタイル名・説明を返す
 */
export const useStyleText = () => {
  const { i18n } = useLingui()
  const isJa = i18n.locale.startsWith("ja")
  return {
    isJa,
    name: (style: StylePreset) => (isJa ? style.ja : style.en),
    subName: (style: StylePreset) => (isJa ? style.en : style.ja),
    desc: (style: StylePreset) => (isJa ? style.descJa : style.descEn),
  }
}
