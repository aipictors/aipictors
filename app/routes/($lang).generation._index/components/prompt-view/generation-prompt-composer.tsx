import { useLingui } from "@lingui/react/macro"
import {
  ArrowUpIcon,
  BookTextIcon,
  CheckIcon,
  ImagePlusIcon,
  LanguagesIcon,
  Maximize2Icon,
  PlusIcon,
  RotateCcwIcon,
  TagsIcon,
  XIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { useLocalStorage } from "usehooks-ts"
import { CoinIcon } from "~/components/coin-icon"
import { CropImageField } from "~/components/crop-image-field"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { cn } from "~/lib/utils"
import { PhotoCompositeDialog } from "~/routes/($lang).generation._index/components/photo-composite/photo-composite-dialog"
import { PhotoCompositeEntry } from "~/routes/($lang).generation._index/components/photo-composite/photo-composite-entry"
import { PromptKeywordsDialogButton } from "~/routes/($lang).generation._index/components/prompt-view/prompt-keywords-dialog-button"
import {
  PromptTagTextarea,
  TAG_SUGGESTIONS_STORAGE_KEY,
} from "~/routes/($lang).generation._index/components/prompt-view/prompt-tag-textarea"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useImagesPerRequest } from "~/routes/($lang).generation._index/hooks/use-max-images-per-request"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import { useGenerationCoinSummaryValue } from "~/routes/($lang).generation._index/utils/generation-coin-store"
import {
  calcBatchGenerationCoinCost,
  calcGenerationModelCoinCost,
  isBatchCoinDiscountModel,
} from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import {
  isPhotoCompositeActive,
  usePhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"
import { requestGenerationSubmit } from "~/routes/($lang).generation._index/utils/request-generation-submit"
import { usePremiumCoinGenerationSetting } from "~/routes/($lang).settings/components/premium-coin-generation-setting"

const isMac = () => {
  if (typeof navigator === "undefined") return false
  return /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent)
}

type Props = {
  showGenerateButton?: boolean
  onSubmitButtonTargetChange?: (element: HTMLDivElement | null) => void
}

/**
 * PC のプロンプト入力欄
 * 画像の追加・タグ候補・拡大編集・キーワード選択・生成をひとまとめにする
 */
