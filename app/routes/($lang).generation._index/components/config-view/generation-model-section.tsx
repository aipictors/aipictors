import { Trans, useLingui } from "@lingui/react/macro"
import {
  CrownIcon,
  FolderCogIcon,
  ImageOffIcon,
  ImagesIcon,
  LayoutGridIcon,
  LockIcon,
  PlusIcon,
  SparklesIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { CoinIcon } from "~/components/coin-icon"
import { officialBaseModel } from "~/components/model-library/model-library-utils"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { Button } from "~/components/ui/button"
import {
  formatPickupWeek,
  useUserModelPickup,
} from "~/components/user-models/user-model-pickup-banner"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { Link } from "~/lib/app/locale-router"
import { isR18Genre, isR18OnlyModelName } from "~/lib/model-genre"
import { MODEL_GENRE_LABELS } from "~/lib/model-genre-label"
import {
  baseModelLabel,
  isSensitiveUserModelRating,
} from "~/lib/user-models/constants"
import { toUserLoraName } from "~/lib/user-models/generation"
import { addQualityPrompt } from "~/lib/user-models/recommended-prompts"
import { cn } from "~/lib/utils"
import {
  isLiteOnlyModel,
  isNoQueueModel,
  isStandardOnlyModel,
  modelCoinCost,
} from "~/routes/($lang).generation._index/components/config-view/config-model-button"
import {
  ConfigHeaderAction,
  ConfigSectionHeader,
  ConfigThumbGrid,
  ConfigThumbTile,
  ConfigWideButton,
} from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { GenerationSelectedLoraChips } from "~/routes/($lang).generation._index/components/config-view/generation-lora-section"
import {
  preloadModelLibrary,
  useModelLibraryLauncher,
} from "~/routes/($lang).generation._index/components/config-view/generation-model-library-provider"
import { GenerationStyleStrip } from "~/routes/($lang).generation._index/components/config-view/generation-style-gallery-dialog"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useScrollTapGuard } from "~/routes/($lang).generation._index/hooks/use-scroll-tap-guard"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { getGenerationModelSeconds } from "~/routes/($lang).generation._index/utils/generation-model-seconds"
import {
  findRepresentativeModel,
  REPRESENTATIVE_GENRES,
  type RepresentativeGenre,
  settingsForRepresentative,
} from "~/routes/($lang).generation._index/utils/representative-models"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = {
  onClickSearchModelWorks(id: string, name: string): void
}

/**
 * v2 などのバージョンは残したままアンダーバー以降の詳細を省く
 */
const trimModelName = (input: string) => {
  if (input === "blue_pencil-v10") {
    return "blue_pencil"
  }
  if (input === "lametta_v1745_fp16") {
    return "lametta"
  }
  const suffix = input.match(/_v\d+.*$/)?.[0]
  const underscoreIndex = input.indexOf("_")
  if (underscoreIndex !== -1) {
    return input.substring(0, underscoreIndex) + (suffix ?? "")
  }
  return input
}

function Tag(props: { children: React.ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-md bg-muted px-1.5 py-0.5 font-medium text-[11px] text-muted-foreground leading-none",
        props.className,
      )}
    >
      {props.children}
    </span>
  )
}

/**
 * 生成画面のモデル欄（選択中のモデル、すぐ選べるモデルのタイル、モデル一覧・管理・アップロード）
 */
/**
 * 最近のモデルのタイルに出すコインと生成時間の目安（時間を出さないモデルは出さない）
 */
const toModelCostCaption = (modelName: string, modelType: string) => {
  const seconds = getGenerationModelSeconds({ modelName, modelType })
  if (seconds === null) return undefined
  return (
    <>
      <CoinIcon className="size-3 shrink-0" />
      {modelCoinCost(modelName)}・<Trans>約{seconds}秒</Trans>
    </>
  )
}

/**
 * ジャンルのボタン（押すと代表モデルと生成パラメータを入れる。プロンプトは変えない）
 * 押した直後は、おすすめのプロンプトを使うボタンを下に出す
 */
