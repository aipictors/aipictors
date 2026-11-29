import { DropdownMenuRadioItem } from "~/components/ui/dropdown-menu"
import { LOCALES } from "~/i18n/locales"

/**
 * 言語の選択肢（その言語の名前で出す）
 */
export function LocaleRadioItems() {
  return (
    <>
      {LOCALES.map((locale) => (
        <DropdownMenuRadioItem
          key={locale.code}
          value={locale.code}
          lang={locale.hreflang}
        >
          {locale.nativeName}
        </DropdownMenuRadioItem>
      ))}
    </>
  )
}
