import { useMutation } from "@apollo/client/index"
import { Trans, useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  createContext,
  lazy,
  Suspense,
  useContext,
  useRef,
  useState,
} from "react"
import { toast } from "sonner"
import type {
  ModelLibraryItem,
  ModelLibrarySection,
} from "~/components/model-library/model-library-types"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { MODEL_GENRE_LABELS } from "~/lib/model-genre-label"
import {
  joinUserTriggerWords,
  parseUserLoraName,
  splitTriggerWords,
} from "~/lib/user-models/generation"
import {
  type CheckpointLoraFamily,
  isLoraUsableWith,
  officialLoraFamily,
  userCheckpointLoraFamily,
  userModelLoraFamily,
} from "~/lib/user-models/lora-compat"
import type { UserModel, UserModelKind } from "~/lib/user-models/types"
import {
  GenerationLoraSwitchDialog,
  type PendingModelSwitch,
} from "~/routes/($lang).generation._index/components/config-view/generation-lora-switch-dialog"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import {
  imageModelLoraFamily,
  useLoraCompatibility,
} from "~/routes/($lang).generation._index/hooks/use-lora-compatibility"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import {
  removeTriggerWordsPart,
  toTriggerWordsPart,
} from "~/routes/($lang).generation._index/machines/models/generation-config-action"
import {
  findRepresentativeModel,
  type RepresentativeGenre,
  settingsForRepresentative,
} from "~/routes/($lang).generation._index/utils/representative-models"
import { revealLoraSection } from "~/routes/($lang).generation._index/utils/reveal-lora-section"

const ModelLibraryDialog = lazy(
  () => import("~/components/model-library/model-library-dialog"),
)

const ModelLibraryUploadPanel = lazy(() =>
  import("~/components/model-library/model-library-upload-panel").then(
    (module) => ({ default: module.ModelLibraryUploadPanel }),
  ),
)

/**
 * ボタンにカーソルを乗せた時点で読み込んでおく
 */
export const preloadModelLibrary = () => {
  import("~/components/model-library/model-library-dialog")
}

type OpenModelLibraryOptions = {
  section?: ModelLibrarySection
  kind?: UserModelKind | null
  startWithUpload?: boolean
}

type ContextValue = {
  open(options?: OpenModelLibraryOptions): void
  /**
   * 公式チェックポイントを選ぶ（推奨プロンプトの設定・みんなのモデルの解除も行う）
   */
  selectOfficialModel(id: string, type: string, prompt: string): void
  /**
   * みんなのモデルのチェックポイントを選ぶ（LoRA が効かなくなるときは確認する）
   */
  selectUserCheckpoint(model: UserModel): void
  /**
   * ジャンルの代表モデルと生成パラメータをまとめて入れる（プロンプトは変えない・元に戻せる）
   */
  selectGenre(genre: RepresentativeGenre): void
}

const ModelLibraryLauncherContext = createContext<ContextValue>({
  open: () => {},
  selectOfficialModel: () => {},
  selectUserCheckpoint: () => {},
  selectGenre: () => {},
})

export function useModelLibraryLauncher() {
  return useContext(ModelLibraryLauncherContext)
}

type Props = {
  children: React.ReactNode
}

/**
 * 生成画面のモデルライブラリ（ダイアログは開くときに読み込む）
 */
