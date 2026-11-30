import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, StarIcon } from "lucide-react"
import { useCallback, useEffect, useRef } from "react"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"

type Props = {
  value: number
  className?: string
  title?: string
  disabled?: boolean
  isLoading?: boolean
  onChange(value: number): void
}

/**
 * レーティング
 */
export function StarRating(props: Props) {
  const { t } = useLingui()
  const starOneRef = useRef<HTMLButtonElement>(null)
  const starTwoRef = useRef<HTMLButtonElement>(null)
  const starThreeRef = useRef<HTMLButtonElement>(null)
  const starFourRef = useRef<HTMLButtonElement>(null)
  const starFiveRef = useRef<HTMLButtonElement>(null)

  /**
   * キー入力でレーティング変更できるようにする
   */
  const handleNumberKeyDown = useCallback((event: KeyboardEvent) => {
    const tagName = document.activeElement?.tagName.toLowerCase()
    if (tagName === "input" || tagName === "textarea") {
      return
    }

    switch (event.keyCode) {
      case 49: // Key '1'
        starOneRef.current?.click()
        break
      case 50: // Key '2'
        starTwoRef.current?.click()
        break
      case 51: // Key '3'
        starThreeRef.current?.click()
        break
      case 52: // Key '4'
        starFourRef.current?.click()
        break
      case 53: // Key '5'
        starFiveRef.current?.click()
        break
      default:
        break
    }
  }, [])

  useEffect(() => {
    if (typeof document !== "undefined") {
      document.addEventListener("keydown", handleNumberKeyDown, false)
      return () => {
        document.removeEventListener("keydown", handleNumberKeyDown)
      }
    }
  }, [])

  return (
    <div className={props.className} title={props.title}>
      {[starOneRef, starTwoRef, starThreeRef, starFourRef, starFiveRef].map(
        (ref, index) => {
          const starNumber = index + 1
          return (
            <Button
              // biome-ignore lint/suspicious/noArrayIndexKey: Intentional
              key={index}
              ref={ref}
              disabled={props.disabled}
              aria-label={t`お気に入り ${starNumber}`}
              size="icon"
              variant="ghost"
              onClick={() => {
                const newRating = index + 1
                props.onChange(props.value === newRating ? 0 : newRating)
              }}
            >
              {props.isLoading ? (
                <Loader2Icon className="size-6 animate-spin" />
              ) : (
                <StarIcon
                  className={cn(props.value > index && "fill-yellow-500")}
                />
              )}
            </Button>
          )
        },
      )}
    </div>
  )
}
