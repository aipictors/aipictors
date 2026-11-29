import { useLingui } from "@lingui/react/macro"
import { type FragmentOf, graphql } from "gql.tada"
import { LightbulbIcon } from "lucide-react"
import { useRef } from "react"
import { useTranslation } from "~/hooks/use-translation"
import { Link } from "~/lib/app/locale-router"
import { getJstDate } from "~/utils/jst-date"

/** 上の横並びに出すタグの数（HTML に入るデータを増やしすぎない） */
export const HOME_HOT_TAGS_COUNT = 24

type Props = {
  hotTags: FragmentOf<typeof HomeTagListItemFragment>[]
  themeTitle?: string
  themeEnTitle?: string | null
  /** R18 のトップ（リンクを /r に） */
  isSensitive?: boolean
}

/**
 * ホーム上部に表示するタグ一覧
 * ブラウザの横スクロールで並べる（以前はカルーセルのライブラリを使っていたが、
 * 開いた直後の初期化でレイアウトの計算をやり直させていて、スマホで重かった）
 */
export function HomeTagList(props: Props) {
  const today = getJstDate()
  const t = useTranslation()
  const { t: tl } = useLingui()
  const drag = useMouseDragScroll()
  const prefix = props.isSensitive ? "/r" : ""

  return (
    <nav aria-label={tl`おすすめのタグ`}>
      <ul
        ref={drag.ref}
        className="-mx-1 flex snap-x gap-2 overflow-x-auto overscroll-x-contain px-1 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        onPointerDown={drag.onPointerDown}
        onPointerMove={drag.onPointerMove}
        onPointerUp={drag.onPointerUp}
        onPointerCancel={drag.onPointerUp}
        onClickCapture={drag.onClickCapture}
        onDragStart={(event) => event.preventDefault()}
      >
        {props.themeTitle && (
          <li className="shrink-0 snap-start">
            <Link
              to={`${prefix}/themes/${today.getFullYear()}/${today.getMonth() + 1}/${today.getDate()}`}
              className="flex h-10 items-center gap-1.5 rounded-full bg-linear-to-r from-violet-600 to-fuchsia-500 pr-4 pl-3 font-bold text-sm text-white shadow-sm transition-opacity hover:opacity-90"
            >
              <LightbulbIcon className="size-4 shrink-0" />
              {t.isEnglish
                ? t.tag(props.themeTitle, props.themeEnTitle)
                  ? `Today's theme: ${t.tag(props.themeTitle, props.themeEnTitle)}`
                  : "Today's theme"
                : `今日のお題「${props.themeTitle}」`}
            </Link>
          </li>
        )}
        {props.hotTags?.map((tag) => {
          const label = t.tag(tag.name, tag.enName)
          if (label === null) return null
          return (
            <li className="shrink-0 snap-start" key={tag.id}>
              <Link
                to={`${prefix}/tags/${tag.name}`}
                className="flex h-10 items-center rounded-full border bg-card px-4 font-medium text-sm transition-colors hover:bg-muted"
              >
                <span className="mr-0.5 text-muted-foreground">#</span>
                {label}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}

/**
 * PC のマウスでもドラッグで横にスクロールできるようにする（タッチ・トラックパッドはブラウザに任せる）
 */
function useMouseDragScroll() {
  const ref = useRef<HTMLUListElement>(null)
  const state = useRef({ isDown: false, startX: 0, startScroll: 0, moved: 0 })

  return {
    ref,
    onPointerDown: (event: React.PointerEvent<HTMLUListElement>) => {
      if (event.pointerType !== "mouse" || event.button !== 0 || !ref.current) {
        return
      }
      state.current = {
        isDown: true,
        startX: event.clientX,
        startScroll: ref.current.scrollLeft,
        moved: 0,
      }
    },
    onPointerMove: (event: React.PointerEvent<HTMLUListElement>) => {
      if (!state.current.isDown || !ref.current) return
      const dx = event.clientX - state.current.startX
      state.current.moved = Math.max(state.current.moved, Math.abs(dx))
      if (state.current.moved > 4) {
        ref.current.scrollLeft = state.current.startScroll - dx
      }
    },
    onPointerUp: () => {
      state.current.isDown = false
    },
    // ドラッグしたあとに指を離した位置のタグが開かないようにする
    onClickCapture: (event: React.MouseEvent<HTMLUListElement>) => {
      if (state.current.moved > 4) {
        event.preventDefault()
        event.stopPropagation()
        state.current.moved = 0
      }
    },
  }
}

export const HomeTagListItemFragment = graphql(
  `fragment HomeTagListItem on TagNode @_unmask {
    id
    name
    enName
  }`,
)
