import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { META } from "~/config"
import { MyCommentHistory } from "~/routes/($lang).my.comments/components/my-comment-history"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.MY_COMMENTS, undefined, props.params.lang)
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({})

/** コメント履歴（付けたコメント・もらったコメント） */
export default function MyComments() {
  return <MyCommentHistory />
}
