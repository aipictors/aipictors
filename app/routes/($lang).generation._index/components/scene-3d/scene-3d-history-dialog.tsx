import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { useContext, useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const pageSize = 24

const Scene3dHistoryQuery = graphql(
  `query Scene3dCharacterHistory($offset: Int!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: $offset, limit: $limit) {
        id
        prompt
        imageUrl
        thumbnailUrl
      }
    }
  }`,
)

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  title: string
  description: string
  /** 選んだ画像のプロンプトと、縮小版の URL（size px） */
  onSelect: (result: { prompt: string; imageUrl: string | null }) => void
  /** 返す縮小版の大きさ */
  size?: number
}

/**
 * 生成履歴から画像を選ぶ（「3Dで構図」のキャラ・背景）
 */
export function Scene3dHistoryDialog(props: Props) {
  const t = useTranslation()
  const authContext = useContext(AuthContext)
  const [limit, setLimit] = useState(pageSize)

  const { data, loading } = useQuery(Scene3dHistoryQuery, {
    skip: !props.isOpen || authContext.isNotLoggedIn,
    variables: { offset: 0, limit },
    fetchPolicy: "cache-and-network",
  })
  const results = (data?.viewer?.imageGenerationResults ?? []).filter(
    (result) => result.imageUrl !== null && result.prompt !== "",
  )

  // 大きく出すとき（背景）は元の画像から縮小する（サムネイルは小さいことがある）
  const toThumbnail = (result: (typeof results)[number], size: number) =>
    toResizedImageUrl(
      normalizeGenerativeFileUrl(
        (size > 480
          ? result.imageUrl || result.thumbnailUrl
          : result.thumbnailUrl || result.imageUrl) || "",
      ),
      size,
    )

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex max-h-[85dvh] max-w-2xl flex-col gap-3 p-4">
        <DialogHeader className="text-left">
          <DialogTitle className="text-base">{props.title}</DialogTitle>
          <DialogDescription className="text-xs">
            {props.description}
          </DialogDescription>
        </DialogHeader>
        <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-3 gap-1 overflow-y-auto sm:grid-cols-4">
          {results.map((result) => (
            <button
              key={result.id}
              type="button"
              onClick={() => {
                props.onOpenChange(false)
                props.onSelect({
                  prompt: result.prompt,
                  imageUrl: toThumbnail(result, props.size ?? 480) ?? null,
                })
              }}
              className="aspect-square overflow-hidden rounded-md bg-muted transition-opacity hover:opacity-80"
            >
              <img
                src={toThumbnail(result, 480)}
                alt=""
                loading="lazy"
                className="size-full object-cover"
              />
            </button>
          ))}
          {loading && results.length === 0 && (
            <div className="col-span-full flex justify-center py-8">
              <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            </div>
          )}
          {!loading && results.length === 0 && (
            <p className="col-span-full py-8 text-center text-muted-foreground text-sm">
              {t("生成履歴がありません", "No generations yet")}
            </p>
          )}
        </div>
        {results.length >= limit - 2 && (
          <Button
            variant="secondary"
            size="sm"
            disabled={loading}
            onClick={() => setLimit((prev) => prev + pageSize)}
          >
            {t("もっと見る", "Load more")}
          </Button>
        )}
      </DialogContent>
    </Dialog>
  )
}
