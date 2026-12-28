import { useEffect, useRef, useState } from "react"
import { toSharperHistoryImageUrl } from "~/utils/resized-image-url"

type Props = Omit<React.ComponentProps<"img">, "src" | "ref"> & {
  src: string | undefined
  /** 元の画像（サムネイルの画素が足りないときに、ここから作った縮小版へ差し替える） */
  originalUrl: string
}

/**
 * 生成履歴のカードの画像。まず軽いサムネイル（横 240px）を出し、
 * 枠が大きい・画面が高精細でぼやけるときだけ大きい版に差し替える。列の数を変えたときも見直す
 */
export function GenerationHistoryThumbnail(props: Props) {
  const { src, originalUrl, alt, onLoad, ...rest } = props
  const ref = useRef<HTMLImageElement>(null)
  const [isLoaded, setIsLoaded] = useState(false)
  const [sharper, setSharper] = useState<{ src?: string; url: string } | null>(
    null,
  )

  useEffect(() => {
    const element = ref.current
    if (!element || !isLoaded) return
    let isActive = true
    let requestedUrl: string | null = null

    const update = () => {
      const url = toSharperHistoryImageUrl({
        imageUrl: originalUrl,
        naturalWidth: element.naturalWidth,
        naturalHeight: element.naturalHeight,
        frameWidth: element.clientWidth,
        frameHeight: element.clientHeight,
        devicePixelRatio: window.devicePixelRatio,
      })
      if (url === null || url === requestedUrl) return
      requestedUrl = url
      // 読み終わってから差し替える（読み込み中に空白にしない。失敗したらサムネイルのまま）
      const image = new Image()
      image.onload = () => {
        if (isActive && requestedUrl === url) setSharper({ src, url })
      }
      image.src = url
    }

    update()
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      isActive = false
      observer.disconnect()
    }
  }, [isLoaded, src, originalUrl])

  return (
    <img
      {...rest}
      ref={ref}
      alt={alt}
      src={sharper !== null && sharper.src === src ? sharper.url : src}
      onLoad={(event) => {
        setIsLoaded(true)
        onLoad?.(event)
      }}
    />
  )
}
