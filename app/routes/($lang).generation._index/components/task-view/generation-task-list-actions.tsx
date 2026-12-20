import { useLingui } from "@lingui/react/macro"
import { useMutation } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  ArrowUpNarrowWideIcon,
  LockKeyholeIcon,
  MaximizeIcon,
  MinimizeIcon,
  RefreshCwIcon,
  SquareCheckIcon,
} from "lucide-react"
import { useCallback, useState } from "react"
import { Button } from "~/components/ui/button"
import { GenerationCutoutButton } from "~/routes/($lang).generation._index/components/generation-cutout-button"
import { GenerationTasksDeleteButton } from "~/routes/($lang).generation._index/components/generation-tasks-delete-button"
import { GenerationImageDownloadButton } from "~/routes/($lang).generation._index/components/task-view/generation-image-download-button"
import { GenerationImagePostButton } from "~/routes/($lang).generation._index/components/task-view/generation-image-upload-button"
import {
  GenerationInfoDownloadButton,
  GenerationInfoImportButton,
} from "~/routes/($lang).generation._index/components/task-view/generation-info-file-buttons"
import { GenerationTaskActionDropdownMenu } from "~/routes/($lang).generation._index/components/task-view/generation-task-action-dropdown-menu"
import { GenerationTaskCountSelect } from "~/routes/($lang).generation._index/components/task-view/generation-task-count-select"
import { GenerationTaskRatingSelect } from "~/routes/($lang).generation._index/components/task-view/generation-task-rating-select"
import { GenerationTasksProtectButton } from "~/routes/($lang).generation._index/components/task-view/generation-tasks-protect-button"
import { GenerationThumbnailColumnsButtons } from "~/routes/($lang).generation._index/components/task-view/generation-thumbnail-columns-buttons"
import { GenerationConfigContext } from "~/routes/($lang).generation._index/contexts/generation-config-context"
import type { TaskListThumbnailType } from "~/routes/($lang).generation._index/types/task-list-thumbnail-type"
import type { GenerationInfoSource } from "~/routes/($lang).generation._index/utils/generation-info-file"

type Props = {
  rating: number
  protect: number
  thumbnailSize: number
  thumbnailType: TaskListThumbnailType
  selectedTaskIds: string[]
  hidedTaskIds: string[]
  isEditMode: boolean
  showCountInput?: boolean
  showHistoryExpandButton?: boolean
  viewCount?: number
  onChangeRating(rating: number): void
  onChangeProtect(protect: number): void
  /** 古い順に並べている */
  isOldestFirst?: boolean
  onChangeOldestFirst?(value: boolean): void
  onChangeViewCount(count: number): void
  onChangeThumbnailType(type: TaskListThumbnailType): void
  setThumbnailSize(size: number): void
  setSelectedTaskIds(selectedTaskIds: string[]): void
  setHidedTaskIds(selectedTaskIds: string[]): void
  onToggleEditMode(): void
  onSelectAll(): void
  onCancelAll(): void
  onRefresh?(): void
  /** 保存期限切れでプランの案内中の履歴（まとめてダウンロード・投稿から外す） */
  retentionLockedTaskIds?: string[]
  /** いま保護している履歴の nanoid（まとめて保護・保護済みの絞り込みに使う） */
  protectedTaskIds?: string[]
  /** 保護できる枚数（無料 56・ライト 100・スタンダード 150・プレミアム 200） */
  maxProtectedCount?: number
  /** まとめて保護・保護を外したあと */
  onProtectedChange?(): void
  /** 生成情報のダウンロードに使う、表示中の履歴 */
  generationInfoItems?: (GenerationInfoSource & { nanoid?: string | null })[]
}

/**
 * 履歴の操作
 */
