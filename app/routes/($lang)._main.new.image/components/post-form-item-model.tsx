import { useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  Loader2Icon,
  PlusIcon,
  Search,
  XIcon,
} from "lucide-react"
import { type SetStateAction, useEffect, useId, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { Input } from "~/components/ui/input"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { cn } from "~/lib/utils"
import type { AiModel } from "~/routes/($lang)._main.new.image/types/model"
import {
  AI_MODEL_CATEGORY_ORDER,
  AI_MODEL_COLLAPSED_KEYS,
  AI_MODEL_USAGE_KEYS,
  type AiModelCategory,
  type AiModelMedia,
  groupAiModels,
  isAiModelForMedia,
  LAST_AI_MODEL_KEYS,
  parseAiModelUsage,
  parseCollapsedAiModelCategories,
  recordAiModelUsage,
  removeAiModelUsage,
  toAiModelCategory,
  toFrequentAiModels,
} from "~/routes/($lang)._main.new.image/utils/ai-model-categories"
import {
  canAddAiModel,
  filterAiModels,
  isRetiredAiModel,
  selectableAiModels,
} from "~/routes/($lang)._main.new.image/utils/filter-ai-models"

type Props = {
  model: string | null
  models: AiModel[]
  setModel: (value: string | null) => void
  /** 画像（小説を含む）と動画で、一覧・前回のモデル・よく使うモデルを分ける */
  mediaType?: AiModelMedia
  /** 前回選んだモデルを入れるか（作品の編集では、作品のモデルを上書きしないように入れない） */
  restoreLastModel?: boolean
}

export function PostFormItemModel({
  model,
  models,
  setModel,
  mediaType = "image",
  restoreLastModel = true,
}: Props) {
  const [searchTerm, setSearchTerm] = useState("")

  const [isListOpen, setIsListOpen] = useState(false)

  const listId = useId()

  // 一覧で畳んでいるまとまり（null は未設定。開いたとき、選んでいるモデルのまとまりだけを広げる）
  const [collapsed, setCollapsed] = useState<AiModelCategory[] | null>(null)

  // よく使うモデル（この端末で選んだ回数の記録。一覧が届いてから localStorage から読む）
  const [usage, setUsage] = useState<ReturnType<typeof parseAiModelUsage>>([])

  // その場で足したモデル（次に画面を開いたときは API の一覧に入っている）
  const [addedModels, setAddedModels] = useState<AiModel[]>([])

  const [createAiModel, { loading: isCreating }] = useMutation(
    CreateAiModelMutation,
  )

  const { t } = useLingui()

  const allModels = [
    ...models,
    ...addedModels.filter(
      (added) => !models.some((model) => model.id === added.id),
    ),
  ]

  const newModelName = searchTerm.trim().replace(/\s+/g, " ")

  const isAddable = canAddAiModel(allModels, newModelName)

  const toErrorMessage = (error: unknown) => {
    const reason = toCreateErrorReason(error)
    if (reason === "EMPTY") {
      return t`モデル名を入力してください`
    }
    if (reason === "TOO_LONG") {
      return t`モデル名は50文字までです`
    }
    if (reason === "INVALID_CHARACTERS") {
      return t`モデル名に改行や使えない文字が入っています`
    }
    if (reason === "URL") {
      return t`モデル名に URL は入れられません`
    }
    if (reason === "HIDDEN") {
      return t`この名前のモデルは追加できません`
    }
    if (reason === "LIMIT") {
      return t`モデルを追加できるのは1日5件までです`
    }
    if (reason === "UNAUTHENTICATED") {
      return t`モデルを追加するにはログインしてください`
    }
    return t`モデルを追加できませんでした`
  }

  // 一覧にない名前のモデルを足して、この作品に設定する（同じ名前のモデルがあればそれが選ばれる）
  const addModel = async () => {
    if (!isAddable || isCreating) return
    try {
      const result = await createAiModel({
        variables: { input: { name: newModelName } },
      })
      const created = result.data?.createAiModel
      if (!created?.workModelId) {
        throw new Error("no model")
      }
      const added = { id: created.workModelId, name: created.name }
      setAddedModels((prev) =>
        prev.some((model) => model.id === added.id) ? prev : [...prev, added],
      )
      selectModel(added.id)
      setSearchTerm("")
      toast.success(t`「${added.name}」を選びました`)
    } catch (error) {
      toast.error(toErrorMessage(error))
    }
  }

  const findModel = (id: string | null) =>
    allModels.find((item) => item.id === id) ?? null

  /** 前回この種類の投稿で選んだモデル（一覧にない・もう選ばせない・種類が合わないものは除く） */
  const loadLastModel = (media: AiModelMedia) => {
    const savedId = localStorage.getItem(LAST_AI_MODEL_KEYS[media])
    const saved = models.find((item) => item.id === savedId)
    if (saved && isRetiredAiModel(saved)) {
      localStorage.removeItem(LAST_AI_MODEL_KEYS[media])
      return null
    }
    // 以前は画像と動画で同じ記録だったので、動画で選んだモデルが画像の記録に残っていることがある
    return saved && isAiModelForMedia(saved, media) ? saved : null
  }

  const restoredMediaRef = useRef<AiModelMedia | null>(null)

  // 一覧が届いたら前回のモデルを入れる（一覧で、もう選ばせないモデルか・種類が合うかを見るため）。
  // 画像と動画を切り替えたときは、選んでいるモデルが種類に合わなければその種類の前回のモデルに替える
  useEffect(() => {
    if (typeof window === "undefined" || models.length === 0) return
    const isFirst = restoredMediaRef.current === null
    if (restoredMediaRef.current === mediaType) return
    restoredMediaRef.current = mediaType
    setUsage(
      parseAiModelUsage(localStorage.getItem(AI_MODEL_USAGE_KEYS[mediaType])),
    )
    setCollapsed(
      parseCollapsedAiModelCategories(
        localStorage.getItem(AI_MODEL_COLLAPSED_KEYS[mediaType]),
      ),
    )
    if (!restoreLastModel) return
    const current = findModel(model)
    if (!isFirst && current && isAiModelForMedia(current, mediaType)) return
    const last = loadLastModel(mediaType)
    if (last) setModel(last.id)
  }, [models.length, mediaType])

  // モデルが変わったら、この種類の投稿の前回のモデルとして残す
  useEffect(() => {
    if (typeof window === "undefined" || !model || model === "1") return
    const current = findModel(model)
    if (current && !isAiModelForMedia(current, mediaType)) return
    localStorage.setItem(LAST_AI_MODEL_KEYS[mediaType], model)
  }, [model])

  const saveUsage = (next: ReturnType<typeof parseAiModelUsage>) => {
    setUsage(next)
    localStorage.setItem(AI_MODEL_USAGE_KEYS[mediaType], JSON.stringify(next))
  }

  // 自分で選んだときだけ、よく使うモデルに数える
  const selectModel = (id: string) => {
    setModel(id)
    if (typeof window !== "undefined") {
      saveUsage(recordAiModelUsage(usage, id))
    }
  }

  const selectedCategory = (() => {
    const selected = findModel(model)
    return selected ? toAiModelCategory(selected.name) : null
  })()

  const collapsedCategories =
    collapsed ??
    AI_MODEL_CATEGORY_ORDER.filter((category) => category !== selectedCategory)

  // 検索しているときは、畳んだまとまりも広げて見せる
  const isCollapsed = (category: AiModelCategory) =>
    searchTerm.trim() === "" && collapsedCategories.includes(category)

  const toggleCategory = (category: AiModelCategory) => {
    const next = collapsedCategories.includes(category)
      ? collapsedCategories.filter((item) => item !== category)
      : [...collapsedCategories, category]
    setCollapsed(next)
    if (typeof window !== "undefined") {
      localStorage.setItem(
        AI_MODEL_COLLAPSED_KEYS[mediaType],
        JSON.stringify(next),
      )
    }
  }

  const removeFrequentModel = (id: string) => {
    saveUsage(removeAiModelUsage(usage, id))
  }

  // モデル選択をクリアする関数
  const clearModel = () => {
    setModel(null)
    if (typeof window !== "undefined") {
      localStorage.removeItem(LAST_AI_MODEL_KEYS[mediaType])
    }
  }

  const selectable = selectableAiModels(allModels, model)

  // モデル名でソートし、検索語でフィルタリングして、まとまりごとに分ける
  const modelGroups = groupAiModels(
    filterAiModels(selectable, searchTerm),
    mediaType,
    { selectedId: model, isSearching: searchTerm.trim() !== "" },
  )

  const frequentModels = toFrequentAiModels(usage, selectable, mediaType)

  const categoryLabels: Record<AiModelCategory, string> = {
    video: t`動画`,
    service: t`生成サービス・アプリ`,
    sdxl: t`SDXL系（Illustrious・NoobAI・Pony など）`,
    modern: t`FLUX・Qwen・Z-Image など`,
    other: t`その他（SD1.5 など）`,
  }

  return (
    <Card>
      <CardContent className="space-y-2 p-4">
        <div className="flex items-center justify-between">
          <p className="font-bold text-sm">{t`使用AI`}</p>
          {model && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={clearModel}
              className="h-6 w-6 p-0"
              title={t`選択をクリア`}
            >
              <XIcon className="h-4 w-4" />
            </Button>
          )}
        </div>
        <div className="flex items-center space-x-2">
          <div className="relative">
            <Input
              type="text"
              placeholder={t`フィルター`}
              value={searchTerm}
              onChange={(e: { target: { value: SetStateAction<string> } }) =>
                setSearchTerm(e.target.value)
              }
              className="pl-10"
            />
            <Search
              className="-translate-y-1/2 absolute top-1/2 left-3 transform text-gray-400"
              size={20}
            />
          </div>
          <Popover open={isListOpen} onOpenChange={setIsListOpen}>
            <PopoverTrigger asChild>
              <Button
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={isListOpen}
                aria-controls={listId}
                className="w-full justify-between font-normal"
              >
                <span
                  className={cn(
                    "truncate",
                    !findModel(model) && "text-muted-foreground",
                  )}
                >
                  {findModel(model)?.name ?? t`AIモデルを選択`}
                </span>
                <ChevronDownIcon className="h-4 w-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent
              id={listId}
              align="start"
              className="max-h-80 w-[var(--radix-popover-trigger-width)] min-w-56 overflow-y-auto p-1"
            >
              {modelGroups.map((group) => {
                const isGroupCollapsed = isCollapsed(group.category)
                return (
                  <div key={group.category}>
                    <button
                      type="button"
                      className="flex w-full items-center gap-1 rounded-sm px-2 py-1.5 text-left font-bold text-muted-foreground text-xs hover:bg-muted"
                      onClick={() => toggleCategory(group.category)}
                      aria-expanded={!isGroupCollapsed}
                    >
                      {isGroupCollapsed ? (
                        <ChevronRightIcon className="h-3 w-3 shrink-0" />
                      ) : (
                        <ChevronDownIcon className="h-3 w-3 shrink-0" />
                      )}
                      <span className="flex-1">
                        {categoryLabels[group.category]}
                      </span>
                      <span className="font-normal">{group.models.length}</span>
                    </button>
                    {!isGroupCollapsed &&
                      group.models.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          className={cn(
                            "flex w-full items-center rounded-sm py-1.5 pr-2 pl-6 text-left text-sm hover:bg-muted",
                            item.id === model && "font-bold",
                          )}
                          onClick={() => {
                            selectModel(item.id)
                            setIsListOpen(false)
                          }}
                          aria-pressed={item.id === model}
                        >
                          <span className="flex-1 break-all">{item.name}</span>
                          {item.id === model && (
                            <CheckIcon className="ml-2 h-4 w-4 shrink-0" />
                          )}
                        </button>
                      ))}
                  </div>
                )
              })}
            </PopoverContent>
          </Popover>
        </div>
        {frequentModels.length > 0 && (
          <div className="space-y-1">
            <p className="text-muted-foreground text-xs">{t`よく使うモデル`}</p>
            <div className="flex flex-wrap gap-2">
              {frequentModels.map((item) => (
                <div
                  key={item.id}
                  className={cn(
                    "flex items-center rounded-full border text-xs",
                    item.id === model
                      ? "border-primary bg-primary text-primary-foreground"
                      : "bg-background hover:bg-muted",
                  )}
                >
                  <button
                    type="button"
                    className="max-w-48 truncate py-1 pr-1 pl-3"
                    onClick={() => selectModel(item.id)}
                    aria-pressed={item.id === model}
                  >
                    {item.name}
                  </button>
                  <button
                    type="button"
                    className="rounded-full py-1 pr-2 pl-1 opacity-60 hover:opacity-100"
                    onClick={() => removeFrequentModel(item.id)}
                    title={t`よく使うモデルから外す`}
                    aria-label={t`よく使うモデルから外す`}
                  >
                    <XIcon className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
        {isAddable && (
          <div className="space-y-1">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={addModel}
              disabled={isCreating}
              className="h-auto min-h-8 w-full justify-start whitespace-normal break-all text-left"
            >
              {isCreating ? (
                <Loader2Icon className="mr-1 h-4 w-4 shrink-0 animate-spin" />
              ) : (
                <PlusIcon className="mr-1 h-4 w-4 shrink-0" />
              )}
              {t`「${newModelName}」を追加`}
            </Button>
            <p className="text-muted-foreground text-xs">
              {t`一覧にないモデルは名前を入れて追加できます。追加したモデルはみんなの一覧にも出ます。`}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}

const CreateAiModelMutation = graphql(
  `mutation CreateAiModel($input: CreateAiModelInput!) {
    createAiModel(input: $input) {
      id
      name
      workModelId
    }
  }`,
)

/** API がモデルを足せなかった理由（extensions.reason。未ログインは UNAUTHENTICATED） */
const toCreateErrorReason = (error: unknown): string | null => {
  if (typeof error !== "object" || error === null) return null
  const graphQLErrors = (error as { graphQLErrors?: unknown }).graphQLErrors
  if (!Array.isArray(graphQLErrors)) return null
  for (const graphQLError of graphQLErrors) {
    const extensions =
      typeof graphQLError === "object" && graphQLError !== null
        ? (graphQLError as { extensions?: Record<string, unknown> }).extensions
        : undefined
    if (typeof extensions?.reason === "string") return extensions.reason
    if (extensions?.code === "UNAUTHENTICATED") return "UNAUTHENTICATED"
  }
  return null
}
