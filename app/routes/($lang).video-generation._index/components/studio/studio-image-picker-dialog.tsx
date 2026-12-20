import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"

type Picked = { url: string; nanoid: string | null }

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** ダイアログの見出し（例: 「最初の絵」を選ぶ） */
  title: string
  onPick: (image: Picked) => void
}

const PAGE_SIZE = 60

/**
 * 長い動画: シーンのコマ（最初・中割り・最後）に、今までに生成した画像を 1 枚選ぶ。
 * 投稿画面の選択（base64 に読み込んで複数選ぶ）とは違い、画像の URL をそのままシーンに付ける
 */
export function StudioImagePickerDialog(props: Props) {
  const { t } = useLingui()
  // 開くまでは取らない（ログインの前に取って空のままにならないよう）
  const [hasOpened, setHasOpened] = useState(false)
  useEffect(() => {
    if (props.isOpen) setHasOpened(true)
  }, [props.isOpen])
  const [limit, setLimit] = useState(PAGE_SIZE)

  const { data, loading } = useQuery(StudioPickerResultsQuery, {
    skip: !hasOpened,
    variables: { offset: 0, limit },
    fetchPolicy: "cache-and-network",
  })
  const results = (data?.viewer?.imageGenerationResults ?? []).filter(
    (result) => result.imageUrl,
  )

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex max-h-[85vh] max-w-3xl flex-col gap-3">
        <DialogTitle>{props.title}</DialogTitle>
        <DialogDescription>
          {t`今までに生成した画像から選びます（コインはかかりません）`}
        </DialogDescription>
        <div
          className="grid min-h-40 grid-cols-3 gap-2 overflow-y-auto sm:grid-cols-5"
          data-testid="studio-image-picker"
        >
          {results.map((result) => (
            <button
              key={result.id}
              type="button"
              onClick={() => {
                if (!result.imageUrl) return
                props.onPick({ url: result.imageUrl, nanoid: result.nanoid })
                props.onOpenChange(false)
              }}
              className="aspect-square overflow-hidden rounded-lg border bg-muted transition hover:ring-2 hover:ring-violet-500"
            >
              <img
                src={result.thumbnailUrl || result.imageUrl || ""}
                alt=""
                className="size-full object-cover"
                loading="lazy"
              />
            </button>
          ))}
          {loading && results.length === 0 && (
            <div className="col-span-full flex justify-center py-10">
              <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
            </div>
          )}
          {!loading && results.length === 0 && (
            <p className="col-span-full py-10 text-center text-muted-foreground text-sm">
              {t`まだ生成した画像がありません`}
            </p>
          )}
        </div>
        {results.length >= limit && (
          <Button
            variant="outline"
            disabled={loading}
            onClick={() => setLimit((value) => value + PAGE_SIZE)}
          >
            {loading ? (
              <Loader2Icon className="size-4 animate-spin" />
            ) : (
              t`もっと見る`
            )}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}

const StudioPickerResultsQuery = graphql(
  `query StudioPickerImageGenerationResults($offset: Int!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: $offset, limit: $limit, where: {}) {
        id
        nanoid
        imageUrl
        thumbnailUrl
      }
    }
  }`,
)
