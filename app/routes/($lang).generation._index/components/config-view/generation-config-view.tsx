import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useContext, useEffect, useRef, useState } from "react"
import { isControlNetIncomplete } from "~/routes/($lang).generation._index/utils/find-generation-submit-block"
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "~/components/ui/accordion"
import { ScrollArea } from "~/components/ui/scroll-area"
import { Separator } from "~/components/ui/separator"
import { AuthContext } from "~/contexts/auth-context"
import { toGenerationSamplerOptionValue } from "~/lib/generation-sampler"
import { toGenerationModelType } from "~/lib/user-models/generation"
import { GenerationConfigClipSkip } from "~/routes/($lang).generation._index/components/config-view/generation-config-clip-skip"
import { GenerationConfigCount } from "~/routes/($lang).generation._index/components/config-view/generation-config-count"
import { GenerationConfigFaceFix } from "~/routes/($lang).generation._index/components/config-view/generation-config-face-fix"
import { GenerationConfigTransparentBackground } from "~/routes/($lang).generation._index/components/config-view/generation-config-transparent-background"
import { GenerationConfigNoise } from "~/routes/($lang).generation._index/components/config-view/generation-config-noise"
import { GenerationConfigMemoButton } from "~/routes/($lang).generation._index/components/config-view/generation-config-memo-button"
import { GenerationConfigMemoSettingDialog } from "~/routes/($lang).generation._index/components/config-view/generation-config-memo-setting-dialog"
import { GenerationConfigModelRecommendation } from "~/routes/($lang).generation._index/components/config-view/generation-config-model-recommendation"
import { GenerationConfigOutput } from "~/routes/($lang).generation._index/components/config-view/generation-config-output"
import { GenerationConfigReferenceImage } from "~/routes/($lang).generation._index/components/config-view/generation-config-reference-image"
import { GenerationConfigResetConfirmDialog } from "~/routes/($lang).generation._index/components/config-view/generation-config-reset-confirm-dialog"
import { GenerationConfigSampler } from "~/routes/($lang).generation._index/components/config-view/generation-config-sampler"
import { GenerationConfigSamplingPresets } from "~/routes/($lang).generation._index/components/config-view/generation-config-sampling-presets"
import { GenerationConfigScale } from "~/routes/($lang).generation._index/components/config-view/generation-config-scale"
import { GenerationConfigScheduler } from "~/routes/($lang).generation._index/components/config-view/generation-config-scheduler"
import { GenerationConfigSeed } from "~/routes/($lang).generation._index/components/config-view/generation-config-seed"
import { GenerationConfigStep } from "~/routes/($lang).generation._index/components/config-view/generation-config-step"
import { GenerationConfigVae } from "~/routes/($lang).generation._index/components/config-view/generation-config-vae"
import { GenerationLoraSection } from "~/routes/($lang).generation._index/components/config-view/generation-lora-section"
import { GenerationModelLibraryProvider } from "~/routes/($lang).generation._index/components/config-view/generation-model-library-provider"
import { GenerationModelSection } from "~/routes/($lang).generation._index/components/config-view/generation-model-section"
import { GenerationViewCard } from "~/routes/($lang).generation._index/components/generation-view-card"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { useGenerationFaceFix } from "~/routes/($lang).generation._index/hooks/use-generation-face-fix"
import { useGenerationTransparentBackground } from "~/routes/($lang).generation._index/hooks/use-generation-transparent-background"
import { useGenerationNoise } from "~/routes/($lang).generation._index/hooks/use-generation-noise"
import { toDitCheckModelName } from "~/routes/($lang).generation._index/utils/dit-models"
import { isGenerationNoiseSupportedModel } from "~/routes/($lang).generation._index/utils/generation-noise"
import { useGenerationQuery } from "~/routes/($lang).generation._index/hooks/use-generation-query"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"

/**
 * エディタの設定
 * ローカルストレージにより設定内容が保存されて、復元されるのでサーバレンダリングと
 * クライアントレンダリングの不一致を解決するため遅延インポートで本コンポーネントを読み込むこと
 */
type Props = {
  /**
   * 2カラムの左列に縦積みするとき（内部スクロールをなくす）
   */
  isStacked?: boolean
  /**
   * スマホ: アプリの生成タブと同じく、項目ごとのカードを縦に並べる
   */
  isMobileCards?: boolean
  /**
   * スマホのカードの並びでモデルの次に出すプロンプト欄
   */
  promptCard?: React.ReactNode
  /**
   * PC の右パネルのタブ: モデル（モデル・LoRA）/ 設定（基本・詳細）だけを出す
   */
  part?: "model" | "settings"
}

