import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { toast } from "sonner"

/**
 * 画面にある生成ボタン（data-generation-submit）を押す
 * 生成の条件確認やダイアログは生成ボタン側に任せる
 */
export function requestGenerationSubmit(i18n: I18n) {
  if (typeof document === "undefined") return
  const buttons = Array.from(
    document.querySelectorAll<HTMLButtonElement>(
      "[data-generation-submit] button",
    ),
  )
  const button = buttons.find((element) => element.getClientRects().length > 0)
  if (button === undefined) {
    toast(i18n._(msg`生成ボタンが見つかりません。画面を更新してください。`))
    return
  }
  if (button.disabled) {
    toast(i18n._(msg`いまは生成できません。少し待ってからお試しください。`))
    return
  }
  button.click()
}
