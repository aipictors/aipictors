import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  ImagePlusIcon,
  Loader2Icon,
  type LucideIcon,
  MountainIcon,
  PencilIcon,
  SearchIcon,
  SunIcon,
  UserRoundIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  type StudioObjectCategory,
  studioCharacterModels,
  studioObjectCategories,
  studioObjects,
  studioReferenceBoard,
  studioReferenceBoardId,
  studioScenePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-catalog"
import {
  listStudioLibraryEntries,
  loadAllStudioLibrary,
  loadStudioLibraryCategory,
  type StudioLibraryCategoryId,
  type StudioLibraryEntry,
  searchStudioLibrary,
  studioLibraryCategories,
  toStudioLibraryName,
  toStudioLibraryUrl,
  useStudioLibraryVersion,
} from "~/routes/($lang).generation_.studio/utils/studio-object-library"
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
  const { t, i18n } = useLingui()

  const [ownTab, setTab] = useState<AssetTab>("scene")
  const tab = props.section ?? ownTab
  const [category, setCategory] = useState<
    StudioObjectCategory | StudioLibraryCategoryId
  >("furniture")
  const [query, setQuery] = useState("")
  const [libraryState, setLibraryState] = useState<
    "idle" | "loading" | "error"
  >("idle")
  // 一覧を読んだら描き直す
  useStudioLibraryVersion()
  const isLibraryCategory = studioLibraryCategories.some(
    (item) => item.id === category,
  )

  // 追加の素材: タブを開いたときにそのカテゴリの一覧だけ読む（最初の表示を重くしない）
  useEffect(() => {
    if (tab !== "object" || !isLibraryCategory) return
    let isCancelled = false
    setLibraryState("loading")
    loadStudioLibraryCategory(category as StudioLibraryCategoryId)
      .then(() => !isCancelled && setLibraryState("idle"))
      .catch(() => !isCancelled && setLibraryState("error"))
    return () => {
      isCancelled = true
    }
  }, [tab, category, isLibraryCategory])

  // 検索: はじめて書いたときに全部のカテゴリの一覧を読む（1 回だけ）
  useEffect(() => {
    if (tab !== "object" || query.trim() === "") return
    let isCancelled = false
    setLibraryState("loading")
    void loadAllStudioLibrary().then(
      () => !isCancelled && setLibraryState("idle"),
    )
    return () => {
      isCancelled = true
    }
  }, [tab, query])

  const searchText = query.trim()
  const ownMatches =
    searchText === ""
      ? []
      : studioObjects.filter((item) =>
          `${t(item.label)} ${item.tag}`
            .toLowerCase()
            .includes(searchText.toLowerCase()),
        )
  const libraryItems: StudioLibraryEntry[] =
    searchText !== ""
      ? searchStudioLibrary(searchText)
      : isLibraryCategory
        ? listStudioLibraryEntries(category as StudioLibraryCategoryId)
        : []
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
          <label className="flex h-9 items-center gap-1.5 rounded-lg border bg-background px-2">
            <SearchIcon className="size-4 shrink-0 text-muted-foreground" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder={t`素材を探す（例: 猫、傘、ピアノ）`}
              aria-label={t`素材を探す`}
              className="h-full min-w-0 flex-1 bg-transparent text-base outline-none md:text-xs"
              data-testid="studio-object-search"
            />
          </label>
          {searchText === "" && (
            <div
              className="flex gap-1 overflow-x-auto pb-1"
              data-testid="studio-object-categories"
            >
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
              {studioLibraryCategories.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={configChipClass({
                    isSelected: category === item.id,
                    className: "h-8 shrink-0 gap-1 px-2.5 text-xs",
                  })}
                  data-testid={`studio-library-tab-${item.id}`}
                >
                  <span aria-hidden="true">{item.icon}</span>
                  {t(item.label)}
                </button>
              ))}
            </div>
          )}
          <div className="grid grid-cols-3 gap-1.5">
            {(searchText !== ""
              ? ownMatches
              : isLibraryCategory
                ? []
                : studioObjects.filter((item) => item.category === category)
            ).map((item) => (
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
            {libraryItems.map((item) => (
              <button
                key={item.id}
                type="button"
                className={cn(tileClass, "gap-0.5 p-1")}
                onClick={() => props.onAddObject(item.id)}
                title={item.credit ?? undefined}
                data-testid="studio-library-item"
              >
                <img
                  src={toStudioLibraryUrl(item.thumb)}
                  alt=""
                  loading="lazy"
                  width={64}
                  height={64}
                  className="size-14 object-contain"
                />
                <span className="line-clamp-2 leading-tight">
                  {toStudioLibraryName(item, i18n.locale)}
                  {item.credit ? "＊" : ""}
                </span>
              </button>
            ))}
          </div>
          {libraryState === "loading" && libraryItems.length === 0 && (
            <p className="flex items-center gap-1.5 text-muted-foreground text-xs">
              <Loader2Icon className="size-3.5 animate-spin" />
              {t`素材の一覧を読み込んでいます…`}
            </p>
          )}
          {libraryState === "error" && (
            <p className="text-destructive text-xs">{t`素材の一覧を読み込めませんでした`}</p>
          )}
          {(isLibraryCategory || searchText !== "") && (
            <p className="text-[10px] text-muted-foreground">
              {t`＊は出典の表示が要る素材（CC BY）です。`}{" "}
              <a
                href="/generation/studio/LICENSES.md"
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t`素材のライセンス`}
              </a>
            </p>
          )}
          {searchText !== "" &&
            libraryState === "idle" &&
            libraryItems.length === 0 &&
            ownMatches.length === 0 && (
              <p className="text-muted-foreground text-xs">{t`見つかりませんでした`}</p>
            )}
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
          <button
            type="button"
            className={tileClass}
            onClick={() => props.onAddObject(studioReferenceBoardId)}
            data-testid="studio-add-reference-board"
          >
            <span className="text-xl" aria-hidden="true">
              {studioReferenceBoard.icon}
            </span>
            {t(studioReferenceBoard.label)}
          </button>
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
