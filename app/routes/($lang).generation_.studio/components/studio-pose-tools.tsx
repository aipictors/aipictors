import { useLingui } from "@lingui/react/macro"
import { useState } from "react"
import { Slider } from "~/components/ui/slider"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  crouchLayer,
  findHipHeight,
  findPoleAngle,
  setLayerPole,
  type StudioLimb,
  toIkPerson,
} from "~/routes/($lang).generation_.studio/utils/studio-ik"
import {
  copyPersonPose,
  mirrorPersonPose,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-copy"
import type { StudioPersonLayer } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  layer: StudioPersonLayer
  people: StudioPersonLayer[]
  onChange: (
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
    mergeKey?: string,
  ) => void
  /** 別の人物のレイヤーを変える */
  onChangeOther: (
    id: string,
    updater: (layer: StudioPersonLayer) => StudioPersonLayer,
  ) => void
}

/**
 * ポーズの道具: 腰の高さ（足を床に付けたまま下げる＝しゃがむ）、ひじ・ひざの向き、左右反転、
 * 別の人物へのコピー。腰の位置は 3D の画面の腰の丸いハンドルをドラッグして動かす
 */
export function StudioPoseTools(props: Props) {
  const { t } = useLingui()
  const [limb, setLimb] = useState<StudioLimb>("rightLeg")
  const [isOpen, setIsOpen] = useState(false)
  const person = toIkPerson(props.layer)
  const limbLabels: Record<StudioLimb, string> = {
    rightArm: t`右ひじ`,
    leftArm: t`左ひじ`,
    rightLeg: t`右ひざ`,
    leftLeg: t`左ひざ`,
  }
  const others = props.people.filter((item) => item.id !== props.layer.id)
  const hipHeightCm = Math.round(findHipHeight(person) * 100)
  const poleAngle = findPoleAngle(person, limb)
  return (
    <div className="rounded-lg border" data-testid="studio-pose-tools">
      <button
        type="button"
        onClick={() => setIsOpen((value) => !value)}
        className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold"
        aria-expanded={isOpen}
      >
        <span>{t`腰・ひじひざ・コピー`}</span>
        <span className="text-muted-foreground">{isOpen ? "−" : "＋"}</span>
      </button>
      {isOpen && (
        <div className="space-y-3 border-t px-3 py-3">
          <div className="space-y-1.5">
            <div className="flex justify-between text-xs">
              <span>{t`腰の高さ（足は床のまま）`}</span>
              <span className="text-muted-foreground tabular-nums">
                {hipHeightCm}cm
              </span>
            </div>
            <p className="text-muted-foreground text-[11px]">
              {t`3D 画面の腰の丸をドラッグすると、位置も動かせます`}
            </p>
            <div className="grid grid-cols-3 gap-1">
              {[
                { label: t`しゃがむ`, drop: 0.3 },
                { label: t`−5cm`, drop: 0.05 },
                { label: t`+5cm`, drop: -0.05 },
              ].map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() =>
                    props.onChange(
                      (layer) => crouchLayer(layer, item.drop),
                      `crouch:${props.layer.id}`,
                    )
                  }
                  className={configChipClass({
                    isSelected: false,
                    className: "h-8 text-xs",
                  })}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs">{t`ひじ・ひざの向き`}</div>
            <div className="grid grid-cols-4 gap-1">
              {(Object.keys(limbLabels) as StudioLimb[]).map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setLimb(item)}
                  className={configChipClass({
                    isSelected: limb === item,
                    className: "h-8 text-[11px]",
                  })}
                >
                  {limbLabels[item]}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[11px]">
              <span className="text-muted-foreground">{t`内側`}</span>
              <span className="tabular-nums">{poleAngle}°</span>
              <span className="text-muted-foreground">{t`外側`}</span>
            </div>
            <Slider
              aria-label={t`ひじ・ひざの向き`}
              min={-90}
              max={90}
              step={1}
              value={[Math.max(-90, Math.min(90, poleAngle))]}
              onValueChange={(value) =>
                props.onChange(
                  (layer) => setLayerPole(layer, limb, value[0]),
                  `pole:${props.layer.id}:${limb}`,
                )
              }
            />
          </div>
          <div className="space-y-1.5">
            <div className="text-xs">{t`左右反転・コピー`}</div>
            <button
              type="button"
              onClick={() =>
                props.onChange(mirrorPersonPose, `mirror:${props.layer.id}`)
              }
              className={configChipClass({
                isSelected: false,
                className: "h-8 w-full text-xs",
              })}
              data-testid="studio-pose-mirror"
            >
              {t`このポーズを左右反転`}
            </button>
            {others.length === 0 ? (
              <p className="text-muted-foreground text-[11px]">
                {t`ほかの人物がいると、このポーズをコピーできます`}
              </p>
            ) : (
              <div className="space-y-1">
                {others.map((other) => (
                  <div key={other.id} className="flex items-center gap-1">
                    <span className="min-w-0 flex-1 truncate text-xs">
                      {t`このポーズを「${other.name}」に`}
                    </span>
                    {[false, true].map((isMirrored) => (
                      <button
                        key={String(isMirrored)}
                        type="button"
                        onClick={() =>
                          props.onChangeOther(other.id, (layer) =>
                            copyPersonPose(props.layer, layer, { isMirrored }),
                          )
                        }
                        className={configChipClass({
                          isSelected: false,
                          className: "h-8 shrink-0 px-2 text-[11px]",
                        })}
                        data-testid="studio-pose-copy"
                      >
                        {isMirrored ? t`反転して` : t`そのまま`}
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
