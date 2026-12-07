import type { ResultOf } from "gql.tada"
import type { workCommentsQuery } from "~/routes/($lang)._main.posts.$post._index/route"

/** 最初の HTML の描画にだけコメントを渡すキー（app/lib/ssr-only-data.tsx） */
export const WORK_COMMENTS_SSR_KEY = "work-comments"

export type WorkCommentsData = NonNullable<
  ResultOf<typeof workCommentsQuery>["work"]
>["comments"]
