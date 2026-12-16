import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useQueryClient } from "@tanstack/react-query"
import { useLingui } from "@lingui/react/macro"
import {
  ClockIcon,
  FileUpIcon,
  FolderIcon,
  LayoutGridIcon,
  LinkIcon,
  ListIcon,
  Loader2Icon,
  PlusIcon,
  SearchIcon,
  ShieldCheckIcon,
  StarIcon,
  TimerIcon,
  UploadCloudIcon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useMemo, useRef, useState } from "react"
import { toast } from "sonner"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { ModelLibraryDetailPanel } from "~/components/model-library/model-library-detail-panel"
import { ModelLibraryVersionDialog } from "~/components/model-library/model-library-version-select"
import {
  ModelLibraryKindHelp,
  KindIcon,
  useKindDescriptions,
} from "~/components/model-library/model-library-kind-help"
import { ModelLibrarySelectedBar } from "~/components/model-library/model-library-selected-bar"
import { ModelLibraryScrollRow } from "~/components/model-library/model-library-scroll-row"
import { ModelLibraryAddDialog } from "~/components/model-library/model-library-add-dialog"
import { ModelLibraryImportDialog } from "~/components/model-library/model-library-import-dialog"
import {
  canUseLibraryItem,
  libraryItemHref,
  ModelLibraryGridItem,
  type ModelLibraryItemActions,
  ModelLibraryListHeader,
  ModelLibraryListItem,
  ModelLibrarySkeleton,
} from "~/components/model-library/model-library-items"
import {
  defaultModelLibraryFilters,
  type ModelLibraryFilters,
  type ModelLibraryItem,
  type ModelLibrarySection,
  type ModelLibrarySort,
  type OfficialCheckpoint,
  type OfficialLora,
} from "~/components/model-library/model-library-types"
import { ModelLibraryUploadDialog } from "~/components/model-library/model-library-upload-dialog"
import { ModelLibraryUploadPanel } from "~/components/model-library/model-library-upload-panel"
import { ModelLibraryUsageMeter } from "~/components/model-library/model-library-usage-meter"
import {
  canFavoriteLibraryItem,
  DETAIL_PANEL_MEDIA_QUERY,
  filterLibraryItems,
  sortByRegistrationOrder,
  fromOfficialCheckpoint,
  fromOfficialLora,
  fromUserModel,
  mergeOfficialAndCommunity,
  pushRecentEntry,
  readRecentEntries,
  hideUnusableLoras,
  sortUsableLorasFirst,
  useModelLibraryViewMode,
} from "~/components/model-library/model-library-utils"
import { Button } from "~/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  useFavoriteUserModels,
  useMyUserModels,
  useToggleUserModelFavorite,
  useUserModelsCount,
  useUserModelsInfinite,
  userModelsQueryKeys,
} from "~/components/user-models/use-user-models"
import { UserModelDeleteDialog } from "~/components/user-models/user-model-delete-dialog"
import { UserModelEditDialog } from "~/components/user-models/user-model-edit-dialog"
import { UserModelLimitUpgradeDialog } from "~/components/user-models/user-model-limit-upgrade-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { useNavigate } from "~/lib/app/locale-router"
import { isR18Genre, isR18OnlyModelName, MODEL_GENRES } from "~/lib/model-genre"
import { MODEL_GENRE_LABELS } from "~/lib/model-genre-label"
import { sortOfficialModels } from "~/lib/official-model-order"
import {
  isSensitiveUserModelRating,
  USER_MODEL_BASE_MODELS,
  userModelOptionLabel,
} from "~/lib/user-models/constants"
import { fetchUserModel } from "~/lib/user-models/client"
import { extractDroppedUrl } from "~/lib/user-models/import-utils"
import { hasVersions } from "~/lib/user-models/versions"
import {
  monthlyLimitOf,
  monthlyUsedOf,
  type UserModel,
  type UserModelKind,
} from "~/lib/user-models/types"
import { useUserModelUploads } from "~/lib/user-models/upload-queue"
import { cn } from "~/lib/utils"

export type ModelLibraryProps = {
  variant: "dialog" | "page"
  initialSection?: ModelLibrarySection
  initialKind?: UserModelKind | null
  officialCheckpoints: OfficialCheckpoint[]
  officialLoras: OfficialLora[]
  /** お気に入りの公式モデル（チェックポイントと LoRA）の id */
  favoriteOfficialIds?: number[]
  /**
   * 生成画面で最近使った公式モデル
   */
  recentOfficialCheckpointIds?: string[]
  onToggleFavorite?(modelId: string, isFavorite: boolean): void
  /**
   * 生成画面で選択中のモデル（ModelLibraryItem.key）
   */
  selectedKeys?: string[]
  /**
   * 生成に使う。指定しないとクリックで公開ページを開く
   */
  onUse?(item: ModelLibraryItem): void
  /**
   * 今のモデルで効くか（生成画面で LoRA が効かない組み合わせに印を付ける）。分からなければ null
   */
  isUsableWithCurrentModel?(item: ModelLibraryItem): boolean | null
  /**
   * 開いたらすぐにファイル選択を出す
   */
  startWithUpload?: boolean
  onSectionChange?(section: ModelLibrarySection): void
  /**
   * 上部に出す補足（推奨プロンプトの設定など）
   */
  toolbarExtra?(state: {
    section: ModelLibrarySection
    kind: UserModelKind | null
  }): React.ReactNode
  /**
   * 下部に出す内容（LoRA の選択数と完了ボタンなど）
   */
  footer?: React.ReactNode
}

