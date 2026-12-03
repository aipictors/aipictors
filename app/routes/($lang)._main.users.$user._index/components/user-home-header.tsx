import { type FragmentOf, graphql, readFragment } from "gql.tada"
import type React from "react"
import { useEffect, useRef, useState } from "react"
import { GachaHeaderFrameOverlay } from "~/components/gacha/gacha-header-frame-overlay"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { withIconUrlFallback } from "~/utils/with-icon-url-fallback"

type Props = {
  user: FragmentOf<typeof UserHomeHeaderFragment>
  userIconView: React.ReactNode
  /** R18 のページで R18 用のヘッダー画像を出すとき（null・未指定はいつものヘッダー） */
  headerImageUrl?: string | null
}

/**
 * ユーザーページの上部（ヘッダー画像＋プロフィール）
 * ヘッダー画像は本文と同じ幅で、スマホも PC も 3:1（設定画面の切り抜き 1200×400 と同じ比率。スマホだけ 5:2 にしていた頃は画像の左右と枠が切れていた）。
 * スマホも左右に少し余白を取って角を丸め、枠の飾りが画面の端で切れないようにする。
 * 画像は 1 枚だけ読み込む（以前は背景とぼかし用に同じ画像を 2 回描いていた）
 */
export function UserHomeHeader(props: Props) {
  const user = readFragment(UserHomeHeaderFragment, props.user)
  const originalHeaderImageUrl = props.headerImageUrl || user.headerImageUrl
  // 動くヘッダーは Aipictors+ に入っている間だけ動く。やめたら 1 コマ目の静止画にする（ファイルは消さない）
  const headerImageUrl = user.pass
    ? originalHeaderImageUrl
    : (toResizedImageUrl(originalHeaderImageUrl, 1280, { still: true }) ??
      originalHeaderImageUrl)
  // 読めないヘッダー画像（消えたファイル・画像でない中身）はリンク切れの印を出さず、アイコンの背景に切り替える
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  const headerRef = useRef<HTMLImageElement>(null)
  // SSR の画像はハイドレーションの前に読み込みに失敗していることがある（onError が届かない）ので、読み終わった画像の幅も見る
  useEffect(() => {
    const img = headerRef.current
    if (img?.complete && img.naturalWidth === 0 && headerImageUrl) {
      setBrokenUrl(headerImageUrl)
    }
  }, [headerImageUrl])
  const showHeaderImage =
    Boolean(headerImageUrl) && brokenUrl !== headerImageUrl

  return (
    <div
      className="group/user-header mx-auto w-full max-w-6xl px-2 pt-2 md:px-8 md:pt-4"
      data-header-frame={user.headerFrame ? "" : undefined}
    >
      {/* ヘッダー枠は角の飾りまで画像いっぱいに描いてあるので、角丸で切り抜く画像の箱の外に重ねる */}
      <div className="relative">
        <div className="relative aspect-[3/1] w-full overflow-hidden rounded-xl bg-muted md:rounded-3xl">
          {showHeaderImage && headerImageUrl ? (
            <img
              ref={headerRef}
              onError={() => setBrokenUrl(headerImageUrl)}
              src={headerImageUrl}
              alt=""
              className="absolute inset-0 size-full object-cover"
              width={1200}
              height={400}
              fetchPriority="high"
              decoding="async"
            />
          ) : (
            // ヘッダー画像がない・読めない人は、アイコンの色を広げて背景にする
            <img
              src={toResizedImageUrl(withIconUrlFallback(user.iconUrl), 96, {
                still: true,
              })}
              alt=""
              className="absolute inset-0 size-full scale-125 object-cover opacity-80 blur-3xl saturate-150"
              decoding="async"
            />
          )}
        </div>
        {user.headerFrame && (
          <GachaHeaderFrameOverlay slug={user.headerFrame.slug} />
        )}
      </div>
      <div className="relative z-10 px-4 pt-3 pb-4 md:px-6">
        {props.userIconView}
      </div>
    </div>
  )
}

export const UserHomeHeaderFragment = graphql(
  `fragment UserHomeHeaderFragment on UserNode {
    id
    headerImageUrl
    iconUrl
    pass {
      id
    }
    headerFrame {
      slug
    }
  }`,
)
