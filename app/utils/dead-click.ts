import { isSampledSession } from "~/utils/cls-attribution"
import { flushEventLog, logEventItem } from "~/utils/event-log"

/**
 * 押しても何も起きなかったクリック（Clarity の dead click にあたるもの）を dead_click として操作の記録に送る。
 * Clarity の URL 別の数字には主要ページが欠け、要素までは分からないので、要素別に自前で数えられるようにする。
 *
 * - 間引き: セッションの DEAD_CLICK_SAMPLE_RATE だけ（セッション ID で決める。cls_shift とは別の選び方）、
 *   1 セッション DEAD_CLICK_MAX_PER_SESSION 件まで
 * - 「何も起きない」: 押し始め（pointerdown）から、離して click が来てから DEAD_CLICK_WINDOW_MS までの間に、DOM の変化・URL の変化・スクロール・
 *   ウィンドウのフォーカスが外れる（ファイル選択・別タブ・アプリへの移動）のどれもないこと。
 *   文字を選んでいるとき・入力欄を押したときは数えない。
 *   DOM の変化のうち、body の外（GTM の script・Google 広告が html に足す枠など）・広告の中・
 *   script / link / iframe の出し入れ・押した所と関係のない要素の style だけの変化（自動で動くカルーセルなど）は数えない
 *   （本番の作品ページでは押した直後にこれらが毎回変わり、何を押しても「反応あり」になっていた）
 * - 送るのは押した要素の短いセレクタ（タグとクラス 3 つまで、親 1 段）と画面の幅だけ。文字・ID・URL のクエリは送らない
 * - x: t セレクタ / i 押した所がリンク・ボタンなどの中か（1） / vw 画面の幅 / sr 間引き率（%）
 */

export const DEAD_CLICK_SAMPLE_RATE = 0.1
export const DEAD_CLICK_MAX_PER_SESSION = 10
export const DEAD_CLICK_WINDOW_MS = 1000
/** 押し始めから click までこれ以上かかったら見張りをやめる */
const PROBE_MAX_MS = 5000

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

const IGNORED_NODE_NAMES = new Set([
  "SCRIPT",
  "LINK",
  "STYLE",
  "META",
  "NOSCRIPT",
  "IFRAME",
  "INS",
])

const THIRD_PARTY_SELECTOR =
  "ins,iframe,[id^='google'],[id^='aswift'],[data-ad-slot],[data-google-query-id]"

type MutationLike = {
  type: string
  target: Node
  attributeName?: string | null
  addedNodes?: ArrayLike<Node>
  removedNodes?: ArrayLike<Node>
}

/** 押したことで起きたとみなす DOM の変化か（サイトの外のスクリプト・広告・自動で動くものの変化は除く） */
export function isEffectMutation(
  record: MutationLike,
  clicked: Node,
  body: Node,
): boolean {
  const target = record.target
  const element =
    target.nodeType === 1 ? (target as Element) : target.parentElement
  if (!element || !body.contains(element)) return false
  if (element.closest(THIRD_PARTY_SELECTOR)) return false
  if (record.type === "childList") {
    const nodes = [
      ...Array.from(record.addedNodes ?? []),
      ...Array.from(record.removedNodes ?? []),
    ]
    return nodes.some((node) =>
      node.nodeType === 3
        ? (node.textContent ?? "").trim() !== ""
        : !IGNORED_NODE_NAMES.has(node.nodeName),
    )
  }
  if (record.type === "attributes" && record.attributeName === "style") {
    return element.contains(clicked) || clicked.contains(element)
  }
  return true
}

let isStarted = false

type Probe = {
  href: string
  scrollY: number
  hasEffect: boolean
  stop: () => void
  timer: ReturnType<typeof setTimeout>
}

/** 押し始め（pointerdown）から変化を見る。mousedown・mouseup・pointerdown で開く UI（Radix のメニューなど）の変化も拾うため */
function startProbe(target: Element): Probe {
  const markEffect = () => {
    probe.hasEffect = true
  }
  const observer = new MutationObserver((records) => {
    if (
      records.some((record) => isEffectMutation(record, target, document.body))
    ) {
      markEffect()
    }
  })
  const stop = () => {
    clearTimeout(probe.timer)
    observer.disconnect()
    window.removeEventListener("blur", markEffect)
    window.removeEventListener("scroll", markEffect)
    document.removeEventListener("visibilitychange", markEffect)
  }
  const probe: Probe = {
    href: window.location.href,
    scrollY: window.scrollY,
    hasEffect: false,
    stop,
    // click が来ない（長押し・スクロールに変わった）ときに見張りを外す
    timer: setTimeout(stop, PROBE_MAX_MS),
  }
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    attributes: true,
    characterData: true,
  })
  window.addEventListener("blur", markEffect)
  window.addEventListener("scroll", markEffect, { passive: true })
  document.addEventListener("visibilitychange", markEffect)
  return probe
}

/** 記録を始める（root から、間引きで選ばれたセッションだけ） */
export function startDeadClickObserver() {
  if (isStarted || typeof window === "undefined") return
  isStarted = true
  let sentCount = 0
  let probe: Probe | null = null

  document.addEventListener(
    "pointerdown",
    (event) => {
      if (sentCount >= DEAD_CLICK_MAX_PER_SESSION) return
      if (!event.isTrusted || event.button !== 0) return
      if (!(event.target instanceof Element)) return
      probe?.stop()
      probe = startProbe(event.target)
    },
    { capture: true, passive: true },
  )

  document.addEventListener(
    "click",
    (event) => {
      const current = probe
      probe = null
      // キーボードでの click など、押し始めを見ていないものは数えない
      if (!current) return
      const target = event.target
      if (
        sentCount >= DEAD_CLICK_MAX_PER_SESSION ||
        !event.isTrusted ||
        event.button !== 0 ||
        !(target instanceof Element) ||
        target.closest(TEXT_ENTRY_SELECTOR) ||
        // 文字を選んでいる（ダブルクリックで語を選んだなど）のは操作として扱わない
        (window.getSelection()?.toString() ?? "") !== ""
      ) {
        current.stop()
        return
      }
      clearTimeout(current.timer)
      window.setTimeout(() => {
        current.stop()
        if (current.hasEffect || !target.isConnected) return
        if (
          window.location.href !== current.href ||
          window.scrollY !== current.scrollY
        ) {
          return
        }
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
