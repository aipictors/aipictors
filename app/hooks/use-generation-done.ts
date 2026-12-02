import { useApolloClient } from "@apollo/client/index"
import { useLocation } from "@remix-run/react"
import { graphql } from "gql.tada"
import { useContext, useEffect, useSyncExternalStore } from "react"
import { AuthContext } from "~/contexts/auth-context"
import {
  applyGenerationTasks,
  GENERATION_DONE_POLL_MS,
  GENERATION_DONE_STORAGE_KEY,
  type GenerationDoneState,
  isGenerationPath,
  parseGenerationDoneState,
  shouldOpenGenerationHistory,
  shouldPollGenerationDone,
  toGenerationDonePath,
  withGenerationDoneOpened,
  withGenerationPageEntered,
  withGenerationRequested,
  type GenerationDoneOrigin,
} from "~/utils/generation-done-store"
import { parseLocalePath } from "~/utils/locale-path"

const GenerationDoneTasksQuery = graphql(
  `query GenerationDoneTasks {
    viewer {
      id
      imageGenerationTasks(offset: 0, limit: 6) {
        id
        nanoid
        status
        imageUrl
      }
    }
  }`,
)

const CHANGE_EVENT = "aip-generation-done-change"

const readRaw = () => {
  try {
    return window.localStorage.getItem(GENERATION_DONE_STORAGE_KEY)
  } catch {
    return null
  }
}

const readState = () => parseGenerationDoneState(readRaw())

const writeState = (next: GenerationDoneState) => {
  try {
    window.localStorage.setItem(
      GENERATION_DONE_STORAGE_KEY,
      JSON.stringify(next),
    )
  } catch {
    // 保存できなくても動作は続ける
  }
  window.dispatchEvent(new Event(CHANGE_EVENT))
}

const subscribe = (callback: () => void) => {
  window.addEventListener(CHANGE_EVENT, callback)
  window.addEventListener("storage", callback)
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback)
    window.removeEventListener("storage", callback)
  }
}

/** 生成を頼んだ（生成画面・スタジオから呼ぶ。以後、生成ページ以外にいるとき状態を確認する） */
export const markGenerationRequested = () => {
  if (typeof window === "undefined") return
  const { remainder } = parseLocalePath(window.location.pathname)
  writeState(withGenerationRequested(readState(), remainder, Date.now()))
}

/** 赤丸から移ったあと、生成ページで履歴を開くべきか（開く依頼が生きている間だけ true） */
export const shouldOpenGenerationHistoryNow = (origin: GenerationDoneOrigin) =>
  typeof window !== "undefined" &&
  shouldOpenGenerationHistory(readState(), origin, Date.now())

/** 赤丸（未確認の完了の数）と、押したときの行き先 */
export function useGenerationDoneBadge() {
  const raw = useSyncExternalStore(subscribe, readRaw, () => null)
  const location = useLocation()
  const { remainder } = parseLocalePath(location.pathname)
  const state = parseGenerationDoneState(raw)
  const count = isGenerationPath(remainder) ? 0 : state.unseen.length
  return {
    count,
    path: toGenerationDonePath(state.origin),
    /** 赤丸を消して、移った先で履歴を開く依頼を出す */
    open: () => writeState(withGenerationDoneOpened(readState(), Date.now())),
  }
}

/**
 * 生成ページ以外にいる間、生成中のタスクがあるときだけ自分のタスクの状態を確認する
 * （生成を頼んでいなければ何も取らない・タブが見えていない間は止める・12 秒間隔）
 */
export function useGenerationDoneWatcher() {
  const client = useApolloClient()
  const authContext = useContext(AuthContext)
  const location = useLocation()
  const { remainder } = parseLocalePath(location.pathname)
  const isOnGenerationPage = isGenerationPath(remainder)
  const isLoggedIn = authContext.isLoggedIn

  useEffect(() => {
    if (isOnGenerationPage) {
      const state = readState()
      const next = withGenerationPageEntered(state)
      if (next !== state) writeState(next)
    }
  }, [isOnGenerationPage])

  useEffect(() => {
    if (!isLoggedIn || isOnGenerationPage) return
    let isCancelled = false
    let timer: ReturnType<typeof setTimeout> | null = null

    let isPolling = false
    const schedule = () => {
      if (isCancelled) return
      if (timer) clearTimeout(timer)
      timer = setTimeout(poll, GENERATION_DONE_POLL_MS)
    }

    const poll = async () => {
      timer = null
      if (isCancelled) return
      isPolling = true
      if (
        document.visibilityState !== "visible" ||
        !shouldPollGenerationDone(readState(), Date.now())
      ) {
        isPolling = false
        schedule()
        return
      }
      try {
        const result = await client.query({
          query: GenerationDoneTasksQuery,
          fetchPolicy: "network-only",
        })
        if (isCancelled) return
        const tasks = result.data?.viewer?.imageGenerationTasks ?? []
        const state = readState()
        const next = applyGenerationTasks(state, tasks, Date.now())
        if (JSON.stringify(next) !== JSON.stringify(state)) writeState(next)
      } catch {
        // 取得できないときは次の回に任せる
      }
      isPolling = false
      schedule()
    }

    // 生成を頼んだ後でなければ最初の確認もしない。頼んだら storage の変更で動き出す
    const kick = () => {
      if (timer === null && !isPolling && !isCancelled) {
        timer = setTimeout(poll, 0)
      }
    }
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        if (timer) clearTimeout(timer)
        timer = null
        kick()
      }
    }
    window.addEventListener(CHANGE_EVENT, kick)
    document.addEventListener("visibilitychange", onVisible)
    kick()

    return () => {
      isCancelled = true
      if (timer) clearTimeout(timer)
      window.removeEventListener(CHANGE_EVENT, kick)
      document.removeEventListener("visibilitychange", onVisible)
    }
  }, [client, isLoggedIn, isOnGenerationPage])
}
