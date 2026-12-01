import { isSampledSession } from "~/utils/cls-attribution"
import { flushEventLog, logEventItem } from "~/utils/event-log"

/**
 * 押しても何も起きなかったクリック（Clarity の dead click にあたるもの）を dead_click として操作の記録に送る。
 * Clarity の URL 別の数字には主要ページが欠け、要素までは分からないので、要素別に自前で数えられるようにする。
 *
 * - 間引き: セッションの DEAD_CLICK_SAMPLE_RATE だけ（セッション ID で決める。cls_shift とは別の選び方）、
 *   1 セッション DEAD_CLICK_MAX_PER_SESSION 件まで
 * - 「何も起きない」: 押してから DEAD_CLICK_WINDOW_MS の間に、DOM の変化・URL の変化・スクロール・
 *   ウィンドウのフォーカスが外れる（ファイル選択・別タブ・アプリへの移動）のどれもないこと。
 *   文字を選んでいるとき・入力欄を押したときは数えない
 * - 送るのは押した要素の短いセレクタ（タグとクラス 3 つまで、親 1 段）と画面の幅だけ。文字・ID・URL のクエリは送らない
 * - x: t セレクタ / i 押した所がリンク・ボタンなどの中か（1） / vw 画面の幅 / sr 間引き率（%）
 */

export const DEAD_CLICK_SAMPLE_RATE = 0.1
export const DEAD_CLICK_MAX_PER_SESSION = 10
export const DEAD_CLICK_WINDOW_MS = 1000

const SELECTOR_MAX = 160
const MAX_CLASSES = 3

const INTERACTIVE_SELECTOR =
  "a[href],button,summary,label,select,[role=button],[role=link],[role=tab],[role=menuitem],[role=checkbox],[role=switch]"

const TEXT_ENTRY_SELECTOR =
  "input,textarea,select,[contenteditable=''],[contenteditable=true]"

/** このセッションで dead_click を送るか（cls_shift と同じ集団にならないよう、ID に印を足して選ぶ） */
export function isDeadClickSampledSession(
  sessionId: string,
  rate = DEAD_CLICK_SAMPLE_RATE,
  random: () => number = Math.random,
) {
  return isSampledSession(sessionId ? `${sessionId}:dc` : "", rate, random)
}

/** クラス名のうち短いものだけ（Tailwind の任意値 [..]・状態 md: hover: などは落とす） */
function shortClasses(element: Element): string[] {
  const raw =
    typeof element.className === "string"
      ? element.className
      : (element.getAttribute("class") ?? "")
  return raw
    .split(/\s+/)
    .filter((name) => name !== "" && /^[a-zA-Z0-9_-]{1,40}$/.test(name))
    .slice(0, MAX_CLASSES)
}

function describe(element: Element): string {
  const tag = element.tagName.toLowerCase()
  const classes = shortClasses(element)
  return classes.length > 0 ? `${tag}.${classes.join(".")}` : tag
}

/** 押した要素の短いセレクタ（親 1 段 > 要素）。svg の中の path などは svg を押したことにする */
export function deadClickSelector(target: Element): string {
  const svgRoot = target.closest("svg")
  const element = svgRoot ?? target
  const parent = element.parentElement
  const self = describe(element)
  const isTopLevel =
    typeof document !== "undefined" &&
    (parent === document.body || parent === document.documentElement)
  const selector = parent && !isTopLevel ? `${describe(parent)}>${self}` : self
  return selector.length > SELECTOR_MAX
    ? `…${selector.slice(selector.length - (SELECTOR_MAX - 1))}`
    : selector
}

export function buildDeadClickExtra(input: {
  selector: string
  isInteractive: boolean
  viewportWidth: number
  sampleRate?: number
}): string {
  return JSON.stringify({
    t: input.selector,
    ...(input.isInteractive ? { i: 1 } : {}),
    vw: Math.round(input.viewportWidth),
    sr: Math.round((input.sampleRate ?? DEAD_CLICK_SAMPLE_RATE) * 100),
  })
}

let isStarted = false

/** 記録を始める（root から、間引きで選ばれたセッションだけ） */
export function startDeadClickObserver() {
  if (isStarted || typeof window === "undefined") return
  isStarted = true
  let sentCount = 0

  document.addEventListener(
    "click",
    (event) => {
      if (sentCount >= DEAD_CLICK_MAX_PER_SESSION) return
      if (!event.isTrusted || event.button !== 0) return
      const target = event.target
      if (!(target instanceof Element)) return
      if (target.closest(TEXT_ENTRY_SELECTOR)) return
      // 押した時点の選び（ダブルクリックで語を選んだなど）は操作として扱わない
      if ((window.getSelection()?.toString() ?? "") !== "") return

      const href = window.location.href
      const scrollY = window.scrollY
      let hasEffect = false
      const markEffect = () => {
        hasEffect = true
      }
      const observer = new MutationObserver(markEffect)
      observer.observe(document.documentElement, {
        subtree: true,
        childList: true,
        attributes: true,
        characterData: true,
      })
      window.addEventListener("blur", markEffect)
      window.addEventListener("scroll", markEffect, { passive: true })
      document.addEventListener("visibilitychange", markEffect)

      window.setTimeout(() => {
        observer.disconnect()
        window.removeEventListener("blur", markEffect)
        window.removeEventListener("scroll", markEffect)
        document.removeEventListener("visibilitychange", markEffect)
        if (hasEffect || !target.isConnected) return
        if (window.location.href !== href || window.scrollY !== scrollY) return
        if ((window.getSelection()?.toString() ?? "") !== "") return
        if (sentCount >= DEAD_CLICK_MAX_PER_SESSION) return
        sentCount += 1
        logEventItem({
          e: "dead_click",
          p: window.location.pathname.slice(0, 200),
          x: buildDeadClickExtra({
            selector: deadClickSelector(target),
            isInteractive: target.closest(INTERACTIVE_SELECTOR) !== null,
            viewportWidth: window.innerWidth,
          }),
        })
        if (document.visibilityState === "hidden") flushEventLog()
      }, DEAD_CLICK_WINDOW_MS)
    },
    { capture: true, passive: true },
  )
}
