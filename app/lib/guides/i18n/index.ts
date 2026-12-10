import { GUIDE_TEXT_ZH_HANT } from "~/lib/guides/i18n/zh-Hant"
import { GUIDE_TEXT_KO } from "~/lib/guides/i18n/ko"
import { GUIDE_TEXT_ZH_HANS } from "~/lib/guides/i18n/zh-Hans"
import { GUIDE_TEXT_RU } from "~/lib/guides/i18n/ru"
import { GUIDE_TEXT_ES } from "~/lib/guides/i18n/es"
import { GUIDE_TEXT_PT } from "~/lib/guides/i18n/pt"
import { GUIDE_TEXT_DE } from "~/lib/guides/i18n/de"
import { GUIDE_TEXT_FR } from "~/lib/guides/i18n/fr"
import { GUIDE_TEXT_IT } from "~/lib/guides/i18n/it"
import { GUIDE_TEXT_ID } from "~/lib/guides/i18n/id"
import { GUIDE_TEXT_SV } from "~/lib/guides/i18n/sv"
import { GUIDE_TEXT_HI } from "~/lib/guides/i18n/hi"
import { GUIDE_TEXT_VI } from "~/lib/guides/i18n/vi"
import { GUIDE_TEXT_TH } from "~/lib/guides/i18n/th"
import type { GuideLocaleText } from "~/lib/guides/guide-types"
import type { SupportedLocale } from "~/lib/i18n/locales"

/**
 * 解説記事の、日本語・英語以外の言語の版（英語版から scripts/guide-i18n/translate.ts で訳した）
 */
export const GUIDE_TEXT_TRANSLATED: Partial<
  Record<SupportedLocale, GuideLocaleText>
> = {
  "zh-Hant": GUIDE_TEXT_ZH_HANT,
  ko: GUIDE_TEXT_KO,
  "zh-Hans": GUIDE_TEXT_ZH_HANS,
  ru: GUIDE_TEXT_RU,
  es: GUIDE_TEXT_ES,
  pt: GUIDE_TEXT_PT,
  de: GUIDE_TEXT_DE,
  fr: GUIDE_TEXT_FR,
  it: GUIDE_TEXT_IT,
  id: GUIDE_TEXT_ID,
  sv: GUIDE_TEXT_SV,
  hi: GUIDE_TEXT_HI,
  vi: GUIDE_TEXT_VI,
  th: GUIDE_TEXT_TH,
}