function GenreButtons() {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()
  const library = useModelLibraryLauncher()
  // スクロールしようと触れただけでモデルが変わらないように
  const isTapRightAfterScroll = useScrollTapGuard()
  const userModelSelection = useUserModelSelection()
  const isR18Allowed = useR18Allowed()
  const [lastGenre, setLastGenre] = useState<RepresentativeGenre | null>(null)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const genreHints: Record<RepresentativeGenre, string> = {
    illustration: t`アニメ風`,
    real: t`実写風`,
    "semi-real": t`実写とアニメの中間`,
    background: t`風景・背景`,
    "r18-illustration": t`アニメ風・R18`,
    "r18-real": t`実写風・R18`,
  }
  const currentId = userModelSelection.checkpoint
    ? null
    : context.config.modelId
  const genres = REPRESENTATIVE_GENRES.filter(
    (genre) => isR18Allowed || !isR18Genre(genre),
  )
  // 押したあとに別のモデルへ変えたら案内は閉じる
  const lastModel = lastGenre
    ? findRepresentativeModel(lastGenre, context.imageModels)
    : null
  const recommended =
    lastGenre && lastModel
      ? settingsForRepresentative(lastGenre, lastModel.name)
      : null
  const isPanelVisible =
    recommended !== null && lastModel !== null && currentId === lastModel.id

  const applyPrompts = () => {
    if (!recommended || !lastGenre) return
    const previousPrompt = context.config.promptText
    const previousNegative = context.config.negativePromptText
    const genreLabel = i18n._(MODEL_GENRE_LABELS[lastGenre])
    // 本文は残して先頭に品質タグ、ネガティブはおすすめに置き換える
    context.updatePromptAndNegativePrompt(
      addQualityPrompt(previousPrompt, recommended.qualityPrompt),
      recommended.negativePrompt,
    )
    setIsConfirmOpen(false)
    setLastGenre(null)
    toast(t`${genreLabel}向けのプロンプトにしました`, {
      action: {
        label: t`元に戻す`,
        onClick: () =>
          context.updatePromptAndNegativePrompt(
            previousPrompt,
            previousNegative,
          ),
      },
    })
  }

  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-1.5">
        {genres.map((genre) => {
          const model = findRepresentativeModel(genre, context.imageModels)
          if (!model) return null
          const label = i18n._(MODEL_GENRE_LABELS[genre])
          const isSelected = currentId === model.id && lastGenre === genre
          return (
            <button
              key={genre}
              type="button"
              onClick={() => {
                if (isTapRightAfterScroll()) return
                library.selectGenre(genre)
                setLastGenre(genre)
              }}
              aria-pressed={isSelected}
              title={t`${label}: ${genreHints[genre]}`}
              className={cn(
                "flex h-12 items-center gap-2 overflow-hidden rounded-lg border bg-background p-1 pr-2 text-left transition-colors",
                isSelected
                  ? "border-purple-500 ring-1 ring-purple-500"
                  : "hover:border-foreground/50",
              )}
            >
              <span className="size-10 shrink-0 overflow-hidden rounded-md bg-muted">
                {model.thumbnailImageURL && (
                  <img
                    src={toResizedImageUrl(model.thumbnailImageURL, 96)}
                    alt=""
                    className="size-full object-cover"
                    draggable={false}
                  />
                )}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold text-sm leading-4">
                  {label}
                </span>
                <span className="block truncate text-[10px] text-muted-foreground leading-3.5">
                  {genreHints[genre]}
                </span>
              </span>
            </button>
          )
        })}
      </div>
      {isPanelVisible && recommended && (
        <div className="space-y-1.5 rounded-lg border bg-muted/40 p-2.5">
          <p className="break-words text-[11px] text-muted-foreground leading-4">
            {t`品質: ${recommended.qualityPrompt}`}
            <br />
            {t`ネガティブ: ${recommended.negativePrompt}`}
          </p>
          <ConfigWideButton
            className="bg-background"
            onClick={() => setIsConfirmOpen(true)}
          >
            <SparklesIcon />
            {t`おすすめのプロンプトも使う`}
          </ConfigWideButton>
        </div>
      )}
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t`おすすめのプロンプトを使いますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`今のネガティブプロンプトはおすすめに置き換わり、プロンプトの先頭に品質タグが足されます（プロンプトの本文は残ります）。トーストの「元に戻す」で戻せます。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`キャンセル`}</AlertDialogCancel>
            <AlertDialogAction onClick={applyPrompts}>
              {t`使う`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

export function GenerationModelSection(props: Props) {
  const { t } = useLingui()
  const context = useGenerationContext()
  const userModelSelection = useUserModelSelection()
  const library = useModelLibraryLauncher()
  // スクロールしようと触れただけでモデルが変わらないように
  const isTapRightAfterScroll = useScrollTapGuard()
  const isR18Allowed = useR18Allowed()
  const { data: pickupData } = useUserModelPickup()

  const userCheckpoint = userModelSelection.checkpoint
  const officialModel = context.imageModels.find(
    (model) => model.id === context.config.modelId,
  )

  const name = userCheckpoint
    ? userCheckpoint.name
    : trimModelName(officialModel?.displayName ?? officialModel?.name ?? "")
  const thumbnailUrl = userCheckpoint
    ? userCheckpoint.thumbnailUrl
    : (officialModel?.thumbnailImageURL ?? null)
  // みんなのモデルの R-18 / R-18G のサムネイルは、R-18 表示のときだけそのまま出す
  const isThumbnailBlurred =
    userCheckpoint?.rating != null &&
    isSensitiveUserModelRating(userCheckpoint.rating) &&
    !isR18Allowed
  const officialBase = officialModel ? officialBaseModel(officialModel) : null
  const baseLabel = userCheckpoint
    ? baseModelLabel(userCheckpoint.baseModel)
    : officialBase
      ? baseModelLabel(officialBase)
      : (officialModel?.type ?? null)

  const coinCost = modelCoinCost(
    officialModel?.name,
    userCheckpoint?.baseModel ?? null,
  )
  // 1 枚のおおよその生成時間（時間のかかるモデルほどコインが多い目安）
  const generationSeconds = getGenerationModelSeconds({
    modelName: userCheckpoint ? null : officialModel?.name,
    modelType: userCheckpoint
      ? userCheckpoint.baseModel === "SD1.5"
        ? "SD1"
        : "SDXL"
      : officialModel?.type,
    userCheckpointBaseModel: userCheckpoint?.baseModel ?? null,
  })
  const isNoQueue =
    !userCheckpoint && isNoQueueModel(officialModel?.name, officialModel?.type)
  const isLiteOnly = !userCheckpoint && isLiteOnlyModel(officialModel?.name)

  const openLibrary = () => {
    library.open({ kind: "CHECKPOINT" })
  }

  // 週替わりのピックアップ（押すと選択される。選択中なら選択中のタイルに印を付ける）
  const pickup = pickupData ?? null
  const isPickupSelected =
    pickup !== null && userCheckpoint?.id === pickup.model.id
  // ピックアップが LoRA なら、LoRA として使用中かも印を付ける
  const isPickupLoraSelected =
    pickup !== null &&
    context.promptLoraModels.some(
      (text) => text.split(":")[0] === toUserLoraName(pickup.model.id),
    )
  const pickupWeek = pickup ? formatPickupWeek(pickup) : ""
  const pickupModelName = pickup?.model.name ?? ""
  const pickupTitle = pickup
    ? t`今週のピックアップモデル ${pickupWeek}: ${pickupModelName}`
    : undefined

  // 選択中・ピックアップと合わせて 4 列 × 2 段の 8 マスが埋まる数まで
  const recentSlots = pickup && !isPickupSelected ? 6 : 7
  // 最近使ったみんなのモデル（公式モデルの分も残るよう 4 つまで）
  const recentUserModels = userModelSelection.recentCheckpoints
    .filter(
      (model) =>
        model.id !== userCheckpoint?.id &&
        !(pickup && !isPickupSelected && model.id === pickup.model.id),
    )
    .slice(0, 4)
  // 最近使った公式モデル
  const recentModels = context.config.modelIds
    .map((id) => context.imageModels.find((model) => model.id === String(id)))
    .filter(
      (model): model is (typeof context.imageModels)[number] =>
        model !== undefined &&
        (userCheckpoint !== null || model.id !== context.config.modelId) &&
        (isR18Allowed || !isR18OnlyModelName(model.name)),
    )
    .slice(0, recentSlots - recentUserModels.length)

  return (
    <section className="space-y-2.5">
      <ConfigSectionHeader title={t`モデル`}>
        <ConfigHeaderAction
          onMouseEnter={preloadModelLibrary}
          onFocus={preloadModelLibrary}
          onClick={() => library.open({ section: "mine" })}
        >
          <FolderCogIcon />
          {t`モデルを管理`}
        </ConfigHeaderAction>
        <ConfigHeaderAction
          onMouseEnter={preloadModelLibrary}
          onFocus={preloadModelLibrary}
          onClick={() =>
            library.open({ section: "mine", startWithUpload: true })
          }
        >
          <PlusIcon />
          {t`アップロード`}
        </ConfigHeaderAction>
      </ConfigSectionHeader>

      <GenreButtons />
      <GenerationStyleStrip />

      {/* 選択中のモデル */}
      <div className="flex items-center gap-3 rounded-lg border bg-background p-2">
        <button
          type="button"
          onClick={openLibrary}
          onMouseEnter={preloadModelLibrary}
          className="flex min-w-0 flex-1 items-center gap-3 text-left"
          aria-label={t`モデルを変更`}
        >
          <span className="size-12 shrink-0 overflow-hidden rounded-md bg-muted">
            {thumbnailUrl ? (
              <img
                src={toResizedImageUrl(thumbnailUrl, 96, { generative: true })}
                alt=""
                className={cn(
                  "size-full object-cover",
                  isThumbnailBlurred && "scale-110 blur-md",
                )}
                draggable={false}
              />
            ) : (
              <span className="flex size-full items-center justify-center text-muted-foreground">
                <ImageOffIcon className="size-5" />
              </span>
            )}
          </span>
          <span className="min-w-0 flex-1">
            <span
              className="block truncate font-semibold text-sm leading-5"
              title={name}
            >
              {name}
            </span>
            <span className="mt-1 flex flex-wrap items-center gap-1">
              <Tag>{userCheckpoint ? t`みんなのモデル` : t`公式`}</Tag>
              {isPickupSelected && (
                <Tag className="text-fuchsia-700 dark:text-fuchsia-300">
                  <CrownIcon className="size-3" />
                  {t`ピックアップ`}
                </Tag>
              )}
              {baseLabel && <Tag>{baseLabel}</Tag>}
              {!userCheckpoint && (
                <Tag>
                  <CoinIcon className="size-3" />
                  {coinCost}
                </Tag>
              )}
              {generationSeconds !== null && (
                <Tag>{t`生成 約${generationSeconds}秒`}</Tag>
              )}
              {isLiteOnly && (
                <Tag>
                  <LockIcon className="size-3" />
                  {isStandardOnlyModel(officialModel?.name)
                    ? t`STANDARD以上`
                    : t`LITE以上`}
                </Tag>
              )}
              {isNoQueue && <Tag>{t`待ち人数なし`}</Tag>}
            </span>
          </span>
        </button>
        {userCheckpoint ? (
          <Button
            size="icon"
            variant="ghost"
            className="size-8 shrink-0 rounded-full text-muted-foreground"
            onClick={() => userModelSelection.clearCheckpoint()}
            aria-label={t`公式モデルに戻す`}
            title={t`公式モデルに戻す`}
          >
            <XIcon className="size-4" />
          </Button>
        ) : (
          officialModel && (
            <Button
              size="icon"
              variant="ghost"
              className="size-8 shrink-0 rounded-full text-muted-foreground"
              onClick={() =>
                props.onClickSearchModelWorks(
                  officialModel.id,
                  officialModel.displayName ?? "",
                )
              }
              aria-label={t`このモデルの作品`}
              title={t`このモデルの作品`}
            >
              <ImagesIcon className="size-4" />
            </Button>
          )
        )}
      </div>

      <GenerationSelectedLoraChips />

      {isLiteOnly && (
        <p className="text-muted-foreground text-xs">
          {t`Nano Banana はLite以上、Nano Banana 2 はStandard以上限定です`}
        </p>
      )}

      {/* すぐ選べるモデル（選択中・今週のピックアップ・最近） */}
      {(recentModels.length > 0 ||
        recentUserModels.length > 0 ||
        (pickup && !isPickupSelected)) && (
        <ConfigThumbGrid>
          <ConfigThumbTile
            imageUrl={thumbnailUrl}
            label={name}
            isSelected
            caption={
              generationSeconds !== null ? (
                <>
                  <CoinIcon className="size-3 shrink-0" />
                  {coinCost}・{t`約${generationSeconds}秒`}
                </>
              ) : undefined
            }
            badge={isPickupSelected ? "PICKUP" : undefined}
            title={isPickupSelected ? pickupTitle : name}
            onClick={openLibrary}
            onMouseEnter={preloadModelLibrary}
          />
          {pickup && !isPickupSelected && (
            <ConfigThumbTile
              imageUrl={pickup.model.thumbnailUrl}
              label={pickup.model.name}
              badge="PICKUP"
              isLoraSelected={isPickupLoraSelected}
              caption={isPickupLoraSelected ? t`LoRAで使用中` : undefined}
              title={
                isPickupLoraSelected
                  ? t`LoRAで使用中: ${pickupModelName}`
                  : pickupTitle
              }
              render={(className, content) => (
                <Link
                  to={`/generation?userModel=${pickup.model.id}`}
                  className={className}
                >
                  {content}
                </Link>
              )}
            />
          )}
          {recentUserModels.map((model) => {
            // R-18 表示でないときは R-18 / R-18G のサムネイルを出さない
            const isHidden =
              model.rating != null &&
              isSensitiveUserModelRating(model.rating) &&
              !isR18Allowed
            const recentModelName = model.name
            const seconds = getGenerationModelSeconds({
              modelName: null,
              modelType: model.baseModel === "SD1.5" ? "SD1" : "SDXL",
              userCheckpointBaseModel: model.baseModel,
            })
            return (
              <ConfigThumbTile
                key={`user-${model.id}`}
                imageUrl={isHidden ? null : model.thumbnailUrl}
                label={model.name}
                caption={
                  seconds !== null ? (
                    <>
                      <CoinIcon className="size-3 shrink-0" />
                      {modelCoinCost(undefined, model.baseModel)}・
                      {t`約${seconds}秒`}
                    </>
                  ) : undefined
                }
                title={t`最近: ${recentModelName}`}
                render={(className, content) => (
                  <Link
                    to={`/generation?userModel=${model.id}`}
                    className={className}
                  >
                    {content}
                  </Link>
                )}
              />
            )
          })}
          {recentModels.map((model) => {
            const recentModelName = model.displayName ?? model.name
            return (
              <ConfigThumbTile
                key={model.id}
                imageUrl={model.thumbnailImageURL ?? null}
                label={trimModelName(model.displayName ?? model.name)}
                caption={toModelCostCaption(model.name, model.type)}
                title={t`最近: ${recentModelName}`}
                onClick={() => {
                  if (isTapRightAfterScroll()) return
                  library.selectOfficialModel(
                    model.id,
                    model.type,
                    model.prompts.join(","),
                  )
                }}
              />
            )
          })}
        </ConfigThumbGrid>
      )}

      <ConfigWideButton
        onClick={openLibrary}
        onMouseEnter={preloadModelLibrary}
        onFocus={preloadModelLibrary}
      >
        <LayoutGridIcon />
        {t`すべてのモデルを見る`}
      </ConfigWideButton>
    </section>
  )
}
