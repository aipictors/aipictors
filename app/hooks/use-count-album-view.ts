import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { isbot } from "isbot"
import { useContext, useEffect, useRef } from "react"
import { AuthContext } from "~/contexts/auth-context"

/**
 * シリーズのページを開いたときに、シリーズの閲覧数を 1 足す（作者本人は数えない）。
 * 作品の useCountWorkView と同じく、ログイン状態がわかってから 1 回だけ呼ぶ。
 * 同じタブで開き直したときは数えない（sessionStorage）
 */
export function useCountAlbumView(props: {
  albumId: string
  isAlbumOwner: boolean
}) {
  const authContext = useContext(AuthContext)
  const countedRef = useRef<string | null>(null)
  const [viewAlbum] = useMutation(viewAlbumMutation)

  useEffect(() => {
    if (authContext.isLoading) return
    if (countedRef.current === props.albumId) return
    countedRef.current = props.albumId
    if (props.isAlbumOwner) return
    if (isbot(navigator.userAgent)) return
    const key = `aipictors:album-viewed:${props.albumId}`
    try {
      if (sessionStorage.getItem(key) === "1") return
      sessionStorage.setItem(key, "1")
    } catch {
      // sessionStorage が使えなくても数える
    }
    viewAlbum({ variables: { albumId: props.albumId } }).catch(() => {})
  }, [authContext.isLoading, props.albumId, props.isAlbumOwner, viewAlbum])
}

const viewAlbumMutation = graphql(
  `mutation ViewAlbum($albumId: ID!) {
    viewAlbum(albumId: $albumId)
  }`,
)
