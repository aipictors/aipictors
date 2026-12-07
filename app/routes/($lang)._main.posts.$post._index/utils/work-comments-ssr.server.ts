import { loaderClient } from "~/lib/loader-client"
import { workCommentsQuery } from "~/routes/($lang)._main.posts.$post._index/route"
import type { WorkCommentsData } from "~/routes/($lang)._main.posts.$post._index/utils/work-comments-ssr"

/**
 * 最初の HTML に描くコメント。表示のあとにコメントが届くと、コメント欄が数千 px 伸びて下の一覧が押し下げられ、
 * 戻る・再読み込みでスクロール位置が戻ったときや下まで見ているときの表示のずれ（CLS）の一番の原因になっていた。
 * 0 件なら問い合わせない。コメントを受け付けない作品・取れなかったときは null（今までどおりブラウザで読む）
 */
export async function fetchSsrWorkComments(work: {
  id: string
  isCommentsEditable?: boolean | null
  commentsCount?: number | null
}): Promise<WorkCommentsData | null> {
  if (work.isCommentsEditable === false) return null
  if (work.commentsCount === 0) return []
  try {
    const resp = await loaderClient.query({
      query: workCommentsQuery,
      variables: { workId: work.id },
    })
    return resp.data.work?.comments ?? null
  } catch {
    return null
  }
}
