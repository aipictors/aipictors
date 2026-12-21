import { useLingui } from "@lingui/react/macro"
import { useEffect, useState } from "react"
import {
  getHqVideoDailyLimit,
  HQ_VIDEO_MAX_BITRATE,
  HQ_VIDEO_MAX_LONG_SIDE,
  type HqVideoInspection,
  inspectHqVideo,
  readHqVideoPreference,
  writeHqVideoPreference,
} from "~/utils/video-hq"
import type { VideoUploadPassType } from "~/utils/video-upload-limit"

type Props = {
  videoFile: File
  currentPassType?: VideoUploadPassType
}

/**
 * 「高画質で投稿（元の画質のまま）」の切り替え。選んだ動画がそのまま配信できる MP4 かを調べて出し分ける
 * （長辺・ビットレートの上限を超えたときは、送るときに標準画質に切り替わる）
 * （送るときは upload-post-video.ts がこの設定を読む）
 */
export function PostFormItemVideoHq(props: Props) {
  const { t } = useLingui()
  const [inspection, setInspection] = useState<HqVideoInspection | null>(null)
  const [isEnabled, setIsEnabled] = useState(true)

  useEffect(() => {
    setIsEnabled(readHqVideoPreference())
  }, [])

  useEffect(() => {
    let isActive = true
    setInspection(null)
    void inspectHqVideo(props.videoFile)
      .catch((): HqVideoInspection => ({ ok: false, reason: "unreadable" }))
      .then((result) => {
        if (isActive) setInspection(result)
      })
    return () => {
      isActive = false
    }
  }, [props.videoFile])

  const dailyLimit = getHqVideoDailyLimit(props.currentPassType)
  const freeLimit = getHqVideoDailyLimit(null)
  const subscribedLimit = getHqVideoDailyLimit("LITE")
  const maxLongSide = HQ_VIDEO_MAX_LONG_SIDE
  const maxMbps = HQ_VIDEO_MAX_BITRATE / 1_000_000

  if (inspection === null) return null

  if (!inspection.ok) {
    const reason =
      inspection.reason === "codec"
        ? t`H.264以外の動画`
        : inspection.reason === "high-bit-depth"
          ? t`10bitなどの動画`
          : inspection.reason === "audio"
            ? t`音声がAAC以外の動画`
            : t`この形式の動画`
    return (
      <p className="mx-4 mb-3 text-xs text-zinc-400">
        {t`${reason}は高画質（元の画質のまま）では投稿できないため、標準画質（変換・最大1080p）で投稿されます`}
      </p>
    )
  }

  return (
    <div className="mx-4 mb-3 rounded-md border border-zinc-700 p-3 text-sm">
      <label className="flex cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={isEnabled}
          onChange={(event) => {
            setIsEnabled(event.target.checked)
            writeHqVideoPreference(event.target.checked)
          }}
        />
        <span className="font-bold">{t`高画質で投稿（元の画質のまま）`}</span>
      </label>
      <p className="mt-1 text-xs text-zinc-400">
        {t`作品ページでは、再生できる端末・回線ならアップロードしたファイルのまま（変換なし）で再生します。一覧や回線が遅いときは変換した標準画質（最大1080p）になります。長辺${maxLongSide}px・平均${maxMbps}Mbpsまで。1日${dailyLimit}本まで（無料${freeLimit}本・サブスク${subscribedLimit}本）`}
      </p>
    </div>
  )
}
