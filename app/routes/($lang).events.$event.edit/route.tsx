import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useParams } from "@remix-run/react"
import { META } from "~/config"
import { createMeta } from "~/utils/create-meta"
import { UserEventEditorPage } from "~/routes/($lang).events/components/user-event-editor-page"

export const meta: MetaFunction = (props) => {
  // 編集フォームは検索に載せない
  return createMeta(
    { ...META.EVENTS_INDEX, isIndex: false },
    { title: "ユーザーイベント編集" },
    props.params.lang,
  )
}

export async function loader(_props: LoaderFunctionArgs) {
  return {}
}

export const headers: HeadersFunction = () => ({})

export default function EditUserEventRoute() {
  const params = useParams()

  return <UserEventEditorPage mode="edit" slug={params.event} />
}
