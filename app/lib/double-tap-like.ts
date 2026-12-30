import { useEffect, useRef } from "react"

/** この時間内にもう 1 回押したらダブルタップ */
export const DOUBLE_TAP_MS = 300

/** 2 回のタップがこれより離れていたら別々のタップ */
export const DOUBLE_TAP_DISTANCE = 40

/**
 * 画像のダブルタップで呼ぶ、その作品のいいねボタンの処理。ハートの動きを出すなら true を返す
 */
type DoubleTapLikeHandler = () => boolean

const handlers = new Map<string, DoubleTapLikeHandler>()

/** その作品をダブルタップでいいねできるか（自分の作品・ブロック中の相手の作品はできない） */
export const canDoubleTapLike = (workId: string | undefined): boolean =>
  workId !== undefined && handlers.has(workId)

export const doubleTapLike = (workId: string): boolean =>
  handlers.get(workId)?.() ?? false

/**
 * いいねボタンの処理を、同じ作品の画像（ImagesPreview）のダブルタップから呼べるようにする
 */
export function useDoubleTapLikeHandler(props: {
  workId: string
  isEnabled: boolean
  onDoubleTap: DoubleTapLikeHandler
}) {
  // 登録し直さずに、いつも今の状態の処理を呼ぶ
  const onDoubleTapRef = useRef(props.onDoubleTap)
  onDoubleTapRef.current = props.onDoubleTap

  useEffect(() => {
    if (!props.isEnabled) return
    const handler = () => onDoubleTapRef.current()
    handlers.set(props.workId, handler)
    return () => {
      if (handlers.get(props.workId) === handler) handlers.delete(props.workId)
    }
  }, [props.workId, props.isEnabled])
}

/** 続けて 2 回のタップか */
export const isDoubleTap = (
  previous: { time: number; x: number; y: number } | null,
  current: { time: number; x: number; y: number },
): boolean =>
  previous !== null &&
  current.time - previous.time < DOUBLE_TAP_MS &&
  Math.hypot(current.x - previous.x, current.y - previous.y) <
    DOUBLE_TAP_DISTANCE
