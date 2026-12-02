import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  ImagePlusIcon,
  type LucideIcon,
  MountainIcon,
  PencilIcon,
  SunIcon,
  UserRoundIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useRef, useState } from "react"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  type StudioObjectCategory,
  studioCharacterModels,
  studioObjectCategories,
  studioObjects,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  maxStudioPeople,
  type StudioCharacterId,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

export type StudioAssetTab = "scene" | "person" | "object" | "custom"
type AssetTab = StudioAssetTab

type Props = {
  peopleCount: number
  onApplyPreset: (presetId: string) => void
  onAddPerson: (characterId: StudioCharacterId) => void
  onAddObject: (objectId: string) => void
  onAddDrawing: () => void
  onAddLight?: () => void
  isLightFull?: boolean
  onPickBackground: (file: File) => void
  /** 左のメニューで選んだ種類だけ出す（無ければ上にタブを出す） */
  section?: StudioAssetTab
  className?: string
}

/**
 * 素材（シーン・人物・オブジェクト・カスタム）。押すと 3D の画面に置く
 */
export function StudioAssetPanel(props: Props) {
  const { t } = useLingui()

  const [ownTab, setTab] = useState<AssetTab>("scene")
  const tab = props.section ?? ownTab
  const [category, setCategory] = useState<StudioObjectCategory>("furniture")
  const fileInputRef = useRef<HTMLInputElement>(null)

  const tabs: { id: AssetTab; label: string; icon: LucideIcon }[] = [
    { id: "scene", label: t`シーン`, icon: MountainIcon },
    { id: "person", label: t`人物`, icon: UserRoundIcon },
    { id: "object", label: t`オブジェクト`, icon: BoxIcon },
    { id: "custom", label: t`カスタム`, icon: WandSparklesIcon },
  ]

  const isPeopleFull = props.peopleCount >= maxStudioPeople

  const tileClass =
    "flex min-h-16 flex-col items-center justify-center gap-1 rounded-lg border bg-background p-2 text-center text-xs transition-colors hover:border-fuchsia-400 hover:bg-muted active:scale-[0.98]"

  return (
    <section className={cn("flex min-h-0 flex-col gap-2", props.className)}>
      <div
        className={cn("grid grid-cols-4 gap-1", props.section && "hidden")}
        role="tablist"
      >
        {tabs.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={configChipClass({
                isSelected: tab === item.id,
                className: "flex h-12 flex-col gap-0.5 px-1 text-[11px]",
              })}
            >
              <Icon className="size-4" />
              {item.label}
            </button>
          )
        })}
      </div>

      {tab === "scene" && (
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs">
            {t`シーンを選ぶと、家具と人物を置いた状態から始められます（今のシーンは置き換わります）`}
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {studioScenePresets.map((preset) => (
              <button
                key={preset.id}
                type="button"
                className={tileClass}
                onClick={() => props.onApplyPreset(preset.id)}
              >
                <span className="text-2xl" aria-hidden="true">
                  {preset.icon}
                </span>
                {t(preset.label)}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "person" && (
        <div className="space-y-2">
          <p className="text-muted-foreground text-xs">
            {isPeopleFull
              ? t`人物は ${maxStudioPeople} 人まで置けます`
              : t`押すとその場に置きます。右のパネルでポーズ・表情を付けます`}
          </p>
          <div className="grid grid-cols-2 gap-1.5">
            {studioCharacterModels.map((model) => (
              <button
                key={model.id}
                type="button"
                disabled={isPeopleFull}
                className={cn(tileClass, isPeopleFull && "opacity-50")}
                onClick={() => props.onAddPerson(model.id)}
              >
                <UserRoundIcon className="size-6 text-fuchsia-500" />
                {t(model.label)}
              </button>
            ))}
          </div>
        </div>
      )}

      {tab === "object" && (
        <div className="flex min-h-0 flex-col gap-2">
          <div className="flex gap-1 overflow-x-auto">
            {studioObjectCategories.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCategory(item.id)}
                className={configChipClass({
                  isSelected: category === item.id,
                  className: "h-8 shrink-0 px-3 text-xs",
                })}
              >
                {t(item.label)}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            {studioObjects
              .filter((item) => item.category === category)
              .map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className={tileClass}
                  onClick={() => props.onAddObject(item.id)}
                >
                  <span className="text-xl" aria-hidden="true">
                    {item.icon}
                  </span>
                  {t(item.label)}
                </button>
              ))}
          </div>
        </div>
      )}

      {tab === "custom" && (
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            className={tileClass}
            onClick={props.onAddDrawing}
          >
            <PencilIcon className="size-5" />
            {t`描画レイヤー`}
          </button>
          {props.onAddLight && (
            <button
              type="button"
              className={tileClass}
              disabled={props.isLightFull}
              onClick={props.onAddLight}
            >
              <SunIcon className="size-5" />
              {t`光源`}
            </button>
          )}
          <button
            type="button"
            className={tileClass}
            onClick={() => fileInputRef.current?.click()}
          >
            <ImagePlusIcon className="size-5" />
            {t`背景の画像`}
          </button>
          {studioObjects
            .filter(
              (item) =>
                item.procedural === "box" || item.procedural === "cylinder",
            )
            .map((item) => (
              <button
                key={item.id}
                type="button"
                className={tileClass}
                onClick={() => props.onAddObject(item.id)}
              >
                <span className="text-xl" aria-hidden="true">
                  {item.icon}
                </span>
                {t(item.label)}
              </button>
            ))}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(event) => {
              const file = event.target.files?.[0]
              if (file) props.onPickBackground(file)
              event.target.value = ""
            }}
          />
        </div>
      )}
    </section>
  )
}
