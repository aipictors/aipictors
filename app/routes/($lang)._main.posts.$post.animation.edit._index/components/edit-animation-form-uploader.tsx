import { useLingui } from "@lingui/react/macro"
import { useRef, useState, type Dispatch } from "react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { PostFormItemThumbnailPositionAdjust } from "~/routes/($lang)._main.new.image/components/post-form-item-thumbnail-position-adjust"
import { PostFormItemOgp } from "~/routes/($lang)._main.new.image/components/post-form-item-ogp"
import type { VideoUploadPassType } from "~/utils/video-upload-limit"
import type { PostAnimationFormAction } from "~/routes/($lang)._main.new.animation/reducers/actions/post-animation-form-action"
import type { PostAnimationFormState } from "~/routes/($lang)._main.new.animation/reducers/states/post-animation-form-state"
import { PostFormItemVideo } from "~/routes/($lang)._main.new.image/components/post-form-item-video"
import {
  getVideoReplaceAvailability,
  type VideoReplaceQuota,
} from "~/routes/($lang)._main.posts.$post.animation.edit._index/utils/video-replace"
import { captureVideoThumbnail } from "~/utils/capture-video-thumbnail"

type Props = {
  dispatch: Dispatch<PostAnimationFormAction>
  state: PostAnimationFormState
  currentPassType?: VideoUploadPassType
  previewVideoUrl?: string
  /** 差し替えの残り回数（投稿者本人の作品で返る） */
  replaceQuota?: VideoReplaceQuota | null
  /** 編集前のサムネイル・OGP（差し替えても今のサムネイルのままにするときに戻す） */
  originalThumbnailUrl?: string | null
  originalOgpUrl?: string | null
  originalIsThumbnailLandscape?: boolean
  /** 差し替える動画の長さ（秒）を親に渡す（更新で送る） */
  onChangeVideoDuration?: (seconds: number | null) => void
}

export function EditAnimationFormUploader(props: Props) {
  const { t } = useLingui()

  const availability = getVideoReplaceAvailability({
    passType: props.currentPassType,
    quota: props.replaceQuota,
  })
  const canReplace = availability.status === "ok"
  const isReplacing = props.state.videoFile !== null

  // 差し替えても今のサムネイルのままにするか（既定は新しい動画から作り直す）
  const [keepThumbnail, setKeepThumbnail] = useState(false)
  // 差し替える動画を外した直後（外したときに動画の部品が縦横の向きも作り直そうとするので、元の向きに戻す）
  const isRemovingVideoRef = useRef(false)

  const restoreOriginalThumbnail = () => {
    props.dispatch({
      type: "SET_THUMBNAIL_BASE64",
      payload: props.originalThumbnailUrl ?? "",
    })
    props.dispatch({
      type: "SET_OGP_BASE64",
      payload: props.originalOgpUrl ?? "",
    })
  }

  const rebuildThumbnailFromVideo = async (file: File) => {
    const video = document.createElement("video")
    const url = URL.createObjectURL(file)
    try {
      video.src = url
      await new Promise<void>((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(new Error("video load failed"))
      })
      const dataUrl = await captureVideoThumbnail(video)
      props.dispatch({ type: "SET_THUMBNAIL_BASE64", payload: dataUrl })
      props.dispatch({ type: "SET_OGP_BASE64", payload: "" })
    } finally {
      URL.revokeObjectURL(url)
    }
  }

  return (
    <div className="space-y-2">
      <div className="rounded-md">
        <div
          className={cn(
            "relative items-center rounded-b bg-zinc-800",
            props.state.isHovered && "border-2 border-white border-dashed",
          )}
        >
          <div className="space-y-1 p-4 text-sm text-white">
            <p className="font-bold">{t`動画を差し替える`}</p>
            {availability.status === "need-plan" && (
              <p className="text-zinc-300">
                {t`プランに入ると動画を差し替えられます`}{" "}
                <Link to="/plus" className="underline">
                  {t`プランを見る`}
                </Link>
              </p>
            )}
            {availability.status === "limit-work" && (
              <p className="text-zinc-300">
                {t`この作品の動画は差し替えの上限（${props.replaceQuota?.limitPerWork ?? 3}回）に達しています`}
              </p>
            )}
            {availability.status === "limit-month" && (
              <p className="text-zinc-300">
                {t`今月の差し替えの上限（${props.replaceQuota?.limitPerMonth ?? 10}回）に達しています`}
              </p>
            )}
            {availability.status === "ok" && props.replaceQuota && (
              <p className="text-zinc-300">
                {t`差し替えは、この作品であと${availability.remainingForWork}回・今月あと${availability.remainingForMonth}回できます。コメント・いいね・閲覧数・URL はそのままです`}
              </p>
            )}
          </div>
          <PostFormItemVideo
            videoFile={
              props.state.videoFile ? (props.state.videoFile as File) : null
            }
            currentPassType={props.currentPassType}
            thumbnailBase64={props.state.thumbnailBase64}
            setThumbnailBase64={(base64) => {
              // 差し替える動画を外したときは、空にせず今のサムネイルに戻す
              if (!base64) {
                restoreOriginalThumbnail()
                return
              }
              // 今のサムネイルのままにする間は、新しい動画からの自動作成を反映しない
              if (isReplacing && keepThumbnail) {
                return
              }
              props.dispatch({ type: "SET_THUMBNAIL_BASE64", payload: base64 })
            }}
            setOgpBase64={(base64) => {
              if (isReplacing && keepThumbnail) {
                return
              }
              props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
            }}
            setIsThumbnailLandscape={(value) => {
              if (isRemovingVideoRef.current) {
                isRemovingVideoRef.current = false
                props.dispatch({
                  type: "SET_IS_THUMBNAIL_LANDSCAPE",
                  payload: props.originalIsThumbnailLandscape ?? value,
                })
                return
              }
              if (isReplacing && keepThumbnail) {
                return
              }
              props.dispatch({
                type: "SET_IS_THUMBNAIL_LANDSCAPE",
                payload: value,
              })
            }}
            onVideoChange={(videoFile, durationSeconds) => {
              props.dispatch({ type: "SET_ANIMATION_FILE", payload: videoFile })
              props.onChangeVideoDuration?.(
                videoFile === null ? null : (durationSeconds ?? null),
              )
              if (videoFile === null) {
                isRemovingVideoRef.current = true
                setKeepThumbnail(false)
              }
            }}
            isEnabledSelectVideo={canReplace}
            previewVideoUrl={props.previewVideoUrl}
          />
          {isReplacing && (
            <label className="flex items-center gap-2 p-4 text-sm text-white">
              <input
                type="checkbox"
                checked={!keepThumbnail}
                onChange={(e) => {
                  const rebuild = e.target.checked
                  setKeepThumbnail(!rebuild)
                  if (!rebuild) {
                    restoreOriginalThumbnail()
                    return
                  }
                  if (props.state.videoFile) {
                    void rebuildThumbnailFromVideo(
                      props.state.videoFile as File,
                    ).catch(() => {})
                  }
                }}
              />
              {t`サムネイルを新しい動画から作り直す`}
            </label>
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
    </div>
  )
}
