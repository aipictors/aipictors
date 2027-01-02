import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { Link } from "~/lib/app/locale-router"
import { type FragmentOf, graphql } from "gql.tada"
import {
  CheckIcon,
  ChevronRightIcon,
  DownloadIcon,
  Loader2Icon,
  PlusIcon,
  StampIcon,
} from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { useMutation, useQuery } from "@apollo/client/index"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Button } from "~/components/ui/button"
import { XIntent } from "~/routes/($lang)._main.posts.$post._index/components/work-action-share-x"
import { isStickerAdded } from "~/utils/is-sticker-added"
import { toDateTimeText } from "~/utils/to-date-time-text"
import { AuthContext } from "~/contexts/auth-context"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"
import { writeStickerDownloadedCache } from "~/utils/write-sticker-downloaded-cache"
import { Avatar, AvatarImage, AvatarFallback } from "~/components/ui/avatar"
import {
  toResizedImageSrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"

type Props = {
  sticker: FragmentOf<typeof StickerArticleFragment>
}

export function StickerArticle(props: Props) {
  const authContext = useContext(AuthContext)

  const { t, i18n } = useLingui()
  // 日本語以外の画面では、スタンプの英語の名前も出す（付いていなければ今まで通り）
  const stickerEnName =
    i18n.locale !== DEFAULT_LOCALE
      ? props.sticker.enTitle?.trim() || null
      : null

  const { data: viewerStickerResp } = useQuery(stickerQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
    variables: {
      id: props.sticker.id,
    },
  })

  // 追加したスタンプの ID で持つ（同じ作者の別スタンプへ移っても部品は使い回され、true のままだとボタンが押せなくなる）
  const [addedStickerId, setAddedStickerId] = useState<string | null>(null)

  const [createUserSticker, { loading: isAdding }] = useMutation(
    createUserStickerMutation,
  )

  const isDownloaded =
    isStickerAdded(addedStickerId, props.sticker.id) ||
    viewerStickerResp?.sticker?.isDownloaded === true

  const onAdd = async () => {
    try {
      await createUserSticker({
        variables: {
          input: {
            stickerId: props.sticker.id,
          },
        },
        update: (cache) =>
          writeStickerDownloadedCache(cache, props.sticker.id, true),
      })
      setAddedStickerId(props.sticker.id)
      toast(t`マイスタンプに追加しました`)
    } catch (error) {
      toast.error(
        toDisplayErrorMessage(error, t`追加できませんでした`),
      )
    }
  }

  return (
    <article className="flex flex-col gap-4">
      <nav
        data-breadcrumb aria-label={t`パンくずリスト`}
        className="flex items-center gap-1 text-muted-foreground text-xs"
      >
        <Link to="/stickers" className="shrink-0 hover:text-foreground">
          {t`スタンプ広場`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <span className="truncate">{props.sticker.title}</span>
      </nav>
      <div className="flex flex-col gap-5 md:flex-row md:items-start md:gap-8">
        <div className="mx-auto w-full max-w-72 shrink-0 overflow-hidden rounded-3xl bg-muted/60 p-3 md:mx-0 md:max-w-80">
          <img
            src={
              toResizedImageUrl(props.sticker.imageUrl, 480) ??
              props.sticker.imageUrl ??
              ""
            }
            srcSet={toResizedImageSrcSet(props.sticker.imageUrl, {
              minWidth: 320,
              maxWidth: 800,
            })}
            sizes="(min-width: 768px) 320px, 288px"
            width={480}
            height={480}
            fetchPriority="high"
            alt={stickerEnName ?? props.sticker.title}
            title={stickerEnName ?? undefined}
            className="aspect-square w-full object-contain"
          />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-4">
          <div className="space-y-2">
            <h1 className="break-words font-bold text-2xl">
              {props.sticker.title}
            </h1>
            {stickerEnName !== null && (
              <p className="break-words text-muted-foreground text-sm">
                {stickerEnName}
              </p>
            )}
            <Link
              to={`/users/${props.sticker.user.login}`}
              className="flex w-fit items-center gap-2 text-sm hover:underline"
            >
              <Avatar className="size-7">
                <AvatarImage
                  className="size-7 rounded-full"
                  src={toIconImageUrl(props.sticker.user.iconUrl)}
                  alt=""
                />
                <AvatarFallback />
              </Avatar>
              {props.sticker.user.name}
            </Link>
          </div>
          {props.sticker.categories.length > 0 && (
            <ul className="flex flex-wrap gap-1.5">
              {props.sticker.categories.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/stickers/search/${encodeURIComponent(tag)}`}
                    className="block rounded-full bg-muted px-3 py-1 text-sm hover:bg-muted/70"
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground text-sm">
            <div className="flex items-center gap-1.5">
              <DownloadIcon className="size-4" />
              <dt>{t({ message: `追加`, context: "Added" })}</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {props.sticker.downloadsCount}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <StampIcon className="size-4" />
              <dt>{t`使用`}</dt>
              <dd className="font-medium text-foreground tabular-nums">
                {props.sticker.usesCount}
              </dd>
            </div>
            <div className="flex items-center gap-1.5">
              <dt>{t`作成日`}</dt>
              <dd>{toDateTimeText(props.sticker.createdAt)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2 sm:flex-row">
            {authContext.isNotLoggedIn ? (
              <LoginDialogButton
                className="h-11 rounded-full px-6 font-bold"
                label={t`ログインして追加`}
              />
            ) : (
              <Button
                className="h-11 gap-1.5 rounded-full px-6 font-bold"
                disabled={isDownloaded || isAdding || authContext.isLoading}
                onClick={() => void onAdd()}
              >
                {isAdding ? (
                  <Loader2Icon className="size-4 animate-spin" />
                ) : isDownloaded ? (
                  <CheckIcon className="size-4" />
                ) : (
                  <PlusIcon className="size-4" />
                )}
                {isDownloaded
                  ? t`マイスタンプに追加済み`
                  : t`マイスタンプに追加`}
              </Button>
            )}
            <XIntent
              text={t`AIピクターズで自作スタンプをダウンロードしてコメントしてみよう♪ タイトル：${props.sticker.title}`}
              url={`https://www.aipictors.com/stickers/${props.sticker.id}`}
              hashtags={["スタンプ", "Aipictors", "AIピクターズ"]}
              className="flex h-11 items-center justify-center gap-2 rounded-full px-5"
            >
              <span>{t`Xで共有する`}</span>
            </XIntent>
          </div>
          <p className="text-muted-foreground text-xs leading-5">
            {t`追加すると、作品のコメント欄のスタンプボタンから使えるようになります。`}
          </p>
        </div>
      </div>
    </article>
  )
}

export const StickerArticleFragment = graphql(
  `fragment StickerArticle on StickerNode @_unmask {
    id
    title
    enTitle
    imageUrl
    userId
    downloadsCount
    usesCount
    likesCount
    accessType
    isDeleted
    createdAt
    categories
    user {
      login
      name
      iconUrl
    }
  }`,
)

const stickerQuery = graphql(
  `query Sticker($id: ID!) {
    sticker(id: $id) {
      id
      isDownloaded
    }
  }`,
)

const createUserStickerMutation = graphql(
  `mutation CreateUserSticker($input: CreateUserStickerInput!) {
    createUserSticker(input: $input) {
      id
    }
  }`,
)
