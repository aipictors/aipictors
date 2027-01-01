import { Textarea } from "~/components/ui/textarea"
import { measureTextareaHeight } from "~/utils/measure-textarea-height"
import { forwardRef, useState, useEffect, useCallback, useRef } from "react"

type Props = React.TextareaHTMLAttributes<HTMLTextAreaElement> & {
  minHeight?: string
  autoResize?: boolean
}

/**
 * 自動リサイズのテキストエリア
 */
export const AutoResizeTextarea = forwardRef<HTMLTextAreaElement, Props>(
  (props, ref) => {
    const { minHeight = "auto", autoResize = true, value, ...rest } = props

    // テキストエリアの高さを状態として保持
    const [textAreaHeight, setTextAreaHeight] = useState("auto")

    const textAreaRef = useRef<HTMLTextAreaElement | null>(null)
    const prevValueRef = useRef<string | undefined>(undefined)

    const combinedRef = useCallback(
      (node: HTMLTextAreaElement) => {
        // `ref` が関数であれば呼び出す
        if (typeof ref === "function") {
          ref(node)
        } else if (ref) {
          // `ref` がオブジェクトであれば current プロパティを設定
          ;(ref as React.MutableRefObject<HTMLTextAreaElement | null>).current =
            node
        }
        textAreaRef.current = node
      },
      [ref],
    )

    // 高さを調整する関数
    const adjustHeight = useCallback((element: HTMLTextAreaElement | null) => {
      if (!autoResize) {
        return
      }

      if (element) {
        // 入力欄を縮めて測ると iOS Safari が表示位置を先頭へ戻すので、見えない複製で測る
        const updatedHeight = `${measureTextareaHeight(element)}px`
        if (element.style.height !== updatedHeight) {
          element.style.height = updatedHeight
        }
        setTextAreaHeight((current) =>
          current === updatedHeight ? current : updatedHeight,
        )
      }
    }, [autoResize])

    // テキストエリアの内容が変わった際に高さを調整する処理
    // onChange と onInput の両方から呼ばれるので、同じフレームでは1回だけ測る
    const frameRef = useRef<number | null>(null)
    const handleInput = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
      const target = e.target
      if (frameRef.current !== null) {
        return
      }
      frameRef.current = requestAnimationFrame(() => {
        frameRef.current = null
        adjustHeight(target)
      })
    }

    useEffect(() => {
      return () => {
        if (frameRef.current !== null) {
          cancelAnimationFrame(frameRef.current)
        }
      }
    }, [])

    // refが設定されたときやvalueが変わったときに高さを調整
    useEffect(() => {
      if (!autoResize) {
        return
      }

      if (textAreaRef.current && prevValueRef.current !== String(value)) {
        adjustHeight(textAreaRef.current)
        prevValueRef.current = String(value)
      }
    }, [value, adjustHeight, autoResize, textAreaHeight])

    return (
      <Textarea
        ref={combinedRef}
        {...rest}
        value={value}
        style={{
          ...props.style,
          minHeight: minHeight,
          resize: "none",
          cursor: "text",
          ...(autoResize ? { height: textAreaHeight } : {}),
          overflowAnchor: "none",
        }}
        onChange={(e) => {
          props.onChange?.(e)
          if (autoResize) {
            handleInput(e)
          }
        }}
        onInput={autoResize ? handleInput : undefined}
      />
    )
  },
)

AutoResizeTextarea.displayName = "AutoResizeTextarea"
