import { type ReactNode, useEffect, useState } from "react"
import { SidebarContext } from "~/contexts/sidebar-context"
import {
  applySidebarStateToDocument,
  pickInitialSidebarState,
  SIDEBAR_STATE_KEY,
  type SidebarState,
} from "~/utils/sidebar-state"

type Props = {
  children: ReactNode
}

export function SidebarProvider({ children }: Props): React.ReactNode {
  const [sidebarState, setSidebarState] = useState<SidebarState>("expanded") // デフォルトを展開状態に変更

  // html の印（app/utils/sidebar-state.ts）と localStorage も一緒に変える。
  // 保存を state の effect でしていたときは、最初の描画の "expanded" を先に保存してしまい、effect が 2 回走ると保存した状態を読めなかった
  const changeSidebarState = (state: SidebarState) => {
    applySidebarStateToDocument(state)
    setSidebarState(state)
    try {
      localStorage.setItem(SIDEBAR_STATE_KEY, state)
    } catch {
      // localStorage が使えなくても切り替えはできる
    }
  }

  // レスポンシブ対応: 画面サイズに応じて初期状態を設定
  // PC版（1024px以上）では localStorage から復元（なければ展開）、タブレットサイズ（768px-1024px）では省略
  useEffect(() => {
    const handleResize = () => {
      const state = pickInitialSidebarState(
        window.innerWidth,
        localStorage.getItem(SIDEBAR_STATE_KEY),
      )
      if (state !== null) changeSidebarState(state)
    }

    // 初期化時に実行
    handleResize()
    window.addEventListener("resize", handleResize)
    return () => window.removeEventListener("resize", handleResize)
  }, [])

  const toggleSidebar = () => {
    switch (sidebarState) {
      case "expanded":
        changeSidebarState("collapsed")
        return
      default:
        changeSidebarState("expanded")
    }
  }

  const minimizeSidebar = () => {
    changeSidebarState("minimal")
  }

  return (
    <SidebarContext.Provider
      value={{
        sidebarState,
        setSidebarState: changeSidebarState,
        toggleSidebar,
        minimizeSidebar,
      }}
    >
      {children}
    </SidebarContext.Provider>
  )
}
