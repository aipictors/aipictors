import { plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import {
  FolderOpenIcon,
  ImageIcon,
  Loader2Icon,
  ShieldCheckIcon,
  SparklesIcon,
  VideoIcon,
} from "lucide-react"
import { type Dispatch, useCallback, useEffect } from "react"
import { useDropzone } from "react-dropzone-esm"
import { toast } from "sonner"
import type { TSortableItem } from "~/components/drag/sortable-item"
import { MosaicEditor } from "~/components/mosaic-editor"
import { Button } from "~/components/ui/button"
import { config } from "~/config"
import { cn } from "~/lib/utils"
import { ImageGenerationSelectorDialog } from "~/routes/($lang)._main.new.image/components/image-generation-selector-dialog"
import { PostFormAutoMosaicBar } from "~/routes/($lang)._main.new.image/components/post-form-auto-mosaic-bar"
import { PostFormItemDraggableImages } from "~/routes/($lang)._main.new.image/components/post-form-item-draggable-images"
import { PostFormItemOgp } from "~/routes/($lang)._main.new.image/components/post-form-item-ogp"
import { PostFormItemThumbnailPositionAdjust } from "~/routes/($lang)._main.new.image/components/post-form-item-thumbnail-position-adjust"
import { PostFormItemVideo } from "~/routes/($lang)._main.new.image/components/post-form-item-video"
import {
  type PostMosaicBadge,
  usePostAutoMosaic,
} from "~/routes/($lang)._main.new.image/hooks/use-post-auto-mosaic"
import type { PostImageFormAction } from "~/routes/($lang)._main.new.image/reducers/actions/post-image-form-action"
import type { PostImageFormState } from "~/routes/($lang)._main.new.image/reducers/states/post-image-form-state"
import { maskToDataUrl } from "~/routes/($lang)._main.new.image/utils/post-mosaic-store"
import {
  type GenerationResultParams,
  toGenerationImageInformation,
} from "~/routes/($lang)._main.new.image/utils/to-generation-image-information"
import {
  toAnimatedWebpDataUrl,
  WORK_ANIMATED_GIF_OPTIONS,
} from "~/utils/animated-gif-to-webp"
import { captureVideoThumbnail } from "~/utils/capture-video-thumbnail"
import { materializePickedFile } from "~/utils/materialize-picked-file"
import { consumeDroppedImageFiles } from "~/utils/dropped-image-files"
import {
  formatFileSize,
  MAX_IMAGE_FILE_SIZE_BYTES,
  MAX_VIDEO_FILE_SIZE_BYTES,
} from "~/utils/file-size"
import {
  getExtractInfoFromBase64,
  getExtractInfoFromPNG,
  type PNGInfo,
} from "~/utils/get-extract-info-from-png"
import { getImageItemsSizeText } from "~/utils/image-items-size-text"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { notifyRejectedFiles } from "~/utils/notify-rejected-files"
import { pickAnyFiles, toSupportedFiles } from "~/utils/pick-any-files"
import { toPostImageDataUrl } from "~/utils/to-post-image-data-url"
import {
  getVideoUploadLimits,
  isVideoDurationWithinLimit,
  toVideoDurationSeconds,
  type VideoUploadPassType,
} from "~/utils/video-upload-limit"

type Props = {
  dispatch: Dispatch<PostImageFormAction>
  mediaType: "image" | "video"
  currentPassType?: VideoUploadPassType
  onChangeImageInformation: (imageInformation: PNGInfo) => void
  onChangeMediaType: (mediaType: "image" | "video") => void
  onImageSelectionChange?: (itemsCount: number) => void
  state: PostImageFormState
  onVideoChange?: (
    videoFile: File | null,
    videoDurationSeconds?: number | null,
  ) => void
  onInputFiles?: (files: FileList) => void
  token?: string | undefined | null
  /** 年齢種別が R18 / R18G。おすすめのモザイクはこのときだけ */
  isSensitiveHint?: boolean
  /** タグ・プロンプトに触手がある（自動モザイクの「触手を含む作品」を自動でオン） */
  isTentacleHint?: boolean
  onContentGenerated?: (data: {
    title?: string
    description?: string
    tags?: string[]
    titleEn?: string
    descriptionEn?: string
    tagsEn?: string[]
  }) => void
}

export function PostImageFormUploader(props: Props) {
  const { t: tl, i18n } = useLingui()
  const hasActiveSelection =
    props.mediaType === "video"
      ? props.state.videoFile !== null
      : props.state.items.length > 0
  const maxImageSizeLabel = formatFileSize(MAX_IMAGE_FILE_SIZE_BYTES)
  const maxVideoSizeLabel = formatFileSize(MAX_VIDEO_FILE_SIZE_BYTES)
  const videoUploadLimits = getVideoUploadLimits(props.currentPassType)

  const mosaic = usePostAutoMosaic({
    items: props.state.items,
    isImagePost: props.mediaType === "image",
    isR18: props.isSensitiveHint === true,
    isTentacleHint: props.isTentacleHint,
    dispatch: props.dispatch,
  })

  const editTargetItem =
    props.state.editTargetImageBase64 === null
      ? null
      : (props.state.items.find(
          (item) => item.content === props.state.editTargetImageBase64,
        ) ?? null)

  const renderMosaicBadge = useCallback(
    (badge: PostMosaicBadge) => {
      if (badge === null) return null
      const base =
        "mt-1 flex items-center justify-center gap-1 rounded-full px-2 py-0.5 text-[11px] leading-4"
      if (badge.kind === "pending") {
        return (
          <div className={cn(base, "bg-white/10 text-zinc-300")}>
            <Loader2Icon className="size-3 animate-spin" />
            {tl`確認中`}
          </div>
        )
      }
      if (badge.kind === "applied") {
        return (
          <div className={cn(base, "bg-emerald-600/80 text-white")}>
            <ShieldCheckIcon className="size-3" />
            {tl`モザイク済み`}
          </div>
        )
      }
      if (badge.kind === "suggested") {
        return (
          <div className={cn(base, "bg-sky-600/80 text-white")}>
            <SparklesIcon className="size-3" />
            {tl`おすすめあり`}
          </div>
        )
      }
      if (badge.kind === "failed") {
        return (
          <div className={cn(base, "bg-red-600/80 text-white")}>
            {tl`確認できませんでした`}
          </div>
        )
      }
      return (
        <div className={cn(base, "bg-white/10 text-zinc-400")}>
          {tl`おすすめなし`}
        </div>
      )
    },
    [i18n],
  )

  const renderItemFooter = (item: TSortableItem) =>
    renderMosaicBadge(mosaic.getBadge(item))

  const nextFrame = () =>
    new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))

  const selectedFilesSizeText = () =>
    getImageItemsSizeText(props.state.items.map((item) => item.content))

  const selectedImagesCountText = () => {
    const imageCount = props.state.items.filter((item) => item.content).length
    return tl`${plural(imageCount, { other: `イラスト${imageCount}枚` })}`
  }

  const onInputPngInfo = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/png"
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0]
      if (!file) {
        return
      }
      const pngInfo = await getExtractInfoFromPNG(file)
      if (pngInfo.src !== null) {
        props.onChangeImageInformation(pngInfo)
        toast(
          tl`PNG情報を取得と反映を実行しました、取得できない画像の場合は反映されないことがあります`,
        )
        return
      }
      toast(tl`PNG情報を取得できませんでした`)
    }
    input.click()
  }

  const applyImageFiles = async (files: File[]) => {
    if (files.length === 0) {
      return
    }

    props.onChangeMediaType("image")

    if (props.state.videoFile) {
      props.onVideoChange?.(null, null)
    }

    const nextItems = [...props.state.items]

    for (const file of files) {
      if (nextItems.length >= config.post.maxImageCount) {
        toast(tl`最大${config.post.maxImageCount}までです`)
        break
      }

      if (file.size > MAX_IMAGE_FILE_SIZE_BYTES) {
        toast(tl`${maxImageSizeLabel}以内の画像を選択してください`)
        continue
      }

      if (nextItems.length === 0 && file.type === "image/png") {
        // PNG 情報が読めない画像（拡張子だけ PNG など）でも画像の読み込みは続ける
        try {
          const pngInfo = await getExtractInfoFromPNG(file)
          props.onChangeImageInformation(pngInfo)
        } catch (error) {
          console.error(error)
        }
      }

      try {
        // GIF アニメーションはアニメーションのまま WebP に、それ以外は静止画の WebP にする
        const animatedDataUrl = await toAnimatedWebpDataUrl(
          file,
          WORK_ANIMATED_GIF_OPTIONS,
        )
        const stillImage =
          animatedDataUrl === null ? await toPostImageDataUrl(file) : null
        const webpDataUrl = animatedDataUrl ?? stillImage?.dataUrl ?? ""

        nextItems.push({
          id: nextItems.length,
          content: webpDataUrl,
          fileName: file.name,
        })

        // 逐次反映して「選択後に何も出ない」状態を避ける
        props.dispatch({ type: "SET_ITEMS", payload: [...nextItems] })
        props.onImageSelectionChange?.(nextItems.length)

        // 最初の1枚が入ったタイミングでサムネも即座に更新
        if (nextItems.length === 1 && nextItems[0].content) {
          props.dispatch({
            type: "SET_THUMBNAIL_BASE64",
            payload: nextItems[0].content,
          })
          props.dispatch({ type: "SET_OGP_BASE64", payload: "" })

          if (stillImage !== null) {
            props.dispatch({
              type: "SET_IS_THUMBNAIL_LANDSCAPE",
              payload: stillImage.width > stillImage.height,
            })
          } else {
            const img = new Image()
            img.onload = () => {
              props.dispatch({
                type: "SET_IS_THUMBNAIL_LANDSCAPE",
                payload: img.width > img.height,
              })
            }
            img.src = nextItems[0].content
          }
        }

        // UIスレッドを譲ってフリーズを軽減
        await nextFrame()
      } catch (error) {
        // 1枚失敗しても全体が反映されない状態を避ける
        console.error(error)
        toast(tl`一部の画像の読み込みに失敗しました。別の画像でお試しください`)
      }
    }

    // 念のため最終状態を確定
    props.dispatch({ type: "SET_ITEMS", payload: [...nextItems] })
    props.onImageSelectionChange?.(nextItems.length)

    if (props.onInputFiles) {
      const transfer = new DataTransfer()
      files.forEach((file) => {
        transfer.items.add(file)
      })
      props.onInputFiles(transfer.files)
    }
  }

  const applyVideoFile = async (pickedFile: File) => {
    if (pickedFile.type !== "video/mp4") {
      toast(tl`MP4動画のみ選択できます`)
      return
    }

    // Android の写真選択から選んだ動画は、先に全部読み込んでおかないと送信が途中で止まることがある
    const loadingToastId = toast.loading(tl`動画を読み込んでいます…`)
    const file = await materializePickedFile(pickedFile)
      .catch(() => null)
      .finally(() => toast.dismiss(loadingToastId))
    if (file === null) {
      throw new Error(
        tl`動画を読み込めませんでした。端末に保存してから、もう一度選んでください`,
      )
    }

    if (file.size > MAX_VIDEO_FILE_SIZE_BYTES) {
      toast(tl`動画のサイズは${maxVideoSizeLabel}以下にしてください`)
      return
    }

    const video = document.createElement("video")
    video.preload = "auto"
    video.src = URL.createObjectURL(file)

    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => {
        if (
          !isVideoDurationWithinLimit(
            video.duration,
            videoUploadLimits.maxDurationSeconds,
          )
        ) {
          reject(
            new Error(
              tl`動画は${videoUploadLimits.maxDurationMinutes}分以下にしてください`,
            ),
          )
          return
        }

        void captureVideoThumbnail(video)
          .then((thumbnailUrl) => {
            applyCapturedVideo(thumbnailUrl)
          })
          .catch(() => {
            reject(new Error(tl`サムネイルの生成に失敗しました`))
          })
      }

      const applyCapturedVideo = (thumbnailUrl: string) => {
        props.dispatch({ type: "SET_ITEMS", payload: [] })
        props.dispatch({ type: "SET_INDEX_LIST", payload: [] })
        props.dispatch({ type: "SET_THUMBNAIL_BASE64", payload: thumbnailUrl })
        props.dispatch({ type: "SET_OGP_BASE64", payload: "" })
        props.dispatch({
          type: "SET_IS_THUMBNAIL_LANDSCAPE",
          payload: video.videoWidth > video.videoHeight,
        })

        props.onVideoChange?.(file, toVideoDurationSeconds(video.duration))
        props.onChangeMediaType("video")
        resolve()
      }

      video.onerror = () => {
        reject(new Error(tl`動画ファイルの読み込みに失敗しました`))
      }
    }).finally(() => {
      URL.revokeObjectURL(video.src)
    })
  }

  const handleMixedFiles = async (files: File[]) => {
    const videoFiles = files.filter((file) => file.type.startsWith("video/"))
    const imageFiles = files.filter((file) => file.type.startsWith("image/"))

    if (videoFiles.length > 0) {
      if (imageFiles.length > 0 || videoFiles.length > 1) {
        toast(tl`動画を優先して選択しました。画像は解除されます`)
      }

      try {
        await applyVideoFile(videoFiles[0])
      } catch (error) {
        if (error instanceof Error) {
          toast(toLocalizedErrorMessage(i18n, error, tl`エラーが発生しました`))
        }
      }
      return
    }

    try {
      await applyImageFiles(imageFiles)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, tl`エラーが発生しました`))
      }
    }
  }

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: {
      "image/jpeg": [".jpeg", ".jpg"],
      "image/png": [".png"],
      "image/gif": [".gif"],
      "image/webp": [".webp"],
      "image/bmp": [".bmp"],
      "video/mp4": [".mp4", ".MP4", ".Mp4"],
    },
    multiple: true,
    noClick: true,
    onDropRejected: (fileRejections) => {
      notifyRejectedFiles(fileRejections, i18n, MAX_VIDEO_FILE_SIZE_BYTES)
    },
    onDrop: (acceptedFiles) => {
      void handleMixedFiles(acceptedFiles)
    },
    disabled: hasActiveSelection,
  })

  const openImagePicker = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "image/jpeg,image/png,image/gif,image/webp,image/bmp"
    input.multiple = true
    input.onchange = () => {
      const files = Array.from(input.files ?? [])
      void applyImageFiles(files).catch((error) => {
        console.error(error)
        toast(tl`画像の読み込みに失敗しました。別の画像でお試しください`)
      })
    }
    input.click()
  }

  const openVideoPicker = () => {
    const input = document.createElement("input")
    input.type = "file"
    input.accept = "video/mp4"
    input.onchange = () => {
      const file = input.files?.[0]
      if (!file) {
        return
      }
      void handleMixedFiles([file])
    }
    input.click()
  }

  const openFilePicker = () => {
    pickAnyFiles((files) => {
      const supported = toSupportedFiles(files)
      if (supported.length < files.length) {
        toast(
          tl`JPEG・PNG・GIF・WEBP・BMP の画像か、MP4 の動画を選んでください`,
        )
      }
      if (supported.length === 0) {
        return
      }
      void handleMixedFiles(supported)
    })
  }

  useEffect(() => {
    const files = consumeDroppedImageFiles()

    if (files.length === 0) {
      return
    }

    void handleMixedFiles(files)
  }, [])

  useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const activeElement = document.activeElement
      if (
        activeElement &&
        (activeElement.tagName === "INPUT" ||
          activeElement.tagName === "TEXTAREA" ||
          (activeElement as HTMLElement).isContentEditable)
      ) {
        return
      }

      const clipboardItems = event.clipboardData?.items
      if (!clipboardItems || clipboardItems.length === 0) {
        return
      }

      const imageFiles: File[] = []
      for (const item of clipboardItems) {
        if (!item.type.startsWith("image/")) {
          continue
        }

        const file = item.getAsFile()
        if (file) {
          imageFiles.push(file)
        }
      }

      if (imageFiles.length === 0) {
        return
      }

      event.preventDefault()
      void applyImageFiles(imageFiles)
    }

    document.addEventListener("paste", handlePaste)
    return () => {
      document.removeEventListener("paste", handlePaste)
    }
  }, [applyImageFiles])

  return (
    <div className="space-y-4">
      {!hasActiveSelection && (
        <div
          {...getRootProps({
            // 枠のボタン以外の所を押しても画像を選べるようにする（「ここにドロップ」の枠を押しても
            // 何も起きず、Clarity の「反応しないクリック」がこのページで最も多かった）
            onClick: (event) => {
              if (
                event.target instanceof Element &&
                event.target.closest("button")
              ) {
                return
              }
              openImagePicker()
            },
          })}
          className={cn(
            "cursor-pointer rounded-2xl border-2 border-dashed bg-muted/40 p-5 text-center transition-colors md:p-8",
            isDragActive && "border-primary bg-primary/5",
          )}
        >
          <input {...getInputProps()} />
          <div className="space-y-3">
            <p className="font-bold text-base">
              <span className="hidden md:inline">
                {tl`画像や動画をここにドロップ`}
              </span>
              <span className="md:hidden">{tl`画像や動画を選ぶ`}</span>
            </p>
            <div className="grid grid-cols-2 justify-center gap-3 sm:flex">
              <button
                type="button"
                onClick={openImagePicker}
                className="flex flex-col items-center gap-2 rounded-xl border bg-background p-4 transition-colors hover:bg-muted sm:min-w-40"
              >
                <div className="flex size-11 items-center justify-center rounded-full bg-sky-500/15 text-sky-600 dark:text-sky-300">
                  <ImageIcon className="size-6" />
                </div>
                <span className="font-medium text-sm">{tl`画像を選択`}</span>
              </button>
              <button
                type="button"
                onClick={openVideoPicker}
                className="flex flex-col items-center gap-2 rounded-xl border bg-background p-4 transition-colors hover:bg-muted sm:min-w-40"
              >
                <div className="flex size-11 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-300">
                  <VideoIcon className="size-6" />
                </div>
                <span className="font-medium text-sm">{tl`動画を選択`}</span>
              </button>
              {/* スマホの「画像を選択」は写真の画面しか出ないので、ドライブなどから選ぶ入口を分ける。PC は同じ画面なので出さない */}
              <button
                type="button"
                onClick={openFilePicker}
                className="col-span-2 hidden items-center justify-center gap-3 rounded-xl border bg-background p-3 transition-colors hover:bg-muted sm:min-w-40 [@media(any-pointer:coarse)]:flex"
              >
                <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-300">
                  <FolderOpenIcon className="size-5" />
                </div>
                <span className="text-left">
                  <span className="block font-medium text-sm">
                    {tl`ファイルから選ぶ`}
                  </span>
                  <span className="block text-muted-foreground text-xs">
                    {tl`ドライブ・ダウンロードなど`}
                  </span>
                </span>
              </button>
            </div>
            <p className="text-muted-foreground text-xs leading-5">
              {tl`画像は1枚${maxImageSizeLabel}以内で最大${config.post.maxImageCount}枚、動画はMP4で${maxVideoSizeLabel}以内・${videoUploadLimits.maxDurationMinutes}分まで。貼り付けもできます。`}
            </p>
          </div>
        </div>
      )}
      {hasActiveSelection && (
        <div className="rounded-md">
          <div
            className={cn(
              "relative items-center rounded-b bg-zinc-800",
              props.state.isHovered && "border-2 border-white border-dashed",
            )}
          >
            {props.mediaType === "image" && props.state.items.length !== 0 && (
              <div className="mb-4 flex items-center justify-between gap-3 p-1 pl-4 dark:bg-blend-darken">
                <div className="flex space-x-4 text-white">
                  <div className="flex">{selectedImagesCountText()}</div>
                  <div className="flex">{selectedFilesSizeText()}</div>
                </div>
                <button
                  type="button"
                  onClick={openVideoPicker}
                  className="mr-2 inline-flex items-center gap-2 rounded-md border border-zinc-500 bg-zinc-700 px-3 py-1.5 text-white text-xs transition hover:bg-zinc-600"
                >
                  <VideoIcon className="size-3.5" />
                  <span>{tl`動画を選択`}</span>
                </button>
              </div>
            )}
            {props.mediaType === "video" && props.state.videoFile !== null && (
              <div className="mb-4 flex items-center justify-end gap-3 p-1 pr-4 dark:bg-blend-darken">
                <button
                  type="button"
                  onClick={openImagePicker}
                  className="mr-2 inline-flex items-center gap-2 rounded-md border border-zinc-500 bg-zinc-700 px-3 py-1.5 text-white text-xs transition hover:bg-zinc-600"
                >
                  <ImageIcon className="size-3.5" />
                  <span>{tl`画像を選択`}</span>
                </button>
              </div>
            )}
            {props.mediaType === "image" && props.state.items.length !== 0 && (
              <PostFormAutoMosaicBar
                mosaic={mosaic}
                isR18={props.isSensitiveHint === true}
              />
            )}
            {props.mediaType === "image" ? (
              <PostFormItemDraggableImages
                indexList={props.state.indexList}
                items={props.state.items ?? []}
                setItems={(items) => {
                  props.dispatch({ type: "SET_ITEMS", payload: items })
                }}
                onChangeItems={(items) => {
                  props.dispatch({ type: "SET_ITEMS", payload: items })
                  props.onImageSelectionChange?.(items.length)
                }}
                maxItemsCount={config.post.maxImageCount}
                setIndexList={(value) => {
                  props.dispatch({ type: "SET_INDEX_LIST", payload: value })
                }}
                onChangePngInfo={(value) => {
                  props.onChangeImageInformation(value)
                }}
                onMosaicButtonClick={(value) => {
                  props.dispatch({
                    type: "SET_EDIT_TARGET_IMAGE_BASE64",
                    payload: value,
                  })
                }}
                setThumbnailBase64={(base64) => {
                  props.dispatch({
                    type: "SET_THUMBNAIL_BASE64",
                    payload: base64,
                  })
                }}
                setOgpBase64={(base64) => {
                  props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
                }}
                setIsThumbnailLandscape={(value) => {
                  props.dispatch({
                    type: "SET_IS_THUMBNAIL_LANDSCAPE",
                    payload: value,
                  })
                }}
                onInputFiles={props.onInputFiles}
                renderItemFooter={renderItemFooter}
              />
            ) : (
              <PostFormItemVideo
                videoFile={
                  props.state.videoFile ? (props.state.videoFile as File) : null
                }
                currentPassType={props.currentPassType}
                thumbnailBase64={props.state.thumbnailBase64}
                setThumbnailBase64={(base64) => {
                  props.dispatch({
                    type: "SET_THUMBNAIL_BASE64",
                    payload: base64,
                  })
                }}
                setOgpBase64={(base64) => {
                  props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
                }}
                setIsThumbnailLandscape={(value) => {
                  props.dispatch({
                    type: "SET_IS_THUMBNAIL_LANDSCAPE",
                    payload: value,
                  })
                }}
                onVideoChange={(videoFile, videoDurationSeconds) => {
                  props.onVideoChange?.(videoFile, videoDurationSeconds)
                }}
              />
            )}
          </div>
          {props.state.thumbnailBase64 !== null && (
            <PostFormItemThumbnailPositionAdjust
              isThumbnailLandscape={props.state.isThumbnailLandscape}
              thumbnailBase64={props.state.thumbnailBase64}
              thumbnailPosX={props.state.thumbnailPosX}
              thumbnailPosY={props.state.thumbnailPosY}
              setThumbnailPosX={(posX) => {
                props.dispatch({
                  type: "SET_THUMBNAIL_POS_X",
                  payload: posX,
                })
              }}
              setThumbnailPosY={(posY) => {
                props.dispatch({
                  type: "SET_THUMBNAIL_POS_Y",
                  payload: posY,
                })
              }}
            />
          )}
          {props.state.thumbnailBase64 !== null &&
            props.state.ogpBase64 !== null && (
              <PostFormItemOgp
                imageBase64={props.state.thumbnailBase64}
                setOgpBase64={(base64) => {
                  props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
                }}
                ogpBase64={props.state.ogpBase64}
              />
            )}
        </div>
      )}
      {/* 幅が足りないときは折り返す（320px で左のボタンが画面の外に切れていた） */}
      <div className="flex flex-wrap justify-end gap-2">
        {props.mediaType === "image" && (
          <>
            <Button
              variant={"secondary"}
              onClick={onInputPngInfo}
              className="block"
            >
              {tl`画像から生成情報のみ反映`}
            </Button>
            <Button
              variant={"secondary"}
              className="block"
              onClick={() => {
                props.dispatch({
                  type: "OPEN_IMAGE_GENERATION_DIALOG",
                  payload: true,
                })
              }}
            >
              {tl`生成履歴から選ぶ`}
            </Button>
          </>
        )}
      </div>
      {props.mediaType === "image" && (
        <ImageGenerationSelectorDialog
          isOpen={props.state.isOpenImageGenerationDialog}
          setIsOpen={() => {
            props.dispatch({ type: "CLOSE_IMAGE_GENERATION_DIALOG" })
          }}
          addedNanoids={props.state.items.flatMap((item) =>
            item.generationNanoid ? [item.generationNanoid] : [],
          )}
          onSubmit={async (
            selectedImage: string[],
            selectedIds: string[],
            lastSelectedOriginalImage: string,
            lastSelectedResult: GenerationResultParams | null,
            selectedNanoids: string[],
          ) => {
            props.dispatch({
              type: "SUBMIT_IMAGE_GENERATION_DIALOG",
              payload: {
                selectedImageGenerationUrls: selectedImage,
                selectedImageGenerationIds: selectedIds,
                selectedImageGenerationNanoids: selectedNanoids,
              },
            })
            if (selectedImage.length === 0) {
              props.dispatch({
                type: "IS_SELECTED_GENERATION_IMAGE",
                payload: false,
              })
              return
            }
            props.dispatch({
              type: "IS_SELECTED_GENERATION_IMAGE",
              payload: true,
            })

            let pngInfo: PNGInfo | null = null
            try {
              pngInfo = await getExtractInfoFromBase64(
                lastSelectedOriginalImage,
              )
            } catch {
              // 生成画像がPNGでない/取得できない場合は生成履歴の内容だけを使う
            }
            if (lastSelectedResult !== null) {
              props.onChangeImageInformation(
                toGenerationImageInformation(lastSelectedResult, pngInfo),
              )
            } else if (pngInfo !== null && pngInfo.src !== null) {
              props.onChangeImageInformation(pngInfo)
            }
          }}
        />
      )}
      {props.state.editTargetImageBase64 !== null && (
        <MosaicEditor
          // モザイクをかけた画像は、元の画像と範囲を開いて直す（種類・濃さも変えられる）
          imageUrl={
            editTargetItem?.mosaic?.source ?? props.state.editTargetImageBase64
          }
          initialMask={editTargetItem?.mosaic?.mask || null}
          initialStyle={editTargetItem?.mosaic?.style ?? mosaic.settings.style}
          initialStrength={
            editTargetItem?.mosaic?.strength ?? mosaic.settings.strength
          }
          isAutoMosaic={true}
          isR18={props.isSensitiveHint}
          onSubmit={(base64: string) => {
            props.dispatch({
              type: "SET_EDITED_IMAGE",
              payload: { base64 },
            })
          }}
          onSubmitMosaic={
            editTargetItem === null || editTargetItem.content === null
              ? undefined
              : async (result) => {
                  const from = editTargetItem.content
                  const source =
                    editTargetItem.mosaic?.source ?? editTargetItem.content
                  if (from === null || source === null) return
                  const mask = result.isEmpty
                    ? ""
                    : await maskToDataUrl(result.mask)
                  props.dispatch({
                    type: "REPLACE_ITEM",
                    payload: {
                      from,
                      item: {
                        ...editTargetItem,
                        // 全部消したら元の画像に戻す（自動でかけ直さないよう、外したことを覚えておく）
                        content: result.isEmpty ? source : result.dataUrl,
                        isContentEdited: true,
                        mosaic: {
                          source,
                          mask,
                          style: result.style,
                          strength: result.strength,
                          isAuto: false,
                        },
                      },
                    },
                  })
                  props.dispatch({
                    type: "SET_EDIT_TARGET_IMAGE_BASE64",
                    payload: null,
                  })
                }
          }
          onClose={() => {
            props.dispatch({
              type: "SET_EDIT_TARGET_IMAGE_BASE64",
              payload: null,
            })
          }}
        />
      )}
    </div>
  )
}