export function GenerationPromptComposer({
  showGenerateButton = true,
  onSubmitButtonTargetChange,
}: Props) {
  const context = useGenerationContext()

  const { t, i18n } = useLingui()

  const [isExpanded, setIsExpanded] = useState(false)

  const [isTagSuggestionsEnabled, setIsTagSuggestionsEnabled] = useLocalStorage(
    TAG_SUGGESTIONS_STORAGE_KEY,
    true,
  )

  const expandedTextareaRef = useRef<HTMLTextAreaElement>(null)

  const isJapanesePrompt = context.config.languageUsedForPrompt === "jp"

  const size = parseGenerationSize(context.config.sizeType)
  const selectedModel = context.imageModels.find(
    (model) => model.id === context.config.modelId,
  )
  const generationType =
    context.config.i2iImageBase64 &&
    (context.currentPass?.type === "LITE" ||
      context.currentPass?.type === "STANDARD" ||
      context.currentPass?.type === "PREMIUM" ||
      context.config.modelType === "GEMINI")
      ? "IMAGE_TO_IMAGE"
      : "TEXT_TO_IMAGE"
  const imagesPerRequest = useImagesPerRequest()
  const userModelSelection = useUserModelSelection()
  const coinModelKey =
    selectedModel?.name ?? selectedModel?.id ?? context.config.modelId ?? ""
  const perImageCoinCost = calcGenerationModelCoinCost({
    modelKey: coinModelKey,
    modelType: context.config.modelType,
    generationType,
    upscaleSize: context.config.upscaleSize,
    sizeType: context.config.sizeType,
    userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel ?? null,
    steps: context.config.steps,
  })
  // 割引なしの額（2 枚以上のときは取り消し線で並べて、割引が分かるようにする）
  const regularCoinCost =
    perImageCoinCost *
    imagesPerRequest.count *
    Math.max(1, context.config.generationCount)
  // 2 枚目以降は 2 割引（サーバーと同じ）。生成回数ぶん繰り返す
  const coinCost =
    calcBatchGenerationCoinCost({
      perImageCoinCost,
      imagesPerRequest: imagesPerRequest.count,
      isDiscount: isBatchCoinDiscountModel({
        modelKey: coinModelKey,
        modelType: context.config.modelType,
      }),
    }) * Math.max(1, context.config.generationCount)
  const coinSummary = useGenerationCoinSummaryValue()
  const isPremiumCoinGenerationDisabled =
    usePremiumCoinGenerationSetting().isDisabled
  const availableCoinBalance =
    coinSummary === null
      ? null
      : isPremiumCoinGenerationDisabled
        ? coinSummary.freeBalance
        : coinSummary.totalBalance

  const i2iImage = context.config.i2iImageBase64
  const photoComposite = usePhotoComposite()
  const isPhotoComposite = isPhotoCompositeActive(photoComposite, i2iImage)

  const placeholder = isJapanesePrompt
    ? t`作りたいイラストを日本語で書いてください（例: 桜の下で笑う女の子、やわらかい光）`
    : t`作りたいイラストの要素をキーワードで入力（例: 1girl, smile, cherry blossoms）`

  const shortcutLabel = isMac() ? "⌘ + Enter" : "Ctrl + Enter"

  const onBlur = () => {
    context.initPromptWithLoraModel()
  }

  const textarea = (
    <PromptTagTextarea
      aria-label={t`プロンプト`}
      data-generation-prompt=""
      value={context.config.promptText}
      onValueChange={context.updatePrompt}
      allowsKanaQuery={!isJapanesePrompt}
      onBlur={onBlur}
      onSubmitShortcut={() => requestGenerationSubmit(i18n)}
      autoResize
      minHeight="88px"
      maxLength={20000}
      placeholder={placeholder}
      className="max-h-[38vh] min-h-[88px] resize-none overflow-y-auto border-0 bg-transparent p-0 font-mono text-sm leading-6 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0"
    />
  )

  return (
    <div className="rounded-2xl border bg-background shadow-sm transition-shadow focus-within:border-fuchsia-400/70 focus-within:shadow-md">
      <div className="flex gap-3 p-3 pb-1">
        {/* 画像から生成の画像 */}
        <div className="relative shrink-0">
          <CropImageField
            isHidePreviewImage={true}
            cropWidth={size.width}
            cropHeight={size.height}
            onDeleteImage={() => context.changeI2iImageBase64("")}
            onCrop={context.changeI2iImageBase64}
          >
            <button
              type="button"
              title={t`画像から生成する画像を追加`}
              aria-label={t({ message: "画像を追加", context: "Add image" })}
              className={cn(
                "flex size-16 items-center justify-center overflow-hidden rounded-xl text-muted-foreground transition-colors hover:bg-muted/60",
                i2iImage
                  ? "border bg-muted"
                  : "border border-muted-foreground/40 border-dashed",
              )}
            >
              {i2iImage ? (
                <img src={i2iImage} alt="" className="size-full object-cover" />
              ) : (
                <ImagePlusIcon className="size-5" />
              )}
            </button>
          </CropImageField>
          {i2iImage && (
            <button
              type="button"
              aria-label={t`画像を外す`}
              className="-top-1.5 -right-1.5 absolute flex size-5 items-center justify-center rounded-full bg-foreground text-background shadow"
              onClick={() => context.changeI2iImageBase64("")}
            >
              <XIcon className="size-3" />
            </button>
          )}
        </div>

        <div className="min-w-0 flex-1 pt-1">{textarea}</div>

        <div className="flex shrink-0 flex-col items-center gap-1">
          <div
            ref={onSubmitButtonTargetChange}
            className="flex size-10 items-center justify-center"
          />
          <Button
            variant={"ghost"}
            size={"icon"}
            className="size-7 text-muted-foreground"
            title={t`大きく編集`}
            aria-label={t`大きく編集`}
            onClick={() => setIsExpanded(true)}
          >
            <Maximize2Icon className="size-4" />
          </Button>
        </div>
      </div>

      <div className="flex items-center gap-2 px-2 pb-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto whitespace-nowrap [&>*]:shrink-0">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant={"outline"}
                size={"icon"}
                className="size-9 rounded-full"
                aria-label={t({ message: "その他の操作", context: "More" })}
              >
                <PlusIcon className="size-4" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className="w-56">
              <DropdownMenuItem
                onSelect={() =>
                  setIsTagSuggestionsEnabled(!isTagSuggestionsEnabled)
                }
              >
                <TagsIcon className="mr-2 size-4" />
                {t`タグ候補を出す`}
                {isTagSuggestionsEnabled && (
                  <CheckIcon className="ml-auto size-4" />
                )}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                onSelect={() => {
                  context.updatePrompt("")
                }}
              >
                <RotateCcwIcon className="mr-2 size-4" />
                {t`プロンプトをクリア`}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Button
            variant={"ghost"}
            size={"sm"}
            aria-pressed={isJapanesePrompt}
            title={t`日本語の文章からAIがプロンプトを作ります`}
            className={cn(
              "h-9 gap-1.5 rounded-full",
              isJapanesePrompt
                ? "bg-fuchsia-500/10 text-fuchsia-600 hover:bg-fuchsia-500/15 dark:text-fuchsia-300"
                : "text-muted-foreground",
            )}
            onClick={() => {
              context.changeLanguageUsedForPrompt(
                isJapanesePrompt ? null : "jp",
              )
            }}
          >
            <LanguagesIcon className="size-4" />
            {t({ message: "日本語で生成", context: "Japanese" })}
          </Button>

          <PhotoCompositeDialog>
            <PhotoCompositeEntry isActive={isPhotoComposite} className="h-10" />
          </PhotoCompositeDialog>

          {!isJapanesePrompt && (
            <PromptKeywordsDialogButton type="prompt">
              <Button
                variant={"ghost"}
                size={"sm"}
                className="h-9 gap-1.5 rounded-full text-muted-foreground"
              >
                <BookTextIcon className="size-4" />
                {t({ message: "キーワード", context: "Keywords" })}
              </Button>
            </PromptKeywordsDialogButton>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-2 whitespace-nowrap">
          <span
            className="flex items-center gap-1 text-muted-foreground text-xs tabular-nums"
            title={t`今回使うコイン / 残り`}
          >
            <CoinIcon className="size-3.5 shrink-0" />
            {regularCoinCost > coinCost && (
              <s className="text-muted-foreground/60">
                {regularCoinCost.toLocaleString()}
              </s>
            )}
            <span
              className={cn(
                regularCoinCost > coinCost &&
                  "font-semibold text-pink-600 dark:text-pink-400",
              )}
            >
              {coinCost.toLocaleString()}
            </span>
            {availableCoinBalance !== null && (
              <span className="text-muted-foreground/70">
                / {availableCoinBalance.toLocaleString()}
              </span>
            )}
          </span>
          <span className="hidden whitespace-nowrap text-muted-foreground text-xs 2xl:inline">
            {shortcutLabel}
          </span>
          <span className="text-muted-foreground text-xs tabular-nums">
            {context.config.promptText.length.toLocaleString()}
          </span>
          <button
            type="button"
            title={t`生成（${shortcutLabel}）`}
            aria-label={t`生成`}
            className={cn(
              "flex size-9 items-center justify-center rounded-full bg-linear-to-tr from-fuchsia-600 to-purple-500 text-white shadow transition-opacity hover:opacity-85 active:scale-95",
              !showGenerateButton && "hidden",
            )}
            onClick={() => requestGenerationSubmit(i18n)}
          >
            <ArrowUpIcon className="size-4" />
          </button>
        </div>
      </div>

      {/* 大きく編集 */}
      <Dialog
        open={isExpanded}
        onOpenChange={(open) => {
          setIsExpanded(open)
          if (!open) onBlur()
        }}
      >
        <DialogContent
          className="flex h-[80vh] max-w-3xl flex-col gap-3"
          onOpenAutoFocus={(event) => {
            event.preventDefault()
            const element = expandedTextareaRef.current
            if (element === null) return
            element.focus()
            element.setSelectionRange(
              element.value.length,
              element.value.length,
            )
          }}
        >
          <DialogTitle>{t`プロンプト`}</DialogTitle>
          <DialogDescription className="sr-only">
            {t`プロンプトを大きく編集します`}
          </DialogDescription>
          <div className="min-h-0 flex-1 [&>div]:h-full">
            <PromptTagTextarea
              ref={expandedTextareaRef}
              aria-label={t`プロンプト`}
              value={context.config.promptText}
              onValueChange={context.updatePrompt}
              allowsKanaQuery={!isJapanesePrompt}
              onSubmitShortcut={() => {
                setIsExpanded(false)
                requestGenerationSubmit(i18n)
              }}
              maxLength={20000}
              placeholder={placeholder}
              className="h-full resize-none font-mono text-sm leading-6"
              suggestionsClassName="top-auto bottom-2 left-2"
            />
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted-foreground text-xs">
              {t`Tab / Enter で候補を入力・${shortcutLabel} で生成`}
            </span>
            <Button onClick={() => setIsExpanded(false)}>{t`完了`}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
