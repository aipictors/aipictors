import { useLingui } from "@lingui/react/macro"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { config, META } from "~/config"
import { SettingsHeader } from "~/routes/($lang).settings/components/settings-header"
import { TranslationNamesForm } from "~/routes/($lang).settings.translation-names/components/translation-names-form"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(
    META.SETTINGS_TRANSLATION_NAMES,
    undefined,
    props.params.lang,
  )
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

/**
 * 翻訳で使う名前（作品の自動翻訳で、キャラ名などが意味で訳されないように登録する）
 */
export default function SettingTranslationNames() {
  const { t } = useLingui()

  return (
    <div className="w-full space-y-4">
      <div className="block md:hidden">
        <SettingsHeader title={t`翻訳で使う名前`} />
      </div>
      <TranslationNamesForm />
    </div>
  )
}
