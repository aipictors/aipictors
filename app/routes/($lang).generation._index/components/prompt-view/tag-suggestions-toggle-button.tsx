import { CheckIcon, TagsIcon } from "lucide-react"
import { useLocalStorage } from "usehooks-ts"
import { Button } from "~/components/ui/button"
import { cn } from "~/lib/utils"
import { TAG_SUGGESTIONS_STORAGE_KEY } from "~/routes/($lang).generation._index/components/prompt-view/prompt-tag-textarea"

type Props = {
  label: string
  className?: string
}

/**
 * タグ候補の表示を切り替えるボタン（スマホのプロンプト編集）
 * 候補の「オフにする」で消したあと、スマホでも戻せるようにする
 * （PC は入力欄の「+」のメニューで戻せるが、スマホには戻す場所がなかった）
 */
export function TagSuggestionsToggleButton(props: Props) {
  const [isEnabled, setIsEnabled] = useLocalStorage(
    TAG_SUGGESTIONS_STORAGE_KEY,
    true,
  )

  return (
    <Button
      variant={"ghost"}
      size={"sm"}
      className={cn("gap-1.5 text-muted-foreground", props.className)}
      aria-pressed={isEnabled}
      onClick={() => setIsEnabled(!isEnabled)}
    >
      <TagsIcon className="size-4" />
      {props.label}
      {isEnabled && <CheckIcon className="size-4" />}
    </Button>
  )
}