export function GenerationTaskListActions(props: Props) {
  const [deleteTask] = useMutation(deleteImageGenerationResultMutation)
  const { t } = useLingui()

  const [isRefreshDisabled, setIsRefreshDisabled] = useState(false)

  const state = GenerationConfigContext.useSelector((snap) => {
    return snap.value
  })

  const [isDeletedLoading, setIsDeletedLoading] = useState(false)

  /**
   * 更新ボタンクリック時の処理（連打防止機能付き）
   */
  const handleRefresh = useCallback(async () => {
    if (isRefreshDisabled || !props.onRefresh) return

    // 連打防止のため3秒間ボタンを無効化
    setIsRefreshDisabled(true)

    try {
      await props.onRefresh()
    } finally {
      // 3秒後にボタンを再有効化
      setTimeout(() => {
        setIsRefreshDisabled(false)
      }, 3000)
    }
  }, [props.onRefresh, isRefreshDisabled])

  const onTrashTasks = async () => {
    try {
      setIsDeletedLoading(true)
      const promises = props.selectedTaskIds.map((taskId) =>
        deleteTask({
          variables: {
            input: {
              nanoid: taskId,
            },
          },
        }),
      )
      await Promise.all(promises)
      setIsDeletedLoading(false)
      props.setHidedTaskIds([...props.hidedTaskIds, ...props.selectedTaskIds])
      props.setSelectedTaskIds([])
    } catch (error) {
      console.error("Error in task deletion:", error)
    }
  }

  const { send } = GenerationConfigContext.useActorRef()

  const openFullHistory = () => {
    send({ type: "OPEN_FULL_HISTORY_LIST" })
  }

  const selectedCount = props.selectedTaskIds.length
  const isEmpty = selectedCount === 0
  // 保存期限切れ（プランで戻せるもの）は画像として使えないので、ダウンロード・投稿から外す（削除と生成情報はできる）
  const lockedIds = new Set(props.retentionLockedTaskIds ?? [])
  const usableTaskIds = props.selectedTaskIds.filter((id) => !lockedIds.has(id))
  const lockedCount = selectedCount - usableTaskIds.length
  const protectedTaskIds = props.protectedTaskIds ?? []
  const protectedCount = protectedTaskIds.length
  const maxProtectedCount = props.maxProtectedCount ?? 56
  const isProtectFilter = props.protect === 1

  // 選択中は「選んだものへの操作」だけ、ふだんは「絞り込みと表示」だけを出す（1 列に収める）
  if (props.isEditMode) {
    return (
      <div className="flex min-h-9 flex-wrap items-center gap-2 px-2 pb-2 md:px-4">
        <Button onClick={props.onToggleEditMode} variant="secondary" size="sm">
          {t`完了`}
        </Button>
        <Button
          onClick={isEmpty ? props.onSelectAll : props.onCancelAll}
          variant="outline"
          size="sm"
        >
          {isEmpty ? t`すべて選択` : t`選択を解除`}
        </Button>
        <span className="text-muted-foreground text-xs">
          {isEmpty ? t`画像をタップして選択` : t`${selectedCount}件選択中`}
          {lockedCount > 0 &&
            t`（保存期限切れ${lockedCount}件はダウンロード・投稿できません）`}
        </span>
        {/* 保護（選んで保護・すべて選択で 1 ページまとめて保護）。保護の残り枚数も見せる */}
        <div className="flex items-center gap-1.5">
          <GenerationTasksProtectButton
            selectedTaskIds={props.selectedTaskIds}
            protectedTaskIds={protectedTaskIds}
            protectedCount={protectedCount}
            maxProtectedCount={maxProtectedCount}
            onDone={() => {
              props.setSelectedTaskIds([])
              props.onProtectedChange?.()
            }}
          />
          <span
            className="text-[11px] text-muted-foreground tabular-nums"
            title={t`保護している画像の数 / 保護できる数`}
          >
            {t`保護 ${protectedCount}/${maxProtectedCount}`}
          </span>
        </div>
        <div className="ml-auto flex items-center gap-1">
          {/* ダウンロード */}
          <GenerationImageDownloadButton
            disabled={false}
            selectedTaskIds={usableTaskIds}
            title={t`選んだ画像をまとめてダウンロード`}
            isEnable={usableTaskIds.length === 0}
          />
          {/* 生成情報（プロンプト・設定）のダウンロードと読み込み */}
          <GenerationInfoDownloadButton
            selectedTaskIds={props.selectedTaskIds}
            items={props.generationInfoItems ?? []}
          />
          <GenerationInfoImportButton />
          {/* 投稿 */}
          <GenerationImagePostButton
            disabled={false}
            selectedTaskIds={usableTaskIds}
            title={t`選んだ画像をまとめて投稿`}
            isEnable={usableTaskIds.length === 0}
          />
          {/* 背景を透過（選んだ画像を最大 10 枚。元の画像は残る） */}
          <GenerationCutoutButton
            variant="toolbar"
            nanoids={usableTaskIds}
            onDone={() => props.setSelectedTaskIds([])}
          />
          {/* 削除 */}
          <GenerationTasksDeleteButton
            disabled={false}
            onDelete={onTrashTasks}
            isDeletedLoading={isDeletedLoading}
            title={t`選んだ画像をまとめて削除`}
            isEnable={isEmpty}
          />
        </div>
      </div>
    )
  }

  return (
    // スマホでも 1 列に収める（スマホではスライダーを出さず ◀ 列数 ▶ だけ、「選択」はアイコンだけ）。
    // 右の列数の部品は縮まないので、入りきらない狭い画面では左の「古い順」などに重ならないよう次の行へ折り返す
    <div className="flex min-h-9 flex-wrap items-center gap-x-1 gap-y-2 px-2 pb-2 md:flex-nowrap md:gap-2 md:px-4">
      <Button
        title={t`複数選んで、まとめてダウンロード・投稿・削除できます`}
        aria-label={t`選択`}
        onClick={props.onToggleEditMode}
        variant="outline"
        size="sm"
        className="size-8 shrink-0 gap-1 px-0 md:w-auto md:px-3"
      >
        <SquareCheckIcon className="size-4" />
        <span className="hidden md:inline">{t`選択`}</span>
      </Button>
      <GenerationTaskRatingSelect
        defaultValue={props.rating}
        onChange={props.onChangeRating}
      />
      {/* 保護した画像だけを見る（押すたびに切り替え）。スマホはアイコンと枚数だけ */}
      <Button
        type="button"
        onClick={() => props.onChangeProtect(isProtectFilter ? -1 : 1)}
        variant={isProtectFilter ? "default" : "outline"}
        size="sm"
        aria-pressed={isProtectFilter}
        title={
          isProtectFilter
            ? t`すべての履歴を表示する`
            : t`保護した画像だけを表示する（${protectedCount}/${maxProtectedCount}枚）`
        }
        aria-label={t`保護済み`}
        className="relative size-8 shrink-0 gap-1 px-0 md:w-auto md:px-2"
      >
        <LockKeyholeIcon className="size-4" />
        <span className="hidden md:inline">{t`保護済み`}</span>
        <span className="hidden text-xs tabular-nums opacity-80 md:inline">
          {protectedCount}
        </span>
        {/* スマホは列数の切り替えと並ぶので幅を取らない。枚数は右上の小さな丸に */}
        {protectedCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 min-w-4 rounded-full bg-sky-600 px-1 text-[10px] text-white leading-4 tabular-nums md:hidden">
            {protectedCount}
          </span>
        )}
      </Button>
      {/* 古い順（押すたびに切り替え）。スマホはアイコンだけ */}
      {props.onChangeOldestFirst && (
        <Button
          type="button"
          onClick={() => props.onChangeOldestFirst?.(!props.isOldestFirst)}
          variant={props.isOldestFirst ? "default" : "outline"}
          size="sm"
          aria-pressed={props.isOldestFirst === true}
          title={
            props.isOldestFirst
              ? t`新しい順に戻す`
              : t`古い順に表示する（いちばん古い履歴から）`
          }
          aria-label={t`古い順`}
          className="size-8 shrink-0 gap-1 px-0 md:w-auto md:px-2"
        >
          <ArrowUpNarrowWideIcon className="size-4" />
          <span className="hidden md:inline">{t`古い順`}</span>
        </Button>
      )}
      {props.showCountInput && props.viewCount && (
        <GenerationTaskCountSelect
          value={props.viewCount}
          onChange={(value) => {
            props.onChangeViewCount(value)
          }}
        />
      )}
      <div className="ml-auto flex shrink-0 items-center justify-end gap-1 md:min-w-0 md:flex-1 md:shrink">
        {/* サムネイルサイズ（スライダー ＋ ◀ 1 2 3 4 ▶） */}
        <GenerationThumbnailColumnsButtons
          thumbnailSize={props.thumbnailSize}
          setThumbnailSize={props.setThumbnailSize}
        />
        <GenerationTaskActionDropdownMenu
          thumbnailType={props.thumbnailType}
          onChangeThumbnailType={props.onChangeThumbnailType}
        />
        {/* 履歴全画面表示 */}
        {props.showHistoryExpandButton && (
          <Button
            onClick={openFullHistory}
            variant="ghost"
            size="icon"
            className="hidden shrink-0 md:inline-flex"
            title={t`履歴一覧の全画面モード切替`}
          >
            {state === "HISTORY_LIST_FULL" ? (
              <MinimizeIcon className="w-4" />
            ) : (
              <MaximizeIcon className="w-4" />
            )}
          </Button>
        )}
        {/* 更新ボタン（スマホは一覧を引っぱって更新できるので、列数の切り替えと「保護済み」の場所を空けるため出さない） */}
        {props.onRefresh && (
          <Button
            onClick={handleRefresh}
            variant="ghost"
            size="icon"
            className="hidden shrink-0 md:inline-flex"
            disabled={isRefreshDisabled}
            title={t`履歴一覧を更新`}
          >
            <RefreshCwIcon
              className={`w-4 ${isRefreshDisabled ? "animate-spin" : ""}`}
            />
          </Button>
        )}
      </div>
    </div>
  )
}

const deleteImageGenerationResultMutation = graphql(
  `mutation deleteImageGenerationResult($input: DeleteImageGenerationResultInput!) {
    deleteImageGenerationResult(input: $input) {
      id
    }
  }`,
)
