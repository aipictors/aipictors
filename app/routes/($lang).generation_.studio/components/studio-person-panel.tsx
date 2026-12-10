import { useLingui } from "@lingui/react/macro"
import {
  ChevronDownIcon,
  FlipHorizontal2Icon,
  Hand,
  RotateCcwIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { Slider } from "~/components/ui/slider"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dCharacterPanel } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-character-panel"
import {
  createStandingPose,
  mirrorPose,
  type PoseJoint,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import { StudioBodyMap } from "~/routes/($lang).generation_.studio/components/studio-body-map"
import {
  StudioBodyPanel,
  StudioHandsPanel,
} from "~/routes/($lang).generation_.studio/components/studio-doll-panel"
import { StudioExpressionIcon } from "~/routes/($lang).generation_.studio/components/studio-expression-icon"
import { StudioHandEditor } from "~/routes/($lang).generation_.studio/components/studio-hand-editor"
import { StudioPoseLibrary } from "~/routes/($lang).generation_.studio/components/studio-pose-library"
import { studioCharacterModels } from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  findExpressionWord,
  hasWords,
  setExpressionWords,
  studioExpressionWords,
  studioLookWords,
  toggleWords,
} from "~/routes/($lang).generation_.studio/utils/studio-character-words"
import {
  createStandardBody,
  studioBodyPresets,
} from "~/routes/($lang).generation_.studio/utils/studio-doll-shape"
import {
  applyHandPreset,
  normalizeHands,
  type StudioHandPresetId,
  type StudioHands,
  type StudioToePose,
  type StudioWristRotation,
} from "~/routes/($lang).generation_.studio/utils/studio-hand-pose"
import {
  isAdultDoll,
  toAdultDoll,
} from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  appendStudioPromptTags,
  applyStudioLibraryPose,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import { applyPosePreset } from "~/routes/($lang).generation_.studio/utils/studio-random"
import { snapSeatedPerson } from "~/routes/($lang).generation_.studio/utils/studio-seat"
import {
  isDollCharacter,
  type StudioObjectLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  /** シーンの家具（「座る」ポーズを椅子・ソファ・ベッドの近くで選んだとき、座面に合わせる） */
  objects: StudioObjectLayer[]
  onChange: (
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
    mergeKey?: string,
  ) => void
  isPoseTool: boolean
  onTogglePoseTool: () => void
  /** ペアポーズ（人物 2 人の姿勢・位置・向き）を当てる */
  onApplyPair: (
    presetId: string,
    options?: { swap?: boolean; keepFirst?: boolean },
  ) => void
  /** 当てているペアポーズ（ID と、役を入れ替えているか） */
  pair: { id: string; isSwapped: boolean } | null
  /** ひとり用のポーズを当てたとき、ペアの表示を外す */
  onClearPair: () => void
  /** 選んでいる関節（部位マップ・3D のハンドルと共通） */
  selectedJoint: PoseJoint | null
  onSelectJoint: (joint: PoseJoint) => void
  /** 左右同時に曲げる（3D のハンドルにも効く） */
  isSymmetric: boolean
  onChangeSymmetric: (value: boolean) => void
  /** 関節・向き・生成への反映方法など（StudioLayerDetail）。「詳しく」に畳む */
  jointDetail?: React.ReactNode
}

const handPresetIds: StudioHandPresetId[] = [
  "open",
  "fist",
  "peace",
  "point",
  "ok",
  "heart",
  "relax",
]

/** 足のプリセット（足首と足指。足指はデッサン人形だけ） */
const footPresets: {
  id: string
  toes: StudioToePose
  ankle: StudioWristRotation
}[] = [
  {
    id: "natural",
    toes: { curl: [0, 0, 0, 0, 0], spread: 0, ball: 0 },
    ankle: { pitch: 0, yaw: 0, roll: 0 },
  },
  {
    id: "tiptoe",
    toes: { curl: [-0.2, -0.1, -0.1, -0.1, -0.1], spread: 0.1, ball: -0.9 },
    ankle: { pitch: 50, yaw: 0, roll: 0 },
  },
  {
    id: "curl",
    toes: { curl: [1, 1, 1, 1, 1], spread: -0.2, ball: 0.3 },
    ankle: { pitch: 0, yaw: 0, roll: 0 },
  },
  {
    id: "lift",
    toes: { curl: [-0.85, -0.7, -0.6, -0.5, -0.45], spread: 0.25, ball: -0.2 },
    ankle: { pitch: 0, yaw: 0, roll: 0 },
  },
  {
    id: "pointe",
    toes: { curl: [0.25, 0.3, 0.3, 0.3, 0.3], spread: 0, ball: 0.35 },
    ankle: { pitch: 60, yaw: 0, roll: 0 },
  },
]

