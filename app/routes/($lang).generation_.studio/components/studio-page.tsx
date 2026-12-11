import {
  placeOnNearestSurface,
  snapToSurface,
} from "~/routes/($lang).generation_.studio/utils/studio-surface-snap"
import { shouldOpenGenerationHistoryNow } from "~/hooks/use-generation-done"
import { importWithoutReload } from "~/utils/import-without-reload"
import {
  pickStudioPersistMask,
  setStudioPersistMask,
  studioFaceFixMarkerKey,
} from "~/routes/($lang).generation._index/utils/studio-persist-mask"
import type { MessageDescriptor } from "@lingui/core"
import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, XIcon } from "lucide-react"
import {
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react"
import { toast } from "sonner"
import { useLocalStorage, useMediaQuery } from "usehooks-ts"
import text from "~/assets/terms.md?raw"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import {
  findStudioRestoreTarget,
  takeStudioConfigBackup,
  type StudioConfigBackup,
} from "~/routes/($lang).generation_.studio/utils/studio-config-restore"
import {
  defaultStudioFidelity,
  findStudioDepthGuideControl,
  findStudioFidelityValues,
  findMoreFaithfulRetry,
  toStudioFidelity,
} from "~/routes/($lang).generation_.studio/utils/studio-fidelity"
import { GenerationSubmissionView } from "~/routes/($lang).generation._index/components/submission-view/generation-submit-view"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  clearPhotoComposite,
  coverPhotoToSize,
  photoCompositeDenoise,
  photoCompositeFill,
  renderSilhouetteMask,
  setPhotoComposite,
} from "~/routes/($lang).generation._index/utils/photo-composite"
import { useUserModelSelection } from "~/routes/($lang).generation._index/hooks/use-user-model-selection"
import { useGenerationFaceFix } from "~/routes/($lang).generation._index/hooks/use-generation-face-fix"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import {
  controlNetModuleWithoutPreprocess,
  findControlNet3dGuidanceEnd,
  findControlNet3dModelName,
  findControlNet3dWeight,
  findScene3dDepthStyle,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { findControlNetUnsupportedLabel } from "~/routes/($lang).generation._index/utils/controlnet-support"
import {
  findDitModelLabel,
  toDitCheckModelName,
} from "~/routes/($lang).generation._index/utils/dit-models"
import type { PoseJoint } from "~/routes/($lang).generation._index/utils/scene-3d"
import { replaceCharacterPrompt } from "~/routes/($lang).generation._index/utils/scene-3d-character"
import { setScene3dDepthGuide } from "~/routes/($lang).generation._index/utils/scene-3d-depth-guide"
import { findFittingCameraForBounds } from "~/routes/($lang).generation._index/utils/scene-3d-framing"
import {
  findCameraAngleTags,
  replaceCameraAngleTags,
} from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import { setScene3dRegions } from "~/routes/($lang).generation._index/utils/scene-3d-regions"
import { StudioPromptBox } from "~/routes/($lang).generation_.studio/components/studio-prompt-box"
import { StudioAssetPanel } from "~/routes/($lang).generation_.studio/components/studio-asset-panel"
import { StudioCameraPanel } from "~/routes/($lang).generation_.studio/components/studio-camera-panel"
import {
  findStudioDrawMode,
  findStudioLineControlNet,
  hasStudioDrawing,
  renderStudioLineImage,
  type StudioDrawStrength,
  studioDrawDenoise,
} from "~/routes/($lang).generation_.studio/utils/studio-draw-guide"
import { StudioDrawingImages } from "~/routes/($lang).generation_.studio/components/studio-drawing-images"
import {
  StudioDrawingCanvas,
  StudioDrawingInput,
} from "~/routes/($lang).generation_.studio/components/studio-drawing-canvas"
import type {
  StudioEngine,
  StudioFrameRect,
  StudioViewMode,
} from "~/routes/($lang).generation_.studio/components/studio-engine.client"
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
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "~/components/ui/sheet"
import {
  StudioBottomBar,
  useStudioGenerationCost,
  StudioRandomButton,
} from "~/routes/($lang).generation_.studio/components/studio-bottom-bar"
import { StudioSceneText } from "~/routes/($lang).generation_.studio/components/studio-scene-text"
import {
  type StudioGizmoTool,
  StudioFloatingToolbar,
} from "~/routes/($lang).generation_.studio/components/studio-floating-toolbar"
import { applyPairPreset } from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  StudioProgressBadge,
  StudioResultCard,
  useStudioGenerationStatus,
} from "~/routes/($lang).generation_.studio/components/studio-generation-status"
import { LazyLoginDialogContent } from "~/components/lazy-login-dialog-content"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import {
  findChangeKind,
  type StudioChangeKind,
} from "~/routes/($lang).generation_.studio/utils/studio-history-label"
import { setJointRotationOn } from "~/routes/($lang).generation_.studio/utils/studio-joint-limits"
import { StudioCameraControls } from "~/routes/($lang).generation_.studio/components/studio-camera-controls"
import { StudioGuideMode } from "~/routes/($lang).generation_.studio/components/studio-guide-mode"
import { StudioOnboarding } from "~/routes/($lang).generation_.studio/components/studio-onboarding"
import { moveLayerHip } from "~/routes/($lang).generation_.studio/utils/studio-ik"
import { StudioPosePanel } from "~/routes/($lang).generation_.studio/components/studio-pose-panel"
import { StudioPersonPanel } from "~/routes/($lang).generation_.studio/components/studio-person-panel"
import { StudioRecentResults } from "~/routes/($lang).generation_.studio/components/studio-recent-results"
import { GenerationTaskListView } from "~/routes/($lang).generation._index/components/task-view/generation-task-list-view"
import {
  saveStudioTaskScenes,
  getStudioTaskScene,
  studioRestoreRequestKey,
  studioRetryFaithfulKey,
  toSceneThumbnail,
  putDrawingImage,
} from "~/routes/($lang).generation_.studio/utils/studio-scene-store"
import { parseStudioScene } from "~/routes/($lang).generation_.studio/utils/studio-storage"
import { useGenerationScheduler } from "~/routes/($lang).generation._index/hooks/use-generation-scheduler"
import {
  fetchGenerationRecipe,
  isGenerationRecipeId,
} from "~/routes/($lang).generation._index/utils/generation-recipe"
import { fetchUserModel } from "~/lib/user-models/client"
import {
  StudioDrawPanel,
  type StudioSection,
  StudioSettingsPanel,
  StudioSideNav,
  StudioSizePanel,
} from "~/routes/($lang).generation_.studio/components/studio-side-nav"
import {
  StudioModelButton,
  StudioTopBar,
} from "~/routes/($lang).generation_.studio/components/studio-top-bar"
import { StudioLayerDetail } from "~/routes/($lang).generation_.studio/components/studio-layer-detail"
import { StudioLayerPanel } from "~/routes/($lang).generation_.studio/components/studio-layer-panel"
import {
  StudioMobileSheet,
  type StudioSheetHeight,
  type StudioSheetTab,
} from "~/routes/($lang).generation_.studio/components/studio-mobile-sheet"
import {
  StudioPreviewStrip,
  type StudioPreviews,
} from "~/routes/($lang).generation_.studio/components/studio-preview-strip"
import {
  type StudioControlExportKind,
  StudioSceneMenu,
} from "~/routes/($lang).generation_.studio/components/studio-scene-menu"
import { StudioShareDialog } from "~/routes/($lang).generation_.studio/components/studio-share-dialog"
import { StudioSharedBrowser } from "~/routes/($lang).generation_.studio/components/studio-shared-browser"
import {
  type StudioTool,
  studioPenColors,
  studioPenWidths,
} from "~/routes/($lang).generation_.studio/components/studio-toolbar"
import {
  createSceneFromPreset,
  findCharacterModel,
  studioCharacterModels,
  findStudioObject,
  toStudioObjectName,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  createDefaultHair,
  createStandardBody,
  moveTuftPoint,
  normalizeGuides,
  studioDollHeights,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  createDrawingImage,
  drawDrawingLayer,
  drawingImageMaxEdge,
  reorderImage,
  drawStrokes,
  maxDrawingImages,
  preloadDrawingImages,
  splitDrawingLayers,
  toCompositeOperation,
} from "~/routes/($lang).generation_.studio/utils/studio-drawing"
import {
  findGenerationLights,
  findGenerationPeople,
  findLightSubject,
  findSceneTags,
  canUseStudioFaceFix,
  findStudioControlNetOutput,
  findStudioSharpSizeType,
  findStudioGuideOutput,
  isDepthLayer,
  splitPromptTags,
  type StudioGuideMode as StudioGuideModeValue,
  studioAddedAngleKey,
  studioAddedLightingKey,
  studioAddedPromptKey,
  toStudioPrompt,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"
import {
  createHistory,
  pushHistory,
  redoHistory,
  sealHistory,
  undoHistory,
} from "~/routes/($lang).generation_.studio/utils/studio-history"
import {
  applySharedStudioScene,
  type StudioShareKind,
  toShareKindsForLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import {
  addLayer,
  countPeople,
  createBackgroundLayer,
  countLights,
  createDrawingLayer,
  createLightLayer,
  createObjectLayer,
  createPersonLayer,
  duplicateLayer,
  findLayer,
  isDollCharacter,
  maxStudioPeople,
  moveLayer,
  removeLayer,
  type StudioCamera,
  type StudioCharacterId,
  type StudioLayer,
  type StudioObjectLayer,
  type StudioPersonLayer,
  type StudioScene,
  createStudioId,
  type StudioDrawingImage,
  type StudioStroke,
  updateLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"
import { useLightingNote } from "~/routes/($lang).generation._index/components/scene-3d/scene-light-editor"
import {
  createDefaultLight,
  maxSceneLights,
  replaceLightingTags,
  toDirectionPosition,
  toLightingPrompt,
} from "~/routes/($lang).generation._index/utils/scene-light"
import { loadStudioLibraryPose } from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import {
  applyStudioPoseToScene,
  parseStudioPoseParam,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-url"
import { createRandomScene } from "~/routes/($lang).generation_.studio/utils/studio-random"
import { loadStudioLibraryForIds } from "~/routes/($lang).generation_.studio/utils/studio-object-library"
import { StudioAiComposeButton } from "~/routes/($lang).generation_.studio/components/studio-ai-compose"
import {
  createSceneFromBlueprint,
  type StudioComposeBlueprint,
  studioComposeBlueprintKey,
} from "~/routes/($lang).generation_.studio/utils/studio-compose"
import { resolveComposeLibraryPoses } from "~/routes/($lang).generation_.studio/utils/studio-compose-poses"
import {
  loadCurrentStudioScene,
  saveCurrentStudioScene,
} from "~/routes/($lang).generation_.studio/utils/studio-storage"

/**
 * シーンの公開・みんなのシーン。API（system の studio_scenes）を本番に出すまでは入口を隠す
 * （確認用の環境では VITE_STUDIO_SHARE=1 で出せる）
 */
const isStudioShareEnabled = import.meta.env.VITE_STUDIO_SHARE === "1"

/** プロンプトを BREAK で区切れるモデル（今の「3Dで構図」と同じ） */
const breakSupportedModelTypes = ["SD1", "SD2", "SDXL"]

/** 「役を入れ替えられます」の案内を出し済みか */
const pairSwapHintKey = "generation-studio-pair-swap-hint"

const addedLightingKey = studioAddedLightingKey

const addedPromptKey = studioAddedPromptKey

const emptyPreviews: StudioPreviews = {
  composite: null,
  pose: null,
  depth: null,
  region: null,
  lineart: null,
}

/**
 * 3Dスタジオ（構図エディタ）の画面
 */
export function StudioPage() {
  const [isHydrated, setIsHydrated] = useState(false)

  useEffect(() => {
    setIsHydrated(true)
  }, [])

  // シーンはブラウザに保存してあるので、ブラウザに来てから描く
  if (!isHydrated) return <AppLoadingPage />

  return <StudioWorkspace />
}

/** 画像のファイルを、保存できる大きさの data URL にする（長い辺 1280px の JPEG） */
const readImageFile = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      const scale = Math.min(1, 1280 / Math.max(image.width, image.height))
      const canvas = document.createElement("canvas")
      canvas.width = Math.round(image.width * scale)
      canvas.height = Math.round(image.height * scale)
      const ctx = canvas.getContext("2d")
      URL.revokeObjectURL(url)
      if (ctx === null) {
        reject(new Error("canvas"))
        return
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve(canvas.toDataURL("image/jpeg", 0.85))
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("image"))
    }
    image.src = url
  })

/** 描画に差し込む写真を縮小する（長辺 1024px の WebP。大きさも返す） */
const readDrawingImage = (
  file: File,
): Promise<{ src: string; width: number; height: number }> =>
  new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const image = new Image()
    image.onload = () => {
      URL.revokeObjectURL(url)
      const scale = Math.min(
        1,
        drawingImageMaxEdge / Math.max(image.width, image.height),
      )
      const canvas = document.createElement("canvas")
      canvas.width = Math.max(1, Math.round(image.width * scale))
      canvas.height = Math.max(1, Math.round(image.height * scale))
      const ctx = canvas.getContext("2d")
      if (ctx === null) {
        reject(new Error("canvas"))
        return
      }
      ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
      resolve({
        src: canvas.toDataURL("image/webp", 0.82),
        width: canvas.width,
        height: canvas.height,
      })
    }
    image.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error("image"))
    }
    image.src = url
  })

const loadImage = (src: string): Promise<HTMLImageElement> =>
  new Promise((resolve, reject) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error("image"))
    image.src = src
  })

/** 枠を覆うように画像を描く */
const drawCover = (
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  width: number,
  height: number,
) => {
  const scale = Math.max(width / image.width, height / image.height)
  const w = image.width * scale
  const h = image.height * scale
  ctx.drawImage(image, (width - w) / 2, (height - h) / 2, w, h)
}

