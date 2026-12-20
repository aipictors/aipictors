import { useLingui } from "@lingui/react/macro"
import type { ReactNode } from "react"
import HomeHeader from "~/routes/($lang)._main._index/components/home-header"
import {
  type GenerationMode,
  GenerationModeSwitch,
} from "~/routes/($lang).generation._index/components/generation-mode-switch"

type Props = {
  current: GenerationMode
  /** ヘッダーの「マイプロジェクト」の行き先 */
  projectsTo?: string
  /** 左のメニューの「履歴」の行き先 */
  historyHref?: string
  children: ReactNode
}

/**
 * 生成機能（テキスト・動画など）の共通の枠。
 * 上 = Aipictors Studio のヘッダー（戻る・マイプロジェクト・通知・アイコン）、
 * PC = 左の縦のメニュー（動画・イラスト・3D構図・対話生成・履歴）、スマホ = 「対話生成 ▾」の切り替え
 */
export function GenerationStudioFrame(props: Props) {
  const { t } = useLingui()
  return (
    <>
      <HomeHeader
        variant="studio"
        alwaysShowTitle={true}
        title={t`Aipictors Studio`}
        projectsTo={props.projectsTo}
      />
      <aside className="fixed top-[72px] bottom-0 left-0 z-30 hidden border-r bg-background/80 backdrop-blur md:block">
        <GenerationModeSwitch
          current={props.current}
          layout="rail"
          historyHref={props.historyHref}
        />
      </aside>
      <div className="md:pl-[72px]">
        <div className="px-4 pt-3 pb-1 md:hidden">
          <GenerationModeSwitch current={props.current} layout="dropdown" />
        </div>
        {props.children}
      </div>
    </>
  )
}
