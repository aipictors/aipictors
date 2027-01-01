const MIRROR_STYLE_PROPERTIES = [
  "boxSizing",
  "width",
  "minHeight",
  "paddingTop",
  "paddingRight",
  "paddingBottom",
  "paddingLeft",
  "borderTopWidth",
  "borderRightWidth",
  "borderBottomWidth",
  "borderLeftWidth",
  "fontFamily",
  "fontSize",
  "fontWeight",
  "fontStyle",
  "lineHeight",
  "letterSpacing",
  "textIndent",
  "textTransform",
  "whiteSpace",
  "wordBreak",
  "overflowWrap",
  "tabSize",
] as const

let mirror: HTMLTextAreaElement | null = null

/**
 * 入力欄の中身がちょうど収まる高さ(px)を測る。
 * 入力欄そのものの高さは変えず、見えない複製で測る。
 * 入力欄を一度 auto に縮めると、ページが短くなって iOS Safari が表示位置を動かすため。
 */
export const measureTextareaHeight = (element: HTMLTextAreaElement) => {
  if (!mirror) {
    mirror = document.createElement("textarea")
    mirror.setAttribute("aria-hidden", "true")
    mirror.tabIndex = -1
    mirror.readOnly = true
    mirror.style.cssText =
      "position:fixed;top:0;left:-9999px;height:auto;max-height:none;visibility:hidden;overflow:hidden;pointer-events:none;resize:none;"
  }

  const computed = window.getComputedStyle(element)
  for (const property of MIRROR_STYLE_PROPERTIES) {
    mirror.style[property] = computed[property]
  }
  mirror.style.width = `${element.getBoundingClientRect().width}px`
  mirror.rows = element.rows
  mirror.value = element.value

  document.body.appendChild(mirror)
  const height = mirror.scrollHeight
  document.body.removeChild(mirror)

  return height
}
