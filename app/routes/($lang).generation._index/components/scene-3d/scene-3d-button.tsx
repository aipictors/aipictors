import { useLingui } from "@lingui/react/macro"
import { BoxIcon, ChevronRightIcon, Rotate3dIcon } from "lucide-react"
import { Component, lazy, type ReactNode, Suspense, useState } from "react"
import { toast } from "sonner"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import { parseGenerationSize } from "~/routes/($lang).generation._index/types/generation-size"
import {
  controlNetModuleWithoutPreprocess,
  findControlNet3dGuidanceEnd,
  findControlNet3dModelName,
  findControlNet3dWeight,
  findScene3dDepthStyle,
} from "~/routes/($lang).generation._index/utils/controlnet-methods"
import { setScene3dDepthGuide } from "~/routes/($lang).generation._index/utils/scene-3d-depth-guide"
import { replaceCharacterPrompt } from "~/routes/($lang).generation._index/utils/scene-3d-character"
import { setScene3dRegions } from "~/routes/($lang).generation._index/utils/scene-3d-regions"
import { replaceLightingTags } from "~/routes/($lang).generation._index/utils/scene-light"
import { replaceCameraAngleTags } from "~/routes/($lang).generation._index/utils/scene-3d-prompt"
import { importWithoutReload } from "~/utils/import-without-reload"
import type { Scene3dState } from "~/routes/($lang).generation._index/utils/scene-3d-state"

const makeScene3dEditor = () =>
  lazy(() =>
    importWithoutReload(
      () =>
        import(
          "~/routes/($lang).generation._index/components/scene-3d/scene-3d-editor"
        ),
    ),
  )

/** 読み込みに失敗したあと「再試行」で作り直す（lazy は失敗を覚えてしまうため） */
let Scene3dEditor = makeScene3dEditor()

/**
 * 編集画面の JS が読めなかったとき、ページ全体を読み込み直さず、ここで再試行を出す
 */
class Scene3dLoadBoundary extends Component<
  { children: ReactNode; message: string; retryLabel: string },
  { failed: boolean }
> {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    if (!this.state.failed) return this.props.children
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg bg-muted p-6 text-sm">
        <p>{this.props.message}</p>
        <button
          type="button"
          className="rounded-md border bg-background px-3 py-1.5 font-medium"
          onClick={() => {
            Scene3dEditor = makeScene3dEditor()
            this.setState({ failed: false })
          }}
        >
          {this.props.retryLabel}
        </button>
      </div>
    )
  }
}

/** 閉じても、同じページにいるあいだは続きから作れるように */
let savedState: Scene3dState | null = null

/** 前にプロンプトへ足した人形のキャラ（次に決定したとき入れ替える） */
let savedCharacterPrompt: string | null = null
/** 前に足した照明のタグ（次に決定するとき入れ替える） */
let savedLightingTags: string[] = []

/** プロンプトを BREAK で区切れるモデル（ComfyUI の smZ のパーサーを通るもの） */
const breakSupportedModelTypes = ["SD1", "SD2", "SDXL"]

type Props = {
  isControlNetAvailable: boolean
  /** ポーズ・奥行きの画像を ControlNet に入れる前（画像から生成を外し、ControlNet の欄を開く） */
  onBeforeApplyControlNet: () => void
  /** 背景の絵と合成するとき（画像から生成に合成した絵を入れ、ControlNet と一緒に使う欄を開く） */
  onApplyComposite: () => void
  className?: string
  /** 参照画像の欄に出す、サムネイル付きの大きいボタンにする（機能があることに気づきやすく） */
  variant?: "link" | "card"
}

/**
 * 「3D で構図」ボタン。人形を置いてカメラのアングルを決め、ポーズ・奥行きの画像か、アングルの言葉を生成に使う
 */
