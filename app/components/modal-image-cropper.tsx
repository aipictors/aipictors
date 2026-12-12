import { useLingui } from "@lingui/react/macro"
import { ZoomInIcon, ZoomOutIcon } from "lucide-react"
import { lazy, Suspense, useEffect, useState } from "react"
import type { Area } from "react-easy-crop"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Dialog, DialogContent, DialogTitle } from "~/components/ui/dialog"
import { getBase64FromImageUrl } from "~/utils/get-base64-from-image-url"
import { getCroppedImage } from "~/utils/get-cropped-image"
import {
  CROP_SOURCE_MAX_EDGE,
  type CropSourceImage,
  getCropSourceImage,
  getCropSourceSize,
} from "~/utils/get-crop-source-image"
import getResizedImg from "~/utils/get-resized-image"

// 切り抜きを開いたときに読み込む（作品・ユーザーなど多くのページの最初の JS に入っていた）
const Cropper = lazy(() => import("react-easy-crop"))

type Props = {
  src: string
  isOpen: boolean
  cropWidth: number
  cropHeight: number
  cropContainerClassName?: string
  fileExtension?: string
  onCrop: (croppedImage: string) => void
  onClose: () => void
  /** 見出し（未指定は「画像を切り抜く」） */
  title?: string
  /**
   * 指定すると切り抜く比率を選べる（先頭が最初の比率）。cropWidth / cropHeight の比率の代わりに使う
   */
  aspectOptions?: { label: string; aspect: number }[]
  /**
   * 切り抜いた範囲の大きさのまま返す（cropWidth × cropHeight に縮めない）。比率を選べるときに使う
   */
  isKeepCroppedSize?: boolean
}

/**
 * モーダル画像クロップ
 */
export function ImageCropperModal(props: Props): React.ReactNode {
  const { t } = useLingui()
  const [crop, setCrop] = useState({ x: 0, y: 0 })

  const [zoom, setZoom] = useState(1)

  const [croppedAreaPixels, setCroppedAreaPixels] = useState({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
  })

  const [isSubmitting, setIsSubmitting] = useState(false)

  const [aspectIndex, setAspectIndex] = useState(0)

  // 大きい画像は縮めてから切り抜きの部品に渡す（そのまま渡すと固まって落ちる）
  const [source, setSource] = useState<CropSourceImage | null>(null)

  useEffect(() => {
    if (!props.isOpen || !props.src) return
    let isCancelled = false
    let prepared: CropSourceImage | null = null
    setSource(null)
    getCropSourceImage(props.src).then((result) => {
      if (isCancelled) {
        result.release()
        return
      }
      prepared = result
      setSource(result)
    })
    return () => {
      isCancelled = true
      prepared?.release()
    }
  }, [props.isOpen, props.src])

  const aspectRatio =
    props.aspectOptions?.[aspectIndex]?.aspect ??
    props.cropWidth / props.cropHeight

  /**
   * 切り抜いた画像を返す大きさに直す
   */
  const toOutputImage = (croppedImage: string) => {
    if (props.isKeepCroppedSize) return croppedImage
    // 出力が大きすぎるとスマートフォンの canvas で落ちるので、上限だけ守る
    const output = getCropSourceSize(
      props.cropWidth,
      props.cropHeight,
      CROP_SOURCE_MAX_EDGE,
    )
    return getResizedImg(
      croppedImage,
      output.width,
      output.height,
      props.fileExtension,
    )
  }

  /**
   * 切り抜きエリア変更時の処理
   * @param croppedArea
   * @param croppedAreaPixels
   */
  const onCropComplete = (_croppedArea: Area, croppedAreaPixels: Area) => {
    setCroppedAreaPixels(croppedAreaPixels)
  }

  /**
   * 切り抜き処理
   */
  const onSubmit = async () => {
    if (source === null || isSubmitting) return
    setIsSubmitting(true)
    try {
      const cropSource = source.src.startsWith("https://")
        ? await getBase64FromImageUrl(source.src)
        : source.src

      const croppedImage = await getCroppedImage(
        cropSource,
        croppedAreaPixels,
        props.fileExtension,
      )

      props.onCrop(await toOutputImage(croppedImage))

      props.onClose()
    } catch (error) {
      console.error(error)
      toast(t`画像を切り抜けませんでした。小さいサイズの画像でお試しください`)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    // onOpenChange を渡さないと、右上の「✕」・Esc・外側を押しても閉じない
    <Dialog
      open={props.isOpen}
      onOpenChange={(open) => {
        if (!open) {
          props.onClose()
        }
      }}
    >
      <DialogContent className="flex w-[calc(100%-1.5rem)] max-w-3xl flex-col gap-3 p-4 sm:p-5">
        <DialogTitle className="pr-10 text-base">
          {props.title ?? t`画像を切り抜く`}
        </DialogTitle>
        <div className="relative h-[min(60dvh,560px)] w-full overflow-hidden rounded-lg bg-muted">
          {source === null && (
            <div className="absolute inset-0 flex items-center justify-center text-muted-foreground text-sm">
              {t`読み込み中…`}
            </div>
          )}
          <Suspense fallback={null}>
            {source !== null && (
            <Cropper
              classes={{
                containerClassName: `mt-1 ${props.cropContainerClassName ?? ""}`,
              }}
              image={source.src}
              crop={crop}
              zoom={zoom}
              aspect={aspectRatio}
              onCropChange={setCrop}
              onCropComplete={onCropComplete}
              onZoomChange={setZoom}
              showGrid={false}
              objectFit="contain"
            />
            )}
          </Suspense>
        </div>
        {props.aspectOptions && props.aspectOptions.length > 1 && (
          <div className="flex flex-wrap gap-1.5">
            {props.aspectOptions.map((option, index) => (
              <Button
                key={option.label}
                type="button"
                size="sm"
                variant={index === aspectIndex ? "default" : "secondary"}
                aria-pressed={index === aspectIndex}
                className="h-8 rounded-full px-3 text-xs"
                onClick={() => setAspectIndex(index)}
              >
                {option.label}
              </Button>
            ))}
          </div>
        )}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <label className="flex flex-1 items-center gap-2 text-muted-foreground text-xs">
            <ZoomOutIcon className="size-4 shrink-0" />
            <input
              type="range"
              value={zoom}
              min={1}
              max={3}
              step={0.1}
              aria-label="Zoom"
              onChange={(e) => {
                setZoom(Number(e.target.value))
              }}
              className="w-full accent-primary"
            />
            <ZoomInIcon className="size-4 shrink-0" />
          </label>
          <div className="flex gap-2">
            <Button
              variant={"ghost"}
              className="flex-1 sm:flex-none"
              onClick={props.onClose}
            >
              {t`キャンセル`}
            </Button>
            <Button
              className="flex-[2] sm:min-w-32 sm:flex-none"
              disabled={source === null || isSubmitting}
              onClick={onSubmit}
            >
              {isSubmitting ? t`読み込み中…` : t`切り抜く`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}
