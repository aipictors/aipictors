import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { Loader2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { AutoResizeTextarea } from "~/components/auto-resize-textarea"
import { CropImageField } from "~/components/crop-image-field"
import { Button } from "~/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "~/components/ui/card"
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { AlbumArticleEditorDialogFragment } from "~/routes/($lang)._main.$user.albums.$album._index/components/album-article-editor-dialog-fragment"
import { AlbumWorkLimitUpgradeDialog } from "~/routes/($lang).my._index/components/album-work-limit-upgrade-dialog"
import { SelectCreatedWorksDialogWithIds } from "~/routes/($lang).my._index/components/select-created-works-dialog-with-ids"
import { isAlbumFormChanged } from "~/utils/album-form-changed"
import {
  FREE_ALBUM_WORKS_LIMIT,
  getAlbumWorksLimit,
  getAlbumWorksLimitUpgradeTarget,
  LITE_ALBUM_WORKS_LIMIT,
  STANDARD_ALBUM_WORKS_LIMIT,
} from "~/utils/album-work-limit"
import { uploadPublicImage } from "~/utils/upload-public-image"
import { toRatingText } from "~/utils/work/to-rating-text"

type Props = {
  album: FragmentOf<typeof AlbumArticleEditorDialogFragment>
  thumbnail?: string
  children: React.ReactNode
  userNanoid: string
  onUpdated?: (
    album: FragmentOf<typeof AlbumArticleEditorDialogFragment>,
  ) => void
}

export function AlbumArticleEditorDialog(props: Props) {
  const { t: tl } = useLingui()
  const [isOpen, setIsOpen] = useState(false)

  const [selectedWorks, setSelectedWorks] = useState<string[]>(
    props.album.workIds.map((work) => work.toString()),
  )

  const [title, setTitle] = useState(props.album.title)

  const [description, setDescription] = useState(props.album.description)

  const [rating, setRating] = useState<IntrospectionEnum<"AlbumRating">>(
    props.album.rating,
  )
  const [thumbnailImageBase64, setThumbnailImageBase64] = useState("")
  const [isThumbnailCleared, setIsThumbnailCleared] = useState(false)
  const [isUpgradeDialogOpen, setIsUpgradeDialogOpen] = useState(false)

  const [updateAlbum, { loading: isUpdating }] =
    useMutation(updateAlbumMutation)
  const { data: token } = useQuery(viewerTokenQuery)
  const { data: currentPassData } = useQuery(viewerCurrentPassQuery)
  const currentPassType = currentPassData?.viewer?.currentPass?.type ?? null
  const albumWorksMax = getAlbumWorksLimit(currentPassType)
  const nextUpgrade = getAlbumWorksLimitUpgradeTarget(currentPassType)
  const upgradeLimit = nextUpgrade?.limit
  const selectedWorksCount = selectedWorks.length
  const hasCoverImage = Boolean(thumbnailImageBase64 || props.thumbnail)
  const isChanged = isAlbumFormChanged(
    {
      title,
      description,
      rating,
      workIds: selectedWorks,
      thumbnail: thumbnailImageBase64,
      isThumbnailCleared,
    },
    {
      title: props.album.title,
      description: props.album.description,
      rating: props.album.rating,
      workIds: props.album.workIds.map((work) => work.toString()),
      thumbnail: "",
    },
  )

  useEffect(() => {
    if (!isOpen) {
      return
    }

    setSelectedWorks(props.album.workIds.map((work) => work.toString()))
    setTitle(props.album.title)
    setDescription(props.album.description)
    setRating(props.album.rating)
    setThumbnailImageBase64("")
    setIsThumbnailCleared(false)
  }, [isOpen, props.album])

  const onSubmit = async () => {
    if (title.length === 0) {
      toast.error(tl`タイトルを入力してください`)
      return
    }

    if (description.length === 0) {
      toast.error(tl`説明を入力してください`)
      return
    }

    if (props.userNanoid === null) {
      toast(tl`画面更新して再度お試し下さい。`)
      return null
    }

    const headerImageUrl = isThumbnailCleared
      ? ""
      : thumbnailImageBase64
        ? await uploadPublicImage(thumbnailImageBase64, token?.viewer?.token)
        : undefined

    const hasWorkSelectionChanged =
      selectedWorks.length !== props.album.workIds.length ||
      selectedWorks.some(
        (workId, index) => workId !== props.album.workIds[index]?.toString(),
      )

    const result = await updateAlbum({
      variables: {
        input: {
          albumId: props.album.id,
          title: title,
          description: description,
          rating,
          ...(headerImageUrl && { headerImageUrl }),
          ...(hasWorkSelectionChanged && { workIds: selectedWorks }),
        },
      },
    })

    if (result.data?.updateAlbum) {
      props.onUpdated?.(result.data.updateAlbum)
    }

    setIsOpen(false)
    toast(tl`シリーズを更新しました`)
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>{props.children}</DialogTrigger>
      <DialogContent
        className="flex max-h-[90svh] w-[calc(100vw-1rem)] max-w-5xl flex-col overflow-hidden p-0"
        // 書きかけがあるときは、枠の外を押しても閉じない（押し間違いで内容が消えていた）
        onInteractOutside={(event) => {
          if (isChanged || isUpdating) event.preventDefault()
        }}
      >
        <DialogHeader className="shrink-0 px-4 pt-4 pr-12 sm:px-6 sm:pt-6">
          <DialogTitle>{tl`シリーズ更新`}</DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-4 pb-4 sm:px-6 sm:pb-6">
          <div className="grid gap-4 lg:grid-cols-[minmax(0,1.2fr)_minmax(320px,0.8fr)]">
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>
                    {tl({ message: `基本情報`, context: "Basic details" })}
                  </CardTitle>
                  <CardDescription>
                    {tl`シリーズ名、説明、表示レーティングを更新します。`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <label
                      htmlFor="title"
                      className="font-medium text-sm leading-none"
                    >
                      {tl`タイトル`}
                    </label>
                    <Input
                      id="title"
                      maxLength={32}
                      minLength={1}
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                    <p className="text-muted-foreground text-xs">
                      {tl`作品一覧や共有時に表示されるシリーズ名です。`}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="album-rating"
                      className="font-medium text-sm leading-none"
                    >
                      {tl`レーティング`}
                    </label>
                    <Select
                      value={rating as string}
                      onValueChange={(value) => {
                        setRating(value as IntrospectionEnum<"AlbumRating">)
                      }}
                    >
                      <SelectTrigger id="album-rating">
                        <SelectValue placeholder={tl`レーティング`} />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="G">{toRatingText("G")}</SelectItem>
                        <SelectItem value="R15">
                          {toRatingText("R15")}
                        </SelectItem>
                        <SelectItem value="R18">
                          {toRatingText("R18")}
                        </SelectItem>
                        <SelectItem value="R18G">
                          {toRatingText("R18G")}
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="album-description"
                      className="font-medium text-sm leading-none"
                    >
                      {tl`説明`}
                    </label>
                    <AutoResizeTextarea
                      id="album-description"
                      className="rounded-md border px-3 py-2"
                      maxLength={640}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>{tl`作品の並びと選択`}</CardTitle>
                  <CardDescription>
                    {tl`作品の追加・削除と並び順の調整を行います。`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2">
                    <div>
                      <p className="font-medium text-sm">{tl`選択中の作品`}</p>
                      <p className="text-muted-foreground text-xs">
                        {tl`ドラッグで順番を変えるとシリーズ表示順として保存されます。`}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-lg">
                        {selectedWorksCount}
                      </p>
                      <p className="text-muted-foreground text-xs">
                        / {albumWorksMax}
                      </p>
                    </div>
                  </div>

                  <p className="text-muted-foreground text-xs">
                    {tl`無料で${FREE_ALBUM_WORKS_LIMIT}作品、ライト以上で${LITE_ALBUM_WORKS_LIMIT}作品、スタンダード以上で${STANDARD_ALBUM_WORKS_LIMIT}作品まで追加できます。`}
                  </p>

                  {nextUpgrade && (
                    <button
                      type="button"
                      className="w-fit font-medium text-primary text-xs underline-offset-4 hover:underline"
                      onClick={() => setIsUpgradeDialogOpen(true)}
                    >
                      {nextUpgrade.passType === "LITE"
                        ? tl`ライトで${upgradeLimit}作品まで拡張`
                        : tl`スタンダードで${upgradeLimit}作品まで拡張`}
                    </button>
                  )}

                  <SelectCreatedWorksDialogWithIds
                    currentAlbumId={props.album.id}
                    currentPassType={currentPassType}
                    limit={albumWorksMax}
                    selectedWorkIds={selectedWorks}
                    setSelectedWorkIds={setSelectedWorks}
                  />
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>{tl`カバー画像`}</CardTitle>
                  <CardDescription>
                    {tl`一覧や共有時に表示されるカバーです。R18 部分は含めないでください。`}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <CropImageField
                    isHidePreviewImage={false}
                    cropWidth={1200}
                    cropHeight={627}
                    defaultCroppedImage={props.thumbnail}
                    fileExtension={"webp"}
                    onDeleteImage={() => {
                      setThumbnailImageBase64("")
                      setIsThumbnailCleared(true)
                    }}
                    onCropToBase64={(croppedImage) => {
                      setThumbnailImageBase64(croppedImage)
                      setIsThumbnailCleared(false)
                    }}
                  />
                  <div className="rounded-lg border bg-muted/30 px-3 py-2 text-sm">
                    <div className="font-medium">{tl`現在の状態`}</div>
                    <div className="mt-1 text-muted-foreground text-xs">
                      {isThumbnailCleared
                        ? tl`保存時にカバー画像を削除します。`
                        : hasCoverImage
                          ? tl`カバー画像が設定されています。`
                          : tl`カバー画像は未設定です。`}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>

        <DialogFooter className="shrink-0 border-t px-4 py-4 sm:px-6">
          <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="secondary" onClick={() => setIsOpen(false)}>
              {tl`閉じる`}
            </Button>
            <Button
              disabled={isUpdating}
              className="sm:min-w-40"
              onClick={onSubmit}
            >
              {isUpdating ? (
                <Loader2Icon className="m-auto size-4 animate-spin" />
              ) : (
                tl({ message: `更新する`, context: "Update" })
              )}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
      <AlbumWorkLimitUpgradeDialog
        currentPassType={currentPassType}
        open={isUpgradeDialogOpen}
        onOpenChange={setIsUpgradeDialogOpen}
      />
    </Dialog>
  )
}

const updateAlbumMutation = graphql(
  `mutation UpdateAlbum($input: UpdateAlbumInput!) {
    updateAlbum(input: $input) {
      ...AlbumArticleEditorDialog
    }
  }`,
  [AlbumArticleEditorDialogFragment],
)

const viewerTokenQuery = graphql(
  `query ViewerAlbumToken {
    viewer {
      id
      token
    }
  }`,
)

const viewerCurrentPassQuery = graphql(
  `query ViewerCurrentPass {
    viewer {
      id
      currentPass {
        id
        type
      }
    }
  }`,
)
