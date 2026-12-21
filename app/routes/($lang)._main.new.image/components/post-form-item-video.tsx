import { useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import { useDropzone } from "react-dropzone-esm"
import { toast } from "sonner"
import { cn } from "~/lib/utils"
import { PostFormItemVideoHq } from "~/routes/($lang)._main.new.image/components/post-form-item-video-hq"
import { PostFormItemVideoThumbnail } from "~/routes/($lang)._main.new.image/components/post-form-item-video-thumbnail"
import { VideoItem } from "~/routes/($lang)._main.new.image/components/video-item"
import { captureVideoThumbnail } from "~/utils/capture-video-thumbnail"
import {
  isCloudflareStreamUrl,
  toCloudflareStreamEmbedUrl,
} from "~/utils/cloudflare-stream"
import { formatFileSize, MAX_VIDEO_FILE_SIZE_BYTES } from "~/utils/file-size"
import { materializePickedFile } from "~/utils/materialize-picked-file"
import { notifyRejectedFiles } from "~/utils/notify-rejected-files"
import {
  FREE_VIDEO_UPLOAD_LIMITS,
  getVideoUploadLimits,
  isVideoDurationWithinLimit,
  SUBSCRIBED_VIDEO_UPLOAD_LIMITS,
  toVideoDurationSeconds,
  type VideoUploadPassType,
} from "~/utils/video-upload-limit"

type Props = {
  videoFile: File | null
  currentPassType?: VideoUploadPassType
  setThumbnailBase64(thumbnailBase64: string | null): void
  setOgpBase64?(ogpBase64: string | null): void
  setIsThumbnailLandscape?(isThumbnailLandscape: boolean): void
  onVideoChange(
    videoFile: File | null,
    videoDurationSeconds?: number | null,
  ): void
  isEnabledSelectVideo?: boolean
  previewVideoUrl?: string
  /** いまのサムネイル（渡すと「コマを選ぶ」欄を出す） */
  thumbnailBase64?: string | null
}

/**
 * 動画選択
 * @param props
 * @returns
 */
export function PostFormItemVideo(props: Props) {
  const { t: tl, i18n } = useLingui()
  const previewEmbedUrl = toCloudflareStreamEmbedUrl(props.previewVideoUrl)
  const isStreamPreview = isCloudflareStreamUrl(props.previewVideoUrl)

  // ファイルの最大サイズ(バイト単位)
  const maxSize = MAX_VIDEO_FILE_SIZE_BYTES
  const maxSizeLabel = formatFileSize(maxSize)
  const videoUploadLimits = getVideoUploadLimits(props.currentPassType)

  // ドラッグ中して画像一覧にホバー中かどうか
  const [isHovered, setIsHovered] = useState(false)

  // サムネイルのコマを選ぶ画面に渡す動画の URL（選んだファイルか、投稿済みの動画）
  const [fileUrl, setFileUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!props.videoFile) {
      setFileUrl(null)
      return
    }
    const url = URL.createObjectURL(props.videoFile)
    setFileUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [props.videoFile])
  const pickerVideoSrc =
    fileUrl ??
    (props.previewVideoUrl && !isStreamPreview ? props.previewVideoUrl : null)

  /**
   * 作品サムネイルを更新する
   * @param webpDataURL
   */
  const updateThumbnail = (webpDataURL: string | null = null) => {
    if (props.setThumbnailBase64) {
      props.setThumbnailBase64(webpDataURL ? webpDataURL : "")
    }
    if (props.setOgpBase64) {
      props.setOgpBase64("")
    }

    if (props.setIsThumbnailLandscape) {
      if (webpDataURL) {
        const base64 = webpDataURL
        const img = new Image()
        img.src = base64 ?? ""
        img.onload = () => {
          if (props.setIsThumbnailLandscape) {
            props.setIsThumbnailLandscape(img.width > img.height)
          }
        }
      } else {
        props.setIsThumbnailLandscape(false)
      }
    }
  }

  const { getRootProps, getInputProps } = useDropzone({
    minSize: 0,
    maxSize: maxSize,
    accept: {
      "video/mp4": [".mp4", ".MP4", ".Mp4"],
    },
    noClick: true,
    onDropRejected: (fileRejections) => {
      notifyRejectedFiles(fileRejections, i18n, maxSize)
    },
    onDrop: (acceptedFiles) => {
      acceptedFiles.forEach(async (pickedFile) => {
        if (pickedFile.type === "video/mp4") {
          // Android の写真選択から選んだ動画は、先に全部読み込んでおかないと送信が途中で止まることがある
          const loadingToastId = toast.loading(tl`動画を読み込んでいます…`)
          const file = await materializePickedFile(pickedFile)
            .catch(() => null)
            .finally(() => toast.dismiss(loadingToastId))
          if (file === null) {
            toast(
              tl`動画を読み込めませんでした。端末に保存してから、もう一度選んでください`,
            )
            return
          }
          if (file.size > maxSize) {
            toast(tl`動画のサイズは${maxSizeLabel}以下にしてください`)
            return
          }
          const video = document.createElement("video")

          video.src = URL.createObjectURL(file)
          video.onloadedmetadata = () => {
            console.log("動画メタデータ読み込み完了:", {
              duration: video.duration,
              videoWidth: video.videoWidth,
              videoHeight: video.videoHeight,
            })

            if (
              !isVideoDurationWithinLimit(
                video.duration,
                videoUploadLimits.maxDurationSeconds,
              )
            ) {
              toast(
                tl`動画は${videoUploadLimits.maxDurationMinutes}分以下にしてください`,
              )
              return
            }

            props.onVideoChange(file, toVideoDurationSeconds(video.duration))

            void captureVideoThumbnail(video)
              .then((thumbnailUrl) => {
                updateThumbnail(thumbnailUrl)
              })
              .catch((error) => {
                console.error("サムネイル生成エラー:", error)
                toast(tl`サムネイルの生成に失敗しました`)
              })
          }

          video.onerror = (error) => {
            console.error("動画メタデータ読み込みエラー:", error)
            toast(tl`動画ファイルの読み込みに失敗しました`)
          }
        }
      })
      const inputElement = document.getElementById(
        "video_input",
      ) as HTMLInputElement
      if (inputElement) {
        const fileList: File[] = []
        acceptedFiles.forEach((file) => {
          fileList.push(file)
        })
        const newFileList = new DataTransfer()
        fileList.forEach((file) => {
          newFileList.items.add(file)
        })
        inputElement.files = newFileList.files
      }
    },
    onDragEnter: () => {
      setIsHovered(true)
    },
    onDragLeave: () => {
      setIsHovered(false)
    },
    onDropAccepted: () => {
      setIsHovered(false)
    },
  })

  return (
    <>
      <div
        {...getRootProps()}
        className={cn(
          "h-[100%] w-[100%] border-2 border-zinc-800",
          isHovered ? "border-2 border-clear-bright-blue" : "",
          props.videoFile ? "" : "rounded-b",
        )}
      >
        {(props.isEnabledSelectVideo === undefined ||
          props.isEnabledSelectVideo) && (
          <>
            <input id="video_input" {...getInputProps()} />
            {/* biome-ignore lint/a11y/useKeyWithClickEvents: Legacy UI (click-only) */}
            <div
              className="m-auto mt-4 mb-4 flex w-48 cursor-pointer flex-col items-center justify-center rounded bg-clear-bright-blue p-4 text-white"
              onClick={() => {
                const inputElement = document.getElementById(
                  "video_input",
                ) as HTMLInputElement
                if (inputElement) {
                  inputElement.click()
                }
              }}
            >
              <p className="font-bold">{tl`動画を選択`}</p>
            </div>
            <div className="m-4 flex flex-col text-white">
              <p className="text-center text-sm">
                {tl`MP4・${maxSizeLabel}まで`}
              </p>
              <p className="text-center text-sm">
                {tl`${videoUploadLimits.maxDurationMinutes}分まで`}
              </p>
              <p className="text-center text-xs text-zinc-300">
                {tl`無料ユーザは1日合計${FREE_VIDEO_UPLOAD_LIMITS.dailyTotalDurationMinutes}分まで、サブスク加入ユーザは1日合計${SUBSCRIBED_VIDEO_UPLOAD_LIMITS.dailyTotalDurationMinutes}分まで`}
              </p>
            </div>
          </>
        )}
        {props.videoFile && (
          <VideoItem
            videoFile={props.videoFile}
            onDelete={() => {
              props.onVideoChange(null, null)
              updateThumbnail(null)
            }}
          />
        )}
        {props.videoFile && (
          <PostFormItemVideoHq
            videoFile={props.videoFile}
            currentPassType={props.currentPassType}
          />
        )}
        {props.previewVideoUrl &&
          (isStreamPreview && previewEmbedUrl ? (
            <div className="m-auto mt-4 mb-4 aspect-video w-full max-w-xl">
              <iframe
                src={previewEmbedUrl}
                title="Cloudflare Stream Preview"
                className="h-full w-full"
                allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
              />
            </div>
          ) : (
            <video
              controls
              className="m-auto mt-4 mb-4 w-64"
              src={props.previewVideoUrl}
            >
              <track
                kind="captions"
                src="path_to_captions.vtt"
                label="English"
              />
            </video>
          ))}
        {props.thumbnailBase64 !== undefined && pickerVideoSrc !== null && (
          <PostFormItemVideoThumbnail
            videoSrc={pickerVideoSrc}
            thumbnailSrc={props.thumbnailBase64 || null}
            onSelect={(dataUrl) => {
              updateThumbnail(dataUrl)
            }}
          />
        )}
      </div>
    </>
  )
}