export function GenerationConfigView(props: Props) {
  const context = useGenerationContext()

  const queryData = useGenerationQuery()

  const { send } = GenerationConfigContext.useActorRef()

  const authContext = useContext(AuthContext)

  const [showMemoSetting, setShowMemoSetting] = useState(false)

  const userModelSelection = useUserModelSelection()

  const [scheduler, setScheduler] = useGenerationScheduler()

  const [faceFix, setFaceFix] = useGenerationFaceFix()
  const [transparentBackground, setTransparentBackground] =
    useGenerationTransparentBackground()

  const [noise, setNoise] = useGenerationNoise()

  /**
   * 選択中のモデル
   */
  const currentModel = context.imageModels.find((model) => {
    return model.id === context.config.modelId
  })

  /**
   * お気に入りのモデル
   */
  const { data: userSetting, refetch: refetchSetting } = useQuery(
    userSettingQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
    },
  )

  /**
   * モデルの種類
   * SD1など
   */
  const configModelType = userModelSelection.checkpoint
    ? toGenerationModelType(userModelSelection.checkpoint.baseModel)
    : (currentModel?.type ?? "SD1")

  /**
   * メモ一覧
   */
  const { data: memos, refetch } = useQuery(
    viewerCurrentImageGenerationMemosQuery,
    {
      skip: authContext.isLoading || authContext.isNotLoggedIn,
    },
  )

  /**
   * 最大生成枚数
   */
  const availableImageGenerationMaxTasksCount =
    queryData.userStatus?.availableImageGenerationMaxTasksCount ?? 10

  const remainingImageGenerationTasksCount =
    queryData.userStatus?.remainingImageGenerationTasksCount ?? 0

  useEffect(() => {
    if (authContext.isLoading) return
    if (authContext.isNotLoggedIn) return
    if (userSetting === undefined) return
    // 公式のチェックポイントと LoRA のお気に入り（viewer.favoritedImageGenerationModels はチェックポイントだけ）
    context.updateFavoriteModelIds(
      userSetting.userSetting?.favoritedImageGenerationModelIds ?? [],
    )
  }, [userSetting])

  useEffect(() => {
    // 初期化
    context.resetForInit()
  }, [])

  // 開いた直後に、画像だけ戻ってきた半端な ControlNet（スタジオの残りなど）は外す。
  // 開いてからユーザーが自分で設定する途中の状態は残す
  const openedAtRef = useRef(Date.now())
  useEffect(() => {
    if (Date.now() - openedAtRef.current > 5000) return
    if (!isControlNetIncomplete(context.config)) return
    context.changeControlNetModuleAndModelAndImage(null, null, null, null, null)
    context.changeControlNetEnabled(false)
  }, [
    context.config.controlNetImageBase64,
    context.config.controlNetModule,
    context.config.controlNetWeight,
  ])

  const { t } = useLingui()

  /**
   * 顔の自動修正は自前の生成サーバーで作るモデルだけ（Gemini・FLUX は外のサービス）
   */
  const canUseFaceFix =
    configModelType !== "GEMINI" &&
    configModelType !== "FLUX" &&
    configModelType !== "SD5"

  /**
   * ノイズ法は SDXL 系のモデルだけ。「画像から生成」が実際に使われるとき（有料プランで画像あり）はそちらが優先
   */
  const isNoiseSupported = isGenerationNoiseSupportedModel({
    modelType: configModelType,
    modelName: toDitCheckModelName({
      officialModelName: currentModel?.name,
      userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
    }),
  })
  const isPaidPass =
    context.currentPass?.type === "LITE" ||
    context.currentPass?.type === "STANDARD" ||
    context.currentPass?.type === "PREMIUM"
  const usesI2iImage = context.config.i2iImageBase64 !== "" && isPaidPass

  const renderNoiseCard = (isMobileCard = false) =>
    canUseFaceFix ? (
      <GenerationConfigNoise
        value={noise}
        onChange={setNoise}
        isSupported={isNoiseSupported}
        hasI2iImage={usesI2iImage}
        isMobileCard={isMobileCard}
      />
    ) : null

  const renderDetailsAccordion = (includesSeed = false) => (
    <Accordion type="single" collapsible>
      <AccordionItem value="setting" className="border-b-0">
        <AccordionTrigger className="py-2 hover:no-underline">
          <div className="text-left">
            <p className="font-semibold text-sm">
              {t`詳細設定（描き方・仕上がり）`}
            </p>
            <p className="mt-0.5 font-normal text-muted-foreground text-xs">
              {[
                includesSeed
                  ? context.config.seed === -1
                    ? t`Seed ランダム`
                    : `Seed ${context.config.seed}`
                  : null,
                `CFG ${context.config.scale}`,
                `Steps ${context.config.steps}`,
                toGenerationSamplerOptionValue(context.config.sampler),
                scheduler ?? t`自動`,
                context.config.vae ? `VAE ${context.config.vae}` : null,
              ]
                .filter(Boolean)
                .join("・")}
            </p>
          </div>
        </AccordionTrigger>
        <AccordionContent className="space-y-5 pt-1">
          {includesSeed && (
            <>
              <GenerationConfigSeed
                value={context.config.seed}
                onChange={context.updateSeed}
              />
              <Separator />
            </>
          )}
          <GenerationConfigSamplingPresets />
          <Separator />
          <GenerationConfigScale
            value={context.config.scale}
            onChange={context.updateScale}
          />
          <GenerationConfigStep
            value={context.config.steps}
            onChange={context.updateSteps}
          />
          <GenerationConfigSampler
            value={context.config.sampler}
            onChange={context.updateSampler}
          />
          <GenerationConfigScheduler
            value={scheduler}
            onChange={setScheduler}
          />
          <GenerationConfigClipSkip
            value={context.config.clipSkip}
            onChange={context.updateClipSkip}
          />
          <GenerationConfigVae
            value={context.config.vae ?? ""}
            onChange={context.updateVae}
          />
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  )

  const detailsAccordion = renderDetailsAccordion()

  /**
   * 顔の自動修正のカード（詳細設定に埋もれないよう、解像度のすぐ下に出す）
   */
  const faceFixCard = canUseFaceFix ? (
    <>
      {renderNoiseCard()}
      <GenerationConfigFaceFix value={faceFix} onChange={setFaceFix} />
      <GenerationConfigTransparentBackground
        value={transparentBackground}
        onChange={setTransparentBackground}
      />
    </>
  ) : null

  const configBody = (
    <>
      <GenerationModelSection
        onClickSearchModelWorks={(id: string, name: string) => {
          context.updateSearchWorksModelIdAndName(id, name)
          send({ type: "OPEN_WORKS_FROM_MODEL" })
        }}
      />
      <GenerationConfigModelRecommendation />
      <Separator />
      <GenerationLoraSection />
      <Separator />
      <GenerationConfigOutput modelType={configModelType} />
      {faceFixCard}
      <GenerationConfigCount
        remainingImageGenerationTasksCount={remainingImageGenerationTasksCount}
        setGenerationCount={context.changeGenerationCount}
        generationCount={context.config.generationCount}
      />
      <Separator />
      <GenerationConfigReferenceImage />
      <Separator />
      <GenerationConfigSeed
        value={context.config.seed}
        onChange={context.updateSeed}
      />
      <Separator />
      {detailsAccordion}
    </>
  )

  const memoAndReset = (
    <>
      <GenerationConfigMemoButton
        onClick={() => {
          setShowMemoSetting(true)
        }}
      />
      <GenerationConfigMemoSettingDialog
        memos={
          memos?.viewer?.currentImageGenerationMemos.map((memo) => ({
            ...memo,
            model: {
              ...memo.model,
              recommendedPrompt: "",
            },
          })) ?? []
        }
        refetch={refetch}
        onClose={() => {
          setShowMemoSetting(false)
        }}
        isOpen={showMemoSetting}
      />
      <GenerationConfigResetConfirmDialog onReset={context.reset} />
    </>
  )

  if (props.part === "model") {
    return (
      <GenerationModelLibraryProvider>
        <div className="flex min-w-0 flex-col gap-y-5">
          <GenerationModelSection
            onClickSearchModelWorks={(id: string, name: string) => {
              context.updateSearchWorksModelIdAndName(id, name)
              send({ type: "OPEN_WORKS_FROM_MODEL" })
            }}
          />
          <GenerationConfigModelRecommendation />
          <Separator />
          <GenerationLoraSection />
        </div>
      </GenerationModelLibraryProvider>
    )
  }

  if (props.part === "settings") {
    return (
      <GenerationModelLibraryProvider>
        <div className="flex flex-col gap-y-5">
          <GenerationConfigOutput modelType={configModelType} />
          {faceFixCard}
          <GenerationConfigCount
            remainingImageGenerationTasksCount={
              remainingImageGenerationTasksCount
            }
            setGenerationCount={context.changeGenerationCount}
            generationCount={context.config.generationCount}
          />
          <Separator />
          <GenerationConfigReferenceImage />
          <Separator />
          {renderDetailsAccordion(true)}
          <div className="flex gap-x-2 border-t pt-3">{memoAndReset}</div>
        </div>
      </GenerationModelLibraryProvider>
    )
  }

  if (props.isMobileCards) {
    return (
      <GenerationModelLibraryProvider>
        <div className="flex flex-col gap-3">
          <GenerationMobileCard>
            <GenerationModelSection
              onClickSearchModelWorks={(id: string, name: string) => {
                context.updateSearchWorksModelIdAndName(id, name)
                send({ type: "OPEN_WORKS_FROM_MODEL" })
              }}
            />
            <GenerationConfigModelRecommendation />
          </GenerationMobileCard>
          {props.promptCard}
          <GenerationMobileCard>
            <GenerationLoraSection />
          </GenerationMobileCard>
          <GenerationMobileCard>
            <GenerationConfigOutput modelType={configModelType} part="size" />
          </GenerationMobileCard>
          {renderNoiseCard(true)}
          {canUseFaceFix && (
            <GenerationConfigFaceFix
              value={faceFix}
              onChange={setFaceFix}
              isMobileCard
            />
          )}
          {canUseFaceFix && (
            <GenerationConfigTransparentBackground
              value={transparentBackground}
              onChange={setTransparentBackground}
              isMobileCard
            />
          )}
          <GenerationMobileCard>
            <GenerationConfigOutput modelType={configModelType} part="count" />
            <Separator />
            <GenerationConfigCount
              remainingImageGenerationTasksCount={
                remainingImageGenerationTasksCount
              }
              setGenerationCount={context.changeGenerationCount}
              generationCount={context.config.generationCount}
            />
          </GenerationMobileCard>
          <GenerationMobileCard>
            <GenerationConfigReferenceImage />
          </GenerationMobileCard>
          <GenerationMobileCard>
            <GenerationConfigSeed
              value={context.config.seed}
              onChange={context.updateSeed}
            />
            {detailsAccordion}
          </GenerationMobileCard>
          <div className="flex gap-x-2 px-1">{memoAndReset}</div>
        </div>
      </GenerationModelLibraryProvider>
    )
  }

  return (
    <GenerationModelLibraryProvider>
      <GenerationViewCard
        title={t`生成設定`}
        tooltip={t`モデルで絵柄が変わります。「モデルを管理」から自分のモデルのアップロードや整理ができます。`}
      >
        {props.isStacked ? (
          <div className="flex flex-col gap-y-5 px-0 pb-1 md:px-4">
            {configBody}
          </div>
        ) : (
          <ScrollArea
            type="always"
            // Radix の table 表示だと横長の行で幅が広がるため block にする
            className="[&_[data-radix-scroll-area-viewport]>div]:!block"
          >
            <div
              className={
                "flex max-h-[100vh] flex-col gap-y-5 pr-3 pl-0 md:px-4"
              }
            >
              {configBody}
            </div>
          </ScrollArea>
        )}
        <div className="bottom-0 border-t bg-card px-4 py-3 lg:sticky">
          <div className="flex gap-x-2">{memoAndReset}</div>
        </div>
      </GenerationViewCard>
    </GenerationModelLibraryProvider>
  )
}

/**
 * スマホの設定のカード（アプリの生成タブのカードと同じ角丸・枠・影）
 */
function GenerationMobileCard(props: { children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-[20px] border bg-card p-3.5 shadow-[0_6px_16px_rgba(0,0,0,0.035)] dark:shadow-none">
      {props.children}
    </section>
  )
}

const userSettingQuery = graphql(
  `query UserSetting {
    userSetting {
      userId
      favoritedImageGenerationModelIds
      preferenceRating
      featurePromptonRequest
      isNotifyComment
    }
  }`,
)

const viewerCurrentImageGenerationMemosQuery = graphql(
  `query ViewerCurrentImageGenerationMemos {
    viewer {
      id
      currentImageGenerationMemos {
        id
        nanoid
        userId
        title
        explanation
        prompts
        negativePrompts
        sampler
        model {
          id
          name
          type
        }
        vae
        seed
        steps
        scale
        clipSkip
        width
        height
        isDeleted
        createdAt
      }
    }
  }`,
)