export function Scene3dButton(props: Props) {
  const { t } = useLingui()

  const context = useGenerationContext()

  const [isOpen, setIsOpen] = useState(false)

  const size = parseGenerationSize(context.config.sizeType)

  // 合成は「画像から生成」を使う（ライト以上。Gemini はプランに関係なく使える）
  const isCompositeAvailable =
    context.config.modelType === "GEMINI" ||
    context.currentPass?.type === "LITE" ||
    context.currentPass?.type === "STANDARD" ||
    context.currentPass?.type === "PREMIUM"

  return (
    <>
      {props.variant === "card" ? (
        <div className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className={cn(
              "group flex w-full items-center gap-3 rounded-xl border bg-gradient-to-r from-sky-500/10 via-violet-500/10 to-pink-500/10 p-2 text-left transition-colors hover:border-violet-400",
              props.className,
            )}
          >
            <img
              src="/images/generation/scene-3d-thumbnail.webp"
              alt=""
              width={128}
              height={128}
              loading="lazy"
              className="size-16 shrink-0 rounded-lg bg-[#1f2430] object-cover"
            />
            <span className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="flex items-center gap-1 font-bold text-sm">
                <Rotate3dIcon className="size-4 text-violet-500" />
                {t`3Dで構図`}
              </span>
              <span className="text-muted-foreground text-xs leading-snug">
                {t`人形にポーズを付けて、カメラのアングルを決められます`}
              </span>
            </span>
            <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
          </button>
          <Link
            to="/generation/studio"
            prefetch="intent"
            className="flex items-center justify-end gap-1 px-1 font-medium text-violet-600 text-xs underline-offset-2 hover:underline dark:text-violet-300"
          >
            <BoxIcon className="size-3.5" />
            {t`家具や人物を自由に置ける「3Dスタジオ（構図から生成）」で開く`}
          </Link>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className={cn(
            "flex items-center gap-1 text-muted-foreground text-xs hover:text-foreground",
            props.className,
          )}
        >
          <Rotate3dIcon className="size-3.5" />
          {t`3Dで構図`}
        </button>
      )}
      <Dialog open={isOpen} onOpenChange={setIsOpen}>
        {/* スマホでは画面いっぱいに出し、3D の画面・操作・決定ボタンを 1 画面に収める（ダイアログをスクロールさせない） */}
        <DialogContent className="flex max-h-[96vh] max-w-4xl flex-col gap-2 overflow-y-auto p-4 max-sm:top-0 max-sm:left-0 max-sm:h-dvh max-sm:max-h-dvh max-sm:w-full max-sm:max-w-none max-sm:translate-x-0 max-sm:overflow-hidden max-sm:rounded-none max-sm:border-0 max-sm:p-3 sm:gap-4 sm:p-5">
          <DialogHeader className="shrink-0 pr-10 text-left">
            <DialogTitle className="text-base sm:text-lg">
              {t`3Dでアングル・配置を決める`}
            </DialogTitle>
            <DialogDescription className="text-xs max-sm:hidden">
              {t`人形を置いてポーズを付け、カメラを回して構図を決めます。`}
            </DialogDescription>
          </DialogHeader>
          {isOpen && (
            <Scene3dLoadBoundary
              message={t`読み込みに失敗しました。通信を確認して、もう一度お試しください。`}
              retryLabel={t`再試行`}
            >
              <Suspense
                fallback={
                  <div className="h-64 animate-pulse rounded-lg bg-muted" />
                }
              >
                <Scene3dEditor
                  initialState={savedState}
                  width={size.width}
                  height={size.height}
                  isControlNetAvailable={props.isControlNetAvailable}
                  isBreakSupported={breakSupportedModelTypes.includes(
                    context.config.modelType,
                  )}
                  isCompositeAvailable={isCompositeAvailable}
                  depthStyle={findScene3dDepthStyle(context.config.modelType)}
                  onCancel={() => setIsOpen(false)}
                  onApply={(result) => {
                    savedState = result.state
                    setScene3dRegions(result.characterRegions)
                    setScene3dDepthGuide(
                      result.output === "pose" &&
                        result.imageDataUrl !== null &&
                        result.depthGuideImageDataUrl !== null
                        ? {
                            poseImageDataUrl: result.imageDataUrl,
                            depthImageDataUrl: result.depthGuideImageDataUrl,
                          }
                        : null,
                    )
                    if (
                      result.imageDataUrl !== null &&
                      result.output !== "angle"
                    ) {
                      if (result.composite === null) {
                        props.onBeforeApplyControlNet()
                      }
                      context.changeControlNetModuleAndModelAndImage(
                        findControlNet3dModelName(
                          result.output,
                          context.config.modelType,
                        ),
                        controlNetModuleWithoutPreprocess,
                        result.imageDataUrl,
                        null,
                        findControlNet3dWeight(
                          result.output,
                          context.config.modelType,
                          result.weight,
                        ),
                        findControlNet3dGuidanceEnd(
                          result.output,
                          context.config.modelType,
                        ),
                      )
                    } else if (result.composite !== null) {
                      // アングルだけで合成するときは、前の 3D の骨格・奥行きを残さない
                      context.changeControlNetModuleAndModelAndImage(
                        null,
                        null,
                        null,
                        null,
                        null,
                      )
                      context.changeControlNetEnabled(false)
                    }
                    if (result.composite !== null) {
                      context.changeI2iImageBase64(
                        result.composite.imageDataUrl,
                      )
                      context.changeI2iDenoisingStrengthSize(
                        result.composite.strength,
                      )
                      props.onApplyComposite()
                    }
                    if (
                      result.angleTags !== null ||
                      result.characterPrompt !== "" ||
                      savedCharacterPrompt !== null ||
                      result.lightingTags.length > 0 ||
                      savedLightingTags.length > 0
                    ) {
                      // 前に足したキャラを外してからアングルを入れ替え、キャラを最後に足す
                      // （BREAK の後ろにアングルが入ると、最後の人形だけのものになるため）
                      const withoutCharacter = replaceCharacterPrompt({
                        prompt: context.config.promptText,
                        previous: savedCharacterPrompt,
                        next: "",
                      })
                      const withAngle =
                        result.angleTags !== null
                          ? replaceCameraAngleTags(
                              withoutCharacter,
                              result.angleTags,
                            )
                          : withoutCharacter
                      // 光源の照明のタグ（前に足した分だけ入れ替える）
                      const withLighting = replaceLightingTags(
                        withAngle,
                        savedLightingTags,
                        result.lightingTags,
                      )
                      savedLightingTags = withLighting.added
                      context.updatePrompt(
                        replaceCharacterPrompt({
                          prompt: withLighting.prompt,
                          previous: null,
                          next: result.characterPrompt,
                        }),
                      )
                      savedCharacterPrompt =
                        result.characterPrompt === ""
                          ? null
                          : result.characterPrompt
                    }
                    setIsOpen(false)
                    toast(
                      result.composite !== null
                        ? t`背景の絵と人形を合成した画像を「画像から生成」に設定しました`
                        : result.output === "angle"
                          ? t`アングルの言葉をプロンプトに足しました`
                          : t`3D の構図を ControlNet に設定しました`,
                      result.characterPrompt !== ""
                        ? {
                            description: t`人形のキャラ・背景もプロンプトに足しました`,
                          }
                        : undefined,
                    )
                  }}
                />
              </Suspense>
            </Scene3dLoadBoundary>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
