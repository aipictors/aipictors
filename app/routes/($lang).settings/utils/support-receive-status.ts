import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * 推しの受け取りの設定を、いまどうなっているかの一文にまとめる（設定の欄の上に出す）
 */
export const toSupportReceiveStatus = (props: {
  isRejectAll: boolean
  isRejectPremium: boolean
  isRejectFree: boolean
}): { level: "open" | "limited" | "closed"; label: MessageDescriptor } => {
  if (props.isRejectAll) {
    return {
      level: "closed",
      label: msg`推しを受け付けていません（だれもあなたを推せません）`,
    }
  }
  if (props.isRejectPremium && props.isRejectFree) {
    return {
      level: "limited",
      label: msg`フリーコインでの推しだけ受け付け、コインは受け取りません（推しの pt だけ付きます）`,
    }
  }
  if (props.isRejectPremium) {
    return {
      level: "limited",
      label: msg`フリーコインでの推しだけ受け付けています`,
    }
  }
  if (props.isRejectFree) {
    return {
      level: "limited",
      label: msg`プレミアムコインは受け取り、フリーコインは受け取りません（推しの pt は付きます）`,
    }
  }
  return {
    level: "open",
    label: msg`すべての推しを受け付けています`,
  }
}
