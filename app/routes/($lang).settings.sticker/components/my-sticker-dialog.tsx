import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { Link } from "~/lib/app/locale-router"
import { graphql, type ResultOf } from "gql.tada"
import {
  CopyIcon,
  ExternalLinkIcon,
  GlobeIcon,
  ImagePlusIcon,
  Loader2Icon,
  LockIcon,
  PencilIcon,
  RefreshCwIcon,
  Trash2Icon,
} from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "~/components/ui/alert-dialog"
import { CropImageField } from "~/components/crop-image-field"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { StickerPublishFields } from "~/routes/($lang)._main.posts.$post._index/components/sticker-publish-fields"
import { STICKER_ANIMATED_GIF_OPTIONS } from "~/utils/animated-gif-to-webp"
import { deleteUploadedImage } from "~/utils/delete-uploaded-image"
import { getBase64FromImageUrl } from "~/utils/get-base64-from-image-url"
import { uploadPublicImage } from "~/utils/upload-public-image"
import { writeStickerDownloadedCache } from "~/utils/write-sticker-downloaded-cache"

export type MyStickerTab = "DOWNLOADED" | "PRIVATE_CREATED" | "PUBLIC_CREATED"

/** 1 スタンプにつき 1 日（日本時間）に編集できる回数（API と同じ） */
const STICKER_EDIT_DAILY_LIMIT = 3

type Sticker = ResultOf<typeof MyStickerFragment>

type Props = {
  sticker: Sticker
  tab: MyStickerTab
  onClose(): void
  onChanged(): void
}

/** タイトルのないスタンプは API が "-" を返す */
export const toStickerTitle = (title: string) => (title === "-" ? "" : title)

/**
 * スタンプの詳細: 見え方の確認、公開、タイトル変更、削除
 */
