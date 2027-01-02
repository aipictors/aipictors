import { useLingui } from "@lingui/react/macro"
import { CropImageField } from "~/components/crop-image-field"
import { CrossPlatformTooltip } from "~/components/cross-platform-tooltip"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { Link } from "~/lib/app/locale-router"
import { IMAGE_EDIT_DAILY_LIMIT } from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { AiImageEditCard } from "~/routes/($lang).generation._index/components/config-view/ai-image-edit-card"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import {
  isPhotoCompositeActive,
  usePhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"

const CHANGE_STRENGTH_MIN = 0.1
const CHANGE_STRENGTH_MAX = 1.0

const CHANGE_STRENGTH_PRESETS = [
  { value: 0.3, key: "low" as const },
  { value: 0.55, key: "recommended" as const },
  { value: 0.8, key: "high" as const },
]

function getChangeStrengthLabel(value: number) {
  if (value <= 0.35) return "low" as const
  if (value <= 0.65) return "balanced" as const
  if (value <= 0.85) return "high" as const
  return "veryHigh" as const
}

/**
 * i2i向け画像設定
 */
export function GenerationConfigI2i(props: {
  /** 「3Dで構図」の合成（人形を重ねた絵）のとき */
  isComposite?: boolean
}) {
  const context = useGenerationContext()

  const userModelSelection = useUserModelSelection()

  const isPhotoComposite = isPhotoCompositeActive(
    usePhotoComposite(),
    context.config.i2iImageBase64,
  )

  const size = parseGenerationSize(context.config.sizeType)

  /**
   * クロップ完了
   * @param croppedImage クロップした画像
   */
  const onCrop = (croppedImage: string) => {
    // CropImageField / ImageCropperModal provides a data URL (base64).
    // Setting it directly avoids fetch/createImageBitmap failures that can prevent UI updates.
    context.changeI2iImageBase64(croppedImage)
  }

  /**
   * 画像削除
   */
  const onDeleteImage = () => {
    context.changeI2iImageBase64("")
  }

  const { t } = useLingui()

  const changeStrength = context.config.i2iDenoisingStrengthSize
  const changeStrengthLabel = getChangeStrengthLabel(changeStrength)

  return (
    <div className="flex flex-col gap-y-2">
      <div className="flex gap-x-2">
        <span className="text-nowrap font-bold">
          {t`画像から生成（元画像ベース）`}
        </span>
        <CrossPlatformTooltip
          text={t`任意の画像から、画像生成することができます ※機能紹介動画`}
          detailLink={"https://youtu.be/d1nKrnUy3wY?feature=shared"}
          isTargetBlank={true}
        />
      </div>
      {context.config.modelType === "GEMINI" && !context.currentPass?.type && (
        <div className="rounded-md border border-blue-200 bg-gradient-to-r from-blue-50 to-purple-50 p-3 dark:border-blue-800 dark:from-blue-950 dark:to-purple-950">
          <div className="text-blue-800 text-sm dark:text-blue-200">
            <div className="text-xs opacity-80">
              {t`全モデルで画像から生成を利用できるのは`}
              <Link
                to="/plus"
                className="text-blue-600 underline hover:text-blue-800 dark:text-blue-400 dark:hover:text-blue-300"
              >
                {t`LITEプラン以上`}
              </Link>
              {t`です。`}
            </div>
          </div>
        </div>
      )}
      {context.currentPass?.type === "LITE" &&
        context.config.modelType !== "GEMINI" && (
          <p className="text-muted-foreground text-xs">
            {t`ライトは、部分修正と合わせて1日${IMAGE_EDIT_DAILY_LIMIT.LITE}回まで使えます（日本時間の0時に戻ります）。`}
          </p>
        )}
      {/* 保存から戻した画像（IndexedDB から後で読み込む）も見えるように、画像の有無が変わったら作り直して初期表示に渡す */}
      <CropImageField
        key={context.config.i2iImageBase64 === "" ? "empty" : "image"}
        defaultCroppedImage={context.config.i2iImageBase64}
        isHidePreviewImage={context.config.i2iImageBase64 === ""}
        cropWidth={size.width}
        cropHeight={size.height}
        onDeleteImage={onDeleteImage}
        onCrop={onCrop}
        onCropToBase64={context.changeI2iImageBase64}
      />
      {context.config.i2iImageBase64 !== "" &&
        context.config.modelType !== "GEMINI" &&
        !isPhotoComposite &&
        !props.isComposite && (
          <AiImageEditCard
            imageBase64={context.config.i2iImageBase64}
            promptText={context.config.promptText}
            isIllustrationModel={
              userModelSelection.checkpoint === null &&
              context.imageModels.find(
                (model) => model.id === context.config.modelId,
              )?.style === "ILLUSTRATION"
            }
          />
        )}
      {context.config.i2iImageBase64 !== "" &&
        context.config.modelType !== "GEMINI" && (
          <div className="flex flex-col gap-y-2">
            <div className="flex items-center gap-x-2">
              <div className="flex w-24 items-center">
                <span className="whitespace-nowrap font-bold text-sm">
                  {t`変更度`}
                </span>
                <CrossPlatformTooltip
                  text={t`値が小さいほど元画像に近く、値が大きいほど大きく変化します（0.10: ほぼ元画像 / 1.00: 大きく変更）。迷ったらおすすめ（0.55）を基準に調整してください。`}
                />
              </div>

              <Slider
                aria-label={t`画像の影響度`}
                className="color-pink w-full"
                min={CHANGE_STRENGTH_MIN}
                max={CHANGE_STRENGTH_MAX}
                step={0.01}
                value={[changeStrength]}
                onValueChange={(value) =>
                  context.changeI2iDenoisingStrengthSize(value[0])
                }
              />

              <span className="w-14 text-right font-bold tabular-nums">
                {changeStrength.toFixed(2)}
              </span>
            </div>

            <div className="flex items-center justify-between text-muted-foreground text-xs">
              <span>{t`元画像に近い`}</span>
              <span>{t`大きく変える`}</span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {CHANGE_STRENGTH_PRESETS.map((preset) => (
                <Button
                  key={preset.key}
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    context.changeI2iDenoisingStrengthSize(preset.value)
                  }
                >
                  {preset.key === "low" && t`微変更`}
                  {preset.key === "recommended" && t`おすすめ`}
                  {preset.key === "high" && t`大きめ`} {preset.value.toFixed(2)}
                </Button>
              ))}
              <span className="text-muted-foreground text-xs">
                {changeStrengthLabel === "low" &&
                  t`元画像重視（輪郭・構図が残りやすい）`}
                {changeStrengthLabel === "balanced" &&
                  t`バランス（迷ったらここ）`}
                {changeStrengthLabel === "high" &&
                  t`変化強め（雰囲気を変えたい時）`}
                {changeStrengthLabel === "veryHigh" &&
                  t`大きく変更（崩れやすいので注意）`}
              </span>
            </div>
          </div>
        )}
    </div>
  )
}