const sections: {
  value: ModelLibrarySection
  label: MessageDescriptor
  description: MessageDescriptor
  icon: typeof FolderIcon
}[] = [
  {
    value: "official",
    label: msg`すべてのモデル`,
    description: msg`公式モデルとみんなのモデルをまとめて探せます`,
    icon: ShieldCheckIcon,
  },
  {
    value: "community",
    label: msg`みんなのモデル`,
    description: msg`ユーザーが公開している LoRA・チェックポイントです`,
    icon: UsersIcon,
  },
  {
    value: "mine",
    label: msg`マイモデル`,
    description: msg`自分がアップロードしたモデルです`,
    icon: FolderIcon,
  },
  {
    value: "favorites",
    label: msg({ message: "お気に入り", context: "Favorites" }),
    description: msg`星を付けたモデルです`,
    icon: StarIcon,
  },
  {
    value: "recent",
    label: msg`最近使った`,
    description: msg`生成に使ったモデルが新しい順に並びます`,
    icon: ClockIcon,
  },
]

const sortOptions: { value: ModelLibrarySort; label: MessageDescriptor }[] = [
  { value: "popular", label: msg`人気順` },
  { value: "new", label: msg`新着順` },
  { value: "name", label: msg`名前順` },
]

const baseOptions = USER_MODEL_BASE_MODELS.filter(
  (base) => base.value !== "OTHER"
).sort((a, b) => {
  const order = ["SD1.5", "SDXL", "PONY", "ILLUSTRIOUS", "NOOBAI"]
  return order.indexOf(a.value) - order.indexOf(b.value)
})

function Chip(props: {
  isActive: boolean
  onClick(): void
  children: React.ReactNode
  title?: string
}) {
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-pressed={props.isActive}
      title={props.title}
      className={cn(
        "inline-flex h-7 shrink-0 items-center gap-1 rounded-full border px-3 text-xs transition-colors",
        props.isActive
          ? "border-transparent bg-foreground font-medium text-background"
          : "bg-background text-muted-foreground hover:bg-muted hover:text-foreground"
      )}
    >
      {props.children}
    </button>
  )
}

function EmptyState(props: {
  icon: typeof FolderIcon
  title: string
  description?: string
  children?: React.ReactNode
  className?: string
}) {
  const Icon = props.icon
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center px-6 py-16 text-center",
        props.className
      )}
    >
      <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
        <Icon className="size-6" />
      </span>
      <p className="font-semibold">{props.title}</p>
      {props.description && (
        <p className="mt-1.5 max-w-sm text-muted-foreground text-sm leading-relaxed">
          {props.description}
        </p>
      )}
      {props.children && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {props.children}
        </div>
      )}
    </div>
  )
}

/**
 * 右に詳細パネルを出せる幅か（SSR・スマホでは false）
 */
function useIsDetailPanelWide() {
  const [isWide, setIsWide] = useState(false)
  useEffect(() => {
    const query = window.matchMedia(DETAIL_PANEL_MEDIA_QUERY)
    const update = () => setIsWide(query.matches)
    update()
    query.addEventListener("change", update)
    return () => query.removeEventListener("change", update)
  }, [])
  return isWide
}

const isSafetensors = (file: File) =>
  file.name.toLowerCase().endsWith(".safetensors")

/**
 * モデルライブラリ（公式・みんなのモデル・自分のモデルをまとめて探す・管理する）
 * 生成画面のダイアログと /models/library の両方で使う
 */
