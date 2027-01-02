import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { CheckIcon, ExternalLinkIcon, Loader2Icon } from "lucide-react"
import React, { useEffect } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { Link } from "~/lib/app/locale-router"
import { getApolloErrorMessage } from "~/utils/get-apollo-error-message"
import { writeStickerDownloadedCache } from "~/utils/write-sticker-downloaded-cache"

type Props = {
  title: string
  stickerId: string
  imageUrl: string | null
  isDownloaded: boolean
  children: React.ReactNode
}

/**
 * コメントのスタンプを押したときの詳細（作品ページ・作品ダイアログ・ユーザーページ共通）。
 * 見出しはスタンプの名前だけにし（以前は「タイトル：」を付けていた）、何ができるかを 1 行で添える
 */
export function StickerInfoDialog(props: Props): React.ReactNode {
  const [createUserSticker, { loading: isCreatingUserSticker }] = useMutation(
    createUserStickerMutation,
  )

  const { t } = useLingui()

  const [isDownloaded, setIsDownloaded] = React.useState(props.isDownloaded)

  useEffect(() => {
    setIsDownloaded(props.isDownloaded)
  }, [props.isDownloaded])

  const onDownload = async () => {
    try {
      await createUserSticker({
        variables: {
          input: {
            stickerId: props.stickerId,
          },
        },
        update: (cache) =>
          writeStickerDownloadedCache(cache, props.stickerId, true),
      })
      setIsDownloaded(true)
      toast(t`マイスタンプに追加しました`)
    } catch (error) {
      toast(
        getApolloErrorMessage(error) ??
          t`追加できませんでした。しばらくしてから再度お試しください。`,
      )
    }
  }

  return (
    <Dialog>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle className="pr-8">{props.title}</DialogTitle>
          <DialogDescription>
            {isDownloaded
              ? t`マイスタンプに入っています。コメントのスタンプから使えます。`
              : t`マイスタンプに追加すると、コメントで使えます。`}
          </DialogDescription>
        </DialogHeader>
        {props.imageUrl && (
          <img
            className="m-auto size-32 rounded-md object-contain"
            src={props.imageUrl}
            alt={props.title}
          />
        )}
        {/* 追加を上・ページへのリンクを下に（DialogFooter はスマホで順が逆になるので使わない） */}
        <div className="flex flex-col gap-2">
          {!isDownloaded ? (
            <Button
              className="w-full"
              onClick={onDownload}
              disabled={isCreatingUserSticker}
            >
              {isCreatingUserSticker && (
                <Loader2Icon className="mr-2 size-4 animate-spin" />
              )}
              {t`マイスタンプに追加`}
            </Button>
          ) : (
            <Button disabled={true} className="w-full" variant="secondary">
              <CheckIcon className="mr-1 size-4" />
              {t({ message: `追加済み`, context: "Already Added" })}
            </Button>
          )}
          <Button asChild variant="ghost" className="w-full">
            <Link to={`/stickers/${props.stickerId}`}>
              <ExternalLinkIcon className="mr-1 size-4" />
              {t`スタンプのページを見る`}
            </Link>
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

const createUserStickerMutation = graphql(
  `mutation CreateUserSticker($input: CreateUserStickerInput!) {
    createUserSticker(input: $input) {
      id
    }
  }`,
)
