import { Trans, useLingui } from "@lingui/react/macro"
import { useEffect, useRef, useState } from "react"
import { UpdateRealtimeCanvasConfirmDialog } from "~/routes/($lang).generation.realtime/components/update-realtime-canvas-confirm-dialog"

interface IProps {
  width: number // キャンバスの横幅
  height: number // キャンバスの縦幅
  imageBase64: string // 画像のbase64エンコードされたデータURL
  isDrawing: boolean // 描画中かどうか
  isGenerating: boolean // 生成中かどうか
  updatedPaintCanvasBase64?: (base64: string) => void // 描画中のキャンバスのbase64エンコードされたデータURLを更新する関数
}

const RealTimeCanvas: React.FC<IProps> = ({
  width,
  height,
  imageBase64,
  isDrawing,
  isGenerating,
  updatedPaintCanvasBase64,
}) => {
  const { t } = useLingui()
  const imageCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const [time, setTime] = useState(0)
  const [timerId, setTimerId] = useState<NodeJS.Timeout | null>(null)

  useEffect(() => {
    if (isGenerating && !timerId) {
      const newTimerId = setInterval(() => {
        setTime((prevTime) => prevTime + 0.001)
      }, 1)
      if (newTimerId) {
        setTimerId(newTimerId as NodeJS.Timeout)
      }
    } else if (!isGenerating && timerId) {
      clearInterval(timerId)
      setTimerId(null)
      setTime(0)
    }
  }, [isGenerating, timerId])

  useEffect(() => {
    const imageCanvas = imageCanvasRef.current
    if (imageCanvas) {
      const ctx = imageCanvas.getContext("2d")
      if (ctx) {
        ctx.clearRect(0, 0, width, height)
        const image = new Image()
        image.crossOrigin = "Anonymous"
        image.src = `data:image/png;base64,${imageBase64}`
        image.onload = () => {
          ctx.drawImage(image, 0, 0, width, height)
        }
      }
    }
  }, [imageBase64, width, height])

  return (
    <div className="relative flex h-full items-center justify-center">
      {isDrawing && !isGenerating && (
        <div className="absolute top-4 m-auto w-40 items-center justify-center rounded-md bg-black bg-opacity-50 p-1">
          <div className="text-center text-white">{t`描画中...`}</div>
        </div>
      )}
      {isGenerating && (
        <div className="absolute top-4 m-auto w-40 items-center justify-center rounded-md bg-black bg-opacity-50 p-1">
          <div className="text-center text-white">
            <Trans>生成中...({time.toFixed(4)}秒)</Trans>
          </div>
        </div>
      )}
      <canvas
        className="border"
        ref={imageCanvasRef}
        width={width}
        height={height}
      />
      <UpdateRealtimeCanvasConfirmDialog
        updatedPaintCanvasBase64={() => {
          if (updatedPaintCanvasBase64) {
            updatedPaintCanvasBase64(imageBase64)
          }
        }}
      />
    </div>
  )
}

export default RealTimeCanvas
