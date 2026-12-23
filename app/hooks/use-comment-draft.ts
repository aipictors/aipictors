import { useEffect, useRef, useState } from "react"

function readDraft(key: string) {
  try {
    return window.localStorage.getItem(key) ?? ""
  } catch {
    return ""
  }
}

export function useCommentDraft(userId: string | null, target: string) {
  const key = userId ? `aipictors:comment-draft:${userId}:${target}` : ""
  const [draft, setDraft] = useState({ key: "", text: "" })
  const [failure, setFailure] = useState<{
    key: string
    error: unknown
  } | null>(null)
  const pending = useRef(new Set<string>())

  useEffect(() => {
    setDraft({ key, text: key ? readDraft(key) : "" })
    setFailure(null)
  }, [key])

  const text = draft.key === key ? draft.text : ""

  // 入力直後に閉じても残す。復元時の空文字は書き込まない。
  function edit(value: string) {
    setDraft({ key, text: value })
    if (!key) return
    try {
      if (value) window.localStorage.setItem(key, value)
      else window.localStorage.removeItem(key)
    } catch {
      // 保存できない環境でも入力欄には残す
    }
  }

  async function send<T extends { id: string }>(
    submit: () => Promise<T | null | undefined>,
  ) {
    if (!key || pending.current.has(key)) return null
    pending.current.add(key)
    try {
      const result = await submit()
      if (!result?.id) throw new Error("Missing comment ID")
      // 送信中に書き足した文や別タブの新しい下書きを消さない
      setDraft((current) =>
        current.key === key && current.text === text
          ? { key, text: "" }
          : current,
      )
      setFailure((current) => (current?.key === key ? null : current))
      try {
        if (readDraft(key) === text) window.localStorage.removeItem(key)
      } catch {
        // 保存先が使えなくても投稿は成功している
      }
      return result
    } catch (error) {
      setFailure({ key, error })
      return null
    } finally {
      pending.current.delete(key)
    }
  }

  return {
    text,
    edit,
    send,
    failure: failure?.key === key ? failure : null,
    dismiss: () => setFailure(null),
  }
}
