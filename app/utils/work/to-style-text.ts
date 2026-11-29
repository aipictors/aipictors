import { useLingui } from "@lingui/react/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"

/**
 * 作品のスタイルの文言を返す
 * @param
 */
export const toStyleText: (
  style: IntrospectionEnum<"ImageStyle">,
) => string | undefined = (
  style: IntrospectionEnum<"ImageStyle">,
): string | undefined => {
  const { t } = useLingui()

  switch (style) {
    case "ILLUSTRATION":
      return t`イラスト`
    case "REAL":
      return t`リアル`
    case "SEMI_REAL":
      return t({ message: `セミリアル`, context: "SemiReal" })
  }
}
