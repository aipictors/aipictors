import { useLingui } from "@lingui/react/macro"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { StudioPoseTools } from "~/routes/($lang).generation_.studio/components/studio-pose-tools"
import { StudioPoseLibrary } from "~/routes/($lang).generation_.studio/components/studio-pose-library"
import {
  isAdultDoll,
  toAdultDoll,
} from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  applyStudioMotionFrame,
  restoreStudioMotionOriginal,
} from "~/routes/($lang).generation_.studio/utils/studio-motion-library-apply"
import type { StudioMotionFrame } from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"
import {
  appendStudioPromptTags,
  applyStudioLibraryPose,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-apply"
import { applyPosePreset } from "~/routes/($lang).generation_.studio/utils/studio-random"
import { snapSeatedPerson } from "~/routes/($lang).generation_.studio/utils/studio-seat"
import type {
  StudioObjectLayer,
  StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  people: StudioPersonLayer[]
  objects: StudioObjectLayer[]
  onSelectPerson: (id: string) => void
  onChange: (
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
    mergeKey?: string,
  ) => void
  /** 履歴に残さずに変える（モーションのプレビュー）。無ければモーションのタブを出さない */
  onPreview?: (updater: (layer: StudioPersonLayer) => StudioPersonLayer) => void
  onApplyPair: (
    presetId: string,
    options?: { swap?: boolean; keepFirst?: boolean },
  ) => void
  pair: { id: string; isSwapped: boolean } | null
  onClearPair: () => void
  /** 別の人物のレイヤーを変える（ポーズのコピー） */
  onChangeOther: (
    id: string,
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
  ) => void
  onOpenBodyMap: () => void
  onOpenHands: () => void
}

/**
 * 左の「ポーズ」ボタンで開くパネル（誰のポーズか → ポーズ一覧。部位マップ・手の編集へのリンク付き）
 */
export function StudioPosePanel(props: Props) {
  const { t } = useLingui()
  const [poseId, setPoseId] = useState<string | null>(null)
  const pairId = props.pair?.id ?? null
  const isPairSwapped = props.pair?.isSwapped ?? false

  // モーションのプレビュー: 始める前の人物を覚えておき、コマはいつもそこから当てる
  const motionOriginal = useRef<StudioPersonLayer | null>(null)
  const latest = useRef(props)
  latest.current = props
  const previewMotion = (frame: StudioMotionFrame | null) => {
    const onPreview = latest.current.onPreview
    if (onPreview === undefined) return
    if (frame === null) {
      const original = motionOriginal.current
      motionOriginal.current = null
      if (original !== null)
        onPreview((current) => restoreStudioMotionOriginal(original, current))
      return
    }
    if (motionOriginal.current === null)
      motionOriginal.current = latest.current.layer
    const original = motionOriginal.current
    onPreview((current) => applyStudioMotionFrame(original, current, frame))
  }
  const commitMotion = (frame: StudioMotionFrame) => {
    const original = motionOriginal.current ?? latest.current.layer
    motionOriginal.current = null
    // 元に戻してから 1 回だけ記録する（元に戻すとプレビュー前のポーズになる）
    latest.current.onPreview?.((current) =>
      restoreStudioMotionOriginal(original, current),
    )
    setPoseId(null)
    props.onClearPair()
    props.onChange((current) => {
      const posed = applyStudioMotionFrame(original, current, frame)
      return frame.isSeated ? snapSeatedPerson(posed, props.objects) : posed
    })
  }
  // 人物を切り替えた・パネルを閉じたときは元に戻す
  useEffect(() => () => previewMotion(null), [])
  return (
    <div className="flex flex-col gap-3" data-testid="studio-pose-panel">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="text-muted-foreground text-xs">{t`誰のポーズ`}</span>
        {props.people.map((person) => (
          <button
            key={person.id}
            type="button"
            onClick={() => {
              setPoseId(null)
              props.onSelectPerson(person.id)
            }}
            className={configChipClass({
              isSelected: person.id === props.layer.id,
              className: "h-7 max-w-28 truncate px-2.5 text-xs",
            })}
            data-testid="studio-pose-person-chip"
          >
            {person.name}
          </button>
        ))}
      </div>
      <div className="flex gap-3 text-xs">
        <button
          type="button"
          onClick={props.onOpenBodyMap}
          className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          {t`部位を選んで曲げる`}
        </button>
        <button
          type="button"
          onClick={props.onOpenHands}
          className="text-muted-foreground underline underline-offset-2 hover:text-foreground"
        >
          {t`手の編集`}
        </button>
      </div>
      <StudioPoseTools
        layer={props.layer}
        people={props.people}
        onChange={props.onChange}
        onChangeOther={props.onChangeOther}
      />
      <StudioPoseLibrary
        poseId={poseId ?? ""}
        pairId={pairId}
        isAdult={isAdultDoll(props.layer)}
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
            const adult = isAdultDoll(current) ? current : toAdultDoll(current)
            if (adult !== current) toast(t`成人体型の人形に切り替えました`)
            return applyPosePreset(adult, preset.id)
          })
        }}
        isSwapped={isPairSwapped}
        onChangeSwapped={(isSwapped) => {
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
        onPreviewMotionFrame={props.onPreview ? previewMotion : undefined}
        onCommitMotionFrame={props.onPreview ? commitMotion : undefined}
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
          onClick={() =>
            props.onApplyPair(pairId, {
              swap: !isPairSwapped,
              keepFirst: true,
            })
          }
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
    </div>
  )
}
