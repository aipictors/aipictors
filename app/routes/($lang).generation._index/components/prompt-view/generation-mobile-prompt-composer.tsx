import { useLingui } from "@lingui/react/macro"
import {
  BookTextIcon,
  CameraIcon,
  PencilLineIcon,
  RotateCcwIcon,
} from "lucide-react"
import { Suspense, useRef, useState } from "react"
import {
  LazyDrawer,
  LazyDrawerClose,
  LazyDrawerContent,
  LazyDrawerDescription,
  LazyDrawerTitle,
} from "~/components/lazy-drawer"
import { Button } from "~/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "~/components/ui/tabs"
import { cn } from "~/lib/utils"
import { PhotoCompositeDialog } from "~/routes/($lang).generation._index/components/photo-composite/photo-composite-dialog"
import {
  isPhotoCompositeActive,
  usePhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"
import { PromptKeywordsDialogButton } from "~/routes/($lang).generation._index/components/prompt-view/prompt-keywords-dialog-button"
import { PromptTagTextarea } from "~/routes/($lang).generation._index/components/prompt-view/prompt-tag-textarea"
import { TagSuggestionsToggleButton } from "~/routes/($lang).generation._index/components/prompt-view/tag-suggestions-toggle-button"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useIsMobilePromptCardVisible } from "~/routes/($lang).generation._index/hooks/use-mobile-prompt-card-visibility"
import { getDefaultNegativePrompt } from "~/routes/($lang).generation._index/utils/get-default-negative-prompt"

/**
 * スマホの生成ボタンの上に出すプロンプト欄
 * タップすると下からシートが開いて大きく編集できる
 */