/** 見本（合成）: 背景 → 3D の下の描画 → 3D → 3D の上の描画 を 1 枚の絵にする（data URL） */
const renderStudioComposite = async (props: {
  engine: StudioEngine
  width: number
  height: number
  background: StudioLayer | null
  drawings: ReturnType<typeof splitDrawingLayers>
}): Promise<string> => {
  const { engine, width, height, background, drawings } = props
  const model = engine.renderModelImage(width, height)
  const element = document.createElement("canvas")
  element.width = width
  element.height = height
  const ctx = element.getContext("2d")
  if (ctx === null) return model
  ctx.fillStyle =
    background?.kind === "background" && background.isVisible
      ? background.color
      : "#1f2430"
  ctx.fillRect(0, 0, width, height)
  try {
    if (
      background?.kind === "background" &&
      background.isVisible &&
      background.imageDataUrl
    ) {
      ctx.globalAlpha = background.opacity
      drawCover(ctx, await loadImage(background.imageDataUrl), width, height)
      ctx.globalAlpha = 1
    }
    await preloadDrawingImages([...drawings.below, ...drawings.above])
    const drawLayer = (layer: (typeof drawings.above)[number]) => {
      const layerCanvas = document.createElement("canvas")
      layerCanvas.width = width
      layerCanvas.height = height
      const layerCtx = layerCanvas.getContext("2d")
      if (layerCtx === null) return
      drawDrawingLayer(layerCtx, width, height, layer)
      ctx.globalAlpha = layer.opacity
      ctx.globalCompositeOperation = toCompositeOperation(layer.blend)
      ctx.drawImage(layerCanvas, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = "source-over"
    }
    drawings.below.forEach(drawLayer)
    ctx.drawImage(await loadImage(model), 0, 0)
    drawings.above.forEach(drawLayer)
  } catch {
    // 見本が作れなくても、編集は続けられる
  }
  return element.toDataURL("image/png")
}

const clampDegrees = (value: number) => Math.max(-180, Math.min(180, value))

function StudioWorkspace() {
  const { t, i18n } = useLingui()
  const context = useGenerationContext()
  const [, setRecipeScheduler] = useGenerationScheduler()
  // スタジオが生成のたびに書き換える生成設定の控え（離れるときにテキスト版の状態へ戻す）
  const contextRef = useRef(context)
  contextRef.current = context
  const configBackupRef = useRef<StudioConfigBackup | null>(null)
  const faceFixBackupRef = useRef<boolean | null>(null)
  const sharpSizeTypeRef = useRef<string | null>(null)
  const [faceFix, setFaceFix] = useGenerationFaceFix()
  const setFaceFixRef = useRef(setFaceFix)
  setFaceFixRef.current = setFaceFix
  const authContext = useContext(AuthContext)
  const userModelSelection = useUserModelSelection()
  const isDesktop = useMediaQuery("(min-width: 768px)")
  const [isSymmetric, setIsSymmetric] = useState(false)
  const isSymmetricRef = useRef(false)
  isSymmetricRef.current = isSymmetric
  const isDesktopRef = useRef(isDesktop)
  isDesktopRef.current = isDesktop

  const translate = useCallback(
    (descriptor: MessageDescriptor) => i18n._(descriptor),
    [i18n],
  )

  const [history, setHistory] = useState(() =>
    createHistory(
      loadCurrentStudioScene(localStorage) ??
        createSceneFromPreset(
          studioScenePresets.find((preset) => preset.id === "classroom") ??
            studioScenePresets[0],
          (descriptor) => i18n._(descriptor),
        ),
    ),
  )
  const scene = history.present

  const [tool, setTool] = useState<StudioTool>("translate")
  const [viewMode, setViewMode] = useState<StudioViewMode>("model")
  const [joint, setJoint] = useState<PoseJoint | null>(null)
  /** 制御点を出している髪の房（デッサン人形） */
  const [hairTuftId, setHairTuftId] = useState<string | null>(null)
  const [penColor, setPenColor] = useState(studioPenColors[0])
  const [penWidth, setPenWidth] = useState(studioPenWidths[1])
  const [draft, setDraft] = useState<StudioStroke | null>(null)
  const [selectedImageId, setSelectedImageId] = useState<string | null>(null)
  const [frame, setFrame] = useState<StudioFrameRect>({
    left: 0,
    top: 0,
    width: 1,
    height: 1,
  })
  const [loadingCount, setLoadingCount] = useState(0)
  const [isEngineReady, setIsEngineReady] = useState(false)
  const [loadError, setLoadError] = useState(false)
  const [previews, setPreviews] = useState<StudioPreviews>(emptyPreviews)
  const [sheetTab, setSheetTab] = useState<StudioSheetTab>("character")
  const [sheetHeight, setSheetHeight] = useState<StudioSheetHeight>("collapsed")
  const lastHandleTapRef = useRef(0)
  /** PC の左のメニューで開いている項目（null で閉じる） */
  const [section, setSection] = useState<StudioSection | null>(null)
  const [storedFidelity, setFidelity] = useLocalStorage<number>(
    "generation-studio-fidelity",
    defaultStudioFidelity,
  )
  const fidelity = toStudioFidelity(storedFidelity)
  const [drawStrength, setDrawStrength] = useLocalStorage<StudioDrawStrength>(
    "generation-studio-draw-strength",
    "normal",
  )
  const [guideMode, setGuideMode] = useLocalStorage<StudioGuideModeValue>(
    "generation-studio-guide-mode",
    "pose-depth",
  )
  // 生成ページ以外で終わった生成の赤丸から来たときは、履歴（最新が一番上）を最初から開く
  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  useEffect(() => {
    if (shouldOpenGenerationHistoryNow("studio")) setIsHistoryOpen(true)
  }, [])
  const [historyRating, setHistoryRating] = useState(-1)
  const [historyProtect, setHistoryProtect] = useState(-1)
  const [isHistoryEditMode, setIsHistoryEditMode] = useState(false)
  /** 生成を頼んだときのシーンとサムネ（タスクの nanoid が返ったら結び付けて保存する） */
  const captureRef = useRef<{
    sceneJson: string
    thumbnail: Promise<string | null>
    at: number
  } | null>(null)
  /** 履歴から開こうとしているシーン（確認ダイアログの間だけ） */
  const [restoreTarget, setRestoreTarget] = useState<StudioScene | null>(null)
  /** 履歴の「もっとポーズ通りに」で復元したシーン（確認のあと、忠実さを上げて生成する） */
  const [retryTarget, setRetryTarget] = useState<StudioScene | null>(null)
  const generateRef = useRef<() => Promise<void>>(async () => {})
  const studioCost = useStudioGenerationCost()
  const retryPlan = findMoreFaithfulRetry(fidelity)
  const [isRandomOpen, setIsRandomOpen] = useState(false)
  /** 「AIで構図」で作ったシーン（今のシーンを置き換える前に確認する） */
  const [composeTarget, setComposeTarget] = useState<StudioScene | null>(null)
  /** 選んだ物の頭の上（浮かぶツールバー・吹き出しの位置） */
  const [anchor, setAnchor] = useState<{
    x: number
    y: number
    width: number
    height: number
  } | null>(null)
  const anchorUpdateRef = useRef<() => void>(() => {})
  const [isGenerating, setIsGenerating] = useState(false)
  const [zoomUrl, setZoomUrl] = useState<string | null>(null)
  const [requestedAt, setRequestedAt] = useState<number | null>(null)
  const realGenerationStatus = useStudioGenerationStatus(requestedAt)
  // 開発中だけ: ?debugGen=1 で「生成中・順番待ち」の表示を強制する（本番ビルドでは消える）
  const generationStatus =
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).has("debugGen")
      ? {
          ...realGenerationStatus,
          isGenerating: true,
          percent: 40,
          label: "順番待ち 2番目",
          activeCount: 3,
        }
      : realGenerationStatus
  const [isLoginOpen, setIsLoginOpen] = useState(false)
  useEffect(() => {
    if (!authContext.isLoggedIn || !isLoginOpen) return
    setIsLoginOpen(false)
    toast(t`ログインしました。もう一度「生成」を押してください`)
  }, [authContext.isLoggedIn, isLoginOpen])
  /** 生成の設定を入れたあと、画面に反映されたら生成ボタンを押す */
  const [pendingSubmit, setPendingSubmit] = useState<{
    prompt: string
    image: string | null
    /** 画像から生成の元画像（無いときは空） */
    i2i: string
  } | null>(null)
  const [submitTarget, setSubmitTarget] = useState<HTMLDivElement | null>(null)

  const containerRef = useRef<HTMLDivElement>(null)
  const engineRef = useRef<StudioEngine | null>(null)
  const errorShownRef = useRef(false)

  const size = parseGenerationSize(context.config.sizeType)
  const aspect = size.width / size.height

  const controlNetUnsupportedLabel = findControlNetUnsupportedLabel({
    modelType: context.config.modelType,
    modelName: toDitCheckModelName({
      officialModelName: context.imageModels.find(
        (model) => model.id === context.config.modelId,
      )?.name,
      userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
    }),
  })

  const output = findStudioControlNetOutput({
    scene,
    isControlNetAvailable: controlNetUnsupportedLabel === null,
  })

  // 「描く」の線・写真を生成に使う方式（ライト以上は画像から生成、無料は線の ControlNet）
  const drawMode = findStudioDrawMode({
    hasDrawing: hasStudioDrawing(scene.layers),
    isPaid:
      context.currentPass?.type === "LITE" ||
      context.currentPass?.type === "STANDARD" ||
      context.currentPass?.type === "PREMIUM",
    modelType: context.config.modelType,
    isDit:
      findDitModelLabel(
        toDitCheckModelName({
          officialModelName: context.imageModels.find(
            (model) => model.id === context.config.modelId,
          )?.name,
          userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
        }),
      ) !== null,
    isControlNetAvailable: controlNetUnsupportedLabel === null,
  })

  // 「光をしっかり反映」: 光と影の付いた見本を元画像にして、光の向き・色を強く出す（ライト以上。既定オフ）
  const hasGenerationLights = findGenerationLights(scene).length > 0
  const isLightStrongAvailable =
    hasGenerationLights &&
    findStudioDrawMode({
      hasDrawing: true,
      isPaid:
        context.currentPass?.type === "LITE" ||
        context.currentPass?.type === "STANDARD" ||
        context.currentPass?.type === "PREMIUM",
      modelType: context.config.modelType,
      isDit:
        findDitModelLabel(
          toDitCheckModelName({
            officialModelName: context.imageModels.find(
              (model) => model.id === context.config.modelId,
            )?.name,
            userCheckpointBaseModel: userModelSelection.checkpoint?.baseModel,
          }),
        ) !== null,
      isControlNetAvailable: controlNetUnsupportedLabel === null,
    }) === "img2img"
  const [isLightStrong, setIsLightStrong] = useLocalStorage(
    "generation-studio-light-strong",
    false,
  )
  const isLightI2i = isLightStrongAvailable && isLightStrong

  const drawNote =
    drawMode === "img2img"
      ? t`描いた線・写真: 画像から生成で反映`
      : drawMode === "lineart"
        ? t`描いた線・写真: 線の形だけ反映`
        : null

  const selected = findLayer(scene, scene.selectedId)
  const peopleCount = countPeople(scene)
  const lightingNote = useLightingNote(
    findGenerationLights(scene),
    scene.camera.azimuth,
    findLightSubject(scene),
  )

  // ---------- 変更と履歴 ----------

  const update = useCallback(
    (
      updater: (current: StudioScene) => StudioScene,
      options?: { mergeKey?: string; isTransient?: boolean },
    ) => {
      setHistory((current) =>
        pushHistory(current, updater(current.present), options),
      )
    },
    [],
  )

  /** 元に戻す・やり直すときも、カメラは今のままにする（カメラの動きは履歴に入れていない） */
  const historyRef = useRef(history)
  historyRef.current = history
  const stepHistory = useCallback(
    (direction: "undo" | "redo") => {
      const current = historyRef.current
      const next =
        direction === "undo" ? undoHistory(current) : redoHistory(current)
      if (next === current) return
      setHistory({
        ...next,
        present: { ...next.present, camera: current.present.camera },
      })
      const kind = findChangeKind(current.present, next.present)
      const names: Record<StudioChangeKind, string> = {
        add: t`追加`,
        remove: t`削除`,
        move: t`移動・回転`,
        pose: t`ポーズ`,
        property: t`設定の変更`,
        none: t`変更`,
      }
      toast(
        direction === "undo"
          ? t`元に戻しました: ${names[kind]}`
          : t`やり直しました: ${names[kind]}`,
        { duration: 1500 },
      )
    },
    [t],
  )
  const undo = useCallback(() => stepHistory("undo"), [stepHistory])
  const redo = useCallback(() => stepHistory("redo"), [stepHistory])

  const changeLayer = useCallback(
    (
      id: string,
      updater: (layer: StudioLayer) => StudioLayer,
      mergeKey?: string,
    ) => {
      update((current) => updateLayer(current, id, updater), { mergeKey })
    },
    [update],
  )

  const changeCamera = useCallback(
    (camera: Partial<StudioCamera>, mergeKey?: string) => {
      update(
        (current) => ({
          ...current,
          camera: {
            ...current.camera,
            ...camera,
            target: { ...current.camera.target, ...camera.target },
          },
        }),
        { isTransient: true, mergeKey },
      )
    },
    [update],
  )

  const select = useCallback(
    (id: string | null) => {
      update(
        (current) =>
          current.selectedId === id ? current : { ...current, selectedId: id },
        {
          isTransient: true,
        },
      )
    },
    [update],
  )

  // ---------- 3D の画面 ----------

  useEffect(() => {
    let isCancelled = false
    importWithoutReload(
      () =>
        import(
          "~/routes/($lang).generation_.studio/components/studio-engine.client"
        ),
    )
      .then((module) => {
        if (isCancelled || containerRef.current === null) return
        engineRef.current = module.createStudioEngine(containerRef.current, {
          onSelect: (id) => select(id),
          onTransform: (id, transform, isEnd) => {
            update(
              (current) =>
                updateLayer(current, id, (layer) =>
                  layer.kind === "person"
                    ? { ...layer, transform }
                    : layer.kind === "object"
                      ? {
                          ...layer,
                          // 小物は下にある机・棚の上面に乗せる（ドラッグ中も）
                          transform: snapToSurface(current, layer, transform),
                        }
                      : layer,
                ),
              { mergeKey: `transform:${id}` },
            )
            if (isEnd) setHistory((current) => sealHistory(current))
          },
          onLightChange: (id, light, isEnd) => {
            update(
              (current) =>
                updateLayer(current, id, (layer) =>
                  layer.kind === "light" ? { ...layer, light } : layer,
                ),
              { mergeKey: `light-move:${id}` },
            )
            if (isEnd) setHistory((current) => sealHistory(current))
          },
          onChangeCamera: (camera) =>
            update((current) => ({ ...current, camera }), {
              isTransient: true,
            }),
          onSelectJoint: (_id, nextJoint) => setJoint(nextJoint),
          // 手首のハンドルをダブルタップしたときだけ手の編集を開く（1 回のタップでは何も開かない）
          onTapHandle: (_id, tapped) => {
            if (!tapped.endsWith("LowerArm")) return
            const now = Date.now()
            if (now - lastHandleTapRef.current > 450) {
              lastHandleTapRef.current = now
              return
            }
            lastHandleTapRef.current = 0
            if (isDesktopRef.current) setSection("detail")
            else {
              setSheetTab("detail")
              setSheetHeight("half")
            }
            window.setTimeout(
              () => window.dispatchEvent(new Event("studio:open-hands")),
              120,
            )
          },
          onMoveHairPoint: (id, tuftId, index, point, isEnd) => {
            update(
              (current) =>
                updateLayer(current, id, (layer) => {
                  if (layer.kind !== "person" || layer.hair === undefined)
                    return layer
                  return {
                    ...layer,
                    hair: {
                      ...layer.hair,
                      tufts: layer.hair.tufts.map((tuft) =>
                        tuft.id === tuftId
                          ? moveTuftPoint(tuft, index, point)
                          : tuft,
                      ),
                    },
                  }
                }),
              { mergeKey: `hair:${id}:${tuftId}` },
            )
            if (isEnd) setHistory((current) => sealHistory(current))
          },
          onRotateJoint: (id, rotatedJoint, delta, dragKey) => {
            update(
              (current) =>
                updateLayer(current, id, (layer) => {
                  if (layer.kind !== "person") return layer
                  const rotation = layer.pose[rotatedJoint]
                  return {
                    ...layer,
                    // 関節の動く範囲に収める（対称なら反対側も左右反転して同じだけ）
                    pose: setJointRotationOn(
                      layer.pose,
                      rotatedJoint,
                      {
                        ...rotation,
                        pitch: clampDegrees(rotation.pitch + delta.pitch),
                        roll: clampDegrees(rotation.roll + delta.roll),
                      },
                      isSymmetricRef.current,
                    ),
                  }
                }),
              { mergeKey: `bend:${id}:${dragKey ?? rotatedJoint}` },
            )
          },
          onMoveHip: (id, delta, dragKey) => {
            update(
              (current) =>
                updateLayer(current, id, (layer) =>
                  layer.kind === "person" ? moveLayerHip(layer, delta) : layer,
                ),
              { mergeKey: `hip:${id}:${dragKey}` },
            )
          },
          onLoadingChange: setLoadingCount,
          onFrameChange: setFrame,
          onRender: () => anchorUpdateRef.current(),
          onError: () => {
            if (errorShownRef.current) return
            errorShownRef.current = true
            toast(
              t`3D の素材を読み込めませんでした。通信を確かめて、画面を開き直してください`,
            )
          },
        })
        setIsEngineReady(true)
        // 開発中だけ: 確かめるスクリプトから骨格・奥行きの画像を作れるように
        if (import.meta.env.DEV) {
          ;(window as unknown as { studioEngine?: unknown }).studioEngine =
            engineRef.current
        }
      })
      .catch(() => setLoadError(true))
    return () => {
      isCancelled = true
      engineRef.current?.dispose()
      engineRef.current = null
    }
  }, [])

  useEffect(() => {
    if (!isEngineReady) return
    engineRef.current?.setScene(scene)
  }, [isEngineReady, scene])

  useEffect(() => {
    const engine = engineRef.current
    if (!isEngineReady || engine === null) return
    engine.setGizmoMode(
      tool === "translate" || tool === "rotate" || tool === "scale"
        ? tool
        : "select",
    )
    engine.setJointMode(tool === "pose", joint)
    engine.setInteractive(tool !== "pen" && tool !== "eraser")
  }, [isEngineReady, tool, joint])

  // 髪の房の制御点は、その人物を選んでいる間だけ出す
  const selectedLayerId = scene.selectedId
  useEffect(() => {
    if (!isEngineReady) return
    engineRef.current?.setHairEdit(
      hairTuftId !== null && selectedLayerId !== null
        ? { layerId: selectedLayerId, tuftId: hairTuftId }
        : null,
    )
  }, [isEngineReady, hairTuftId, selectedLayerId])

  useEffect(() => {
    setHairTuftId(null)
  }, [selectedLayerId])

  useEffect(() => {
    if (isEngineReady) engineRef.current?.setViewMode(viewMode)
  }, [isEngineReady, viewMode])

  useEffect(() => {
    if (isEngineReady) engineRef.current?.setAspect(aspect)
  }, [isEngineReady, aspect])

  useEffect(() => {
    if (isEngineReady) {
      engineRef.current?.setDepthOptions(
        findScene3dDepthStyle(context.config.modelType),
      )
    }
  }, [isEngineReady, context.config.modelType])

  // 今のシーンを自動でブラウザに保存する
  const saveWarnedRef = useRef(false)
  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (
        !saveCurrentStudioScene(localStorage, scene) &&
        !saveWarnedRef.current
      ) {
        saveWarnedRef.current = true
        toast(
          t`シーンをブラウザに保存できませんでした（容量が足りません）。背景の画像を外すと保存できることがあります`,
        )
      }
    }, 800)
    return () => window.clearTimeout(timer)
  }, [scene])

  // ---------- 見本（プレビュー） ----------

  const background =
    scene.layers.find((layer) => layer.kind === "background") ?? null
  const drawings = useMemo(
    () => splitDrawingLayers(scene.layers),
    [scene.layers],
  )

  useEffect(() => {
    if (!isEngineReady || loadingCount > 0) return
    let isCancelled = false
    const timer = window.setTimeout(async () => {
      const engine = engineRef.current
      if (engine === null) return
      const height = 160
      const width = Math.round(height * aspect)
      const pose = engine.renderPoseImage(width, height)
      const depth = engine.renderDepthImage(width, height)
      const canvas = (fill: string) => {
        const element = document.createElement("canvas")
        element.width = width
        element.height = height
        const ctx = element.getContext("2d")
        if (ctx) {
          ctx.fillStyle = fill
          ctx.fillRect(0, 0, width, height)
        }
        return { element, ctx }
      }
      // 表示（合成）: 背景 → 3D の下の描画 → 3D → 3D の上の描画
      const composite = await renderStudioComposite({
        engine,
        width,
        height,
        background,
        drawings,
      })
      // 領域: 人物ごとの範囲
      const region = canvas("#111318")
      if (region.ctx) {
        const colors = ["#ff5c8a", "#4fb3ff", "#6bdc6b", "#ffc94f", "#b98bff"]
        let index = 0
        for (const [, box] of engine.findScreenBoxes()) {
          region.ctx.fillStyle = colors[index % colors.length]
          region.ctx.fillRect(
            box.x0 * width,
            box.y0 * height,
            (box.x1 - box.x0) * width,
            (box.y1 - box.y0) * height,
          )
          index += 1
        }
      }
      // 線画ガイド: ラフとして使う描画（無ければ全部の描画）を白地に黒で
      const lineart = canvas("#ffffff")
      if (lineart.ctx) {
        const allDrawings = [...drawings.below, ...drawings.above]
        const rough = allDrawings.filter((layer) => layer.isRough)
        for (const layer of rough.length > 0 ? rough : allDrawings) {
          drawStrokes(lineart.ctx, width, height, layer.strokes, {
            color: "#111111",
          })
        }
      }
      if (isCancelled) return
      setPreviews({
        composite,
        pose,
        depth,
        region: region.element.toDataURL("image/png"),
        lineart: lineart.element.toDataURL("image/png"),
      })
    }, 600)
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
    }
  }, [
    isEngineReady,
    loadingCount,
    scene.layers,
    scene.camera,
    aspect,
    background,
    drawings,
  ])

  // ---------- 素材を置く ----------

  const addPerson = (
    characterId: StudioCharacterId,
    options: { keepSheet?: boolean } = {},
  ) => {
    if (peopleCount >= maxStudioPeople) {
      toast(t`人物は ${maxStudioPeople} 人まで置けます`)
      return
    }
    const people = scene.layers.filter((layer) => layer.kind === "person")
    const rightmost = people.reduce(
      (max, layer) =>
        layer.kind === "person"
          ? Math.max(max, layer.transform.position.x)
          : max,
      Number.NEGATIVE_INFINITY,
    )
    const model = findCharacterModel(characterId)
    update((current) =>
      addLayer(
        current,
        createPersonLayer({
          name: `${t`人物`} ${people.length + 1}`,
          characterId,
          position: {
            x: people.length === 0 ? current.camera.target.x : rightmost + 0.7,
            z: people.length === 0 ? current.camera.target.z : 0,
          },
          gender: model.gender,
          ...(isDollCharacter(characterId)
            ? {
                height: studioDollHeights[characterId],
                body: createStandardBody(),
                // 目・髪の無い人形（見た目は吹き出しの言葉で指定する）
                hair: createDefaultHair(),
              }
            : {}),
        }),
      ),
    )
    setTool("translate")
    if (!isDesktop && !options.keepSheet) setSheetHeight("collapsed")
  }

  const addObject = (objectId: string) => {
    const object = findStudioObject(objectId)
    if (object === null) return
    update((current) =>
      addLayer(
        current,
        createObjectLayer({
          name: toStudioObjectName(object, translate, i18n.locale),
          objectId,
          // 注視点の少し横（人物と重ならないように）。小物は机・棚の上面に乗せる
          position: placeOnNearestSurface(current, objectId, {
            x: Math.round((current.camera.target.x + 0.8) * 10) / 10,
            z: Math.round((current.camera.target.z - 0.3) * 10) / 10,
          }),
          prompt: object.tag,
          ...(object.procedural === "board"
            ? { board: { imageId: null, aspect: 1, isInControl: false } }
            : {}),
        }),
      ),
    )
    setTool("translate")
    if (!isDesktop) setSheetHeight("collapsed")
  }

  const addLight = () => {
    update((current) => {
      const index = countLights(current)
      const kind = index === 0 ? "sun" : "spot"
      const light = createDefaultLight(kind)
      // 人物の中心に当てる。2 本目以降は別の側から（左右交互）
      const target = findLightSubject(current)
      light.target = target
      // 画面に見える位置（カメラから見て左・右の斜め上）
      light.position = toDirectionPosition(
        index % 2 === 0 ? "left" : "right",
        {
          ...light,
          position: { x: target.x + 2.1, y: target.y + 0.8, z: target.z },
        },
        current.camera.azimuth,
        target,
      )
      return addLayer(
        current,
        createLightLayer(kind, `${t`光源`} ${index + 1}`, light),
      )
    })
    setTool("translate")
    if (!isDesktop) setSheetHeight("collapsed")
  }

  const addDrawing = () => {
    update((current) =>
      addLayer(
        current,
        createDrawingLayer({
          name: `${t`描画`} ${current.layers.filter((layer) => layer.kind === "drawing").length + 1}`,
          camera: current.camera,
        }),
      ),
    )
    setTool("pen")
    if (!isDesktop) setSheetHeight("collapsed")
  }

  const pickBackground = async (file: File) => {
    try {
      const imageDataUrl = await readImageFile(file)
      update((current) => {
        const existing = current.layers.find(
          (layer) => layer.kind === "background",
        )
        if (existing) {
          return updateLayer(current, existing.id, (layer) =>
            layer.kind === "background" ? { ...layer, imageDataUrl } : layer,
          )
        }
        const layer = {
          ...createBackgroundLayer({ name: t`背景` }),
          imageDataUrl,
        }
        return addLayer(current, layer)
      })
    } catch {
      toast(t`画像を読み込めませんでした`)
    }
  }

  const applyPreset = (presetId: string) => {
    const preset = studioScenePresets.find((item) => item.id === presetId)
    if (preset === undefined) return
    if (
      scene.layers.length > 0 &&
      !window.confirm(
        t`今のシーンを「${translate(preset.label)}」に置き換えます。よろしいですか？（元に戻すで戻せます）`,
      )
    ) {
      return
    }
    update(() => createSceneFromPreset(preset, translate))
    if (!isDesktop) setSheetHeight("collapsed")
  }

  const addStroke = (stroke: StudioStroke) => {
    update((current) => {
      const target = findLayer(current, current.selectedId)
      if (target?.kind === "drawing" && !target.isLocked) {
        return updateLayer(current, target.id, (layer) =>
          layer.kind === "drawing"
            ? { ...layer, strokes: [...layer.strokes, stroke] }
            : layer,
        )
      }
      // 描画レイヤーを選んでいなければ、新しく作って描く
      const layer = createDrawingLayer({
        name: `${t`描画`} ${current.layers.filter((item) => item.kind === "drawing").length + 1}`,
        camera: current.camera,
      })
      return addLayer(current, { ...layer, strokes: [stroke] })
    })
  }

  /** 選んでいる描画レイヤーの写真 */
  const drawingImages =
    selected?.kind === "drawing" ? (selected.images ?? []) : []
  const selectedImage =
    drawingImages.find((image) => image.id === selectedImageId) ?? null

  /** 選んでいる描画レイヤーの写真を変える（無ければ何もしない） */
  const changeDrawingImages = (
    change: (images: StudioDrawingImage[]) => StudioDrawingImage[],
    options?: { mergeKey?: string },
  ) => {
    update((current) => {
      const target = findLayer(current, current.selectedId)
      if (target?.kind !== "drawing") return current
      return updateLayer(current, target.id, (layer) =>
        layer.kind === "drawing"
          ? { ...layer, images: change(layer.images ?? []) }
          : layer,
      )
    }, options)
  }

  const patchImage = (image: StudioDrawingImage, isDrag = false) =>
    changeDrawingImages(
      (images) => images.map((item) => (item.id === image.id ? image : item)),
      isDrag ? { mergeKey: `drawing-image-${image.id}` } : undefined,
    )

  const insertDrawingImage = async (file: File) => {
    if (!file.type.startsWith("image/")) return
    const target = findLayer(scene, scene.selectedId)
    if (
      target?.kind === "drawing" &&
      (target.images?.length ?? 0) >= maxDrawingImages
    ) {
      toast(
        t`1 つの描画レイヤーに入れられる写真は ${maxDrawingImages} 枚までです`,
      )
      return
    }
    try {
      const read = await readDrawingImage(file)
      const image = createDrawingImage({
        naturalWidth: read.width,
        naturalHeight: read.height,
        frameWidth: frame.width,
        frameHeight: frame.height,
        index: target?.kind === "drawing" ? (target.images?.length ?? 0) : 0,
      })
      // 写真の中身は IndexedDB に入れ、シーンには ID だけ持たせる
      if (!(await putDrawingImage(image.id, read.src))) {
        toast(t`写真を保存できませんでした（空き容量を確認してください）`)
        return
      }
      update((current) => {
        const layer = findLayer(current, current.selectedId)
        if (layer?.kind === "drawing" && !layer.isLocked) {
          return updateLayer(current, layer.id, (item) =>
            item.kind === "drawing"
              ? { ...item, images: [...(item.images ?? []), image] }
              : item,
          )
        }
        const created = createDrawingLayer({
          name: `${t`描画`} ${current.layers.filter((item) => item.kind === "drawing").length + 1}`,
          camera: current.camera,
        })
        return addLayer(current, { ...created, images: [image] })
      })
      setSelectedImageId(image.id)
      setTool("select")
    } catch {
      toast(t`画像を読み込めませんでした`)
    }
  }

  const deleteDrawingImage = (id: string) => {
    changeDrawingImages((images) => images.filter((item) => item.id !== id))
    setSelectedImageId(null)
  }

  const duplicateDrawingImage = (id: string) => {
    const source = drawingImages.find((item) => item.id === id)
    if (source === undefined || drawingImages.length >= maxDrawingImages) return
    const copy = {
      ...source,
      id: createStudioId("image"),
      x: Math.min(1, source.x + 0.04),
      y: Math.min(1, source.y + 0.04),
    }
    changeDrawingImages((images) => [...images, copy])
    setSelectedImageId(copy.id)
  }

  const reorderDrawingImage = (id: string, to: "front" | "back") =>
    changeDrawingImages((images) => reorderImage(images, id, to))

  // 貼り付け（Ctrl/Cmd+V）と、画面へのドラッグ&ドロップで写真を入れる
  const insertDrawingImageRef = useRef(insertDrawingImage)
  insertDrawingImageRef.current = insertDrawingImage
  useEffect(() => {
    const onPaste = (event: ClipboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLElement &&
        (target.isContentEditable || /^(INPUT|TEXTAREA)$/.test(target.tagName))
      ) {
        return
      }
      const file = [...(event.clipboardData?.files ?? [])].find((item) =>
        item.type.startsWith("image/"),
      )
      if (file === undefined) return
      event.preventDefault()
      void insertDrawingImageRef.current(file)
    }
    window.addEventListener("paste", onPaste)
    return () => window.removeEventListener("paste", onPaste)
  }, [])

  const changeTool = (next: StudioTool) => {
    setTool(next)
    if (next === "pose") {
      setViewMode("model")
      // 人物を選んでいなければ、いちばん上の人物を選ぶ
      if (selected?.kind !== "person") {
        const person = scene.layers.find((layer) => layer.kind === "person")
        if (person) select(person.id)
        else toast(t`人物を置くと、関節を曲げられます`)
      }
    }
    if (next === "pen" || next === "eraser") setViewMode("model")
  }

  /** ペアポーズ: 2 人の姿勢・位置・向きを合わせ、全員が収まるようにカメラを合わせる */
  const pairTagsRef = useRef<Record<string, string>>({})
  const pairFirstRef = useRef<string | undefined>(undefined)
  /** 当てているペアポーズ（役の入れ替えチップ・ポーズ一覧の ⇄ のため） */
  const [pairState, setPairState] = useState<{
    id: string
    isSwapped: boolean
    firstId: string
    secondId: string
    /** チップを出した回（新しく当てるたびに増やして、閉じた・消えたあとも出し直す） */
    shownAt: number
  } | null>(null)
  const [isPairChipVisible, setIsPairChipVisible] = useState(false)
  const [pairAnchor, setPairAnchor] = useState<{ x: number; y: number } | null>(
    null,
  )
  const clearPair = () => {
    setPairState(null)
    setIsPairChipVisible(false)
  }
  const applyPair = (
    presetId: string,
    options: { swap?: boolean; keepFirst?: boolean } = {},
  ) => {
    const result = applyPairPreset(scene, presetId, pairTagsRef.current, {
      swap: options.swap,
      firstId: options.keepFirst ? pairFirstRef.current : undefined,
    })
    if (result.isFailed) {
      toast(t`2 人にできませんでした。人物の数が上限です`)
      return
    }
    pairTagsRef.current = result.tags
    pairFirstRef.current = result.firstId
    const ids = Object.keys(result.tags)
    setPairState({
      id: presetId,
      isSwapped: options.swap === true,
      firstId: result.firstId ?? ids[0],
      secondId: ids.find((id) => id !== result.firstId) ?? ids[1],
      shownAt: Date.now(),
    })
    setIsPairChipVisible(true)
    // 初めてのときだけ、役を入れ替えられることを知らせる
    if (localStorage.getItem(pairSwapHintKey) === null) {
      localStorage.setItem(pairSwapHintKey, "1")
      toast(t`役を入れ替えられます（⇄ を押す）`)
    }
    update(() => result.scene)
    if (result.adjusted > 0) toast(t`成人体型の人形に切り替えました`)
    window.setTimeout(() => fitCamera(), 200)
  }

  /** 役を入れ替える（同じ 2 人のまま、姿勢・位置・向きを交換） */
  const swapPair = () => {
    if (pairState === null) return
    applyPair(pairState.id, {
      swap: !pairState.isSwapped,
      keepFirst: true,
    })
  }

  // 役の入れ替えチップ: しばらく残して自動で消す。2 人でなくなったら外す
  useEffect(() => {
    if (!isPairChipVisible || pairState === null) return
    const timer = window.setTimeout(() => setIsPairChipVisible(false), 20000)
    return () => window.clearTimeout(timer)
  }, [isPairChipVisible, pairState])
  useEffect(() => {
    if (pairState === null) return
    const ids = new Set(scene.layers.map((layer) => layer.id))
    if (!ids.has(pairState.firstId) || !ids.has(pairState.secondId)) clearPair()
  }, [scene.layers, pairState])

  const fitCamera = () => {
    const bounds = engineRef.current?.findWorldBounds() ?? null
    if (bounds === null) return
    const fitting = findFittingCameraForBounds(bounds)
    // 35° の画角で合わせた距離なので、今の画角に直す
    const ratio =
      Math.tan((35 * Math.PI) / 360) /
      Math.tan((scene.camera.fov * Math.PI) / 360)
    changeCamera({ target: fitting.target, distance: fitting.distance * ratio })
  }

  // ---------- キーボード ----------

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const target = event.target
      if (
        target instanceof HTMLInputElement ||
        target instanceof HTMLTextAreaElement ||
        (target instanceof HTMLElement && target.isContentEditable)
      ) {
        return
      }
      if (event.key === "Escape" && selected) {
        select(null)
        return
      }
      const isMod = event.metaKey || event.ctrlKey
      if (isMod && event.key.toLowerCase() === "z") {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if (
        !isMod &&
        event.key.toLowerCase() === "h" &&
        selected?.kind === "person"
      ) {
        event.preventDefault()
        if (isDesktop) setSection("detail")
        else {
          setSheetTab("detail")
          setSheetHeight("half")
        }
        window.setTimeout(
          () => window.dispatchEvent(new Event("studio:open-hands")),
          120,
        )
        return
      }
      if (isMod && event.key.toLowerCase() === "y") {
        event.preventDefault()
        redo()
        return
      }
      if (isMod && event.key.toLowerCase() === "d" && selected) {
        event.preventDefault()
        update((current) => duplicateLayer(current, selected.id))
        return
      }
      if ((event.key === "Delete" || event.key === "Backspace") && selected) {
        event.preventDefault()
        update((current) => removeLayer(current, selected.id))
        return
      }
      if (isMod || event.altKey) return
      const tools: Record<string, StudioTool> = {
        v: "select",
        w: "translate",
        e: "rotate",
        r: "scale",
        p: "pose",
        b: "pen",
        x: "eraser",
      }
      const next = tools[event.key.toLowerCase()]
      if (next) changeTool(next)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  })

  // 生成のタスクが作られたら、控えたシーンを nanoid に結び付けて保存する
  useEffect(() => {
    const onSent = (event: Event) => {
      const detail = (event as CustomEvent<{ nanoids?: string[] }>).detail
      if (detail?.nanoids?.length) {
        setRequestedAt(Date.now())
        toast(t`生成を始めます`, {
          action: {
            label: t`履歴を見る`,
            onClick: () => setIsHistoryOpen(true),
          },
        })
      }
      const capture = captureRef.current
      if (!capture || !detail?.nanoids?.length) return
      if (Date.now() - capture.at > 5 * 60_000) return
      captureRef.current = null
      void capture.thumbnail.then((thumbnail) =>
        saveStudioTaskScenes(detail.nanoids ?? [], {
          sceneJson: capture.sceneJson,
          thumbnail,
        }),
      )
    }
    window.addEventListener("generation:task-sent", onSent)
    return () => window.removeEventListener("generation:task-sent", onSent)
  }, [])

  // 履歴（スタジオ・生成画面）から「このシーンを開く」が頼まれたら、確認してから復元する
  useEffect(() => {
    const request = async () => {
      const nanoid = sessionStorage.getItem(studioRestoreRequestKey)
      if (!nanoid) return
      sessionStorage.removeItem(studioRestoreRequestKey)
      const record = await getStudioTaskScene(nanoid)
      let restored: StudioScene | null = null
      try {
        restored = record
          ? parseStudioScene(JSON.parse(record.sceneJson))
          : null
      } catch {
        restored = null
      }
      if (restored === null) {
        toast(t`このシーンは、このブラウザに残っていません`)
        return
      }
      setIsHistoryOpen(false)
      if (sessionStorage.getItem(studioRetryFaithfulKey) === "1") {
        sessionStorage.removeItem(studioRetryFaithfulKey)
        setRetryTarget(restored)
        return
      }
      setRestoreTarget(restored)
    }
    void request()
    window.addEventListener("studio:restore-requested", request)
    return () => window.removeEventListener("studio:restore-requested", request)
  }, [t])

  // 構成の URL（/generation/recipe/:id → ?recipe=）から開いたときは、シーンと生成設定をそのまま入れる
  useEffect(() => {
    const search = new URLSearchParams(window.location.search)
    const id = search.get("recipe")
    if (!isGenerationRecipeId(id)) return
    // 作品ページの「この構成で生成」から来たときは Seed をランダム（-1）にする
    const isSeedRandom = search.get("seed") === "random"
    let isCancelled = false
    void (async () => {
      const recipe = await fetchGenerationRecipe(id)
      if (isCancelled) return
      const nextUrl = new URL(window.location.href)
      nextUrl.searchParams.delete("recipe")
      nextUrl.searchParams.delete("seed")
      window.history.replaceState(window.history.state, "", nextUrl)
      if (recipe === null) {
        toast(t`構成のURLを読み込めませんでした`)
        return
      }
      let restored: StudioScene | null = null
      try {
        restored = recipe.sceneJson
          ? parseStudioScene(JSON.parse(recipe.sceneJson))
          : null
      } catch {
        restored = null
      }
      const c = recipe.config
      // スタジオではプロンプトをシーン（人物の見た目・シーンの文章・光源）から作り直すので、保存した完成形のプロンプトは入れない
      localStorage.removeItem(addedPromptKey)
      localStorage.removeItem(addedLightingKey)
      localStorage.removeItem(studioAddedAngleKey)
      context.updateSettings(
        c.modelId,
        c.steps,
        c.modelType,
        c.sampler,
        c.scale,
        c.vae ?? "",
        restored !== null ? "" : c.prompt,
        c.negativePrompt,
        isSeedRandom ? -1 : c.seed,
        c.sizeType,
        c.clipSkip,
        null,
        null,
        null,
        null,
      )
      setRecipeScheduler(c.scheduler ?? null)
      // みんなのモデル（チェックポイント）で作った構成はそのモデルを選ぶ。公式モデルの構成なら今の選択を外す
      const checkpointId = c.userCheckpointModelId ?? null
      if (checkpointId === null) {
        if (userModelSelection.checkpoint) {
          userModelSelection.clearCheckpoint({ restore: false })
        }
      } else {
        try {
          const model = await fetchUserModel(checkpointId)
          if (model.kind === "CHECKPOINT" && model.status === "READY") {
            userModelSelection.selectCheckpoint(model)
          } else {
            toast(t`構成で使われたモデルは、いまは生成に使えません`)
          }
        } catch {
          toast(
            t`構成で使われたモデルを読み込めませんでした。削除された可能性があります`,
          )
        }
      }
      if (restored !== null) {
        const scene = restored
        update(() => scene)
      }
      toast(
        restored !== null
          ? t`構成のURLから、シーンと生成設定を読み込みました`
          : t`構成のURLから、生成設定を読み込みました`,
      )
    })()
    return () => {
      isCancelled = true
    }
  }, [])

  // ポーズ一覧ページ（/generation/poses）の「このポーズでスタジオを開く」（?pose=lib:<カテゴリ>/<番号>）。
  // 今のシーン（保存していたシーン・プリセット）の最初の人物に当てる。?recipe= のときは構成を優先する
  useEffect(() => {
    const id = parseStudioPoseParam(window.location.search)
    if (id === null) return
    let isCancelled = false
    void (async () => {
      const item = await loadStudioLibraryPose(id).catch(() => null)
      if (isCancelled) return
      const nextUrl = new URL(window.location.href)
      nextUrl.searchParams.delete("pose")
      window.history.replaceState(window.history.state, "", nextUrl)
      if (item === null) {
        toast(t`ポーズを読み込めませんでした`)
        return
      }
      update((current) =>
        applyStudioPoseToScene(current, item, (base) =>
          createPersonLayer({
            name: `${t`人物`} 1`,
            position: { x: base.camera.target.x, z: base.camera.target.z },
            gender: findCharacterModel("vroid-sample-girl").gender,
          }),
        ),
      )
      toast(t`ポーズ集のポーズを人物に当てました`)
    })()
    return () => {
      isCancelled = true
    }
  }, [])

  // ---------- 生成 ----------

  /** 「もっとポーズ通りに」: シーンを復元し、忠実さを 1 段上げて（最大なら seed を変えて）生成する */
  const runFaithfulRetry = () => {
    const next = retryTarget
    setRetryTarget(null)
    if (next === null) return
    update(() => next)
    setFidelity(retryPlan.level)
    if (retryPlan.shouldChangeSeed && context.config.seed !== -1) {
      context.updateSeed(Math.floor(Math.random() * 2_000_000_000))
    }
    // シーンと設定が画面・エンジンに反映されてから生成する
    window.setTimeout(() => {
      void generateRef.current()
    }, 700)
  }

  const generate = async () => {
    const engine = engineRef.current
    if (engine === null || isGenerating) return
    // ログインしていないときは、構図をそのままにログインの案内を出す
    // （構図はこのブラウザに保存してあるので、ログインのあとも同じ構図で続けられる）
    if (authContext.isNotLoggedIn) {
      setIsLoginOpen(true)
      return
    }
    if (authContext.isLoading) {
      toast(
        t`ログインの状態を確認しています。少し待ってからもう一度押してください`,
      )
      return
    }
    if (loadingCount > 0) {
      toast(
        t`3D の素材を読み込んでいます。少し待ってからもう一度押してください`,
      )
      return
    }
    const isBreakSupported = breakSupportedModelTypes.includes(
      context.config.modelType,
    )
    const order = engine.findScreenOrder()
    const people = findGenerationPeople(scene)
    const orderedPeople = order.flatMap((id) =>
      people.filter((person) => person.id === id),
    )
    const boxes = engine.findScreenBoxes()
    const promptResult = toStudioPrompt({
      people: orderedPeople,
      boxes: orderedPeople.map((person) => boxes.get(person.id) ?? null),
      sceneTags: [
        ...splitPromptTags(scene.sceneText ?? ""),
        ...findSceneTags(scene),
        ...splitPromptTags(scene.noteText ?? ""),
      ],
      isBreakSupported,
    })
    const angle = engine.findCameraAngle(
      selected?.kind === "person" ? selected.id : null,
    )
    const angleTags = angle !== null ? findCameraAngleTags(angle) : []

    const guide = findStudioGuideOutput({
      output,
      mode: guideMode,
      hasDepthLayer: scene.layers.some(isDepthLayer),
    })
    if (configBackupRef.current === null) {
      configBackupRef.current = takeStudioConfigBackup(context.config)
      // スタジオが書き換える ControlNet・画像から生成・サイズは、テキスト版の保存データに残さない
      setStudioPersistMask({
        ...pickStudioPersistMask(context.config),
        ...pickStudioPersistMask(
          findStudioRestoreTarget(configBackupRef.current),
        ),
      })
    }
    // 人物の顔が小さいので、コインが増えない範囲で大きく描かせ、顔の自動修正も入れる（離れるときに戻す）
    const sharpSizeType = findStudioSharpSizeType({
      sizeType: context.config.sizeType,
      modelType: context.config.modelType,
    })
    const outSize =
      sharpSizeType === null ? size : parseGenerationSize(sharpSizeType)
    if (sharpSizeType !== null) {
      sharpSizeTypeRef.current = sharpSizeType
      context.updateSizeType(sharpSizeType)
    }
    if (canUseStudioFaceFix(context.config.modelType) && !faceFix) {
      if (faceFixBackupRef.current === null) {
        faceFixBackupRef.current = faceFix
        // 離れ方によっては戻せないので、次に生成画面を開いたときに戻せるよう印を置く
        localStorage.setItem(studioFaceFixMarkerKey, "1")
      }
      setFaceFix(true)
    }
    // 描画（線・写真）を生成に使う: 画像から生成（元画像）か、線の ControlNet か
    const hasDrawing = hasStudioDrawing(scene.layers)
    if (hasDrawing && drawMode === "none") {
      toast(
        t`このモデルでは、描いた線・写真を生成に反映できません（画像から生成か ControlNet を使えるモデルを選んでください）`,
      )
    }
    const drawLayers = [...drawings.below, ...drawings.above]
    const lineControl = findStudioLineControlNet(context.config.modelType)
    const lineImage =
      drawMode === "lineart"
        ? await renderStudioLineImage({
            layers: drawLayers,
            width: outSize.width,
            height: outSize.height,
          })
        : null
    const lineGuide =
      lineImage !== null
        ? { depthImageDataUrl: lineImage, control: lineControl }
        : null
    const fidelityValues = findStudioFidelityValues(
      fidelity,
      context.config.modelType,
    )
    let image: string | null = null
    if (guide.main === "pose") {
      image = engine.renderPoseImage(outSize.width, outSize.height)
      const depthImage = engine.renderDepthImage(outSize.width, outSize.height)
      context.changeControlNetModuleAndModelAndImage(
        findControlNet3dModelName("pose", context.config.modelType),
        controlNetModuleWithoutPreprocess,
        image,
        null,
        findControlNet3dWeight(
          "pose",
          context.config.modelType,
          fidelityValues.poseWeight,
        ),
        fidelityValues.poseEnd,
      )
      // 骨格に奥行きを弱く添える（2 つ目の ControlNet。「ポーズだけ守る」では添えない）
      setScene3dDepthGuide(
        lineGuide !== null
          ? { poseImageDataUrl: image, ...lineGuide }
          : guide.withDepth
            ? {
                poseImageDataUrl: image,
                depthImageDataUrl: depthImage,
                control: findStudioDepthGuideControl(
                  fidelity,
                  context.config.modelType,
                ),
              }
            : null,
      )
    } else if (guide.main === "depth") {
      image = engine.renderDepthImage(outSize.width, outSize.height)
      context.changeControlNetModuleAndModelAndImage(
        findControlNet3dModelName("depth", context.config.modelType),
        controlNetModuleWithoutPreprocess,
        image,
        null,
        findControlNet3dWeight(
          "depth",
          context.config.modelType,
          fidelityValues.depthOnlyScale,
        ),
        findControlNet3dGuidanceEnd("depth", context.config.modelType),
      )
      setScene3dDepthGuide(
        lineGuide !== null ? { poseImageDataUrl: image, ...lineGuide } : null,
      )
    } else if (lineImage !== null) {
      // 人物・奥行きの素材が無いときは、線の ControlNet だけ使う
      image = lineImage
      context.changeControlNetModuleAndModelAndImage(
        lineControl.model,
        controlNetModuleWithoutPreprocess,
        lineImage,
        null,
        lineControl.weight,
        lineControl.guidanceEnd,
      )
      setScene3dDepthGuide(null)
    } else {
      context.changeControlNetModuleAndModelAndImage(
        null,
        null,
        null,
        null,
        null,
      )
      context.changeControlNetEnabled(false)
      setScene3dDepthGuide(null)
    }
    // 画像から生成（ライト以上）: 見本（3D + 描画）を元画像にする。描画が無いときは使わない
    let i2iImage = ""
    if (
      background?.kind === "background" &&
      background.photoComposite === true &&
      background.imageDataUrl
    ) {
      // 写真に合成: 背景の写真はそのまま残し、3D の人物の部分だけを描き直す（骨格・奥行きは人物だけ）
      i2iImage = await coverPhotoToSize(
        background.imageDataUrl,
        outSize.width,
        outSize.height,
      )
      const maskDataUrl = await renderSilhouetteMask(
        engine.renderModelImage(outSize.width, outSize.height),
        outSize.width,
        outSize.height,
      )
      context.changeI2iImageBase64(i2iImage)
      context.changeI2iDenoisingStrengthSize(photoCompositeDenoise)
      setPhotoComposite({
        enabled: true,
        photoDataUrl: i2iImage,
        maskDataUrl,
        fill: photoCompositeFill,
        options: null,
      })
    } else if (drawMode === "img2img" || isLightI2i) {
      clearPhotoComposite()
      i2iImage = await renderStudioComposite({
        engine,
        width: outSize.width,
        height: outSize.height,
        background,
        drawings,
      })
      context.changeI2iImageBase64(i2iImage)
      context.changeI2iDenoisingStrengthSize(studioDrawDenoise[drawStrength])
    } else if (context.config.i2iImageBase64) {
      clearPhotoComposite()
      context.changeI2iImageBase64("")
    }
    setScene3dRegions(promptResult.regions)

    // 前に足した部分を外し、アングルを入れ替えてから、人物・物の言葉を最後に足す（BREAK の後ろにアングルが入らないように）
    const previous = localStorage.getItem(addedPromptKey)
    const withoutPrevious = replaceCharacterPrompt({
      prompt: context.config.promptText,
      previous,
      next: "",
    })
    const withAngle = replaceCameraAngleTags(withoutPrevious, angleTags)
    // プロンプト欄で自分の書いた部分だけを出すため、足したアングルを覚えておく
    if (angleTags.length === 0) localStorage.removeItem(studioAddedAngleKey)
    else localStorage.setItem(studioAddedAngleKey, JSON.stringify(angleTags))
    // 光源から照明のタグを足す（前に足した分だけ入れ替える。書いた本文は変えない）
    const lightingTags = toLightingPrompt(
      findGenerationLights(scene),
      scene.camera.azimuth,
      findLightSubject(scene),
    ).tags
    let previousLighting: string[] = []
    try {
      const raw = JSON.parse(localStorage.getItem(addedLightingKey) ?? "[]")
      if (Array.isArray(raw)) previousLighting = raw.map(String)
    } catch {
      previousLighting = []
    }
    const withLighting = replaceLightingTags(
      withAngle,
      previousLighting,
      lightingTags,
    )
    if (withLighting.added.length === 0) {
      localStorage.removeItem(addedLightingKey)
    } else {
      localStorage.setItem(addedLightingKey, JSON.stringify(withLighting.added))
    }
    const prompt = replaceCharacterPrompt({
      prompt: withLighting.prompt,
      previous: null,
      next: promptResult.addition,
    })
    if (promptResult.addition === "") localStorage.removeItem(addedPromptKey)
    else localStorage.setItem(addedPromptKey, promptResult.addition)
    context.updatePrompt(prompt)
    // 日本語の文章（シーン・補足）があるときは、生成画面の「日本語で生成」と同じ仕組み（サーバー側で英語タグに変換）を使う
    if (
      /[^\u0000-\u007f]/.test(
        `${scene.sceneText ?? ""}${scene.noteText ?? ""}`,
      ) &&
      context.config.languageUsedForPrompt !== "jp"
    ) {
      context.changeLanguageUsedForPrompt("jp")
    }
    // 履歴から「シーンを開く」ために、シーンと小さいサムネを控えておく（失敗しても生成は続ける）
    try {
      const thumbWidth = 320
      const thumbHeight = Math.max(
        1,
        Math.round((thumbWidth * size.height) / Math.max(1, size.width)),
      )
      captureRef.current = {
        sceneJson: JSON.stringify(scene),
        thumbnail: toSceneThumbnail(
          engine.renderModelImage(thumbWidth, thumbHeight),
        ),
        at: Date.now(),
      }
    } catch {
      captureRef.current = null
    }
    setIsGenerating(true)
    setPendingSubmit({ prompt, image, i2i: i2iImage })
  }

  // スタジオを離れるときは、スタジオが入れた ControlNet・プロンプトをテキスト版の状態に戻す
  useEffect(() => {
    return () => {
      const backup = configBackupRef.current
      if (backup === null) return
      configBackupRef.current = null
      const target = findStudioRestoreTarget(backup)
      const current = contextRef.current
      current.changeControlNetModuleAndModelAndImage(
        target.controlNetModel,
        target.controlNetModule,
        target.controlNetImageBase64,
        target.controlNetMaskImageBase64,
        target.controlNetWeight,
        target.controlNetGuidanceEnd,
      )
      current.changeControlNetEnabled(target.controlNetEnabled === true)
      current.changeI2iImageBase64(target.i2iImageBase64)
      current.changeI2iDenoisingStrengthSize(target.i2iDenoisingStrengthSize)
      current.updatePrompt(target.promptText)
      // スタジオが大きくした大きさのままのときだけ戻す（そのあと自分で選んだ大きさは残す）
      if (
        sharpSizeTypeRef.current !== null &&
        current.config.sizeType === sharpSizeTypeRef.current
      ) {
        current.updateSizeType(target.sizeType)
      }
      if (faceFixBackupRef.current === false) setFaceFixRef.current(false)
      faceFixBackupRef.current = null
      localStorage.removeItem(studioFaceFixMarkerKey)
      setStudioPersistMask(null)
      sharpSizeTypeRef.current = null
      localStorage.removeItem(addedPromptKey)
      localStorage.removeItem(addedLightingKey)
      localStorage.removeItem(studioAddedAngleKey)
    }
  }, [])

  generateRef.current = generate

  // 設定が画面に反映されてから、生成ボタン（生成画面と同じ仕組み）を押す
  useEffect(() => {
    if (pendingSubmit === null) return
    if (context.config.promptText !== pendingSubmit.prompt) return
    if (
      context.config.controlNetImageBase64 !== pendingSubmit.image &&
      pendingSubmit.image !== null
    ) {
      return
    }
    if (context.config.i2iImageBase64 !== pendingSubmit.i2i) return
    setPendingSubmit(null)
    // setPendingSubmit(null) で再描画されても、このタイマーは止めない（止めると生成が始まらず、ボタンが押せないままになる）
    window.setTimeout(() => {
      setIsGenerating(false)
      const button = submitTarget?.querySelector<HTMLButtonElement>("button")
      if (!button) {
        toast(t`生成ボタンが見つかりません。画面を更新してください。`)
        return
      }
      if (button.disabled) {
        toast(t`いまは生成できません。少し待ってからお試しください。`)
        return
      }
      button.click()
      // 実際にタスクが作られたときの知らせ・進み具合は generation:task-sent / task-requested で出す（コイン不足などで止まったときは出さない）
    }, 50)
  }, [
    pendingSubmit,
    context.config.promptText,
    context.config.controlNetImageBase64,
    context.config.i2iImageBase64,
    submitTarget,
  ])

  // 設定が反映されないまま 5 秒たったら、押せない状態に戻して知らせる
  useEffect(() => {
    if (pendingSubmit === null) return
    const timer = window.setTimeout(() => {
      setPendingSubmit(null)
      setIsGenerating(false)
      toast(t`生成の準備ができませんでした。もう一度お試しください。`)
    }, 5000)
    return () => window.clearTimeout(timer)
  }, [pendingSubmit])

  // ---------- おまかせ ----------

  const applyRandom = () => {
    const previousPrompt = context.config.promptText
    const result = createRandomScene({ translate })
    update(() => result.scene)
    context.updatePrompt(result.prompt)
    setIsRandomOpen(false)
    setTool("translate")
    toast(t`おまかせで構図を作りました`, {
      action: {
        label: t`元に戻す`,
        onClick: () => {
          undo()
          context.updatePrompt(previousPrompt)
        },
      },
    })
  }

  // ---------- AIで構図 ----------

  const applyComposedScene = useCallback(
    (next: StudioScene) => {
      update(() => next)
      setTool("translate")
      toast(t`AIで構図を作りました。人物や家具は自由に動かせます`, {
        action: { label: t`元に戻す`, onClick: () => undo() },
      })
    },
    [update, undo, t],
  )

  /** 設計図からシーンを作る（追加の素材が入っていれば、先にそのカテゴリの一覧を読む） */
  const buildComposedScene = useCallback(
    async (blueprint: StudioComposeBlueprint) => {
      // 物の一覧と、ポーズ集から選ぶポーズ（説明タグに合うもの。読めなければプリセットのまま）を並べて読む
      const [, libraryPoses] = await Promise.all([
        loadStudioLibraryForIds(
          (blueprint.objects ?? []).map((item) => item.id),
        ),
        resolveComposeLibraryPoses(blueprint).catch(() => ({})),
      ])
      return createSceneFromBlueprint({
        blueprint,
        translate,
        aspect,
        locale: i18n.locale,
        libraryPoses,
      }).scene
    },
    [translate, aspect, i18n.locale],
  )

  /** スタジオの「AIで構図」: 今のシーンに人物・物があれば、置き換える前に確認する */
  const applyBlueprint = async (blueprint: StudioComposeBlueprint) => {
    const next = await buildComposedScene(blueprint)
    const hasContent = scene.layers.some(
      (layer) => layer.kind === "person" || layer.kind === "object",
    )
    if (hasContent) setComposeTarget(next)
    else applyComposedScene(next)
  }

  // 生成画面の「AIで構図」から来たときは、受け取った設計図でシーンを作る（元に戻すで前のシーンに戻せる）
  const composeFromEntryRef = useRef(false)
  useEffect(() => {
    if (composeFromEntryRef.current) return
    composeFromEntryRef.current = true
    const json = sessionStorage.getItem(studioComposeBlueprintKey)
    if (!json) return
    sessionStorage.removeItem(studioComposeBlueprintKey)
    void (async () => {
      try {
        const blueprint = JSON.parse(json) as StudioComposeBlueprint
        applyComposedScene(await buildComposedScene(blueprint))
      } catch {
        toast(
          t`構図を作れませんでした。少し書き方を変えるか、時間をおいてもう一度お試しください`,
        )
      }
    })()
  }, [applyComposedScene, buildComposedScene, t])

  // ---------- 浮かぶツールバー ----------

  const isFloatingVisible =
    selected !== null &&
    (selected.kind === "person" || selected.kind === "object") &&
    !selected.isLocked &&
    tool !== "pose" &&
    tool !== "pen" &&
    tool !== "eraser"

  useEffect(() => {
    anchorUpdateRef.current = () => {
      const engine = engineRef.current
      const container = containerRef.current
      // ペアの 2 人の間の上（役の入れ替えチップの位置）
      if (engine !== null && pairState !== null && isPairChipVisible) {
        const boxes = engine.findScreenBoxes()
        const one = boxes.get(pairState.firstId)
        const two = boxes.get(pairState.secondId)
        const nextPair =
          one && two
            ? {
                x: Math.round(
                  (Math.min(one.x0, two.x0) + Math.max(one.x1, two.x1)) / 2,
                ),
                y: Math.round(Math.min(one.y0, two.y0)),
              }
            : null
        setPairAnchor((current) =>
          current?.x === nextPair?.x && current?.y === nextPair?.y
            ? current
            : nextPair,
        )
      }
      if (!isFloatingVisible || engine === null || container === null) {
        setAnchor((current) => (current === null ? current : null))
        return
      }
      const point = engine.findScreenAnchor(scene.selectedId ?? "")
      if (point === null) {
        setAnchor((current) => (current === null ? current : null))
        return
      }
      const next = {
        x: Math.round(point.x),
        y: Math.round(point.y),
        width: container.clientWidth,
        height: container.clientHeight,
      }
      setAnchor((current) =>
        current !== null &&
        current.x === next.x &&
        current.y === next.y &&
        current.width === next.width &&
        current.height === next.height
          ? current
          : next,
      )
    }
    anchorUpdateRef.current()
  })

  // スマホ: 選んでもシートは開かない（浮かぶバーの「詳細」を押したときだけ開く）。選択を外したら「選択中」タブを戻す
  useEffect(() => {
    if (scene.selectedId !== null) return
    if (isDesktop) {
      if (section === "detail") setSection(null)
      return
    }
    if (sheetTab === "detail") {
      setSheetTab("character")
      setSheetHeight("collapsed")
    }
  }, [isDesktop, scene.selectedId, sheetTab, section])

  // ---------- 画面 ----------

  // 「ポーズ」を開いたとき、人物を選んでいなければ最初の人物を選ぶ（人物がいなければ 1 人追加する）
  const isPoseOpen = isDesktop
    ? section === "pose"
    : sheetHeight !== "collapsed" && sheetTab === "pose"
  const hasPoseTarget = selected?.kind === "person"
  useEffect(() => {
    if (!isPoseOpen || hasPoseTarget) return
    const first = scene.layers.find((layer) => layer.kind === "person")
    if (first) {
      select(first.id)
      return
    }
    addPerson(studioCharacterModels[0].id, { keepSheet: true })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isPoseOpen, hasPoseTarget])

  const openPose = () => {
    if (isDesktop) {
      setSection("pose")
      return
    }
    setSheetTab("pose")
    setSheetHeight((current) => (current === "collapsed" ? "half" : current))
  }

  const openDetail = () => {
    if (isDesktop) {
      setSection("detail")
      return
    }
    setSheetTab("detail")
    setSheetHeight((current) => (current === "collapsed" ? "half" : current))
  }

  const openHandsFromBar = () => {
    openDetail()
    window.setTimeout(
      () => window.dispatchEvent(new Event("studio:open-hands")),
      120,
    )
  }

  const jointDetail = (layer: StudioLayer) => (
    <StudioLayerDetail
      key={`detail-${layer.id}`}
      layer={layer}
      cameraAzimuth={scene.camera.azimuth}
      lightSubject={findLightSubject(scene)}
      onChange={(updater, mergeKey) => changeLayer(layer.id, updater, mergeKey)}
      isPoseTool={tool === "pose"}
      onTogglePoseTool={() =>
        changeTool(tool === "pose" ? "translate" : "pose")
      }
      selectedJoint={joint}
      onSelectJoint={setJoint}
      selectedTuftId={hairTuftId}
      onSelectTuft={setHairTuftId}
      onPickBackground={pickBackground}
      onRestoreCamera={(camera) => changeCamera(camera)}
      drawStrength={drawStrength}
      onChangeDrawStrength={setDrawStrength}
      isDrawImg2img={drawMode === "img2img"}
      isPersonLookHidden
    />
  )

  const detail = selected ? (
    selected.kind === "person" ? (
      <StudioPersonPanel
        key={selected.id}
        layer={selected}
        objects={scene.layers.filter(
          (layer): layer is StudioObjectLayer => layer.kind === "object",
        )}
        onChange={(updater, mergeKey) =>
          changeLayer(
            selected.id,
            (layer) => (layer.kind === "person" ? updater(layer) : layer),
            mergeKey,
          )
        }
        isPoseTool={tool === "pose"}
        onTogglePoseTool={() =>
          changeTool(tool === "pose" ? "translate" : "pose")
        }
        onApplyPair={applyPair}
        pair={
          pairState === null
            ? null
            : { id: pairState.id, isSwapped: pairState.isSwapped }
        }
        onClearPair={clearPair}
        selectedJoint={joint}
        onSelectJoint={setJoint}
        isSymmetric={isSymmetric}
        onChangeSymmetric={setIsSymmetric}
        jointDetail={jointDetail(selected)}
      />
    ) : (
      <StudioLayerDetail
        key={selected.id}
        layer={selected}
        cameraAzimuth={scene.camera.azimuth}
        lightSubject={findLightSubject(scene)}
        onChange={(updater, mergeKey) =>
          changeLayer(selected.id, updater, mergeKey)
        }
        isPoseTool={tool === "pose"}
        onTogglePoseTool={() =>
          changeTool(tool === "pose" ? "translate" : "pose")
        }
        selectedJoint={joint}
        onSelectJoint={setJoint}
        selectedTuftId={hairTuftId}
        onSelectTuft={setHairTuftId}
        onPickBackground={pickBackground}
        onRestoreCamera={(camera) => changeCamera(camera)}
        drawStrength={drawStrength}
        onChangeDrawStrength={setDrawStrength}
        isDrawImg2img={drawMode === "img2img"}
      />
    )
  ) : (
    <div className="space-y-2 rounded-xl border border-dashed p-4 text-center text-muted-foreground text-sm">
      <p>{t`3D の画面で人物や物を押すと、ここで設定を変えられます`}</p>
      <p className="text-xs">
        {t`人物を選ぶと、ポーズ・手・表情のプリセットが出ます`}
      </p>
    </div>
  )

  const layerPanel = (
    <StudioLayerPanel
      layers={scene.layers}
      selectedId={scene.selectedId}
      onSelect={(id) => {
        select(id)
        if (!isDesktop) openDetail()
      }}
      onToggleVisible={(id) =>
        changeLayer(id, (layer) => ({ ...layer, isVisible: !layer.isVisible }))
      }
      onToggleLock={(id) =>
        changeLayer(id, (layer) => ({ ...layer, isLocked: !layer.isLocked }))
      }
      onMove={(id, toIndex) =>
        update((current) => moveLayer(current, id, toIndex))
      }
      onDuplicate={(id) => update((current) => duplicateLayer(current, id))}
      onDelete={(id) => update((current) => removeLayer(current, id))}
      onShare={isStudioShareEnabled ? openLayerShare : undefined}
      onAddLight={addLight}
      isLightFull={countLights(scene) >= maxSceneLights}
    />
  )

  const assetPanel = (assetSection: "scene" | "person" | "object") => (
    <StudioAssetPanel
      section={assetSection}
      peopleCount={peopleCount}
      onApplyPreset={applyPreset}
      onAddPerson={addPerson}
      onAddObject={addObject}
      onAddDrawing={addDrawing}
      onAddLight={addLight}
      isLightFull={countLights(scene) >= maxSceneLights}
      onPickBackground={pickBackground}
    />
  )

  const cameraPanel = (
    <StudioCameraPanel
      camera={scene.camera}
      onChange={changeCamera}
      onFit={fitCamera}
    />
  )

  const previewStrip = (
    <StudioPreviewStrip
      previews={previews}
      viewMode={viewMode}
      aspect={aspect}
      onChangeViewMode={setViewMode}
    />
  )

  const people = scene.layers.filter(
    (layer): layer is StudioPersonLayer => layer.kind === "person",
  )
  const guides = normalizeGuides(people[0]?.guides)
  const changeAllGuides = (patch: Partial<typeof guides>) =>
    update((current) => ({
      ...current,
      layers: current.layers.map((layer) =>
        layer.kind === "person"
          ? { ...layer, guides: { ...normalizeGuides(layer.guides), ...patch } }
          : layer,
      ),
    }))

  const drawPanel = (
    <StudioDrawPanel
      tool={tool === "pen" || tool === "eraser" ? tool : null}
      onChangeTool={(next) => changeTool(next ?? "translate")}
      penColor={penColor}
      onChangePenColor={setPenColor}
      penWidth={penWidth}
      onChangePenWidth={setPenWidth}
      onAddDrawing={addDrawing}
      onPickBackground={pickBackground}
      onInsertImage={insertDrawingImage}
      images={drawingImages}
      frameAspect={frame.width / Math.max(1, frame.height)}
      selectedImage={selectedImage}
      onSelectImage={setSelectedImageId}
      onChangeImage={(image) => patchImage(image, true)}
      onDeleteImage={deleteDrawingImage}
      onDuplicateImage={duplicateDrawingImage}
      onReorderImage={reorderDrawingImage}
    />
  )

  const settingsPanel = (
    <StudioSettingsPanel
      isGridVisible={scene.grid.isVisible}
      onToggleGrid={() =>
        update((current) => ({
          ...current,
          grid: { ...current.grid, isVisible: !current.grid.isVisible },
        }))
      }
      isSnap={scene.grid.isSnap}
      onToggleSnap={() =>
        update((current) => ({
          ...current,
          grid: { ...current.grid, isSnap: !current.grid.isSnap },
        }))
      }
      isGuideVisible={guides.visible}
      onToggleGuide={() => changeAllGuides({ visible: !guides.visible })}
      guideOpacity={guides.opacity}
      onChangeGuideOpacity={(value) => changeAllGuides({ opacity: value })}
      camera={cameraPanel}
    />
  )

  const guidePanel = (
    <StudioGuideMode
      mode={guideMode}
      onChangeMode={setGuideMode}
      fidelity={fidelity}
      onChangeFidelity={setFidelity}
      output={output}
      controlNetUnsupportedLabel={controlNetUnsupportedLabel}
      more={
        <details className="group rounded-lg border">
          <summary className="cursor-pointer list-none px-3 py-2 text-muted-foreground text-xs">
            {t`詳しく（生成に渡す画像・レイヤーごとの設定）`}
          </summary>
          <div className="space-y-2 border-t p-2">
            {previewStrip}
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              {t`レイヤーごとの「領域・奥行き・参照画像」は、そのレイヤーを選んで「詳しく」の中で変えられます`}
            </p>
          </div>
        </details>
      }
    />
  )

  const floatingTool: StudioGizmoTool | null =
    tool === "translate" || tool === "rotate" || tool === "scale" ? tool : null

  const isDrawingTool = tool === "pen" || tool === "eraser"
  const viewModeLabels: Record<StudioViewMode, string> = {
    model: t`見た目`,
    pose: t`ポーズ`,
    depth: t`奥行き`,
    region: t`領域`,
  }

  const viewport = (
    <div
      className="absolute inset-0 overflow-hidden bg-[#1b1d24]"
      onDragOver={(event) => {
        if ([...event.dataTransfer.types].includes("Files")) {
          event.preventDefault()
        }
      }}
      onDrop={(event) => {
        const file = [...event.dataTransfer.files].find((item) =>
          item.type.startsWith("image/"),
        )
        if (file === undefined) return
        event.preventDefault()
        void insertDrawingImage(file)
      }}
    >
      {/* 背景（色・画像）は 3D の画面の後ろ */}
      {background?.kind === "background" &&
        background.isVisible &&
        viewMode === "model" && (
          <>
            <div
              className="absolute inset-0"
              style={{ backgroundColor: background.color }}
            />
            {background.imageDataUrl && (
              <img
                src={background.imageDataUrl}
                alt=""
                className="pointer-events-none absolute object-cover"
                style={{
                  left: frame.left,
                  top: frame.top,
                  width: frame.width,
                  height: frame.height,
                  opacity: background.opacity,
                  mixBlendMode:
                    background.blend === "normal"
                      ? undefined
                      : background.blend,
                }}
              />
            )}
          </>
        )}
      {viewMode === "model" &&
        drawings.below.map((layer) => (
          <StudioDrawingCanvas
            key={layer.id}
            layer={layer}
            frame={frame}
            draft={layer.id === scene.selectedId ? draft : null}
          />
        ))}
      <div ref={containerRef} className="absolute inset-0" />
      {viewMode === "model" &&
        drawings.above.map((layer) => (
          <StudioDrawingCanvas
            key={layer.id}
            layer={layer}
            frame={frame}
            draft={layer.id === scene.selectedId ? draft : null}
          />
        ))}
      {/* 描画レイヤーを選ばずに描き始めたときの線 */}
      {draft !== null && selected?.kind !== "drawing" && (
        <StudioDrawingCanvas
          layer={createDrawingLayer({ name: "", camera: null })}
          frame={frame}
          draft={draft}
        />
      )}
      {/* 生成する画像の枠（外を暗くする） */}
      <div
        className="pointer-events-none absolute rounded-sm border border-white/25"
        style={{
          left: frame.left,
          top: frame.top,
          width: frame.width,
          height: frame.height,
          boxShadow: "0 0 0 9999px rgba(10, 12, 18, 0.3)",
        }}
      />
      {!isDrawingTool && selected?.kind === "drawing" && !selected.isLocked && (
        <StudioDrawingImages
          frame={frame}
          images={drawingImages}
          selectedId={selectedImageId}
          onSelect={setSelectedImageId}
          onChange={(image) => patchImage(image, true)}
        />
      )}
      {isDrawingTool && (
        <StudioDrawingInput
          frame={frame}
          tool={tool === "eraser" ? "eraser" : "pen"}
          color={penColor}
          width={penWidth}
          onDraft={setDraft}
          onStroke={addStroke}
        />
      )}
      {selected !== null && isDesktop && (
        <div
          className="absolute top-2 left-1/2 z-10 flex max-w-[60%] -translate-x-1/2 items-center gap-1.5 rounded-full bg-fuchsia-600/90 py-0.5 pr-0.5 pl-3 text-white text-xs shadow"
          data-testid="studio-selection-label"
        >
          <span className="truncate font-semibold">
            {t`選択中`}: {selected.name}
          </span>
          <button
            type="button"
            onClick={() => select(null)}
            className="flex h-11 shrink-0 items-center gap-1 rounded-full bg-white/20 px-3 hover:bg-white/30"
            data-testid="studio-deselect-desktop"
          >
            <XIcon className="size-4" />
            {t`選択を外す`}
          </button>
        </div>
      )}
      {isPairChipVisible && pairState !== null && (
        <div
          className={cn(
            "pointer-events-none absolute z-20 flex -translate-x-1/2 justify-center",
            isDesktop || pairAnchor === null ? "" : "",
          )}
          style={
            isDesktop && pairAnchor !== null
              ? {
                  left: Math.min(
                    Math.max(pairAnchor.x, 90),
                    (anchor?.width ?? 9999) - 90,
                  ),
                  top: Math.max(52, pairAnchor.y - 48),
                }
              : { left: "50%", top: "7.5rem" }
          }
          data-testid="studio-pair-chip"
        >
          <div className="pointer-events-auto flex items-center rounded-full bg-fuchsia-600 text-white shadow-lg ring-2 ring-white/70">
            <button
              type="button"
              onClick={swapPair}
              className="flex h-11 items-center gap-1.5 pr-2 pl-4 font-semibold text-sm"
              data-testid="studio-pair-chip-swap"
            >
              <span className="text-base">⇄</span>
              {t`役を入れ替え`}
            </button>
            <button
              type="button"
              onClick={() => setIsPairChipVisible(false)}
              aria-label={t`閉じる`}
              className="flex size-11 items-center justify-center rounded-full hover:bg-white/20"
            >
              <XIcon className="size-4" />
            </button>
          </div>
        </div>
      )}
      {isFloatingVisible && anchor !== null && selected !== null && (
        <StudioFloatingToolbar
          anchor={anchor}
          bounds={anchor}
          isCompact={!isDesktop}
          name={selected.name}
          onOpenHands={
            selected.kind === "person" ? openHandsFromBar : undefined
          }
          onOpenDetail={openDetail}
          onOpenPose={openPose}
          onDeselect={() => select(null)}
          onSwapPair={
            pairState !== null &&
            (selected.id === pairState.firstId ||
              selected.id === pairState.secondId)
              ? swapPair
              : undefined
          }
          tool={floatingTool}
          onChangeTool={changeTool}
          onDuplicate={() =>
            update((current) => duplicateLayer(current, selected.id))
          }
          onDelete={() =>
            update((current) => removeLayer(current, selected.id))
          }
          isVisible={selected.isVisible}
          onToggleVisible={() =>
            changeLayer(selected.id, (layer) => ({
              ...layer,
              isVisible: !layer.isVisible,
            }))
          }
          isBubbleHidden={
            scene.isBubbleHidden === true ||
            (selected.kind === "person" && selected.isBubbleClosed === true)
          }
          onToggleBubble={() =>
            update((current) => {
              const isHidden =
                current.isBubbleHidden === true ||
                (selected.kind === "person" && selected.isBubbleClosed === true)
              return {
                ...updateLayer(current, selected.id, (layer) =>
                  layer.kind === "person"
                    ? { ...layer, isBubbleClosed: false }
                    : layer,
                ),
                isBubbleHidden: !isHidden,
              }
            })
          }
          bubble={
            selected.kind === "person" &&
            !isDesktop &&
            selected.isBubbleClosed !== true
              ? {
                  onClose: () =>
                    changeLayer(selected.id, (layer) =>
                      layer.kind === "person"
                        ? { ...layer, isBubbleClosed: true }
                        : layer,
                    ),
                  prompt: selected.prompt,
                  onChangePrompt: (prompt, mergeKey) =>
                    changeLayer(
                      selected.id,
                      (layer) => ({ ...layer, prompt }),
                      mergeKey ? `prompt:${selected.id}` : undefined,
                    ),
                  onOpenDetail: openDetail,
                }
              : undefined
          }
        />
      )}
      {(loadingCount > 0 || !isEngineReady) && !loadError && (
        <div className="pointer-events-none absolute bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-black/60 px-3 py-1 text-white text-xs">
          <Loader2Icon className="size-3.5 animate-spin" />
          {t`3D の素材を読み込んでいます`}
        </div>
      )}
      {loadError && (
        <div className="absolute inset-0 flex items-center justify-center p-6 text-center text-sm text-white">
          {t`3D の画面を開けませんでした。お使いのブラウザが WebGL に対応しているか確かめてください`}
        </div>
      )}
      {tool === "pose" && (
        <div className="absolute bottom-20 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/70 py-1 pr-1 pl-3 text-white text-xs">
          {t`手足（白い点）をドラッグして曲げます`}
          <button
            type="button"
            onClick={() => changeTool("translate")}
            className="rounded-full bg-white px-2.5 py-1 text-neutral-900"
          >
            {t`終わる`}
          </button>
        </div>
      )}
      <StudioResultCard
        finishedAt={generationStatus.finishedAt}
        onOpenHistory={() => setIsHistoryOpen(true)}
        onZoom={setZoomUrl}
      />
      <StudioOnboarding isCompact={!isDesktop} />
    </div>
  )

  // ---------- 公開・みんなのシーン（utils/studio-share.ts） ----------

  const [shareTarget, setShareTarget] = useState<{
    layerId: string | null
    kinds: StudioShareKind[]
  } | null>(null)
  const [isBrowserOpen, setIsBrowserOpen] = useState(false)
  const [initialSharedNanoid, setInitialSharedNanoid] = useState<string | null>(
    null,
  )

  // 検索ページの「スタジオで開く」（/generation/studio?scene=xxx）
  useEffect(() => {
    const nanoid = new URLSearchParams(window.location.search).get("scene")
    if (!isStudioShareEnabled) return
    if (nanoid === null || !/^[0-9A-Za-z_-]{1,32}$/.test(nanoid)) return
    setInitialSharedNanoid(nanoid)
    setIsBrowserOpen(true)
  }, [])

  // レイヤーの一覧（上で作る）から呼ぶので関数宣言にする
  function openLayerShare(id: string) {
    const layer = scene.layers.find((item) => item.id === id)
    if (layer)
      setShareTarget({ layerId: id, kinds: toShareKindsForLayer(layer) })
  }

  /** サムネイル（今の画面: 背景 → 3D の下の描画 → 3D → 3D の上の描画。長い辺 640px） */
  const captureThumbnail = async () => {
    const engine = engineRef.current
    if (engine === null) return null
    const width = aspect >= 1 ? 640 : Math.round(640 * aspect)
    const height = aspect >= 1 ? Math.round(640 / aspect) : 640
    const element = document.createElement("canvas")
    element.width = width
    element.height = height
    const ctx = element.getContext("2d")
    if (ctx === null) return null
    const bg =
      background?.kind === "background" && background.isVisible
        ? background
        : null
    ctx.fillStyle = bg ? bg.color : "#1f2430"
    ctx.fillRect(0, 0, width, height)
    if (bg?.imageDataUrl) {
      ctx.globalAlpha = bg.opacity
      drawCover(ctx, await loadImage(bg.imageDataUrl), width, height)
      ctx.globalAlpha = 1
    }
    await preloadDrawingImages([...drawings.below, ...drawings.above])
    const drawLayer = (layer: (typeof drawings.above)[number]) => {
      const layerCanvas = document.createElement("canvas")
      layerCanvas.width = width
      layerCanvas.height = height
      const layerCtx = layerCanvas.getContext("2d")
      if (layerCtx === null) return
      drawDrawingLayer(layerCtx, width, height, layer)
      ctx.globalAlpha = layer.opacity
      ctx.globalCompositeOperation = toCompositeOperation(layer.blend)
      ctx.drawImage(layerCanvas, 0, 0)
      ctx.globalAlpha = 1
      ctx.globalCompositeOperation = "source-over"
    }
    drawings.below.forEach(drawLayer)
    ctx.drawImage(await loadImage(engine.renderModelImage(width, height)), 0, 0)
    drawings.above.forEach(drawLayer)
    return element.toDataURL("image/webp", 0.85)
  }

  const selectedLayer =
    scene.layers.find((layer) => layer.id === scene.selectedId) ?? null
  const dialogs = (
    <>
      <StudioShareDialog
        isOpen={shareTarget !== null}
        onOpenChange={(open) => {
          if (!open) setShareTarget(null)
        }}
        scene={scene}
        kinds={shareTarget?.kinds ?? ["SCENE"]}
        layerId={shareTarget?.layerId ?? null}
        captureThumbnail={captureThumbnail}
      />
      <StudioSharedBrowser
        isOpen={isBrowserOpen}
        onOpenChange={setIsBrowserOpen}
        initialNanoid={initialSharedNanoid}
        isPersonSelected={selectedLayer?.kind === "person"}
        onApply={(shared, mode) => {
          const result = applySharedStudioScene(scene, shared, mode)
          update(() => result.scene)
          if (result.skipped > 0) {
            toast(
              t`上限などで ${result.skipped} 個のレイヤーを入れられませんでした`,
            )
          }
        }}
      />
      <Dialog open={isLoginOpen} onOpenChange={setIsLoginOpen}>
        <DialogContent data-testid="studio-login-dialog">
          <DialogHeader>
            <DialogTitle>
              {t({ message: `ログイン`, context: "Login" })}
            </DialogTitle>
            <DialogDescription>
              {t`絵を作るにはログインが必要です。今の構図はこのブラウザに保存してあるので、ログインしたあとも同じ構図で続けられます。`}
            </DialogDescription>
          </DialogHeader>
          <LazyLoginDialogContent />
        </DialogContent>
      </Dialog>
      <Dialog
        open={zoomUrl !== null}
        onOpenChange={(open) => !open && setZoomUrl(null)}
      >
        <DialogContent className="max-w-3xl p-2">
          <DialogTitle className="sr-only">{t`生成結果`}</DialogTitle>
          {zoomUrl && (
            <img
              src={zoomUrl}
              alt=""
              className="max-h-[85vh] w-full object-contain"
            />
          )}
        </DialogContent>
      </Dialog>
      <Sheet open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <SheetContent
          side="right"
          className="w-full overflow-y-auto sm:max-w-2xl"
          data-testid="studio-history-panel"
        >
          <SheetHeader>
            <SheetTitle>{t`生成履歴`}</SheetTitle>
          </SheetHeader>
          {/* 生成画面と同じ履歴（生成中カード・結果・操作）をそのまま使う */}
          <div className="mt-4" data-testid="studio-history-list">
            <GenerationTaskListView
              rating={historyRating}
              protect={historyProtect}
              isEditMode={isHistoryEditMode}
              setRating={setHistoryRating}
              setProtect={setHistoryProtect}
              toggleEditMode={setIsHistoryEditMode}
              currentUserToken={context.config.currentUserToken ?? ""}
            />
          </div>
        </SheetContent>
      </Sheet>
      <AlertDialog
        open={restoreTarget !== null}
        onOpenChange={(open) => !open && setRestoreTarget(null)}
      >
        <AlertDialogContent data-testid="studio-restore-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t`このシーンを開きますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`今のシーンは置き換わります（「元に戻す」で戻せます）`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const next = restoreTarget
                setRestoreTarget(null)
                if (next) {
                  update(() => next)
                  toast(t`シーンを開きました`, {
                    action: { label: t`元に戻す`, onClick: () => undo() },
                  })
                }
              }}
            >
              {t`開く`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={retryTarget !== null}
        onOpenChange={(open) => !open && setRetryTarget(null)}
      >
        <AlertDialogContent data-testid="studio-retry-faithful-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t`もっとポーズ通りに生成しますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {retryPlan.shouldChangeSeed
                ? t`このシーンを開いて、ポーズの忠実さは「とても忠実」のまま、絵の出方（Seed）を変えて生成します。${studioCost.coins}コインかかります`
                : t`このシーンを開いて、ポーズの忠実さを 1 段上げて生成します。${studioCost.coins}コインかかります`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction onClick={runFaithfulRetry}>
              {t`生成する（${studioCost.coins}コイン）`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog
        open={composeTarget !== null}
        onOpenChange={(open) => !open && setComposeTarget(null)}
      >
        <AlertDialogContent data-testid="studio-ai-compose-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t`AIで作った構図に置き換えますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`今のシーンは置き換わります（「元に戻す」で戻せます）`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                const next = composeTarget
                setComposeTarget(null)
                if (next) applyComposedScene(next)
              }}
              data-testid="studio-ai-compose-apply"
            >
              {t`置き換える`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <AlertDialog open={isRandomOpen} onOpenChange={setIsRandomOpen}>
        <AlertDialogContent data-testid="studio-random-dialog">
          <AlertDialogHeader>
            <AlertDialogTitle>{t`おまかせで構図を作りますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`シーン・人物・ポーズ・カメラ・表情・プロンプトをランダムに組みます。今の構図は置き換わります（「元に戻す」で戻せます）`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction onClick={applyRandom}>
              {t`おまかせで作る`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )

  // 生成ボタン（生成画面と同じ仕組み）は隠しておき、「この構図で生成」で押す
  const hiddenSubmission = (
    <div className="hidden" aria-hidden="true">
      <div ref={setSubmitTarget} />
      <GenerationSubmissionView
        termsText={text}
        isComposerSubmit
        submitButtonTarget={submitTarget}
      />
    </div>
  )

  /** 制御画像（OpenPose・深度・線画・法線）を、今のカメラ・縦横比で PNG に保存する */
  const exportControlImage = (kind: StudioControlExportKind) => {
    const engine = engineRef.current
    if (engine === null) return
    const long = 1024
    const width = aspect >= 1 ? long : Math.round(long * aspect)
    const height = aspect >= 1 ? Math.round(long / aspect) : long
    const image =
      kind === "pose"
        ? engine.renderPoseImage(width, height)
        : kind === "depth"
          ? engine.renderDepthImage(width, height)
          : kind === "line"
            ? engine.renderLineImage(width, height)
            : engine.renderNormalImage(width, height)
    if (image === "") {
      toast(t`画像を作れませんでした`)
      return
    }
    const link = document.createElement("a")
    link.href = image
    link.download = `studio-${kind}-${width}x${height}.png`
    link.click()
    toast(t`${link.download} を保存しました`)
  }

  const sceneMenu = (
    <StudioSceneMenu
      onExportControl={exportControlImage}
      isCompact={!isDesktop}
      scene={scene}
      onLoad={(next) => update(() => next)}
      onNew={() => applyPreset("empty")}
      onPublish={
        isStudioShareEnabled
          ? () => setShareTarget({ layerId: null, kinds: ["SCENE"] })
          : undefined
      }
      onBrowse={isStudioShareEnabled ? () => setIsBrowserOpen(true) : undefined}
    />
  )

  const topBar = (
    <StudioTopBar
      isCompact={!isDesktop}
      canUndo={history.past.length > 0}
      canRedo={history.future.length > 0}
      onUndo={undo}
      onRedo={redo}
      onOpenHistory={() => setIsHistoryOpen(true)}
      sceneMenu={sceneMenu}
      aiCompose={
        <StudioAiComposeButton aspect={aspect} onComposed={applyBlueprint} />
      }
    />
  )

  const sectionTitles: Record<StudioSection, string> = {
    character: t`キャラを追加`,
    pose: t`ポーズ`,
    object: t`オブジェクトを追加`,
    scene: t`シーン・背景`,
    camera: t`カメラ`,
    draw: t`描く`,
    layers: t`レイヤー`,
    detail: selected ? selected.name : t`選んだものの設定`,
    settings: t`設定`,
  }

  const viewModeSwitch = (
    <div className="flex rounded-full bg-muted p-0.5 text-xs">
      {(["model", "pose", "depth"] as const).map((mode) => (
        <button
          key={mode}
          type="button"
          onClick={() => setViewMode(mode)}
          className={cn(
            "h-9 flex-1 rounded-full px-3",
            viewMode === mode
              ? "bg-violet-500 text-white"
              : "text-muted-foreground hover:bg-background/60",
          )}
        >
          {viewModeLabels[mode]}
        </button>
      ))}
    </div>
  )

  const poseSectionPanel =
    selected?.kind === "person" ? (
      <StudioPosePanel
        key={selected.id}
        layer={selected}
        people={scene.layers.filter(
          (layer): layer is StudioPersonLayer => layer.kind === "person",
        )}
        objects={scene.layers.filter(
          (layer): layer is StudioObjectLayer => layer.kind === "object",
        )}
        onSelectPerson={(id) => select(id)}
        onChange={(updater, mergeKey) =>
          changeLayer(
            selected.id,
            (layer) => (layer.kind === "person" ? updater(layer) : layer),
            mergeKey,
          )
        }
        onPreview={(updater) =>
          update(
            (current) =>
              updateLayer(current, selected.id, (layer) =>
                layer.kind === "person" ? updater(layer) : layer,
              ),
            { isTransient: true },
          )
        }
        onApplyPair={applyPair}
        pair={
          pairState === null
            ? null
            : { id: pairState.id, isSwapped: pairState.isSwapped }
        }
        onClearPair={clearPair}
        onChangeOther={(id, updater) =>
          changeLayer(id, (layer) =>
            layer.kind === "person" ? updater(layer) : layer,
          )
        }
        onOpenBodyMap={openDetail}
        onOpenHands={openHandsFromBar}
      />
    ) : (
      <p className="text-muted-foreground text-xs">{t`人物を用意しています…`}</p>
    )

  const sectionContent = (item: StudioSection) => {
    switch (item) {
      case "character":
        return assetPanel("person")
      case "pose":
        return poseSectionPanel
      case "object":
        return assetPanel("object")
      case "scene":
        return (
          <div className="space-y-3">
            {sceneTextBox}
            <StudioPromptBox
              scene={scene}
              onEditLayer={(id) => {
                select(id)
                openDetail()
              }}
              onChangeLayerTags={(id, tags) =>
                changeLayer(id, (layer) => ({ ...layer, prompt: tags }))
              }
            />
            {assetPanel("scene")}
          </div>
        )
      case "camera":
        return (
          <StudioCameraControls
            asPanel
            camera={scene.camera}
            onChange={(camera) => changeCamera(camera)}
            onFit={fitCamera}
            isCompact={!isDesktop}
            focus={(() => {
              if (selected?.kind !== "person") return null
              const p = selected.transform.position
              return { x: p.x, y: p.y + selected.height * 0.55, z: p.z }
            })()}
          />
        )
      case "draw":
        return drawPanel
      case "layers":
        return layerPanel
      case "detail":
        return detail
      case "settings":
        return (
          <div className="space-y-6">
            {viewModeSwitch}
            <StudioRandomButton onRandom={() => setIsRandomOpen(true)} />
            <StudioModelButton className="w-full max-w-none" />
            <section className="space-y-2">
              <h3 className="font-semibold text-sm">{t`構図の守り方`}</h3>
              {guidePanel}
            </section>
            <section className="space-y-2">
              <h3 className="font-semibold text-sm">{t`画像サイズ`}</h3>
              <StudioSizePanel />
            </section>
            {settingsPanel}
          </div>
        )
    }
  }

  const sceneTextBox = (
    <StudioSceneText
      isFlat
      isCompact={!isDesktop}
      sceneText={scene.sceneText ?? ""}
      noteText={scene.noteText ?? ""}
      onChange={(patch) =>
        update((current) => ({ ...current, ...patch }), {
          mergeKey: "scene-text",
        })
      }
    />
  )

  const bottomBar = (
    <StudioBottomBar
      isCompact={!isDesktop}
      onGenerate={generate}
      drawNote={drawNote}
      lightingNote={lightingNote}
      lightStrong={
        isLightStrongAvailable
          ? { checked: isLightStrong, onChange: setIsLightStrong }
          : undefined
      }
      isGenerating={isGenerating}
      onRandom={() => setIsRandomOpen(true)}
      requestedAt={requestedAt}
      status={generationStatus}
      isLoggedOut={authContext.isNotLoggedIn}
      canUndo={history.past.length > 0}
      canRedo={history.future.length > 0}
      onUndo={undo}
      onRedo={redo}
      onOpenHistory={() => setIsHistoryOpen(true)}
      isFocused={selected !== null}
      fidelity={output === "none" ? undefined : fidelity}
      onChangeFidelity={setFidelity}
    />
  )

  const isSheetOpen = sheetHeight !== "collapsed"
  const railSection = isDesktop ? section : isSheetOpen ? sheetTab : null
  const rail = (
    <StudioSideNav
      section={railSection}
      onChange={(next) => {
        if (isDesktop) {
          setSection(next)
          return
        }
        if (next === null || (next === sheetTab && isSheetOpen)) {
          setSheetHeight("collapsed")
          return
        }
        setSheetTab(next)
        if (!isSheetOpen) setSheetHeight("half")
      }}
      layerCount={scene.layers.length}
      hasSelection={selected !== null}
      onDeselect={() => select(null)}
      isCompact={!isDesktop}
    />
  )

  const sheetOffset =
    isDesktop || sheetHeight === "collapsed"
      ? "calc(0.75rem + env(safe-area-inset-bottom))"
      : sheetHeight === "half"
        ? "calc(40dvh + env(safe-area-inset-bottom) + 0.75rem)"
        : "calc(86dvh + env(safe-area-inset-bottom) + 0.75rem)"

  const stage = (
    <div className="relative min-h-0 flex-1 overflow-hidden">
      {viewport}
      {topBar}
      {rail}
      {isDesktop && section !== null && (
        <aside
          className="absolute top-16 bottom-20 left-[4.5rem] z-10 flex w-80 flex-col rounded-2xl bg-background/90 shadow-xl ring-1 ring-white/10 backdrop-blur-md xl:w-96"
          data-testid="studio-side-panel"
        >
          <div className="flex shrink-0 items-center justify-between px-4 pt-3 pb-2">
            <h2 className="truncate font-semibold text-sm">
              {sectionTitles[section]}
            </h2>
            <button
              type="button"
              onClick={() => setSection(null)}
              aria-label={t`閉じる`}
              className="-mr-1 flex size-8 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
            >
              <XIcon className="size-4" />
            </button>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-4">
            {sectionContent(section)}
          </div>
        </aside>
      )}
      <div
        className="pointer-events-none absolute inset-x-2 z-30 flex flex-col items-center gap-2"
        style={{ bottom: sheetOffset }}
      >
        <div
          className={cn(
            "flex w-full justify-center transition-all duration-150 max-md:pl-14",
            selected !== null &&
              "pointer-events-none h-0 overflow-hidden opacity-0",
          )}
        >
          <StudioProgressBadge
            status={generationStatus}
            onOpen={() => setIsHistoryOpen(true)}
          />
        </div>
        {bottomBar}
      </div>
    </div>
  )

  return (
    <div className="fixed inset-0 flex flex-col bg-background">
      {stage}
      {!isDesktop && (
        <StudioMobileSheet
          tab={sheetTab}
          height={sheetHeight}
          onChangeTab={setSheetTab}
          onChangeHeight={setSheetHeight}
          title={sectionTitles[sheetTab]}
        >
          {sectionContent(sheetTab)}
        </StudioMobileSheet>
      )}
      {hiddenSubmission}
      {dialogs}
    </div>
  )
}
