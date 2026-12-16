import { useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext, useEffect, useState } from "react"
import { config } from "~/config"
import { AuthContext } from "~/contexts/auth-context"
import {
  LOCAL_TOKEN_KEY,
  type PushStatus,
  shouldRefreshToken,
  toPushStatus,
} from "~/routes/($lang).settings.push-notification/utils/push-status"

export const isPushSupported = () =>
  typeof window !== "undefined" &&
  "Notification" in window &&
  "serviceWorker" in navigator &&
  "PushManager" in window

const readLocalToken = () => {
  try {
    return window.localStorage.getItem(LOCAL_TOKEN_KEY)
  } catch {
    return null
  }
}

const writeLocalToken = (token: string | null) => {
  try {
    if (token === null) window.localStorage.removeItem(LOCAL_TOKEN_KEY)
    else window.localStorage.setItem(LOCAL_TOKEN_KEY, token)
  } catch {}
}

/** このブラウザのトークン。通知が許可されていないと許可のダイアログが出る */
const fetchBrowserToken = async () => {
  const { getMessaging, getToken } = await import("firebase/messaging")
  return getToken(getMessaging(), { vapidKey: config.fcm.vapidKey })
}

export type PushRegisterResult = "registered" | "denied" | "error"

/**
 * このブラウザのPush通知の登録状態と、登録・解除。
 * 許可済みなら、このブラウザのトークンを取って、届く先がこのブラウザか確かめる（入れ替わっていれば登録し直す）
 */
export function useWebPushRegistration() {
  const authContext = useContext(AuthContext)

  const { data, loading: isLoadingViewer } = useQuery(viewerWebFcmTokenQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    fetchPolicy: "network-only",
  })
  const [mutation] = useMutation(updateAccountWebFcmTokenMutation)

  const [isMounted, setIsMounted] = useState(false)
  const [permission, setPermission] = useState<NotificationPermission | null>(
    null,
  )
  const [serverToken, setServerToken] = useState<string | null>(null)
  const [currentToken, setCurrentToken] = useState<string | null | undefined>(
    undefined,
  )
  const [busy, setBusy] = useState<"enable" | "test" | "disable" | null>(null)

  useEffect(() => {
    setIsMounted(true)
    if (isPushSupported()) setPermission(Notification.permission)
  }, [])

  useEffect(() => {
    setServerToken(data?.viewer?.user.webFcmToken ?? null)
  }, [data])

  useEffect(() => {
    if (!isMounted || permission !== "granted" || data === undefined) return
    let isCancelled = false
    fetchBrowserToken()
      .then(async (token) => {
        if (isCancelled) return
        setCurrentToken(token)
        const savedToken = data?.viewer?.user.webFcmToken ?? null
        if (
          shouldRefreshToken({
            serverToken: savedToken,
            currentToken: token,
            localToken: readLocalToken(),
          })
        ) {
          await mutation({ variables: { input: { token } } })
          writeLocalToken(token)
          setServerToken(token)
        }
      })
      .catch(() => {
        if (!isCancelled) setCurrentToken(null)
      })
    return () => {
      isCancelled = true
    }
  }, [isMounted, permission, data, mutation])

  /** 許可を求めて、このブラウザを登録する（登録するとサーバーからテスト通知が送られる） */
  const register = async (
    kind: "enable" | "test" = "enable",
  ): Promise<PushRegisterResult> => {
    setBusy(kind)
    try {
      const result = await Notification.requestPermission()
      setPermission(result)
      if (result !== "granted") return "denied"
      const token = await fetchBrowserToken()
      await mutation({ variables: { input: { token } } })
      writeLocalToken(token)
      setCurrentToken(token)
      setServerToken(token)
      return "registered"
    } catch {
      return "error"
    } finally {
      setBusy(null)
    }
  }

  /** 登録を解除する。解除できなければ false */
  const disable = async () => {
    setBusy("disable")
    try {
      await mutation({ variables: { input: { token: null } } })
      writeLocalToken(null)
      setServerToken(null)
      return true
    } catch {
      return false
    } finally {
      setBusy(null)
    }
  }

  const isChecking = !isMounted || authContext.isLoading || isLoadingViewer

  const status: PushStatus = toPushStatus({
    isSupported: isPushSupported(),
    permission,
    serverToken,
    currentToken,
  })

  return {
    isChecking,
    isLoggedIn: !authContext.isNotLoggedIn,
    status,
    busy,
    register,
    disable,
  }
}

const viewerWebFcmTokenQuery = graphql(
  `query ViewerWebFcmToken {
    viewer {
      id
      user {
        id
        webFcmToken
      }
    }
  }`,
)

const updateAccountWebFcmTokenMutation = graphql(
  `mutation UpdateAccountWebFcmToken($input: UpdateAccountWebFcmTokenInput!) {
    updateAccountWebFcmToken(input: $input) {
      id
    }
  }`,
)
