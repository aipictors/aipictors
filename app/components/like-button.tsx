import { useLingui } from "@lingui/react/macro"
import { useApolloClient, useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { HeartGlyph } from "~/components/heart-glyph"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { AuthContext } from "~/contexts/auth-context"
import { useFollowNudge } from "~/hooks/use-follow-nudge"
import { requestAchievementCheck } from "~/lib/achievements/achievement-ui"
import { useDoubleTapLikeHandler } from "~/lib/double-tap-like"
import { isLikeShortcutKeyEvent } from "~/lib/is-like-shortcut-key-event"
import { cn } from "~/lib/utils"
import {
  fetchViewerWorkLike,
  rememberViewerWorkLike,
} from "~/lib/viewer-work-like"
import { logEvent } from "~/utils/event-log"

type Props = {
  size?: number
  text?: string
  /** 指定すると「<countLabel> <いいね数>」を表示し、押したときに数も変わる（text より優先） */
  countLabel?: string
  textColor?: "black" | "white" | null
  onClick?: (liked: boolean) => void
  defaultLiked?: boolean
  defaultLikedCount: number
  likedCount?: number
  targetId?: string
  isSensitive?: boolean
  /** 匿名でいいねするか。指定しなければサーバーが利用者の設定（全年齢・センシティブ）で決める */
  isAnonymous?: boolean
  targetWorkId: string
  targetWorkOwnerUserId: string
  isBackgroundNone?: boolean
  strokeWidth?: number
  isParticle?: boolean
  isUsedShortcutKey?: boolean
  isTargetUserBlocked?: boolean
  isChoiceDialogDisabled?: boolean
  /** 作品ページのボタン。大きさと色はとなりのボタン（推薦・共有など）にそろえ、いいね済みのときだけピンクにする */
  isEmphasized?: boolean
  /** ボタンの最小の幅などのクラス */
  className?: string
  /** 画像の上ではなく文字の横などに置くとき。ハートの影を付けない */
  isShadowNone?: boolean
}

export function LikeButton(props: Props): React.ReactNode {
  const { t } = useLingui()

  const authContext = useContext(AuthContext)

  const apolloClient = useApolloClient()

  const nudgeFollow = useFollowNudge()

  const [createWorkLike, { loading: isCreateLoading }] = useMutation(
    createWorkLikeMutation,
  )
  const [deleteWorkLike, { loading: isDeleteLoading }] = useMutation(
    deleteWorkLikeMutation,
  )

  // ローカルストレージのキー
  const localStorageKey = `work_like_${props.targetWorkId}`

  // ローカルストレージから状態を取得する関数
  const getLocalLikeState = useCallback(() => {
    if (typeof window === "undefined") return null
    try {
      const stored = localStorage.getItem(localStorageKey)
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  }, [localStorageKey])

  // ローカルストレージに状態を保存する関数
  const setLocalLikeState = useCallback(
    (liked: boolean, count: number) => {
      if (typeof window === "undefined") return
      try {
        localStorage.setItem(localStorageKey, JSON.stringify({ liked, count }))
      } catch {
        // ローカルストレージへの保存に失敗した場合は無視
      }
    },
    [localStorageKey],
  )

  // SSR安全な初期状態設定
  const [isLiked, setIsLiked] = useState(props.defaultLiked ?? false)
  const [likedCount, setLikedCount] = useState(props.defaultLikedCount)

  // 保存した数は保存した時点のもの。その後に他の人のいいねで増えていればサーバーの数を使う
  const restoreLikedCount = (localState: { liked: boolean; count: number }) =>
    localState.liked
      ? Math.max(localState.count, props.defaultLikedCount)
      : props.defaultLikedCount

  const displayText =
    props.countLabel !== undefined
      ? `${props.countLabel} ${Math.max(0, likedCount)}`.trim()
      : props.text

  // クライアントサイドでのみローカルストレージから状態を復元
  useEffect(() => {
    const localState = getLocalLikeState()
    if (localState !== null) {
      setIsLiked(localState.liked)
      setLikedCount(restoreLikedCount(localState))
    }
  }, [])
  const [clicked, setClicked] = useState(false)

  // targetWorkIdが変更されたときの処理
  useEffect(() => {
    const localState = getLocalLikeState()
    if (localState !== null) {
      setIsLiked(localState.liked)
      setLikedCount(restoreLikedCount(localState))
    } else {
      setIsLiked(props.defaultLiked ?? false)
      setLikedCount(props.defaultLikedCount)
    }
  }, [
    props.targetWorkId,
    getLocalLikeState,
    props.defaultLiked,
    props.defaultLikedCount,
  ])

  // propsが変更されたときにローカルストレージの状態がない場合のみ更新
  useEffect(() => {
    const localState = getLocalLikeState()
    if (localState === null) {
      setIsLiked(props.defaultLiked ?? false)
      setLikedCount(props.defaultLikedCount)
    }
  }, [props.defaultLiked, props.defaultLikedCount, getLocalLikeState])

  // 一覧の多くはサーバーで未ログインとして取得するので isLiked が常に false になる。
  // ここでログイン中のユーザーの状態を確かめる（他の端末での変更も反映する）
  const viewerUserId = authContext.isLoggedIn ? authContext.userId : null
  const isOwnWork = authContext.userId === props.targetWorkOwnerUserId

  useEffect(() => {
    if (!viewerUserId || isOwnWork) return
    if (props.defaultLiked && getLocalLikeState() === null) return
    let isCurrent = true
    fetchViewerWorkLike(apolloClient, viewerUserId, props.targetWorkId).then(
      (liked) => {
        if (!isCurrent || liked === null) return
        setIsLiked(liked)
        const localState = getLocalLikeState()
        if (localState !== null && localState.liked !== liked) {
          localStorage.removeItem(localStorageKey)
          setLikedCount(props.defaultLikedCount)
        }
      },
    )
    return () => {
      isCurrent = false
    }
  }, [
    apolloClient,
    viewerUserId,
    isOwnWork,
    props.targetWorkId,
    props.defaultLiked,
    props.defaultLikedCount,
    getLocalLikeState,
    localStorageKey,
  ])

  const performLike = async (isAnonymous?: boolean, source = "work") => {
    if (props.onClick) {
      props.onClick(!isLiked)
    }

    // 楽観的更新でローカル状態を即座に更新
    const newIsLiked = !isLiked
    const newLikedCount = newIsLiked ? likedCount + 1 : likedCount - 1

    // クリック状態を設定（初回クリック時のみ）
    if (!clicked) setClicked(true)

    setIsLiked(newIsLiked)
    setLikedCount(newLikedCount)

    // ローカルストレージに保存
    setLocalLikeState(newIsLiked, newLikedCount)
    if (viewerUserId) {
      rememberViewerWorkLike(viewerUserId, props.targetWorkId, newIsLiked)
    }

    try {
      if (!isLiked) {
        logEvent("like", { source })
        await createWorkLike({
          variables: {
            input: {
              workId: props.targetWorkId,
              ...(isAnonymous !== undefined && { isAnonymous }),
            },
          },
          // 押した直後にページを再読み込み・移動しても送信を続ける
          context: { fetchOptions: { keepalive: true } },
        })
        if (!props.isTargetUserBlocked) {
          nudgeFollow(props.targetWorkOwnerUserId)
        }
        requestAchievementCheck()
      } else {
        // 押し間違いが増えていないかを見る（ボタンを大きくしたとき）
        logEvent("unlike", { source: "work" })
        await deleteWorkLike({
          variables: {
            input: {
              workId: props.targetWorkId,
            },
          },
          context: { fetchOptions: { keepalive: true } },
        })
      }
    } catch (error) {
      console.error("Error updating like status", error)

      // エラーが発生した場合は状態を元に戻す
      setIsLiked(isLiked)
      setLikedCount(likedCount)
      setLocalLikeState(isLiked, likedCount)
      if (viewerUserId) {
        rememberViewerWorkLike(viewerUserId, props.targetWorkId, isLiked)
      }
    }
  }

  const handleOnClick = async (e: { preventDefault: () => void }) => {
    e.preventDefault()

    if (isLiked) {
      await performLike()
      return
    }

    await performLike(props.isAnonymous)
  }

  // ショートカットは常に今表示している作品に対して動かす
  const onShortcutRef = useRef(handleOnClick)
  onShortcutRef.current = handleOnClick

  const canUseShortcutKey =
    props.isUsedShortcutKey === true &&
    authContext.isLoggedIn &&
    !isOwnWork &&
    !props.isTargetUserBlocked &&
    !isLiked

  useEffect(() => {
    if (!canUseShortcutKey) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isLikeShortcutKeyEvent(event)) return
      // 作品ダイアログの裏にあるページの作品をいいねしない
      if (document.querySelector('[role="dialog"]') !== null) return
      onShortcutRef.current(event)
    }
    document.addEventListener("keydown", onKeyDown)
    return () => document.removeEventListener("keydown", onKeyDown)
  }, [canUseShortcutKey])

  // 画像のダブルタップでいいねする。取り消しはしない（続けて押したときに消えないように）。
  // ログインの確認が終わる前に押されたときは、終わってから行う
  const buttonRef = useRef<HTMLDivElement>(null)
  const isDoubleTapPendingRef = useRef(false)
  const onDoubleTapLike = () => {
    if (authContext.isLoading) {
      isDoubleTapPendingRef.current = true
      return false
    }
    if (authContext.isNotLoggedIn) {
      // ログインの案内を開く
      buttonRef.current?.click()
      return false
    }
    if (!isLiked && !isCreateLoading && !isDeleteLoading) {
      performLike(props.isAnonymous, "double_tap")
    }
    return true
  }
  useDoubleTapLikeHandler({
    workId: props.targetWorkId,
    isEnabled:
      props.isUsedShortcutKey === true &&
      !isOwnWork &&
      !props.isTargetUserBlocked,
    onDoubleTap: onDoubleTapLike,
  })
  useEffect(() => {
    if (authContext.isLoading || !isDoubleTapPendingRef.current) return
    isDoubleTapPendingRef.current = false
    if (!isOwnWork) onDoubleTapLike()
  }, [authContext.isLoading])

  if (isOwnWork) {
    return null
  }

  if (props.isTargetUserBlocked) {
    return (
      <div className="rounded-md bg-gray-100 p-2 text-center text-gray-600 text-sm dark:bg-gray-800 dark:text-gray-400">
        {t`ブロック中のユーザーの作品にはいいねできません`}
      </div>
    )
  }

  const width = Math.floor((props.size ?? 40) * 25)
  const size = props.size ?? 40
  const heartSize = props.isEmphasized
    ? Math.round(size * 0.54)
    : Math.floor(size / 2)
  // 作品ページのボタンは、いいね済みのときだけ色を付ける（押す前から色があると済みかどうか見分けにくい）
  const isColored = props.isEmphasized === true && isLiked
  const backgroundClassName = props.isBackgroundNone
    ? undefined
    : isColored
      ? "bg-pink-200 hover:bg-pink-200/80 dark:bg-pink-900/70 dark:hover:bg-pink-900"
      : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
  const heartStroke = isLiked
    ? "#E2264D"
    : props.isEmphasized
      ? "currentColor"
      : "#9CA3AF"
  const heartFill = isLiked ? "#E2264D" : props.isEmphasized ? "none" : "white"
  // 画像の上のハートは、明るい絵でも見えるように薄い影を付ける
  const heartClassName = cn(
    props.isBackgroundNone &&
      !props.isShadowNone &&
      "drop-shadow-[0_1px_2px_rgb(0_0_0/0.45)]",
    clicked ? (isLiked ? "like-animation" : "like-animation-end") : "",
  )
  const textClassName = cn(
    "whitespace-nowrap font-bold text-sm",
    isColored
      ? "text-pink-700 dark:text-pink-200"
      : props.isEmphasized
        ? "text-secondary-foreground"
        : "text-gray-700 dark:text-gray-300",
  )

  if (authContext.isLoading || authContext.isNotLoggedIn) {
    return (
      <LoginDialogButton
        label={t`いいね`}
        isLoading={authContext.isLoading || authContext.isLoggedIn}
        isWidthFull={true}
        description={t`ログインして、いいねしてみましょう！`}
        triggerChildren={
          <div
            ref={buttonRef}
            role="button"
            aria-label={t`いいね`}
            className={cn(
              props.isParticle && "like-button",
              "relative flex cursor-pointer items-center justify-center rounded-md",
              backgroundClassName,
              props.className,
              { "opacity-50": isCreateLoading || isDeleteLoading },
            )}
            style={{
              height: `${size}px`,
              minWidth: displayText ? undefined : `${size}px`,
              paddingLeft: displayText ? "0" : "0",
              paddingRight: displayText ? "12px" : "0",
            }}
          >
            <div
              className={cn(
                "like-base-64 flex items-center justify-center rounded-full",
                isLiked ? "hover:bg-pink-50" : "hover:bg-gray-50",
              )}
              style={{
                width: `${size}px`,
                height: `${size}px`,
                backgroundSize: `auto ${size}px`,
                transition: "background-position steps(25)",
                // 押したときだけ再生する（状態を読み込んだだけでは一斉に動かさない）
                transitionDuration: clicked && isLiked ? "1s" : "0s",
                backgroundPosition: isLiked ? `-${width}px 0` : "0 0",
                flexShrink: 0,
                marginLeft: displayText ? "0" : "0",
                marginRight: displayText ? "0" : "0",
              }}
            >
              <HeartGlyph
                className={heartClassName}
                size={heartSize}
                strokeWidth={1.5}
                fill={heartFill}
                stroke={heartStroke}
              />
            </div>
            {displayText && (
              <span className={textClassName}>{displayText}</span>
            )}
          </div>
        }
      />
    )
  }

  return (
    <button
      className={cn(
        props.isParticle && "like-button",
        "relative flex items-center justify-center rounded-md",
        backgroundClassName,
        props.className,
        { "opacity-50": isCreateLoading || isDeleteLoading },
      )}
      style={{
        height: `${size}px`,
        minWidth: displayText ? undefined : `${size}px`,
        paddingLeft: displayText ? "0" : "0",
        paddingRight: displayText ? "12px" : "0",
      }}
      onClick={handleOnClick}
      type="button"
      aria-label={t`いいね`}
      aria-pressed={isLiked}
    >
      <div
        className={cn(
          "like-base-64 flex items-center justify-center rounded-full",
          isLiked ? "hover:bg-pink-50" : "hover:bg-gray-50",
        )}
        style={{
          width: `${size}px`,
          height: `${size}px`,
          backgroundSize: `auto ${size}px`,
          transition: "background-position steps(25)",
          transitionDuration: clicked && isLiked ? "1s" : "0s",
          backgroundPosition: isLiked ? `-${width}px 0` : "0 0",
          flexShrink: 0,
          marginLeft: displayText ? "0" : "0",
          marginRight: displayText ? "0" : "0",
        }}
      >
        <HeartGlyph
          className={heartClassName}
          size={heartSize}
          strokeWidth={1.5}
          fill={heartFill}
          stroke={heartStroke}
        />
      </div>
      {displayText && <span className={textClassName}>{displayText}</span>}
    </button>
  )
}

const createWorkLikeMutation = graphql(
  `mutation CreateWorkLike($input: CreateWorkLikeInput!) {
    createWorkLike(input: $input) {
      id
      likesCount
      isLiked
    }
  }`,
)

const deleteWorkLikeMutation = graphql(
  `mutation DeleteWorkLike($input: DeleteWorkLikeInput!) {
    deleteWorkLike(input: $input) {
      id
      likesCount
      isLiked
    }
  }`,
)