export function MyStickerDialog(props: Props) {
  const { t } = useLingui()

  const authContext = useContext(AuthContext)

  const [view, setView] = useState<"detail" | "publish" | "edit">("detail")

  /** 差し替える画像（変えないときは空） */
  const [newImageBase64, setNewImageBase64] = useState("")
  const [isUploading, setIsUploading] = useState(false)

  const { data: token } = useQuery(viewerTokenQuery, {
    skip: authContext.isLoading || authContext.isNotLoggedIn,
  })

  const currentTitle = toStickerTitle(props.sticker.title)

  const [title, setTitle] = useState(currentTitle)
  const [enTitle, setEnTitle] = useState(props.sticker.enTitle ?? "")
  const [tags, setTags] = useState<string[]>(props.sticker.categories)

  const [updateSticker, { loading: isUpdating }] = useMutation(
    updateStickerMutation,
  )
  const [editSticker, { loading: isEditing }] = useMutation(
    editStickerMutation,
  )
  const [deleteUserSticker, { loading: isDeleting }] = useMutation(
    deleteUserStickerMutation,
  )

  const isCreated = props.tab !== "DOWNLOADED"
  const isPrivate = props.tab === "PRIVATE_CREATED"
  const isBusy = isUpdating || isDeleting || isEditing || isUploading
  /** 作者が削除済み（公開から消えている。持っている人は使える） */
  const isDeleted = props.sticker.isDeleted

  const update = async (
    input: {
      accessType: IntrospectionEnum<"StickerAccessType">
      title?: string
      titleEn?: string
      categories?: string[]
    },
    message: string,
  ) => {
    try {
      await updateSticker({
        variables: { input: { stickerId: props.sticker.id, ...input } },
      })
      toast(message)
      props.onChanged()
      props.onClose()
    } catch (error) {
      toast.error(
        toDisplayErrorMessage(error, t`更新できませんでした`),
      )
    }
  }

  const onPublish = async () => {
    if (title.trim() === "") {
      toast(t`タイトルを入力してください`)
      return
    }
    await update(
      {
        accessType: "PUBLIC",
        title: title.trim(),
        titleEn: enTitle.trim(),
        categories: tags,
      },
      t`公開しました`,
    )
  }

  const onEdit = async () => {
    if (!isPrivate && title.trim() === "") {
      toast(t`タイトルを入力してください`)
      return
    }
    setIsUploading(newImageBase64 !== "")
    let uploadedImageUrl: string | undefined
    try {
      if (newImageBase64 !== "") {
        uploadedImageUrl = await uploadPublicImage(
          newImageBase64,
          token?.viewer?.token,
        )
        if (uploadedImageUrl === "") {
          toast.error(t`画像のアップロードに失敗しました`)
          return
        }
      }
      await editSticker({
        variables: {
          input: {
            stickerId: props.sticker.id,
            ...(uploadedImageUrl !== undefined && {
              imageUrl: uploadedImageUrl,
            }),
            title: title.trim(),
            titleEn: enTitle.trim(),
            // タグは公開するときに使うので、公開中のものだけ編集する
            ...(!isPrivate && { categories: tags }),
          },
        },
      })
      toast(t`スタンプを編集しました`)
      props.onChanged()
      props.onClose()
    } catch (error) {
      // 回数の上限などの文言は API が返す
      toast.error(
        toDisplayErrorMessage(error, t`編集できませんでした`),
      )
      if (uploadedImageUrl) {
        await deleteUploadedImage(uploadedImageUrl)
      }
    } finally {
      setIsUploading(false)
    }
  }

  const onCropNewImage = async (croppedImage: string) => {
    setNewImageBase64(await getBase64FromImageUrl(croppedImage))
  }

  const onDelete = async () => {
    try {
      await deleteUserSticker({
        variables: { input: { stickerId: props.sticker.id } },
        update: (cache) =>
          writeStickerDownloadedCache(cache, props.sticker.id, false),
      })
      toast(
        isCreated ? t`スタンプを削除しました` : t`マイスタンプから外しました`,
      )
      props.onChanged()
      props.onClose()
    } catch (error) {
      toast.error(
        toDisplayErrorMessage(error, t`削除できませんでした`),
      )
    }
  }

  const onCopyUrl = async () => {
    await navigator.clipboard.writeText(
      `${window.location.origin}/stickers/${props.sticker.id}`,
    )
    toast(t`URLをコピーしました`)
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) props.onClose()
      }}
    >
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="truncate pr-6 text-left">
            {currentTitle || t`タイトルなし`}
          </DialogTitle>
        </DialogHeader>
        {/* 明るい背景と暗い背景の両方で見え方を確かめられるようにする */}
        <div className="grid grid-cols-2 overflow-hidden rounded-xl border">
          <div className="flex items-center justify-center bg-white p-3">
            <img
              src={props.sticker.imageUrl ?? ""}
              alt={currentTitle}
              className="aspect-square w-full max-w-36 object-contain"
            />
          </div>
          <div className="flex items-center justify-center bg-neutral-900 p-3">
            <img
              src={props.sticker.imageUrl ?? ""}
              alt=""
              className="aspect-square w-full max-w-36 object-contain"
            />
          </div>
        </div>

        {isDeleted && (
          <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground text-sm leading-6">
            {props.tab === "DOWNLOADED"
              ? t`非公開済みのスタンプです。作者が公開をやめましたが、マイスタンプに追加済みなので引き続きコメントで使えます。`
              : t`非公開済みのスタンプです。`}
          </p>
        )}

        {!isDeleted && !props.sticker.isUsable && (
          <p className="rounded-lg bg-muted px-3 py-2 text-muted-foreground text-sm leading-6">
            {t`作者が非公開にしたため、このスタンプはコメントで使えません。不要なら下の「マイスタンプから外す」で整理できます。`}
          </p>
        )}

        {view === "publish" && (
          <div className="space-y-3">
            <StickerPublishFields
              title={title}
              tags={tags}
              onChangeTitle={setTitle}
              onChangeTags={setTags}
            />
            <p className="text-muted-foreground text-xs leading-5">
              {t`公開するとスタンプ広場に並び、誰でもマイスタンプに追加して使えるようになります。`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setView("detail")}>
                {t`戻る`}
              </Button>
              <Button disabled={isBusy} onClick={() => void onPublish()}>
                {isUpdating && (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                )}
                {t`公開する`}
              </Button>
            </div>
          </div>
        )}

        {view === "edit" && (
          <div className="space-y-3">
            <div className="mx-auto w-full max-w-40 space-y-2">
              <CropImageField
                isHidePreviewImage={newImageBase64 === ""}
                cropWidth={512}
                cropHeight={512}
                fileExtension={"png"}
                animatedGif={STICKER_ANIMATED_GIF_OPTIONS}
                onDeleteImage={() => setNewImageBase64("")}
                onCrop={onCropNewImage}
                isChildrenDropZone={true}
              >
                <button
                  type="button"
                  disabled={isBusy}
                  aria-label={t`画像を変更`}
                  className="group relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-2 bg-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  {newImageBase64 === "" && props.sticker.imageUrl === null ? (
                    <ImagePlusIcon className="size-6 text-primary" />
                  ) : (
                    <img
                      src={newImageBase64 || (props.sticker.imageUrl ?? "")}
                      alt={t`スタンプのプレビュー`}
                      className="size-full object-contain p-3"
                    />
                  )}
                  <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/55 py-1.5 text-white text-xs">
                    <RefreshCwIcon className="size-3.5" />
                    {t`画像を変更`}
                  </span>
                </button>
              </CropImageField>
              {newImageBase64 !== "" && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={isBusy}
                  className="w-full text-muted-foreground"
                  onClick={() => setNewImageBase64("")}
                >
                  {t`画像の変更を取り消す`}
                </Button>
              )}
            </div>
            <Input
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={t`タイトル`}
              aria-label={t`タイトル`}
            />
            {/* 日本語以外の画面で見る人には、ホバー・詳細にこちらが出る */}
            <Input
              value={enTitle}
              maxLength={40}
              onChange={(event) => setEnTitle(event.target.value)}
              placeholder={t`英語の名前（任意）`}
              aria-label={t`英語の名前（任意）`}
            />
            {!isPrivate && (
              <StickerPublishFields
                isTagsOnly
                title={title}
                tags={tags}
                onChangeTitle={setTitle}
                onChangeTags={setTags}
              />
            )}
            <p className="text-muted-foreground text-xs leading-5">
              {t`画像を変えると、追加している人のスタンプも自動で新しくなります。すでにコメントなどに使ったスタンプは、使った時の画像のままです。編集は 1 つのスタンプにつき 1 日（日本時間）${STICKER_EDIT_DAILY_LIMIT} 回までです。`}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <Button variant="secondary" onClick={() => setView("detail")}>
                {t`戻る`}
              </Button>
              <Button disabled={isBusy} onClick={() => void onEdit()}>
                {(isEditing || isUploading) && (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                )}
                {t`保存`}
              </Button>
            </div>
          </div>
        )}

        {view === "detail" && (
          <div className="flex flex-col gap-2">
            {isPrivate && (
              <Button onClick={() => setView("publish")}>
                <GlobeIcon className="mr-1.5 size-4" />
                {t`公開する`}
              </Button>
            )}
            {!isPrivate && !isDeleted && props.sticker.isUsable && (
              <>
                <Button variant="secondary" asChild>
                  <Link to={`/stickers/${props.sticker.id}`}>
                    <ExternalLinkIcon className="mr-1.5 size-4" />
                    {t`スタンプのページを開く`}
                  </Link>
                </Button>
                <Button variant="secondary" onClick={() => void onCopyUrl()}>
                  <CopyIcon className="mr-1.5 size-4" />
                  {t`URLをコピー`}
                </Button>
              </>
            )}
            {isCreated && !isDeleted && (
              <Button variant="secondary" onClick={() => setView("edit")}>
                <PencilIcon className="mr-1.5 size-4" />
                {t`画像・タイトルなどを編集`}
              </Button>
            )}
            {props.tab === "PUBLIC_CREATED" && !isDeleted && (
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="secondary" disabled={isBusy}>
                    <LockIcon className="mr-1.5 size-4" />
                    {t`非公開に戻す`}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>
                      {t`非公開に戻しますか？`}
                    </AlertDialogTitle>
                    <AlertDialogDescription>
                      {t`広場に出なくなり、追加済みの人もコメントで使えなくなります。あとで公開し直せます。`}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t`キャンセル`}</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() =>
                        void update(
                          { accessType: "PRIVATE" },
                          t({
                            message: `非公開にしました`,
                            context: "Made private",
                          }),
                        )
                      }
                    >
                      {t`非公開に戻す`}
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="ghost"
                  className="text-destructive hover:text-destructive"
                  disabled={isBusy}
                >
                  <Trash2Icon className="mr-1.5 size-4" />
                  {isCreated ? t`削除` : t`マイスタンプから外す`}
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>
                    {isCreated
                      ? t`スタンプを削除しますか？`
                      : t`マイスタンプから外しますか？`}
                  </AlertDialogTitle>
                  <AlertDialogDescription>
                    {props.tab === "DOWNLOADED" &&
                      !isDeleted &&
                      t`作者のスタンプ自体は消えません。広場からまた追加できます。`}
                    {props.tab === "DOWNLOADED" &&
                      isDeleted &&
                      t`作者が公開をやめたスタンプです。外すと、もう一度追加することはできません。`}
                    {props.tab === "PRIVATE_CREATED" &&
                      t`一覧から消え、元に戻せません。`}
                    {props.tab === "PUBLIC_CREATED" &&
                      t`広場からも消え、ほかの人も新しく追加できなくなります。元に戻せません。`}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>{t`キャンセル`}</AlertDialogCancel>
                  <AlertDialogAction onClick={() => void onDelete()}>
                    {isCreated ? t`削除` : t`外す`}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

export const MyStickerFragment = graphql(
  `fragment MySticker on StickerNode @_unmask {
    id
    title
    enTitle
    imageUrl
    downloadsCount
    usesCount
    categories
    isUsable
    isDeleted
  }`,
)

const updateStickerMutation = graphql(
  `mutation UpdateMySticker($input: UpdateStickerInput!) {
    updateSticker(input: $input) {
      id
    }
  }`,
)

const editStickerMutation = graphql(
  `mutation EditMySticker($input: EditStickerInput!) {
    editSticker(input: $input) {
      id
    }
  }`,
)

const viewerTokenQuery = graphql(
  `query MyStickerViewerToken {
    viewer {
      id
      token
    }
  }`,
)

const deleteUserStickerMutation = graphql(
  `mutation DeleteMySticker($input: DeleteUserStickerInput!) {
    deleteUserSticker(input: $input) {
      id
    }
  }`,
)
