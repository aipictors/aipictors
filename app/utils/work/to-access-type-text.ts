import { useLingui } from "@lingui/react/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

/**
 * 作品の公開状態の文言を返す
 * @param
 */
export const toAccessTypeText: (
  type: IntrospectionEnum<"AccessType">,
) => string | undefined = (
  type: IntrospectionEnum<"AccessType">,
): string | undefined => {
  const { t } = useLingui()

  switch (type) {
    case "PUBLIC":
      return t`公開`
    case "SILENT":
      return t`公開(新着無)`
    case "PRIVATE":
      return t`非公開`
    case "LIMITED":
      return t`限定公開`
    case "DRAFT":
      return t`下書き`
  }
}