export function GenerationModelLibraryProvider(props: Props) {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()
  const authContext = useContext(AuthContext)
  const userModelSelection = useUserModelSelection()
  const [scheduler, setScheduler] = useGenerationScheduler()

  const [isOpen, setIsOpen] = useState(false)
  const [hasOpened, setHasOpened] = useState(false)
  const [options, setOptions] = useState<OpenModelLibraryOptions>({})
  const [openCount, setOpenCount] = useState(0)

  const [changeRatingModel] = useMutation(
    updateRatingImageGenerationModelMutation,
  )

  // 開いたときの LoRA（閉じたときに変わっていたら LoRA 欄を見せる）
  const lorasAtOpenRef = useRef("")

  const open = (next: OpenModelLibraryOptions = {}) => {
    lorasAtOpenRef.current = context.promptLoraModels
      .map((text) => text.split(":")[0])
      .join("\n")
    setOptions(next)
    setOpenCount((count) => count + 1)
    setHasOpened(true)
    setIsOpen(true)
  }

  const loraCompat = useLoraCompatibility()

  const [pendingSwitch, setPendingSwitch] = useState<PendingModelSwitch | null>(
    null,
  )

  /**
   * 選択中の LoRA が効かないモデルへ切り替えるときは、LoRA を外すか確認してから切り替える
   */
  const switchWithLoraCheck = (props: {
    modelName: string
    family: CheckpointLoraFamily | null
    apply(): void
  }) => {
    const unusable = loraCompat.unusableWith(props.family)
    if (props.family === null || unusable.length === 0) {
      props.apply()
      return
    }
    setPendingSwitch({
      modelName: props.modelName,
      family: props.family,
      loraNames: unusable.map((lora) => lora.displayName),
      removeLoras: () => {
        for (const lora of unusable) context.changeLoraModel(lora.name)
      },
      apply: props.apply,
    })
  }

  const selectOfficialModel = (id: string, type: string) => {
    const model = context.imageModels.find((item) => item.id === id)
    switchWithLoraCheck({
      modelName: model?.displayName ?? model?.name ?? "",
      family: model ? imageModelLoraFamily(model) : null,
      apply: () => {
        const previous = {
          modelId: context.config.modelId,
          modelType: context.config.modelType,
          hadCheckpoint: userModelSelection.checkpoint !== null,
        }
        // 公式モデルを選んだらみんなのモデルの選択は外す
        if (userModelSelection.checkpoint) {
          userModelSelection.clearCheckpoint({ restore: false })
        }
        context.updateModelId(id, type)
        if (previous.modelId === id && !previous.hadCheckpoint) return
        const modelName = model?.displayName ?? model?.name ?? ""
        // スマホでスクロールしようと触れて変わってしまったときに気づけて、すぐ戻せるように
        toast(t`モデルを「${modelName}」にしました`, {
          action: previous.hadCheckpoint
            ? undefined
            : {
                label: t`元に戻す`,
                onClick: () =>
                  context.updateModelId(
                    previous.modelId,
                    previous.modelType,
                    false,
                  ),
              },
        })
      },
    })
  }

  const selectUserCheckpoint = (model: UserModel) => {
    switchWithLoraCheck({
      modelName: model.name,
      family: userCheckpointLoraFamily(model.baseModel),
      apply: () => userModelSelection.selectCheckpoint(model),
    })
  }

  const selectGenre = (genre: RepresentativeGenre) => {
    const model = findRepresentativeModel(genre, context.imageModels)
    if (!model) return
    const settings = settingsForRepresentative(genre, model.name)
    const genreLabel = i18n._(MODEL_GENRE_LABELS[genre])
    switchWithLoraCheck({
      modelName: model.displayName ?? model.name,
      family: imageModelLoraFamily(model),
      apply: () => {
        const previousCheckpoint = userModelSelection.checkpoint
        const previous = {
          modelId: context.config.modelId,
          modelType: context.config.modelType,
          sizeType: context.config.sizeType,
          vae: context.config.vae,
          sampler: context.config.sampler,
          scale: context.config.scale,
          steps: context.config.steps,
          clipSkip: context.config.clipSkip,
          scheduler,
        }
        if (previousCheckpoint) {
          userModelSelection.clearCheckpoint({ restore: false })
        }
        context.updateModelId(
          model.id,
          model.type,
          true,
          settings.vae ?? undefined,
        )
        context.updateSizeType(settings.sizeType)
        context.updateSamplingSettings({
          sampler: settings.sampler,
          scale: settings.scale,
          steps: settings.steps,
          clipSkip: settings.clipSkip,
        })
        setScheduler(settings.scheduler)
        // プロンプトは変えない（おすすめのプロンプトはボタンの下の「おすすめのプロンプトも使う」で入れる）
        toast(t`${genreLabel}向けの設定にしました`, {
          action: previousCheckpoint
            ? undefined
            : {
                label: t`元に戻す`,
                onClick: () => {
                  context.updateModelId(
                    previous.modelId,
                    previous.modelType,
                    false,
                    previous.vae ?? undefined,
                  )
                  context.updateSizeType(previous.sizeType)
                  context.updateSamplingSettings({
                    sampler: previous.sampler,
                    scale: previous.scale,
                    steps: previous.steps,
                    clipSkip: previous.clipSkip,
                  })
                  setScheduler(previous.scheduler)
                },
              },
        })
      },
    })
  }

  const loraNames = context.promptLoraModels.map((text) => text.split(":")[0])

  const selectedKeys = [
    userModelSelection.checkpoint
      ? `user:${userModelSelection.checkpoint.id}`
      : `official-checkpoint:${context.config.modelId}`,
    ...loraNames.map((name) => {
      const userId = parseUserLoraName(name)
      return userId ? `user:${userId}` : `official-lora:${name}`
    }),
  ]

  const onUse = (item: ModelLibraryItem) => {
    if (item.kind === "CHECKPOINT") {
      if (item.officialCheckpoint) {
        selectOfficialModel(
          item.officialCheckpoint.id,
          item.officialCheckpoint.type,
        )
      } else if (item.userModel) {
        selectUserCheckpoint(item.userModel)
      }
      setIsOpen(false)
      return
    }

    const isFull =
      context.promptLoraModels.length >= context.availableLoraModelsCount

    if (item.userModel) {
      const isSelected = userModelSelection.selectedLoraIds.includes(
        item.userModel.id,
      )
      const triggerWords = joinUserTriggerWords(item.userModel.triggerWords)
      if (isSelected || !isFull) {
        notifyLoraChange(item, !isSelected, triggerWords)
      }
      userModelSelection.toggleLora(item.userModel)
      return
    }
    if (item.officialLora) {
      const isSelected = loraNames.includes(item.officialLora.name)
      if (!isSelected && isFull) {
        const maxLoraCount = context.availableLoraModelsCount
        toast(
          t`LoRA は ${maxLoraCount} 個まで使えます。どれかを外してから追加してください`,
        )
        return
      }
      const triggerWord =
        typeof item.officialLora.triggerWord === "string" &&
        item.officialLora.triggerWord !== ""
          ? item.officialLora.triggerWord
          : undefined
      notifyLoraChange(item, !isSelected, triggerWord)
      context.changeLoraModel(item.officialLora.name, triggerWord)
    }
  }

  /**
   * LoRA を足した・外したことを知らせる（ダイアログの裏の LoRA 欄は見えないため）
   * 「LoRA欄を見る」でダイアログを閉じて LoRA 欄までスクロールする
   */
  const notifyLoraChange = (
    item: ModelLibraryItem,
    isAdded: boolean,
    triggerWord: string | undefined,
  ) => {
    const triggerWordsPart = toTriggerWordsPart(triggerWord)
    const triggerWords = splitTriggerWords(triggerWordsPart)
    const itemName = item.name
    const isUsable = isLoraUsableWith(
      item.officialLora
        ? officialLoraFamily(item.officialLora.name)
        : userModelLoraFamily(item.userModel?.baseModel),
      loraCompat.checkpointFamily,
    )
    // トリガーワードが多いとトーストが画面を覆うので、先頭の 3 語だけ出す
    const shownWords = triggerWords.slice(0, 3).join(", ")
    const restCount = triggerWords.length - 3
    const words =
      restCount > 0 ? t`${shownWords} ほか${restCount}語` : shownWords
    // 外すときは、足したときのトリガーワードがプロンプトに残っていれば一緒に消える（変更の前に調べる）
    const promptWithoutLora = context.config.promptText
      .replace(/<lora:[^>]*>/g, "")
      .trim()
    const isTriggerRemoved =
      !isAdded &&
      triggerWordsPart !== undefined &&
      removeTriggerWordsPart(promptWithoutLora, triggerWordsPart) !==
        promptWithoutLora
    const description = !isAdded
      ? isTriggerRemoved
        ? t`プロンプトから「${words}」も外しました`
        : undefined
      : isUsable === false
        ? t`今のモデルでは効きません。LoRA 欄から合うモデルに切り替えられます`
        : words !== ""
          ? t`プロンプトに「${words}」を足しました`
          : undefined
    const showSection = {
      label: t`LoRA欄を見る`,
      onClick: () => {
        setIsOpen(false)
        revealLoraSection()
      },
    }
    // 相性が分からない（null。その他のベースモデルや Z-Image Turbo など）ときは警告しない
    if (isAdded && isUsable === false) {
      toast.warning(t`LoRA「${itemName}」を追加しました`, {
        description,
        action: showSection,
      })
      return
    }
    toast(
      isAdded
        ? t`LoRA「${itemName}」を追加しました`
        : t`LoRA「${itemName}」を外しました`,
      { description, action: showSection },
    )
  }

  const onOpenChange = (nextIsOpen: boolean) => {
    setIsOpen(nextIsOpen)
    if (nextIsOpen) return
    // LoRA を変えて閉じたら、LoRA 欄までスクロールして変わったところを見せる
    const loras = context.promptLoraModels
      .map((text) => text.split(":")[0])
      .join("\n")
    if (loras !== lorasAtOpenRef.current) revealLoraSection()
  }

  const onToggleFavorite = async (modelId: string, isFavorite: boolean) => {
    const result = await changeRatingModel({
      variables: { input: { modelId, rating: isFavorite ? 1 : 0 } },
    })
    const ids =
      result.data?.updateRatingImageGenerationModel
        .favoritedImageGenerationModelIds
    if (ids) {
      context.updateFavoriteModelIds(ids)
    }
  }

  const loraCount = loraNames.length

  return (
    <ModelLibraryLauncherContext.Provider
      value={{ open, selectOfficialModel, selectUserCheckpoint, selectGenre }}
    >
      {props.children}
      <GenerationLoraSwitchDialog
        pending={pendingSwitch}
        onClose={() => setPendingSwitch(null)}
      />
      {hasOpened && (
        <Suspense fallback={null}>
          <ModelLibraryDialog
            key={openCount}
            isOpen={isOpen}
            onOpenChange={onOpenChange}
            initialSection={
              options.section ??
              (userModelSelection.checkpoint && options.kind === "CHECKPOINT"
                ? "community"
                : "official")
            }
            initialKind={options.kind ?? null}
            startWithUpload={options.startWithUpload}
            officialCheckpoints={context.imageModels}
            officialLoras={context.imageLoraModels}
            favoriteOfficialIds={context.config.favoriteModelIds}
            recentOfficialCheckpointIds={context.config.modelIds}
            onToggleFavorite={
              authContext.isLoggedIn ? onToggleFavorite : undefined
            }
            selectedKeys={selectedKeys}
            onUse={onUse}
            isUsableWithCurrentModel={(item) =>
              isLoraUsableWith(
                item.officialLora
                  ? officialLoraFamily(item.officialLora.name)
                  : userModelLoraFamily(item.userModel?.baseModel),
                loraCompat.checkpointFamily,
              )
            }
            footer={
              loraCount > 0 || options.kind === "LORA" ? (
                <div className="flex shrink-0 items-center justify-between gap-3 border-t bg-background px-4 py-3 md:px-5">
                  <p className="text-muted-foreground text-sm">
                    <Trans>
                      LoRA{" "}
                      <span className="font-semibold text-foreground tabular-nums">
                        {loraCount} / {context.availableLoraModelsCount}
                      </span>{" "}
                      個を使用中
                    </Trans>
                  </p>
                  <Button
                    onClick={() => onOpenChange(false)}
                    className="rounded-full px-6"
                  >
                    {t`完了`}
                  </Button>
                </div>
              ) : null
            }
          />
        </Suspense>
      )}
      {hasOpened && !isOpen && (
        <Suspense fallback={null}>
          <ModelLibraryUploadPanel className="fixed right-4 bottom-20 md:right-6 md:bottom-6" />
        </Suspense>
      )}
    </ModelLibraryLauncherContext.Provider>
  )
}

const updateRatingImageGenerationModelMutation = graphql(
  `mutation UpdateRatingImageGenerationModel($input: UpdateRatingImageGenerationModelInput!) {
    updateRatingImageGenerationModel(input: $input) {
      id
      userId
      favoritedImageGenerationModelIds
      preferenceRating
      featurePromptonRequest
      isNotifyComment
    }
  }`,
)