export function GenerationMobilePromptComposer() {
  const context = useGenerationContext()
  const photoComposite = usePhotoComposite()
  const isPhotoComposite = isPhotoCompositeActive(
    photoComposite,
    context.config.i2iImageBase64,
  )

  const { t } = useLingui()

  const [isOpen, setIsOpen] = useState(false)

  const [hasOpened, setHasOpened] = useState(false)

  const [tab, setTab] = useState<"prompt" | "negative">("prompt")

  const textareaRef = useRef<HTMLTextAreaElement>(null)

  /**
   * 上のプロンプト入力欄が見えている間は、同じ欄が2つ並ばないようにしまっておく
   */
  const isPromptCardVisible = useIsMobilePromptCardVisible()

  const isJapanesePrompt = context.config.languageUsedForPrompt === "jp"

  const isNegative = tab === "negative"

  const promptText = context.config.promptText.trim()

  const value = isNegative
    ? context.config.negativePromptText
    : context.config.promptText

  const onChange = (text: string) => {
    if (isNegative) {
      context.updateNegativePrompt(text)
      return
    }
    context.updatePrompt(text)
  }

  const onReset = () => {
    if (isNegative) {
      context.updateNegativePrompt(
        getDefaultNegativePrompt(context.config.modelType),
      )
      return
    }
    context.updatePrompt("")
  }

  return (
    <>
      {!isPromptCardVisible && (
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-haspopup="dialog"
            aria-expanded={isOpen}
            data-generation-prompt-opener=""
            className="flex h-11 min-w-0 flex-1 items-center gap-2 rounded-full border border-input bg-background px-4 text-left shadow-sm"
            onClick={() => {
              setTab("prompt")
              setHasOpened(true)
              setIsOpen(true)
            }}
          >
            <PencilLineIcon className="size-4 shrink-0 text-muted-foreground" />
            <span
              className={cn(
                "min-w-0 flex-1 truncate text-sm",
                promptText.length === 0 && "text-muted-foreground",
              )}
            >
              {promptText.length > 0 ? promptText : t`プロンプトを入力`}
            </span>
          </button>
          <PhotoCompositeDialog>
            <button
              type="button"
              title={t`写真に合成`}
              aria-label={t`写真に合成`}
              aria-pressed={isPhotoComposite}
              className={cn(
                "flex size-11 shrink-0 items-center justify-center rounded-full border border-input bg-background shadow-sm",
                isPhotoComposite && "border-fuchsia-400 text-fuchsia-600",
              )}
            >
              <CameraIcon className="size-4" />
            </button>
          </PhotoCompositeDialog>
        </div>
      )}
      {hasOpened && (
        <Suspense fallback={null}>
          <LazyDrawer
            open={isOpen}
            onOpenChange={(open) => {
              setIsOpen(open)
              if (!open) {
                context.initPromptWithLoraModel()
              }
            }}
            shouldScaleBackground={false}
          >
            <LazyDrawerContent
              className="h-[85dvh] max-h-[85dvh] pb-[env(safe-area-inset-bottom)]"
              onOpenAutoFocus={(event) => {
                event.preventDefault()
                const textarea = textareaRef.current
                if (textarea === null) return
                textarea.focus({ preventScroll: true })
                textarea.setSelectionRange(
                  textarea.value.length,
                  textarea.value.length,
                )
              }}
            >
              <div className="flex min-h-0 flex-1 flex-col gap-3 px-4 pt-3 pb-3">
                <div className="flex items-center justify-between gap-2">
                  <LazyDrawerTitle className="text-base">
                    {t`プロンプトを編集`}
                  </LazyDrawerTitle>
                  <LazyDrawerClose asChild>
                    <Button size={"sm"} className="px-5">
                      {t`完了`}
                    </Button>
                  </LazyDrawerClose>
                </div>
                <LazyDrawerDescription className="sr-only">
                  {t`プロンプトとネガティブプロンプトを編集できます`}
                </LazyDrawerDescription>
                <Tabs
                  value={tab}
                  onValueChange={(next) => {
                    setTab(next === "negative" ? "negative" : "prompt")
                  }}
                >
                  <TabsList className="w-full">
                    <TabsTrigger value="prompt" className="w-full">
                      {t`プロンプト`}
                    </TabsTrigger>
                    <TabsTrigger value="negative" className="w-full">
                      {t`ネガティブ`}
                    </TabsTrigger>
                  </TabsList>
                </Tabs>
                <div className="flex min-h-32 flex-1 flex-col [&>div]:flex-1 [&_textarea]:flex-1">
                  <PromptTagTextarea
                    ref={textareaRef}
                    variant="chips"
                    aria-label={
                      isNegative ? t`ネガティブプロンプト` : t`プロンプト`
                    }
                    data-generation-prompt=""
                    className="min-h-32 flex-1 resize-none font-mono text-base leading-6"
                    placeholder={
                      isNegative
                        ? t`例: EasyNegative`
                        : isJapanesePrompt
                          ? t`例: 桜の下で笑う女の子、やわらかい光`
                          : t`例: 1girl, smile, cherry blossoms, masterpiece`
                    }
                    value={value}
                    onValueChange={onChange}
                    allowsKanaQuery={isNegative || !isJapanesePrompt}
                    maxLength={20000}
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  {isNegative || !isJapanesePrompt ? (
                    <PromptKeywordsDialogButton type={tab}>
                      <Button
                        variant={"secondary"}
                        size={"sm"}
                        className="gap-1.5"
                      >
                        <BookTextIcon className="size-4" />
                        {t({
                          message: `キーワードから選ぶ`,
                          context: "Pick keywords",
                        })}
                      </Button>
                    </PromptKeywordsDialogButton>
                  ) : (
                    <span className="text-muted-foreground text-xs">
                      {t`日本語で入力中`}
                    </span>
                  )}
                  <TagSuggestionsToggleButton
                    label={t({ message: `タグ候補`, context: "Tags" })}
                    className="ml-auto"
                  />
                  <Button
                    variant={"ghost"}
                    size={"sm"}
                    className="gap-1.5 text-muted-foreground"
                    onClick={onReset}
                  >
                    <RotateCcwIcon className="size-4" />
                    {isNegative ? t`初期値に戻す` : t`クリア`}
                  </Button>
                </div>
              </div>
            </LazyDrawerContent>
          </LazyDrawer>
        </Suspense>
      )}
    </>
  )
}
