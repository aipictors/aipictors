import type { I18n } from "@lingui/core"
import { msg, plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertCircleIcon,
  CheckCircle2Icon,
  ChevronDownIcon,
  FileBoxIcon,
  LinkIcon,
  PauseIcon,
  PlayIcon,
  RotateCwIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { Button } from "~/components/ui/button"
import { userModelsQueryKeys } from "~/components/user-models/use-user-models"
import { Link } from "~/lib/app/locale-router"
import { formatBytes, formatDuration } from "~/lib/user-models/generation"
import {
  cancelUserModelUpload,
  clearFinishedUserModelUploads,
  dismissUserModelUpload,
  isActiveUploadStatus,
  pauseUserModelUpload,
  resumeUserModelUpload,
  type UploadJob,
  type UploadJobMessage,
  uploadJobPercent,
  useUserModelUploads,
} from "~/lib/user-models/upload-queue"
import { cn } from "~/lib/utils"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

const jobMessageText = (i18n: I18n, message: UploadJobMessage) =>
  toLocalizedErrorMessage(i18n, message.detail, i18n._(message.fallback))

const statusText = (job: UploadJob, i18n: I18n): string => {
  switch (job.status) {
    case "hashing": {
      const percent = Math.floor(uploadJobPercent(job))
      return i18n._(msg`ファイルを確認中 ${percent}%`)
    }
    case "starting":
      return job.source === "url"
        ? i18n._(msg`Civitai を確認中…`)
        : i18n._(msg`準備中…`)
    case "uploading": {
      const progress = job.progress
      if (!progress) return i18n._(msg`送信中…`)
      const uploadedSize = formatBytes(progress.uploadedBytes)
      const totalSize = formatBytes(progress.totalBytes)
      if (progress.etaSeconds === null) return `${uploadedSize} / ${totalSize}`
      const remainingTime = formatDuration(progress.etaSeconds, i18n)
      return i18n._(msg`${uploadedSize} / ${totalSize}・残り ${remainingTime}`)
    }
    case "paused": {
      if (!job.message)
        return i18n._(msg({ message: "一時停止中", context: "Paused" }))
      const reason = jobMessageText(i18n, job.message)
      return i18n._(msg`${reason}。再開すると続きから送れます`)
    }
    case "completing":
      return i18n._(msg`仕上げ中…`)
    case "importing": {
      const progress = job.importProgress
      if (!progress || progress.state === "QUEUED") {
        return i18n._(msg`取り込みの準備中…（ページを閉じても続きます）`)
      }
      const percent = Math.floor(uploadJobPercent(job))
      return i18n._(msg`取り込み中 ${percent}%（ページを閉じても続きます）`)
    }
    case "done":
      if (job.source === "url") {
        return job.deduplicated
          ? i18n._(msg`保存済みのファイルだったので、すぐ使えます`)
          : i18n._(msg`取り込みが完了しました`)
      }
      return job.deduplicated
        ? i18n._(msg`登録済みのファイルでした`)
        : i18n._(msg`完了`)
    case "error":
      return job.message
        ? jobMessageText(i18n, job.message)
        : i18n._(msg`アップロードできませんでした`)
    case "canceled":
      return i18n._(msg`中止しました`)
  }
}

function JobRow(props: {
  job: UploadJob
  modelHrefTarget?: string
  onShowPlans?(): void
}) {
  const { t, i18n } = useLingui()
  const { job } = props
  const percent = uploadJobPercent(job)
  const isActive = isActiveUploadStatus(job.status)
  const isError = job.status === "error"

  return (
    <li className="flex items-start gap-3 px-4 py-3">
      <span
        className={cn(
          "mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg",
          job.kind === "LORA"
            ? "bg-violet-500/10 text-violet-600 dark:text-violet-400"
            : "bg-sky-500/10 text-sky-600 dark:text-sky-400",
        )}
      >
        {job.source === "url" ? (
          <LinkIcon className="size-4" />
        ) : (
          <FileBoxIcon className="size-4" />
        )}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-sm" title={job.fileName}>
          {job.name}
        </p>
        <p
          className={cn(
            "mt-0.5 line-clamp-2 text-xs",
            isError || (job.status === "paused" && job.message)
              ? "text-destructive"
              : "text-muted-foreground",
          )}
        >
          {statusText(job, i18n)}
        </p>
        {job.isLimitExceeded && props.onShowPlans && (
          <button
            type="button"
            onClick={props.onShowPlans}
            className="mt-1 inline-block font-medium text-primary text-xs hover:underline"
          >
            {t`プランを上げて続ける`}
          </button>
        )}
        {job.isLimitExceeded && !props.onShowPlans && (
          <Link
            to="/plus"
            target={props.modelHrefTarget}
            className="mt-1 inline-block font-medium text-primary text-xs hover:underline"
          >
            {t`プランを見る`}
          </Link>
        )}
        {job.status === "done" && job.modelId && (
          <Link
            to={`/models/u/${job.modelId}`}
            target={props.modelHrefTarget}
            className="mt-1 inline-block font-medium text-primary text-xs hover:underline"
          >
            {t`モデルページを見る`}
          </Link>
        )}
        {job.status !== "done" && !isError && (
          <div className="mt-2 h-1 overflow-hidden rounded-full bg-muted">
            <div
              className={cn(
                "h-full rounded-full transition-[width] duration-300",
                job.status === "paused" ? "bg-amber-500" : "bg-primary",
              )}
              style={{ width: `${percent}%` }}
            />
          </div>
        )}
      </div>
      <div className="flex shrink-0 items-center">
        {job.status === "done" && (
          <CheckCircle2Icon className="mr-1 size-5 text-emerald-500" />
        )}
        {isError && !job.isLimitExceeded && (
          <Button
            size="icon"
            variant="ghost"
            className="size-7 rounded-full"
            onClick={() => resumeUserModelUpload(job.id)}
            aria-label={t`やり直す`}
            title={t`やり直す`}
          >
            <RotateCwIcon className="size-3.5" />
          </Button>
        )}
        {isError && job.isLimitExceeded && (
          <AlertCircleIcon className="mr-1 size-4 text-destructive" />
        )}
        {job.status === "uploading" && job.source === "file" && (
          <Button
            size="icon"
            variant="ghost"
            className="size-7 rounded-full"
            onClick={() => pauseUserModelUpload(job.id)}
            aria-label={t`一時停止`}
            title={t`一時停止`}
          >
            <PauseIcon className="size-3.5" />
          </Button>
        )}
        {job.status === "paused" && (
          <Button
            size="icon"
            variant="ghost"
            className="size-7 rounded-full"
            onClick={() => resumeUserModelUpload(job.id)}
            aria-label={t`再開`}
            title={t`再開`}
          >
            <PlayIcon className="size-3.5" />
          </Button>
        )}
        {job.status !== "done" && job.status !== "completing" ? (
          <Button
            size="icon"
            variant="ghost"
            className="size-7 rounded-full"
            onClick={() =>
              isActive || job.status === "paused"
                ? cancelUserModelUpload(job.id)
                : dismissUserModelUpload(job.id)
            }
            aria-label={t`中止`}
            title={isActive || job.status === "paused" ? t`中止` : t`閉じる`}
          >
            <XIcon className="size-3.5" />
          </Button>
        ) : null}
      </div>
    </li>
  )
}

type Props = {
  /**
   * ダイアログ内に出すとき（リンクを別タブで開く）
   */
  isInDialog?: boolean
  /**
   * 登録数の上限で止まったジョブの「プランを上げて続ける」（渡さないときは /plus へのリンク）
   */
  onShowPlans?(): void
  className?: string
}

/**
 * 右下のアップロード状況（Google ドライブのような折りたためるパネル）
 */
export function ModelLibraryUploadPanel(props: Props) {
  const { t } = useLingui()
  const jobs = useUserModelUploads()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const queryClient = useQueryClient()
  const signatureRef = useRef("")
  const finishedCount = jobs.filter((job) => job.status === "done").length
  // 取り込みが始まった・終わった（再読み込み後に復元したものを含む）ときにマイモデルを更新する
  const signature = jobs
    .filter(
      (job) => job.status === "done" || (job.source === "url" && job.modelId),
    )
    .map((job) => `${job.modelId}:${job.status}`)
    .join(",")

  useEffect(() => {
    if (signature && signature !== signatureRef.current) {
      queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
    }
    signatureRef.current = signature
  }, [signature, queryClient])

  if (jobs.length === 0) return null

  const activeCount = jobs.filter((job) =>
    isActiveUploadStatus(job.status),
  ).length
  const importingCount = jobs.filter(
    (job) => job.source === "url" && isActiveUploadStatus(job.status),
  ).length
  const doneCount = finishedCount
  const title =
    activeCount > 0
      ? importingCount === activeCount
        ? t`${plural(activeCount, { other: `${activeCount} 件を取り込み中` })}`
        : t`${plural(activeCount, { other: `${activeCount} 件をアップロード中` })}`
      : jobs.some((job) => job.status === "paused")
        ? t`一時停止中のアップロードがあります`
        : jobs.some((job) => job.status === "error")
          ? t`アップロードできなかったファイルがあります`
          : t`${plural(doneCount, { other: `${doneCount} 件のアップロードが完了` })}`
  const canClose =
    activeCount === 0 && !jobs.some((job) => job.status === "paused")

  return (
    <div
      className={cn(
        "z-50 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-xl",
        props.className,
      )}
      aria-live="polite"
    >
      <div className="flex items-center gap-1 bg-muted/60 py-1.5 pr-1.5 pl-4">
        <p className="min-w-0 flex-1 truncate font-medium text-sm">{title}</p>
        <Button
          size="icon"
          variant="ghost"
          className="size-8 rounded-full"
          onClick={() => setIsCollapsed((value) => !value)}
          aria-label={isCollapsed ? t`開く` : t`折りたたむ`}
          aria-expanded={!isCollapsed}
        >
          <ChevronDownIcon
            className={cn(
              "size-4 transition-transform",
              isCollapsed && "rotate-180",
            )}
          />
        </Button>
        {canClose && (
          <Button
            size="icon"
            variant="ghost"
            className="size-8 rounded-full"
            onClick={clearFinishedUserModelUploads}
            aria-label={t`閉じる`}
          >
            <XIcon className="size-4" />
          </Button>
        )}
      </div>
      {!isCollapsed && (
        <ul className="max-h-72 divide-y overflow-y-auto">
          {jobs.map((job) => (
            <JobRow
              key={job.id}
              job={job}
              modelHrefTarget={props.isInDialog ? "_blank" : undefined}
              onShowPlans={props.onShowPlans}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
