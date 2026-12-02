import { ZoomIn } from "lucide-react"
import { GenerationImageDialogButton } from "~/routes/($lang).generation._index/components/generation-image-dialog-button"

type Props = {
  taskId: string
  token: string
  size: number
  imageUrl: string
  thumbnailUrl: string
  setIsHovered: (isHovered: boolean) => void
  isTransparentBackground?: boolean
  cutoutNanoid?: string
}

/**
 * 画像生成の履歴の画像ズームアップボタン
 */
export function GenerationTaskZoomUpButton(props: Props) {
  return (
    <GenerationImageDialogButton
      isAbsolute={true}
      taskId={props.taskId}
      userToken={props.token}
      imageUrl={props.imageUrl}
      thumbnailUrl={props.thumbnailUrl}
      isTransparentBackground={props.isTransparentBackground}
      cutoutNanoid={props.cutoutNanoid}
    >
      <div className="flex rounded-lg bg-white px-1 py-1 opacity-80">
        <div
          onMouseEnter={() => {
            props.setIsHovered(true)
          }}
        >
          <ZoomIn color="black" />
        </div>
      </div>
    </GenerationImageDialogButton>
  )
}
