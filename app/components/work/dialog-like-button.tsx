import { useLingui } from "@lingui/react/macro"
import { useApolloClient, useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { Heart } from "lucide-react"
import { useCallback, useContext, useEffect, useRef, useState } from "react"
import { useLocation } from "react-router-dom"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { KeyCodes } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import { useDoubleTapLikeHandler } from "~/lib/double-tap-like"
import { cn } from "~/lib/utils"
import {
  fetchViewerWorkLike,
  rememberViewerWorkLike,
} from "~/lib/viewer-work-like"

type Props = {
  text?: string
  /** 指定すると「<countLabel> <いいね数>」を表示し、押したときに数も変わる（text より優先） */
  countLabel?: string
  onClick?: (liked: boolean) => void
  defaultLiked?: boolean
  defaultLikedCount: number
  likedCount?: number
  isSensitive?: boolean
  targetWorkId: string
  targetWorkOwnerUserId: string
  isUsedShortcutKey?: boolean
  isTargetUserBlocked?: boolean
}

/**
 * ダイアログ専用のいいねボタン - 幅いっぱいクリックできる領域
 */
export function DialogLikeButton(props: Props): React.ReactNode {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const location = useLocation()
  const apolloClient = useApolloClient()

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
        // ローカルストレージが使用できない場合は無視
      }
    },
    [localStorageKey],
  )

  // 状態管理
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
  const [clicked, setClicked] = useState(false)

  const isSensitive = props.isSensitive ?? /\/r($|\/)/.test(location.pathname)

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

  // 一覧から開いた作品は、サーバーで未ログインとして取得していて isLiked が常に false になる。
  // ここでログイン中のユーザーの状態を確かめる（いいね済みの作品を白いハートで出して、
  // 押し直しで取り消してしまうのを防ぐ）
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

  // クリックハンドラー
  const performLike = useCallback(
    async (_isAnonymous?: boolean) => {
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
        if (newIsLiked) {
          await createWorkLike({
            variables: {
              input: {
                workId: props.targetWorkId,
              },
            },
            // 押した直後にページを再読み込み・移動しても送信を続ける
            context: { fetchOptions: { keepalive: true } },
          })
        } else {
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
        // エラー時はローカル状態を元に戻す
        setIsLiked(!newIsLiked)
        setLikedCount(newIsLiked ? likedCount - 1 : likedCount + 1)
        setLocalLikeState(
          !newIsLiked,
          newIsLiked ? likedCount - 1 : likedCount + 1,
        )
        if (viewerUserId) {
          rememberViewerWorkLike(viewerUserId, props.targetWorkId, !newIsLiked)
        }
        console.error("Failed to update like status:", error)
      }
    },
    [
      isLiked,
      likedCount,
      clicked,
      props,
      viewerUserId,
      setLocalLikeState,
      createWorkLike,
      deleteWorkLike,
    ],
  )

  const handleOnClick = useCallback(
    async (e: { preventDefault: () => void }) => {
      e.preventDefault()

      await performLike()
    },
    [performLike],
  )

  // キーボードショートカット処理
  const handleFavoritedKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (
        !authContext.isLoggedIn ||
        authContext.isLoading ||
        props.isTargetUserBlocked
      ) {
        return
      }

      if (event.key === KeyCodes.F) {
        event.preventDefault()
        handleOnClick({ preventDefault: () => {} })
      }
    },
    [
      authContext.isLoggedIn,
      authContext.isLoading,
      props.isTargetUserBlocked,
      handleOnClick,
    ],
  )

  useEffect(() => {
    if (props.isUsedShortcutKey) {
      if (typeof document !== "undefined") {
        document.removeEventListener("keydown", handleFavoritedKeyDown)
        document.addEventListener("keydown", handleFavoritedKeyDown)
      }
    }

    return () => {
      if (typeof document !== "undefined") {
        document.removeEventListener("keydown", handleFavoritedKeyDown)
      }
    }
  }, [props.targetWorkId, props.isUsedShortcutKey, handleFavoritedKeyDown])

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
      performLike()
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

  if (authContext.userId === props.targetWorkOwnerUserId) {
    return null
  }

  // ログインしていない場合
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
            className="flex w-full cursor-pointer items-center justify-center rounded-lg bg-secondary/30 py-2 transition-colors hover:bg-secondary/50"
          >
            <div className="flex items-center space-x-2">
              <Heart
                size={20}
                strokeWidth={1.5}
                fill="white"
                stroke="#9CA3AF"
              />
              {displayText && (
                <span className="font-medium text-sm">{displayText}</span>
              )}
            </div>
          </div>
        }
      />
    )
  }

  return (
    <button
      type="button"
      onClick={handleOnClick}
      disabled={isCreateLoading || isDeleteLoading || props.isTargetUserBlocked}
      className={cn(
        "flex w-full cursor-pointer items-center justify-center rounded-lg py-2 transition-all duration-200",
        {
          "bg-pink-50/80 hover:bg-pink-100/80 dark:bg-pink-950/50 dark:hover:bg-pink-900/50":
            isLiked,
          "bg-secondary/30 hover:bg-secondary/50": !isLiked,
          "cursor-not-allowed opacity-50":
            isCreateLoading || isDeleteLoading || props.isTargetUserBlocked,
        },
      )}
    >
      <div className="flex items-center space-x-2">
        <Heart
          className={cn(
            "transition-all duration-200",
            clicked ? (isLiked ? "like-animation" : "like-animation-end") : "",
          )}
          size={20}
          strokeWidth={1.5}
          fill={isLiked ? "#E2264D" : "transparent"}
          stroke={isLiked ? "#E2264D" : "#9CA3AF"}
        />
        {displayText && (
          <span
            className={cn(
              "font-medium text-sm transition-colors duration-200",
              isLiked
                ? "text-pink-600 dark:text-pink-400"
                : "text-muted-foreground",
            )}
          >
            {displayText}
          </span>
        )}
      </div>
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
