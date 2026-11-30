export type SidebarState = "expanded" | "collapsed" | "minimal"

export const SIDEBAR_STATE_KEY = "sidebar-state"

/**
 * PC のサイドバーの最初の状態（app/components/sidebar-provider.tsx）
 * 1024px 以上は前回の状態（なければ展開）、768〜1023px は省略、それより狭いとサイドバーを出さない（null）
 */
export const pickInitialSidebarState = (
  width: number,
  saved: string | null,
): SidebarState | null => {
  if (width >= 1024) {
    return saved === "collapsed" || saved === "minimal" ? saved : "expanded"
  }
  if (width >= 768) return "collapsed"
  return null
}

/**
 * サーバーはいつも展開で描画するので、たたんでいる人は hydration のあとに本文・ヘッダーが横にずれていた（CLS）。
 * 描画前に html の data-aip-sidebar に状態を入れ、app/theme.css でその状態の余白を先に当てる。
 * pickInitialSidebarState と同じ判定
 */
export const SIDEBAR_STATE_INLINE_SCRIPT = `try{var w=innerWidth,s=null;if(w>=1024){s=localStorage.getItem("${SIDEBAR_STATE_KEY}")}else if(w>=768){s="collapsed"}if(s==="collapsed"||s==="minimal")document.documentElement.dataset.aipSidebar=s}catch(e){}`

/** サイドバーの状態が変わったら html の印も合わせる（たたんだ人が開いたときに CSS の上書きを外す） */
export const applySidebarStateToDocument = (state: SidebarState) => {
  if (typeof document === "undefined") return
  document.documentElement.dataset.aipSidebar = state
}
