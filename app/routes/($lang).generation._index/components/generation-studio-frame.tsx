import { useLingui } from "@lingui/react/macro"
import { type ReactNode, useEffect, useState } from "react"
import { cn } from "~/lib/utils"
import HomeHeader from "~/routes/($lang)._main._index/components/home-header"
import {
  type GenerationMode,
  GenerationModeSwitch,
} from "~/routes/($lang).generation._index/components/generation-mode-switch"

type Props = {
  current: GenerationMode
  /** 左のメニューの「マイプロジェクト」の行き先 */
  projectsTo?: string
  /** 左のメニューの「生成履歴」の行き先 */
  historyHref?: string
  /** スマホの「対話生成 ▾」を中身の側（対話の上のバーなど）に出すときは枠では出さない */
  hideMobileSwitch?: boolean
  /** 中身を画面の高さいっぱい（ヘッダーの下から）にする（対話生成） */
  isFullHeight?: boolean
  children: ReactNode
}

const COLLAPSED_KEY = "aipictors-studio-sidebar-collapsed"

/**
 * 生成機能（対話・テキスト・動画など）の共通の枠（オーナーのデザイン）。
 * 上 = Aipictors Studio のヘッダー（≡・ロゴ｜画像生成・コイン・通知・ヘルプ・アイコン）、
 * PC = 左のメニュー（対話生成・テキスト生成・3D構図生成・動画生成、下にマイプロジェクト・生成履歴・設定。≡ でアイコンだけに）、
 * スマホ = ヘッダーの下に「対話生成 ▾」のプルダウン
 */
export function GenerationStudioFrame(props: Props) {
  const { t } = useLingui()
  const [isCollapsed, setIsCollapsed] = useState(false)
  useEffect(() => {
    const saved = window.localStorage.getItem(COLLAPSED_KEY)
    // 覚えた設定がなければ、画面が狭いとき（左メニューで入力欄が狭くなる幅）はアイコンだけにする
    setIsCollapsed(saved === null ? window.innerWidth < 1400 : saved === "1")
  }, [])
  const toggle = () => {
    setIsCollapsed((value) => {
      window.localStorage.setItem(COLLAPSED_KEY, value ? "0" : "1")
      return !value
    })
  }
  return (
    <>
      <HomeHeader
        variant="studio"
        alwaysShowTitle={true}
        title={t`Aipictors Studio`}
        studioSection={props.current === "video" ? t`動画生成` : t`画像生成`}
        onToggleStudioSidebar={toggle}
      />
      <aside className="fixed top-[72px] bottom-0 left-0 z-30 hidden overflow-y-auto border-r bg-background md:block">
        <GenerationModeSwitch
          current={props.current}
          layout="sidebar"
          isCollapsed={isCollapsed}
          projectsTo={props.projectsTo ?? "/generation/studio/scenes"}
          historyHref={props.historyHref}
        />
      </aside>
      <div
        className={cn(
          "bg-[#f7f6fb] transition-[padding] dark:bg-background",
          isCollapsed ? "md:pl-[72px]" : "md:pl-[232px]",
          props.isFullHeight
            ? "h-[calc(100dvh-56px)] md:h-[calc(100dvh-72px)]"
            : "min-h-[calc(100dvh-56px)] md:min-h-[calc(100dvh-72px)]",
        )}
      >
        {!props.hideMobileSwitch && (
          <div className="px-4 pt-3 pb-1 md:hidden">
            <GenerationModeSwitch current={props.current} layout="dropdown" />
          </div>
        )}
        {props.children}
      </div>
    </>
  )
}
