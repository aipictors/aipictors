import { useContext } from "react"
import { SidebarContext } from "~/contexts/sidebar-context"
import { cn } from "~/lib/utils"

type Props = Readonly<{
  children: React.ReactNode
  announcement?: React.ReactNode
  isSmallLeftPadding?: boolean
  /** 三本線をサイドバーのあるページ（home-route-list の left-7）と同じ位置に置く */
  isBrandAligned?: boolean
  /** PC でも背景と下の線を付ける（生成機能の共通ヘッダー） */
  isSolid?: boolean
}>

export function AppHeader(props: Props): React.ReactNode {
  const sidebarContext = useContext(SidebarContext)

  const leftPaddingClass = (() => {
    if (props.isBrandAligned) return "pl-5 max-[359px]:pl-2 md:pl-7"
    if (props.isSmallLeftPadding) return "md:pl-4 lg:pl-8"

    const sidebarState = sidebarContext?.sidebarState

    // Sidebar widths (see AppContents): expanded=232px, collapsed=80px
    // Add extra breathing room so header items never feel cramped/overlapped.
    if (sidebarState === "collapsed") return "md:pl-[136px]"
    if (sidebarState === "minimal") return "md:pl-14"
    // aip-sidebar-expanded: 描画前にたたんだ状態の余白へ上書きする目印（app/utils/sidebar-state.ts）
    return "aip-sidebar-expanded-header md:pl-[288px]"
  })()

  return (
    <>
      {/* スマホは画面の左端から置く（親の余白の分だけ右へずれ、右端のアイコンが画面の端に付いていた） */}
      <header className="fixed z-50 w-full max-w-[100vw] overflow-x-clip max-md:left-0">
        <div
          className={cn(
            // スマホは高さ 56px。スクロールすると作品の上に重なるので背景を付ける（PC はこれまでどおり）
            "flex w-full min-w-0 flex-wrap items-center justify-between gap-2 bg-background/95 px-3 py-2 max-[359px]:gap-1 max-[359px]:px-2 backdrop-blur-md md:flex-nowrap md:gap-4 md:bg-transparent md:px-4 md:py-4 md:backdrop-blur-none",
            "pl-3",
            leftPaddingClass,
            props.isSolid &&
              "border-b md:h-[72px] md:bg-background/95 md:py-0 md:backdrop-blur-md",
          )}
        >
          {props.children}
        </div>
        {props.announcement && props.announcement}
      </header>
      {props.announcement ? (
        <div className={"h-header-with-announcement"} />
      ) : (
        <div className={"h-header"} />
      )}
    </>
  )
}
