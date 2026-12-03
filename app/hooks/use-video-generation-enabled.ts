import { useQuery } from "@apollo/client/index"
import { useContext } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { VideoGenerationEnabledQuery } from "~/routes/($lang).video-generation._index/utils/video-generation-queries"

/**
 * 動画生成の機能フラグ。オフ・未ログイン・取得に失敗したときは false（入口を出さない）
 */
export function useVideoGenerationEnabled() {
  const auth = useContext(AuthContext)
  const { data } = useQuery(VideoGenerationEnabledQuery, {
    skip: !auth.isLoggedIn,
    fetchPolicy: "cache-first",
    errorPolicy: "ignore",
  })
  return data?.videoGenerationConfig?.enabled === true
}