export function ModelLibrary(props: ModelLibraryProps) {
  const { t, i18n } = useLingui()
  const isR18Allowed = useR18Allowed()
  const genreOptions = MODEL_GENRES.filter(
    (value) => isR18Allowed || !isR18Genre(value)
  ).map((value) => ({
    value,
    label: i18n._(MODEL_GENRE_LABELS[value]),
  }))
  const authContext = useContext(AuthContext)
  const isDialog = props.variant === "dialog"
  const navigate = useNavigate()

  const [section, setSection] = useState<ModelLibrarySection>(
    props.initialSection ?? "official"
  )
  const [filters, setFilters] = useState<ModelLibraryFilters>({
    ...defaultModelLibraryFilters,
    kind: props.initialKind ?? null,
  })
  const [searchText, setSearchText] = useState("")
  const [viewMode, setViewMode] = useModelLibraryViewMode()
  const [pendingFiles, setPendingFiles] = useState<File[]>([])
  const [isDragging, setIsDragging] = useState(false)
  // URL から追加するダイアログ（null で閉じる。文字列はドロップされた URL）
  const [importUrl, setImportUrl] = useState<string | null>(null)
  // 「＋」で開く、その場で追加するダイアログ
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editing, setEditing] = useState<UserModel | null>(null)
  const [deleting, setDeleting] = useState<UserModel | null>(null)
  const [recentVersion, setRecentVersion] = useState(0)
  // 今のモデルに合わない LoRA は隠す。「表示する」を押したときだけ下に並べて出す
  const [isShowingUnusableLoras, setIsShowingUnusableLoras] = useState(false)
  // PC で右のパネルに詳細を出しているモデル
  const [previewItem, setPreviewItem] = useState<ModelLibraryItem | null>(null)
  // まとまったモデルを選んだとき、使うバージョンを選ぶ（詳細パネルが無い画面）
  const [versionPickItem, setVersionPickItem] =
    useState<ModelLibraryItem | null>(null)
  const queryClient = useQueryClient()
  const isDetailPanelWide = useIsDetailPanelWide()
  const hasDetailPanel = isDialog && isDetailPanelWide
  const kindDescriptions = useKindDescriptions()

  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const sentinelRef = useRef<HTMLDivElement>(null)

  const changeSection = (next: ModelLibrarySection) => {
    setSection(next)
    props.onSectionChange?.(next)
    scrollRef.current?.scrollTo({ top: 0 })
  }

  const updateFilters = (patch: Partial<ModelLibraryFilters>) => {
    setFilters((current) => ({ ...current, ...patch }))
  }

  // 入力が止まってから検索する
  useEffect(() => {
    const timer = setTimeout(() => {
      updateFilters({ q: searchText.trim() })
    }, 300)
    return () => clearTimeout(timer)
  }, [searchText])

  const mine = useMyUserModels()
  const myModels = mine.data?.models ?? []
  const isLimitFull =
    mine.data !== undefined &&
    monthlyLimitOf(mine.data) > 0 &&
    monthlyUsedOf(mine.data) >= monthlyLimitOf(mine.data)

  const [isLimitDialogOpen, setIsLimitDialogOpen] = useState(false)

  // アップロードが登録数の上限で止まったら、その場でプランの案内を出す（1 つのジョブにつき 1 回）
  const uploadJobs = useUserModelUploads()
  // 開く前に止まっていたジョブでは出さない（ライブラリを開き直すたびに出てしまうため）
  const limitNotifiedJobIds = useRef<Set<string> | null>(null)
  if (limitNotifiedJobIds.current === null) {
    limitNotifiedJobIds.current = new Set(
      uploadJobs.filter((job) => job.isLimitExceeded).map((job) => job.id)
    )
  }
  useEffect(() => {
    const notified = limitNotifiedJobIds.current
    if (notified === null) return
    const stopped = uploadJobs.filter(
      (job) => job.isLimitExceeded && !notified.has(job.id)
    )
    if (stopped.length === 0) return
    for (const job of stopped) notified.add(job.id)
    mine.refetch()
    setIsLimitDialogOpen(true)
  }, [uploadJobs])

  // 「すべてのモデル」にはみんなのモデルも混ぜる（LoRA で絞り込んだらみんなの LoRA、それ以外はチェックポイント）
  const isMerged = section === "official"
  const communityIncludeR18 = isMerged ? isR18Allowed : filters.includeR18
  const community = useUserModelsInfinite(
    {
      kind: isMerged
        ? filters.kind === "LORA"
          ? "LORA"
          : "CHECKPOINT"
        : filters.kind,
      q: filters.q,
      baseModel: filters.baseModel,
      sort: filters.sort === "new" ? "new" : "popular",
      ratings: communityIncludeR18 ? ["G", "R15", "R18", "R18G"] : ["G", "R15"],
    },
    { enabled: section === "community" || isMerged }
  )
  const communityCount = useUserModelsCount({
    ratings: filters.includeR18 ? ["G", "R15", "R18", "R18G"] : ["G", "R15"],
  })

  const favoriteIds = props.favoriteOfficialIds ?? []
  const viewerUserId = authContext.isLoggedIn ? authContext.userId : null
  // みんなのモデルのお気に入り（ログイン中だけ読む）
  const userFavorites = useFavoriteUserModels()
  const favoriteUserModelIds = userFavorites.data?.ids ?? []
  const toggleUserFavorite = useToggleUserModelFavorite({
    onError: () =>
      toast(t`お気に入りを変更できませんでした。もう一度お試しください`),
  })

  const officialItems = useMemo(
    () => [
      ...sortOfficialModels(props.officialCheckpoints)
        .filter(
          (model) =>
            isR18Allowed ||
            !isR18OnlyModelName(model.name) ||
            // 選択済みのモデルは消さない
            props.selectedKeys?.includes(`official-checkpoint:${model.id}`)
        )
        .map((model) => fromOfficialCheckpoint(model, favoriteIds)),
      ...props.officialLoras.map((model) =>
        fromOfficialLora(model, favoriteIds)
      ),
    ],
    [
      props.officialCheckpoints,
      props.officialLoras,
      favoriteIds,
      isR18Allowed,
      props.selectedKeys,
    ]
  )

  const officialByKey = useMemo(
    () => new Map(officialItems.map((item) => [item.key, item])),
    [officialItems]
  )

  const recentItems = useMemo(() => {
    const stored = readRecentEntries()
    const keys = new Set(stored.map((entry) => entry.key))
    const fromHost = (props.recentOfficialCheckpointIds ?? [])
      .map((id) => officialByKey.get(`official-checkpoint:${id}`))
      .filter(
        (item): item is ModelLibraryItem =>
          item !== undefined && !keys.has(item.key)
      )
    const myByKey = new Map(
      myModels.map((model) => [
        `user:${model.id}`,
        fromUserModel(model, viewerUserId, favoriteUserModelIds),
      ])
    )
    return [
      ...stored.map(
        (entry) =>
          officialByKey.get(entry.key) ?? myByKey.get(entry.key) ?? entry
      ),
      ...fromHost,
    ]
  }, [
    officialByKey,
    props.recentOfficialCheckpointIds,
    recentVersion,
    myModels,
    viewerUserId,
  ])

  const listItems = (): ModelLibraryItem[] => {
    if (section === "official") {
      const official = filterLibraryItems(officialItems, filters)
      const communityItems = filterLibraryItems(
        (community.data?.pages ?? [])
          .flatMap((page) => page.models)
          .map((model) =>
            fromUserModel(model, viewerUserId, favoriteUserModelIds)
          ),
        filters,
        { keepOrder: true }
      )
      if (filters.sort === "popular") {
        return mergeOfficialAndCommunity(official, communityItems)
      }
      return filterLibraryItems([...official, ...communityItems], filters)
    }
    if (section === "favorites") {
      // お気に入りは人気順の並び替えに左右されないよう、公式モデルの登録順のまま出す
      const favorites = sortByRegistrationOrder(
        officialItems.filter((item) => item.isFavorite),
        props.officialCheckpoints.map(
          (model) => `official-checkpoint:${model.id}`
        )
      )
      // みんなのモデルのお気に入りは、新しく入れた順に公式の後ろへ並べる
      const favoriteUserItems = (userFavorites.data?.models ?? [])
        .filter(
          (model) => isR18Allowed || !isSensitiveUserModelRating(model.rating)
        )
        .map((model) =>
          fromUserModel(model, viewerUserId, favoriteUserModelIds)
        )
      return filterLibraryItems([...favorites, ...favoriteUserItems], filters, {
        keepOrder: filters.sort === "popular",
      })
    }
    if (section === "recent") {
      return filterLibraryItems(recentItems, filters, { keepOrder: true })
    }
    if (section === "mine") {
      return filterLibraryItems(
        myModels.map((model) =>
          fromUserModel(model, viewerUserId, favoriteUserModelIds)
        ),
        filters
      )
    }
    const models = (community.data?.pages ?? []).flatMap((page) => page.models)
    const communityItems = models.map((model) =>
      fromUserModel(model, viewerUserId, favoriteUserModelIds)
    )
    if (filters.sort === "name") {
      return [...communityItems].sort((a, b) =>
        a.name.localeCompare(b.name, "ja")
      )
    }
    return communityItems
  }

  const listedItems = listItems()
  const { items: usableItems, hiddenCount: hiddenUnusableCount } =
    hideUnusableLoras(
      listedItems,
      props.isUsableWithCurrentModel,
      props.selectedKeys ?? []
    )
  const items = isShowingUnusableLoras
    ? sortUsableLorasFirst(listedItems, props.isUsableWithCurrentModel)
    : usableItems

  const unusableLorasNotice =
    hiddenUnusableCount > 0 || isShowingUnusableLoras ? (
      <div className="mb-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-muted/60 px-3 py-2 text-muted-foreground text-xs">
        <span>
          {isShowingUnusableLoras
            ? t`今のモデルに合わない LoRA も表示しています（選んでも効きません）`
            : t`今のモデルに合わない LoRA を ${hiddenUnusableCount} 件隠しています`}
        </span>
        {/* 文字だけだと地の文と見分けにくく、高さ 16px で押しにくかったので小さなボタンの形にする */}
        <button
          type="button"
          className="inline-flex min-h-6 items-center rounded-full border bg-background px-2.5 font-medium text-foreground hover:bg-muted"
          onClick={() => setIsShowingUnusableLoras((value) => !value)}
        >
          {isShowingUnusableLoras ? t`隠す` : t`表示する`}
        </button>
      </div>
    ) : null

  const isLoading =
    (section === "community" && community.isLoading) ||
    // 混ぜた一覧で公式に当てはまるものがないときは、みんなのモデルを読み終えるまで「見つからない」を出さない
    (isMerged && community.isLoading && items.length === 0) ||
    (section === "mine" && authContext.isLoggedIn && mine.isLoading)

  // 無限スクロール（みんなのモデル）
  useEffect(() => {
    if (section !== "community" && !isMerged) return
    const target = sentinelRef.current
    if (!target) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (
          entries[0]?.isIntersecting &&
          community.hasNextPage &&
          !community.isFetchingNextPage
        ) {
          community.fetchNextPage()
        }
      },
      { root: scrollRef.current, rootMargin: "400px" }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [
    section,
    isMerged,
    community.hasNextPage,
    community.isFetchingNextPage,
    items.length,
  ])

  const selectedKeys = props.selectedKeys ?? []

  const applyItem = (item: ModelLibraryItem) => {
    if (!props.onUse) return
    if (!canUseLibraryItem(item)) {
      toast(t`このモデルはまだ生成に使えません`)
      return
    }
    const isRemoving = item.kind === "LORA" && selectedKeys.includes(item.key)
    if (!isRemoving) {
      pushRecentEntry(item)
      setRecentVersion((value) => value + 1)
    }
    props.onUse(item)
  }

  /**
   * まとまったモデルのバージョンを選んで使う（選んだバージョンの id で生成する）
   */
  const applyVersion = async (item: ModelLibraryItem, versionId: string) => {
    if (!item.userModel || versionId === item.userModel.id) {
      applyItem(item)
      return
    }
    try {
      const version = await queryClient.fetchQuery({
        queryKey: userModelsQueryKeys.detail(versionId),
        queryFn: () => fetchUserModel(versionId),
        staleTime: 60_000,
      })
      applyItem(fromUserModel(version, viewerUserId, favoriteUserModelIds))
    } catch {
      toast(t`このバージョンを読み込めませんでした`)
    }
  }

  const actions: ModelLibraryItemActions = {
    onUse: props.onUse ? applyItem : undefined,
    onEdit: (item) => {
      if (item.userModel) setEditing(item.userModel)
    },
    onDelete: (item) => {
      if (item.userModel) setDeleting(item.userModel)
    },
    onToggleFavorite: (item) => {
      if (item.userModel) {
        toggleUserFavorite.mutate({
          model: item.userModel,
          isFavorite: !item.isFavorite,
        })
        return
      }
      const model = item.officialCheckpoint ?? item.officialLora
      if (model) {
        props.onToggleFavorite?.(model.id, !item.isFavorite)
      }
    },
    // 公式はホストが保存先を渡したとき、みんなのモデルはログイン中だけ星を出す
    canToggleFavorite: (item) =>
      canFavoriteLibraryItem(item) &&
      (item.userModel
        ? authContext.isLoggedIn
        : props.onToggleFavorite !== undefined),
    onPreview: hasDetailPanel ? (item) => setPreviewItem(item) : undefined,
    previewKey: hasDetailPanel ? previewItem?.key ?? null : null,
    isSelected: (item) => selectedKeys.includes(item.key),
    openInNewTab: isDialog,
    isUsableWithCurrentModel: props.isUsableWithCurrentModel,
  }

  // 使用中のモデルを一覧から引く（一覧にまだ出ていないみんなのモデルは使用中バーが id から取る）
  const knownItems = new Map<string, ModelLibraryItem>(officialByKey)
  for (const model of myModels) {
    knownItems.set(
      `user:${model.id}`,
      fromUserModel(model, viewerUserId, favoriteUserModelIds)
    )
  }
  for (const model of userFavorites.data?.models ?? []) {
    knownItems.set(
      `user:${model.id}`,
      fromUserModel(model, viewerUserId, favoriteUserModelIds)
    )
  }
  for (const page of community.data?.pages ?? []) {
    for (const model of page.models) {
      knownItems.set(
        `user:${model.id}`,
        fromUserModel(model, viewerUserId, favoriteUserModelIds)
      )
    }
  }
  const activePreview = previewItem
    ? knownItems.get(previewItem.key) ??
      items.find((item) => item.key === previewItem.key) ??
      previewItem
    : null

  const onActivate = (item: ModelLibraryItem) => {
    // PC のダイアログでは、クリックで右のパネルに説明と作例を出す（「使う」はパネルから）
    if (hasDetailPanel && props.onUse && canUseLibraryItem(item)) {
      setPreviewItem(item)
      return
    }
    // ダイアログではクリックで生成に使う。ページでは公開ページを開く
    if (isDialog && props.onUse && canUseLibraryItem(item)) {
      if (item.userModel && hasVersions(item.userModel)) {
        setVersionPickItem(item)
        return
      }
      applyItem(item)
      return
    }
    if (item.isOwn && item.userModel && !canUseLibraryItem(item)) {
      setEditing(item.userModel)
      return
    }
    const href = libraryItemHref(item)
    if (!href) {
      if (props.onUse && canUseLibraryItem(item)) applyItem(item)
      return
    }
    if (isDialog) {
      window.open(href, "_blank")
    } else {
      navigate(href)
    }
  }

  /**
   * アップロードを始める前の確認（ログイン・上限）
   */
  const canStartUpload = (): boolean => {
    if (!authContext.isLoggedIn) {
      toast(t`アップロードするにはログインしてください`)
      changeSection("mine")
      return false
    }
    if (isLimitFull) {
      // トーストだけでは続ける方法が分からないので、プランの案内（そのまま決済へ進める）を出す
      setIsLimitDialogOpen(true)
      return false
    }
    return true
  }

  const addFiles = (files: File[]) => {
    if (files.length === 0) return
    const accepted = files.filter(isSafetensors)
    if (accepted.length < files.length) {
      toast(
        t`.safetensors 形式のファイルだけアップロードできます（.ckpt / .pt は安全のため使えません）`
      )
    }
    if (accepted.length === 0) return
    if (!canStartUpload()) return
    setPendingFiles((current) => [...current, ...accepted])
  }

  const openFilePicker = () => {
    if (!canStartUpload()) return
    fileInputRef.current?.click()
  }

  const openImportDialog = (url = "") => {
    if (!canStartUpload()) return
    setImportUrl(url)
  }

  // ファイルか URL（リンクやアドレスバーからのドラッグ）を受け付ける
  const isAcceptedDrag = (event: React.DragEvent) =>
    event.dataTransfer.types.includes("Files") ||
    event.dataTransfer.types.includes("text/uri-list")

  useEffect(() => {
    if (!props.startWithUpload) return
    if (authContext.isLoading) return
    if (authContext.isLoggedIn && mine.isLoading) return
    if (canStartUpload()) {
      fileInputRef.current?.click()
    }
  }, [props.startWithUpload, authContext.isLoading, mine.isLoading])

  const onDragEnter = (event: React.DragEvent) => {
    if (!isAcceptedDrag(event)) return
    event.preventDefault()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const onDragLeave = (event: React.DragEvent) => {
    if (!isAcceptedDrag(event)) return
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const onDragOver = (event: React.DragEvent) => {
    if (!isAcceptedDrag(event)) return
    event.preventDefault()
    event.dataTransfer.dropEffect = "copy"
  }

  const onDrop = (event: React.DragEvent) => {
    if (!isAcceptedDrag(event)) return
    event.preventDefault()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (event.dataTransfer.files.length > 0) {
      addFiles([...event.dataTransfer.files])
      return
    }
    const url = extractDroppedUrl(event.dataTransfer)
    if (url) openImportDialog(url)
  }

  const currentSection =
    sections.find((item) => item.value === section) ?? sections[0]
  const hasFilters =
    filters.q !== "" ||
    filters.kind !== null ||
    filters.baseModel !== null ||
    filters.genre !== null
  const linkTarget = isDialog ? "_blank" : undefined

  const sectionCount = (value: ModelLibrarySection): string | null => {
    if (value === "official") return String(officialItems.length)
    if (value === "community" && typeof communityCount.data === "number") {
      return communityCount.data.toLocaleString()
    }
    if (value === "mine" && mine.data) return String(mine.data.used)
    if (value === "favorites") {
      // 消えたモデルの id も残っていることがあるので、一覧にあるものだけ数える
      const count =
        officialItems.filter((item) => item.isFavorite).length +
        favoriteUserModelIds.length
      return count > 0 ? String(count) : null
    }
    return null
  }

  // 「＋」はメニューを挟まず、その場で追加するダイアログを開く（ログイン・上限の案内もダイアログの中で出す）
  const openAddDialog = () => setIsAddDialogOpen(true)

  const uploadButton = (
    <Button
      className="h-9 shrink-0 gap-1.5 rounded-full px-4"
      onClick={openAddDialog}
    >
      <PlusIcon className="size-4" />
      <span>{t`アップロード`}</span>
    </Button>
  )

  const renderContent = () => {
    if (section === "mine" && !authContext.isLoggedIn) {
      return (
        <EmptyState
          icon={FolderIcon}
          title={t`ログインすると自分のモデルを管理できます`}
          description={t`LoRA やチェックポイントをアップロードして、Aipictors の生成機で使えるようになります。`}
        >
          <LoginDialogButton label={t`ログイン`} />
        </EmptyState>
      )
    }

    if (isLoading) {
      return <ModelLibrarySkeleton viewMode={viewMode} />
    }

    if (section === "community" && community.isError) {
      return (
        <EmptyState
          icon={UsersIcon}
          title={t`読み込めませんでした`}
          description={t`通信状態を確認して、もう一度お試しください。`}
        >
          <Button variant="outline" onClick={() => community.refetch()}>
            {t`再読み込み`}
          </Button>
        </EmptyState>
      )
    }

    if (items.length === 0 && hiddenUnusableCount > 0) {
      return (
        <EmptyState
          icon={SearchIcon}
          title={t`今のモデルに合う LoRA はありません`}
          description={t`合わない LoRA を ${hiddenUnusableCount} 件隠しています。モデルを切り替えると使える LoRA が出てきます。`}
        >
          <Button
            variant="outline"
            onClick={() => setIsShowingUnusableLoras(true)}
          >
            {t`合わない LoRA も表示する`}
          </Button>
        </EmptyState>
      )
    }

    if (items.length === 0) {
      if (hasFilters) {
        return (
          <EmptyState
            icon={SearchIcon}
            title={t`条件に合うモデルはありません`}
            description={t`キーワードや絞り込みを変えてみてください。`}
          >
            <Button
              variant="outline"
              onClick={() => {
                setSearchText("")
                updateFilters({
                  q: "",
                  kind: null,
                  baseModel: null,
                  genre: null,
                })
              }}
            >
              {t`条件をクリア`}
            </Button>
          </EmptyState>
        )
      }
      if (section === "mine") {
        return (
          <div className="flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-14 text-center">
            <span className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <UploadCloudIcon className="size-7" />
            </span>
            <span className="font-semibold">{t`まだモデルがありません`}</span>
            <span className="mt-1.5 max-w-sm text-muted-foreground text-sm leading-relaxed">
              {t`.safetensors ファイルか Civitai のモデルページの URL をここにドラッグしてください。種類やベースモデルは自動で入ります。`}
            </span>
            <div className="mt-5 flex flex-wrap justify-center gap-2">
              <Button onClick={openFilePicker} className="rounded-full">
                <FileUpIcon className="mr-1.5 size-4" />
                {t`ファイルを選ぶ`}
              </Button>
              <Button
                variant="outline"
                onClick={() => openImportDialog()}
                className="rounded-full"
              >
                <LinkIcon className="mr-1.5 size-4" />
                {t`URL から追加`}
              </Button>
            </div>
          </div>
        )
      }
      if (section === "favorites") {
        return (
          <EmptyState
            icon={StarIcon}
            title={t`お気に入りはまだありません`}
            description={t`モデルのサムネイルの右下の星を押すと、お気に入りに追加できます。ここからすぐ選べます。`}
          >
            <Button variant="outline" onClick={() => changeSection("official")}>
              {t`モデルを見る`}
            </Button>
          </EmptyState>
        )
      }
      if (section === "recent") {
        return (
          <EmptyState
            icon={ClockIcon}
            title={t`最近使ったモデルはありません`}
            description={t`生成に使ったモデルがここに並びます。`}
          >
            <Button variant="outline" onClick={() => changeSection("official")}>
              {t`公式モデルを見る`}
            </Button>
          </EmptyState>
        )
      }
      return (
        <EmptyState
          icon={UsersIcon}
          title={t`まだモデルがありません`}
          description={t`最初のモデルをアップロードしてみませんか。`}
        >
          <Button onClick={openAddDialog}>
            <PlusIcon className="mr-1 size-4" />
            {t`アップロード`}
          </Button>
        </EmptyState>
      )
    }

    return (
      <>
        {unusableLorasNotice}
        {viewMode === "grid" ? (
          <div className="grid @3xl:grid-cols-4 @5xl:grid-cols-5 @7xl:grid-cols-6 @lg:grid-cols-3 grid-cols-2 gap-3">
            {items.map((item) => (
              <ModelLibraryGridItem
                key={item.key}
                item={item}
                actions={actions}
                onActivate={onActivate}
              />
            ))}
          </div>
        ) : (
          <div className="overflow-hidden rounded-xl border">
            <ModelLibraryListHeader />
            {items.map((item) => (
              <ModelLibraryListItem
                key={item.key}
                item={item}
                actions={actions}
                onActivate={onActivate}
              />
            ))}
          </div>
        )}
        {(section === "community" || isMerged) && (
          <div ref={sentinelRef} className="flex justify-center py-6">
            {community.isFetchingNextPage && (
              <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
            )}
          </div>
        )}
      </>
    )
  }

  return (
    <div
      className={cn(
        "relative flex h-full min-h-0 flex-col bg-background md:flex-row"
      )}
      onDragEnter={onDragEnter}
      onDragLeave={onDragLeave}
      onDragOver={onDragOver}
      onDrop={onDrop}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".safetensors"
        multiple
        // display:none の input は iPhone の Safari で click() してもファイル選択が開かないことがある
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(event) => {
          addFiles([...(event.target.files ?? [])])
          event.target.value = ""
        }}
      />

      {/* サイドバー（スマホでは上部の切り替え） */}
      <nav
        aria-label={t`モデルライブラリ`}
        className={cn(
          "flex shrink-0 flex-col md:w-56 md:border-r",
          "md:bg-muted/30"
        )}
      >
        <div className="hidden px-5 pt-5 pb-3 md:block">
          <p className="font-bold text-base">{t`モデルライブラリ`}</p>
        </div>
        <div className="flex gap-1 overflow-x-auto px-3 pt-3 pb-2 md:flex-col md:gap-0.5 md:overflow-visible md:pt-0">
          {sections.map((item) => {
            const Icon = item.icon
            const isActive = section === item.value
            const count = sectionCount(item.value)
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => changeSection(item.value)}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex shrink-0 items-center gap-2 rounded-full px-3.5 py-1.5 text-sm transition-colors md:gap-3 md:py-2",
                  isActive
                    ? "bg-primary/10 font-semibold text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                <Icon className="hidden size-4 md:block" />
                <span className="flex-1 text-left">{i18n._(item.label)}</span>
                {count !== null && (
                  <span className="hidden text-xs tabular-nums opacity-70 md:inline">
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </div>
        {authContext.isLoggedIn && mine.data && (
          <div className="mt-auto hidden border-t px-5 py-4 md:block">
            <p className="mb-2 font-medium text-xs">{t`今月の登録容量`}</p>
            <ModelLibraryUsageMeter
              compact
              used={monthlyUsedOf(mine.data)}
              limit={monthlyLimitOf(mine.data)}
              resetsAt={mine.data.resetsAt}
              planType={mine.data.planType}
              linkTarget={linkTarget}
            />
          </div>
        )}
      </nav>

      <div className="flex min-h-0 min-w-0 flex-1">
        <div className="flex min-h-0 min-w-0 flex-1 flex-col">
          {/* 上部の検索・操作 */}
          <div
            className={cn(
              "space-y-3 border-b px-3 pt-1 pb-3 md:px-5 md:pt-4",
              isDialog && "md:pr-14"
            )}
          >
            <div className="flex items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <SearchIcon className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-3.5 size-4 text-muted-foreground" />
                <input
                  type="search"
                  value={searchText}
                  onChange={(event) => setSearchText(event.target.value)}
                  placeholder={t`モデルを検索`}
                  className="h-10 w-full rounded-full border border-transparent bg-muted/70 pr-9 pl-10 text-sm outline-none transition-colors placeholder:text-muted-foreground focus:border-ring focus:bg-background"
                />
                {searchText && (
                  <button
                    type="button"
                    onClick={() => setSearchText("")}
                    className="-translate-y-1/2 absolute top-1/2 right-2 rounded-full p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                    aria-label={t`検索をクリア`}
                  >
                    <XIcon className="size-3.5" />
                  </button>
                )}
              </div>
              <div className="hidden sm:block">{uploadButton}</div>
              <Button
                size="icon"
                className="size-10 shrink-0 rounded-full sm:hidden"
                aria-label={t`アップロード`}
                onClick={openAddDialog}
                data-testid="model-library-add-button"
              >
                <PlusIcon className="size-5" />
              </Button>
            </div>
            <div className="flex items-center gap-1">
              <ModelLibraryScrollRow>
                <Chip
                  isActive={filters.kind === "LORA"}
                  title={kindDescriptions.LORA}
                  onClick={() =>
                    updateFilters({
                      kind: filters.kind === "LORA" ? null : "LORA",
                    })
                  }
                >
                  <KindIcon kind="LORA" className="size-3.5" />
                  LoRA
                </Chip>
                <Chip
                  isActive={filters.kind === "CHECKPOINT"}
                  title={kindDescriptions.CHECKPOINT}
                  onClick={() =>
                    updateFilters({
                      kind: filters.kind === "CHECKPOINT" ? null : "CHECKPOINT",
                    })
                  }
                >
                  <KindIcon kind="CHECKPOINT" className="size-3.5" />
                  {t`チェックポイント`}
                </Chip>
                <span className="mx-1 h-4 w-px shrink-0 bg-border" />
                {section !== "community" && filters.kind !== "LORA" && (
                  <>
                    <Chip
                      isActive={filters.genre === null}
                      onClick={() => updateFilters({ genre: null })}
                    >
                      {t`すべて`}
                    </Chip>
                    {genreOptions.map((genre) => (
                      <Chip
                        key={genre.value}
                        isActive={filters.genre === genre.value}
                        onClick={() =>
                          updateFilters({
                            genre:
                              filters.genre === genre.value
                                ? null
                                : genre.value,
                          })
                        }
                      >
                        {genre.label}
                      </Chip>
                    ))}
                    <span className="mx-1 h-4 w-px shrink-0 bg-border" />
                  </>
                )}
                {baseOptions.map((base) => (
                  <Chip
                    key={base.value}
                    isActive={filters.baseModel === base.value}
                    onClick={() =>
                      updateFilters({
                        baseModel:
                          filters.baseModel === base.value ? null : base.value,
                      })
                    }
                  >
                    {userModelOptionLabel(base.label, i18n)}
                  </Chip>
                ))}
                {section === "community" && (
                  <>
                    <span className="mx-1 h-4 w-px shrink-0 bg-border" />
                    <Chip
                      isActive={filters.includeR18}
                      onClick={() =>
                        updateFilters({ includeR18: !filters.includeR18 })
                      }
                    >
                      {t`R-18 も表示`}
                    </Chip>
                  </>
                )}
              </ModelLibraryScrollRow>
              <ModelLibraryKindHelp />
            </div>
            {props.toolbarExtra?.({ section, kind: filters.kind })}
          </div>

          {props.onUse && selectedKeys.length > 0 && (
            <ModelLibrarySelectedBar
              keys={selectedKeys}
              resolve={(key) => knownItems.get(key) ?? null}
              viewerUserId={viewerUserId}
              onRemoveLora={applyItem}
            />
          )}

          <div
            ref={scrollRef}
            className={cn(
              "@container min-h-0 flex-1 overflow-y-auto px-3 py-4 md:px-5"
            )}
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h2 className="font-semibold text-base">
                  {i18n._(currentSection.label)}
                </h2>
                <p className="truncate text-muted-foreground text-xs">
                  {i18n._(currentSection.description)}
                </p>
                {filters.kind && (
                  <p
                    data-testid="model-library-kind-note"
                    className="mt-1 flex items-start gap-1.5 text-muted-foreground text-xs leading-relaxed"
                  >
                    <KindIcon kind={filters.kind} className="mt-0.5 size-3.5" />
                    <span>{kindDescriptions[filters.kind]}</span>
                  </p>
                )}
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                {section !== "recent" && (
                  <Select
                    value={filters.sort}
                    onValueChange={(value) =>
                      updateFilters({ sort: value as ModelLibrarySort })
                    }
                  >
                    <SelectTrigger
                      className="h-8 w-auto shrink-0 gap-1 rounded-full border-none bg-transparent px-2.5 text-xs hover:bg-muted"
                      aria-label={t`並び順`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent align="end">
                      {sortOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {i18n._(option.label)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
                <fieldset
                  className="flex shrink-0 items-center rounded-full border p-0.5"
                  aria-label={t`表示方法`}
                >
                  {(
                    [
                      {
                        value: "grid",
                        label: t`グリッドで表示`,
                        icon: LayoutGridIcon,
                      },
                      { value: "list", label: t`リストで表示`, icon: ListIcon },
                    ] as const
                  ).map((option) => {
                    const Icon = option.icon
                    const isActive = viewMode === option.value
                    return (
                      <button
                        key={option.value}
                        type="button"
                        aria-pressed={isActive}
                        aria-label={option.label}
                        title={option.label}
                        onClick={() => setViewMode(option.value)}
                        className={cn(
                          "flex size-7 items-center justify-center rounded-full transition-colors",
                          isActive
                            ? "bg-foreground text-background"
                            : "text-muted-foreground hover:text-foreground"
                        )}
                      >
                        <Icon className="size-3.5" />
                      </button>
                    )
                  })}
                </fieldset>
              </div>
            </div>
            {filters.kind !== "LORA" && (
              // カードの「生成 約◯秒」は生成そのものの時間。混んでいるときの待ち時間は別にかかる
              <p className="-mt-2 mb-3 flex items-start gap-1 text-muted-foreground text-xs">
                <TimerIcon className="mt-px size-3.5 shrink-0" />
                {t`生成時間は 1 枚の目安です。待ち人数による待ち時間は別にかかります`}
              </p>
            )}
            {section === "mine" && authContext.isLoggedIn && mine.data && (
              <ModelLibraryUsageMeter
                used={monthlyUsedOf(mine.data)}
                limit={monthlyLimitOf(mine.data)}
                resetsAt={mine.data.resetsAt}
                planType={mine.data.planType}
                linkTarget={linkTarget}
                className="mb-5 max-w-md rounded-xl border bg-muted/30 px-4 py-3"
              />
            )}
            {renderContent()}
            {section === "community" && !props.onUse && items.length > 0 && (
              <p className="pt-2 pb-6 text-center text-muted-foreground text-xs">
                {t`気になるモデルは「…」から公開ページを開くと、サンプル画像や使い方を確認できます`}
              </p>
            )}
          </div>

          {props.footer}
        </div>
        {hasDetailPanel && (
          <ModelLibraryDetailPanel
            item={activePreview}
            isSelected={
              activePreview ? selectedKeys.includes(activePreview.key) : false
            }
            isUsable={
              activePreview
                ? props.isUsableWithCurrentModel?.(activePreview) ?? null
                : null
            }
            onUse={props.onUse ? applyItem : undefined}
            onUseVersion={props.onUse ? applyVersion : undefined}
            isSelectedKey={(key) => selectedKeys.includes(key)}
          />
        )}
      </div>

      <ModelLibraryVersionDialog
        item={versionPickItem}
        isSelectedKey={(key) => selectedKeys.includes(key)}
        onClose={() => setVersionPickItem(null)}
        onUse={applyVersion}
      />

      {isDragging && (
        <div className="pointer-events-none absolute inset-2 z-40 flex flex-col items-center justify-center rounded-2xl border-2 border-primary border-dashed bg-primary/10 backdrop-blur-[2px]">
          <UploadCloudIcon className="mb-3 size-10 text-primary" />
          <p className="font-semibold text-primary">{t`ドロップしてアップロード`}</p>
          <p className="mt-1 text-muted-foreground text-sm">
            {t`.safetensors（LoRA・チェックポイント）または Civitai の URL`}
          </p>
        </div>
      )}

      <ModelLibraryUploadPanel
        isInDialog={isDialog}
        onShowPlans={() => {
          mine.refetch()
          setIsLimitDialogOpen(true)
        }}
        className={cn("absolute right-4 bottom-4", props.footer && "bottom-20")}
      />

      <ModelLibraryAddDialog
        isOpen={isAddDialogOpen}
        onOpenChange={setIsAddDialogOpen}
        isLoggedIn={authContext.isLoggedIn}
        usage={
          mine.data
            ? {
                used: monthlyUsedOf(mine.data),
                limit: monthlyLimitOf(mine.data),
                resetsAt: mine.data.resetsAt,
                planType: mine.data.planType,
              }
            : null
        }
        isLimitFull={isLimitFull}
        onFiles={(files) => {
          setIsAddDialogOpen(false)
          addFiles(files)
        }}
        onUrl={(url) => {
          setIsAddDialogOpen(false)
          openImportDialog(url)
        }}
        onShowUpgrade={() => {
          setIsAddDialogOpen(false)
          setIsLimitDialogOpen(true)
        }}
        linkTarget={linkTarget}
      />

      <ModelLibraryImportDialog
        isOpen={importUrl !== null}
        initialUrl={importUrl}
        onOpenChange={(isOpen) => {
          if (!isOpen) setImportUrl(null)
        }}
        onStarted={() => changeSection("mine")}
        onImported={() => mine.refetch()}
        onLimitExceeded={() => {
          setImportUrl(null)
          mine.refetch()
          setIsLimitDialogOpen(true)
        }}
        linkTarget={linkTarget}
      />

      {mine.data && (
        <UserModelLimitUpgradeDialog
          open={isLimitDialogOpen}
          onOpenChange={setIsLimitDialogOpen}
          used={monthlyUsedOf(mine.data)}
          limit={monthlyLimitOf(mine.data)}
          resetsAt={mine.data.resetsAt}
          planType={mine.data.planType}
          linkTarget={linkTarget}
        />
      )}

      <ModelLibraryUploadDialog
        file={pendingFiles[0] ?? null}
        remainingCount={Math.max(0, pendingFiles.length - 1)}
        onDone={() => setPendingFiles((current) => current.slice(1))}
        onUploaded={() => mine.refetch()}
      />

      {editing && (
        <UserModelEditDialog
          key={editing.id}
          model={editing}
          isOpen={editing !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setEditing(null)
          }}
          onUpdated={() => mine.refetch()}
        />
      )}
      {deleting && (
        <UserModelDeleteDialog
          model={deleting}
          isOpen={deleting !== null}
          onOpenChange={(isOpen) => {
            if (!isOpen) setDeleting(null)
          }}
          onDeleted={() => mine.refetch()}
        />
      )}
    </div>
  )
}