export function StudioPanelSection(props: {
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-sm">{props.title}</h3>
        {props.action}
      </div>
      {props.children}
    </section>
  )
}

/** 「詳しく」（細かい設定を畳む） */
export function StudioMore(props: {
  label?: string
  children: React.ReactNode
  /** 外から開く（手の編集など）。無ければ畳んだまま */
  open?: boolean
  onToggle?: (open: boolean) => void
  id?: string
}) {
  const { t } = useLingui()
  return (
    <details
      id={props.id}
      className="group rounded-lg border"
      open={props.open}
      onToggle={(event) => props.onToggle?.(event.currentTarget.open)}
    >
      <summary className="flex cursor-pointer list-none items-center justify-between px-3 py-2 text-muted-foreground text-xs">
        {props.label ?? t`詳しく`}
        <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
      </summary>
      <div className="space-y-3 border-t p-2">{props.children}</div>
    </details>
  )
}

/**
 * 人物を選んだときの設定（上から ポーズ → 手・足 → キャラ・表情 → 体型）
 */
export function StudioPersonPanel(props: Props) {
  const { t } = useLingui()
  const { layer } = props
  const hands = normalizeHands(layer.hands)
  const [handSide, setHandSide] = useState<"both" | "left" | "right">("both")
  const [poseId, setPoseId] = useState<string | null>(null)
  const pairId = props.pair?.id ?? null
  // 役を入れ替えているか（ペアポーズの役の入れ替え）
  const isPairSwapped = props.pair?.isSwapped ?? false
  const isDoll = isDollCharacter(layer.characterId)
  const [isHandsOpen, setIsHandsOpen] = useState(false)
  // H キーや手のハンドルから、手の編集を開く
  useEffect(() => {
    const open = () => {
      setIsHandsOpen(true)
      window.setTimeout(
        () =>
          document
            .getElementById("studio-hands-editor")
            ?.scrollIntoView({ behavior: "smooth", block: "center" }),
        80,
      )
    }
    window.addEventListener("studio:open-hands", open)
    return () => window.removeEventListener("studio:open-hands", open)
  }, [])

  const changePerson = (patch: Partial<StudioPersonLayer>, mergeKey?: string) =>
    props.onChange((current) => ({ ...current, ...patch }), mergeKey)

  const changeHands = (next: StudioHands) => changePerson({ hands: next })

  const setHandPreset = (id: StudioHandPresetId) => {
    changeHands({
      ...hands,
      left: handSide === "right" ? hands.left : applyHandPreset(hands.left, id),
      right:
        handSide === "left" ? hands.right : applyHandPreset(hands.right, id),
    })
  }

  const handLabels: Record<StudioHandPresetId, string> = {
    relax: t`リラックス`,
    open: t`開く`,
    closed: t`閉じる`,
    fist: t`握る`,
    peace: t`ピース`,
    point: t`指差し`,
    ok: t`OK`,
    heart: t`ハート`,
  }
  const footLabels: Record<string, string> = {
    natural: t`自然`,
    tiptoe: t`つま先立ち`,
    curl: t`足指を曲げる`,
    lift: t`足指を反らす`,
    pointe: t`つま先を伸ばす`,
  }

  const currentHand =
    handSide === "right" ? hands.right.preset : hands.left.preset
  const expression = findExpressionWord(layer.prompt)

  return (
    <div className="flex flex-col gap-5" data-testid="studio-person-panel">
      <StudioPanelSection
        title={t`ポーズ`}
        action={
          <div className="flex gap-1">
            <button
              type="button"
              onClick={() => changePerson({ pose: mirrorPose(layer.pose) })}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-muted-foreground text-xs hover:bg-muted"
              title={t`左右反転`}
            >
              <FlipHorizontal2Icon className="size-3.5" />
              {t`反転`}
            </button>
            <button
              type="button"
              onClick={() => {
                setPoseId("stand")
                props.onClearPair()
                changePerson({ pose: createStandingPose() })
              }}
              className="flex h-7 items-center gap-1 rounded-md px-2 text-muted-foreground text-xs hover:bg-muted"
              title={t`立ちに戻す`}
              aria-label={t`立ちに戻す`}
            >
              <RotateCcwIcon className="size-3.5" />
            </button>
          </div>
        }
      >
        <StudioMore label={t`部位を選んで曲げる（腕・ひじ・ひざ・足）`}>
          <StudioBodyMap
            layer={layer}
            onChange={props.onChange}
            selectedJoint={props.selectedJoint}
            onSelectJoint={props.onSelectJoint}
            isSymmetric={props.isSymmetric}
            onChangeSymmetric={props.onChangeSymmetric}
            onOpenHands={() =>
              window.dispatchEvent(new Event("studio:open-hands"))
            }
          />
        </StudioMore>
        <StudioPoseLibrary
          poseId={poseId ?? ""}
          pairId={pairId}
          isAdult={isAdultDoll(layer)}
          onSelectPose={(preset) => {
            setPoseId(preset.id)
            props.onClearPair()
            props.onChange((current) => {
              if (preset.rating !== "r18") {
                const posed = applyPosePreset(current, preset.id)
                return preset.id === "chair"
                  ? snapSeatedPerson(posed, props.objects)
                  : posed
              }
              // R18 のポーズは大人の体型の人形だけ（そうでなければ切り替える）
              const adult = isAdultDoll(current)
                ? current
                : toAdultDoll(current)
              if (adult !== current) toast(t`成人体型の人形に切り替えました`)
              return applyPosePreset(adult, preset.id)
            })
          }}
          isSwapped={isPairSwapped}
          onChangeSwapped={(isSwapped) => {
            // 当てたあとなら、そのまま役を入れ替える（人物は同じ）
            if (pairId !== null && isSwapped !== isPairSwapped)
              props.onApplyPair(pairId, { swap: isSwapped, keepFirst: true })
          }}
          onSelectPair={(id, swap) => {
            setPoseId(null)
            props.onApplyPair(id, { swap })
          }}
          onSelectLibraryPose={(item) => {
            setPoseId(item.id)
            props.onClearPair()
            props.onChange((current) => {
              const posed = applyStudioLibraryPose(current, item)
              return item.isSeated
                ? snapSeatedPerson(posed, props.objects)
                : posed
            })
          }}
          onAddPoseTags={(tags) =>
            props.onChange((current) => ({
              ...current,
              prompt: appendStudioPromptTags(current.prompt, tags),
            }))
          }
        />
        {pairId !== null && (
          <button
            type="button"
            onClick={() => {
              props.onApplyPair(pairId, {
                swap: !isPairSwapped,
                keepFirst: true,
              })
            }}
            className={configChipClass({
              isSelected: false,
              className:
                "flex h-9 w-full items-center justify-center gap-1.5 text-xs",
            })}
            data-testid="studio-pair-swap"
          >
            {t`⇄ 役を入れ替え`}
          </button>
        )}
        <button
          type="button"
          onClick={props.onTogglePoseTool}
          className={configChipClass({
            isSelected: props.isPoseTool,
            className:
              "flex h-9 w-full items-center justify-center gap-1.5 text-xs",
          })}
        >
          <Hand className="size-4" />
          {props.isPoseTool
            ? t`関節を曲げています（3D の画面で白い点をドラッグ）`
            : t`関節を自由に曲げる`}
        </button>
      </StudioPanelSection>

      <StudioPanelSection title={t`手・足`}>
        <div className="grid grid-cols-3 gap-1">
          {(["both", "left", "right"] as const).map((side) => (
            <button
              key={side}
              type="button"
              onClick={() => setHandSide(side)}
              className={configChipClass({
                isSelected: handSide === side,
                className: "h-7 text-[11px]",
              })}
            >
              {side === "both" ? t`両手` : side === "left" ? t`左手` : t`右手`}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {handPresetIds.map((id) => (
            <button
              key={id}
              type="button"
              onClick={() => setHandPreset(id)}
              className={configChipClass({
                isSelected: currentHand === id,
                className: "h-8 px-0.5 text-[11px]",
              })}
            >
              {handLabels[id]}
            </button>
          ))}
        </div>
        {isDoll && (
          <div className="grid grid-cols-3 gap-1">
            {footPresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  changeHands({
                    ...hands,
                    leftToes: { ...preset.toes },
                    rightToes: { ...preset.toes },
                    leftAnkle: { ...preset.ankle },
                    rightAnkle: { ...preset.ankle },
                  })
                }
                className="h-8 rounded-md border bg-background px-0.5 text-[11px] hover:bg-muted"
              >
                {footLabels[preset.id]}
              </button>
            ))}
          </div>
        )}
        <StudioMore
          label={t`指・手首・足首を細かく`}
          id="studio-hands-editor"
          open={isHandsOpen}
          onToggle={setIsHandsOpen}
        >
          <StudioHandEditor layer={layer} onChange={changePerson} />
          <StudioMore label={t`手首・足首・親指の向きなど（数値）`}>
            <StudioHandsPanel layer={layer} onChange={changePerson} />
          </StudioMore>
        </StudioMore>
      </StudioPanelSection>

      <StudioPanelSection title={t`キャラ・表情`}>
        <Textarea
          value={layer.prompt}
          placeholder={t`このキャラの見た目・表情（例: 銀髪ロング、笑顔、ウィンク）`}
          rows={2}
          maxLength={400}
          onChange={(event) =>
            changePerson({ prompt: event.target.value }, `prompt:${layer.id}`)
          }
          className="min-h-14 text-sm"
        />
        <div
          className="grid grid-cols-5 gap-1"
          data-testid="studio-expression-chips"
        >
          {studioExpressionWords.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() =>
                changePerson({
                  prompt: setExpressionWords(
                    layer.prompt,
                    expression?.id === item.id ? null : item.id,
                  ),
                })
              }
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg border bg-background p-1 text-[10px] hover:border-fuchsia-400",
                expression?.id === item.id &&
                  "border-fuchsia-500 bg-fuchsia-500/10",
              )}
            >
              <StudioExpressionIcon icon={item.icon} className="size-8" />
              {t(item.label)}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1">
          {studioLookWords.map((item) => (
            <button
              key={item.tags}
              type="button"
              onClick={() =>
                changePerson({ prompt: toggleWords(layer.prompt, item.tags) })
              }
              className={configChipClass({
                isSelected: hasWords(layer.prompt, item.tags),
                className: "h-7 px-2 text-[11px]",
              })}
            >
              {t(item.label)}
            </button>
          ))}
        </div>
        <StudioMore label={t`画像からキャラを指定（生成履歴・画像ファイル）`}>
          <Scene3dCharacterPanel
            character={layer.character ?? null}
            color="#d946ef"
            onChange={(character) => changePerson({ character })}
          />
        </StudioMore>
      </StudioPanelSection>

      <StudioPanelSection title={t`体型`}>
        {isDoll &&
          layer.characterId !== "doll-semi" &&
          layer.characterId !== "doll-chibi" && (
            <div className="grid grid-cols-4 gap-1">
              {studioBodyPresets.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() =>
                    changePerson({
                      body: { ...preset.body },
                      height: preset.height,
                      ...(preset.gender !== null
                        ? { gender: preset.gender }
                        : {}),
                    })
                  }
                  className="h-8 rounded-md border bg-background px-1 text-[11px] hover:bg-muted"
                >
                  {t(preset.label)}
                </button>
              ))}
            </div>
          )}
        <div className="space-y-1">
          <div className="flex justify-between text-xs">
            <span>{t`身長`}</span>
            <span className="text-muted-foreground tabular-nums">
              {layer.height.toFixed(2)}m
            </span>
          </div>
          <Slider
            aria-label={t`身長`}
            min={layer.characterId === "doll-chibi" ? 0.5 : 1.0}
            max={layer.characterId === "doll-chibi" ? 1.4 : 2.0}
            step={0.01}
            value={[layer.height]}
            onValueChange={(value) =>
              changePerson({ height: value[0] }, `height:${layer.id}`)
            }
          />
        </div>
        <StudioMore>
          {isDoll && <StudioBodyPanel layer={layer} onChange={changePerson} />}
          <div className="space-y-1">
            <div className="text-xs">{t`人物のモデル`}</div>
            <div className="grid grid-cols-2 gap-1">
              {studioCharacterModels.map((model) => (
                <button
                  key={model.id}
                  type="button"
                  onClick={() =>
                    changePerson({
                      characterId: model.id,
                      ...(isDollCharacter(model.id) && layer.body === undefined
                        ? { body: createStandardBody() }
                        : {}),
                    })
                  }
                  className={configChipClass({
                    isSelected: layer.characterId === model.id,
                    className: "h-8 px-1 text-[11px]",
                  })}
                >
                  {t(model.label)}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1">
            <div className="text-xs">{t`性別（人数のタグに使います）`}</div>
            <div className="grid grid-cols-3 gap-1">
              {(
                [
                  { value: "girl", label: t`女の子` },
                  { value: "boy", label: t`男の子` },
                  { value: null, label: t`指定なし` },
                ] as const
              ).map((item) => (
                <button
                  key={String(item.value)}
                  type="button"
                  onClick={() => changePerson({ gender: item.value })}
                  className={configChipClass({
                    isSelected: layer.gender === item.value,
                    className: "h-8 px-1 text-[11px]",
                  })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </StudioMore>
      </StudioPanelSection>

      {props.jointDetail && (
        <StudioMore label={t`詳しく（関節・向き・大きさ・生成への反映方法）`}>
          {props.jointDetail}
        </StudioMore>
      )}
    </div>
  )
}
