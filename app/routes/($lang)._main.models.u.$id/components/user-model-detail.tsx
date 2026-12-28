import type { I18n, MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { Trans, useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import {
  AlertTriangleIcon,
  CalendarIcon,
  CheckIcon,
  ChevronRightIcon,
  CopyIcon,
  CrownIcon,
  DownloadIcon,
  ExternalLinkIcon,
  FlagIcon,
  HardDriveIcon,
  ImageOffIcon,
  Loader2Icon,
  PencilIcon,
  PlayIcon,
  Trash2Icon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { ImagesPreview } from "~/components/images-preview"
import { LoginDialogButton } from "~/components/login-dialog-button"
import { Button } from "~/components/ui/button"
import { UserMarkdown } from "~/components/user-markdown"
import {
  userModelsQueryKeys,
  useUserModel,
} from "~/components/user-models/use-user-models"
import { UserModelAuthor } from "~/components/user-models/user-model-author"
import {
  UserModelBaseBadge,
  UserModelKindBadge,
  UserModelPrivateBadge,
  UserModelRatingBadge,
} from "~/components/user-models/user-model-badges"
import { UserModelCard } from "~/components/user-models/user-model-card"
import { UserModelDeleteDialog } from "~/components/user-models/user-model-delete-dialog"
import { UserModelEditDialog } from "~/components/user-models/user-model-edit-dialog"
import { UserModelGenerateFlow } from "~/components/user-models/user-model-generate-flow"
import { useUserModelPickup } from "~/components/user-models/user-model-pickup-banner"
import { UserModelPublishDialog } from "~/components/user-models/user-model-publish-dialog"
import { UserModelReportDialog } from "~/components/user-models/user-model-report-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { describeRecommendedSettings } from "~/lib/generation-sampler"
import {
  baseModelLabel,
  isSensitiveUserModelRating,
  kindLabel,
  ratingLabel,
} from "~/lib/user-models/constants"
import {
  formatBytes,
  formatCount,
  normalizeLoraWeight,
  splitTriggerWords,
  toUserLoraName,
} from "~/lib/user-models/generation"
import { unsupportedBaseNoteText } from "~/lib/user-models/import-utils"
import {
  civitaiCreatorUrl,
  detectLicenseConflict,
  sourceSiteName,
} from "~/lib/user-models/license-notes"
import type { UserModel } from "~/lib/user-models/types"
import { cn } from "~/lib/utils"
import { UserModelDownloadSection } from "~/routes/($lang)._main.models.u.$id/components/user-model-download-section"
import { UserModelVersionTabs } from "~/routes/($lang)._main.models.u.$id/components/user-model-version-tabs"
import { UserModelWorksSection } from "~/routes/($lang)._main.models.u.$id/components/user-model-works-section"
import { dedupeModelImages } from "~/utils/dedupe-model-images"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"

type Props = {
  id: string
  initialModel: UserModel | null
  /** 同じ系統・種類のモデル（サーバーで取得） */
  relatedModels?: UserModel[]
}

/**
 * 公開日（日本時間の「MM月dd日」）。サーバー（UTC）とブラウザで同じ文字列になるよう時差を固定で足す
 */
const toJstMonthDay = (unixSeconds: number) => {
  const date = new Date((unixSeconds + 9 * 60 * 60) * 1000)
  const month = String(date.getUTCMonth() + 1).padStart(2, "0")
  const day = String(date.getUTCDate()).padStart(2, "0")
  return { month, day }
}

const copyText = async (i18n: I18n, text: string, label: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toast(i18n._(msg`${label}をコピーしました`))
  } catch {
    toast(i18n._(msg`コピーできませんでした`))
  }
}

/**
 * Civitai で作者が設定した利用条件を、使う人の行動の言葉で
 */
const licenseItems = (
  license: NonNullable<UserModel["sourceLicense"]>,
  i18n: I18n,
) => {
  const items: Array<{ key: string; text: string; ok: boolean | null }> = [
    {
      key: "noCredit",
      text: license.allowNoCredit
        ? i18n._(msg`作品を公開するとき、作者名の記載は求められていません`)
        : i18n._(
            msg`作品を公開するときは、モデル名と作者名の記載を作者が求めています`,
          ),
      ok: license.allowNoCredit,
    },
    {
      key: "commercialImage",
      text: license.allowCommercialUse.includes("Image")
        ? i18n._(msg`生成した画像の販売は、作者が認めています`)
        : i18n._(msg`生成した画像の販売は、作者が認めていません`),
      ok: license.allowCommercialUse.includes("Image"),
    },
    {
      key: "derivatives",
      text: license.allowDerivatives
        ? i18n._(msg`マージなどの派生モデルは、作者が認めています`)
        : i18n._(msg`マージなどの派生モデルは、作者が認めていません`),
      ok: license.allowDerivatives,
    },
  ]
  return items.filter((item) => item.ok !== null)
}

/**
 * 説明欄と利用条件の食い違いの注意（目立つ位置に出す）
 */
function UserModelLicenseConflictNote(props: { model: UserModel }) {
  const { t } = useLingui()
  const conflict = detectLicenseConflict(props.model)
  if (!conflict) return null
  return (
    <div
      role="alert"
      className="space-y-1 rounded-xl border border-amber-500/50 bg-amber-500/10 px-3.5 py-3 text-amber-800 text-xs leading-relaxed dark:text-amber-300"
    >
      <p className="flex gap-1.5 font-semibold">
        <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
        {t`説明欄と利用条件が食い違っています。元ページの条件を確認してください`}
      </p>
      <p className="pl-5">
        {conflict === "DESCRIPTION_FORBIDS"
          ? t`説明欄には商用・営利の禁止が書かれていますが、Civitai の設定では生成した画像の販売が認められています。`
          : conflict === "DESCRIPTION_RESTRICTS"
            ? t`説明欄には条件付きの商用利用の制限（編集していない画像は商用不可など）が書かれていますが、Civitai の設定では生成した画像の販売が認められています。下の「作者が説明欄に書いたルール」を確認してください。`
            : t`説明欄には商用利用が可能と書かれていますが、Civitai の設定では生成した画像の販売が認められていません。`}
      </p>
    </div>
  )
}

/**
 * 作者が説明欄に書いた利用のルール（原文と日本語訳）。Civitai の許可の設定と違うことがあるので、そのまま見せる
 */
function UserModelDescriptionRules(props: {
  license: NonNullable<UserModel["sourceLicense"]>
}) {
  const { t, i18n } = useLingui()
  const rules = props.license.descriptionRules ?? []
  if (rules.length === 0) return null
  const ja = props.license.descriptionRulesJa
  const showJa =
    i18n.locale.startsWith("ja") &&
    Array.isArray(ja) &&
    ja.length === rules.length
  return (
    <div className="space-y-1.5 rounded-lg border border-dashed px-3 py-2.5">
      <p className="font-medium">{t`作者が説明欄に書いたルール`}</p>
      <ul className="space-y-1.5">
        {rules.map((rule, index) => (
          <li key={rule} className="flex gap-1.5">
            <span
              aria-hidden
              className="mt-1.5 size-1 shrink-0 rounded-full bg-foreground/50"
            />
            <span className="min-w-0">
              {showJa ? (
                <>
                  <span className="block">{ja[index]}</span>
                  <span
                    className="block text-[11px] text-muted-foreground"
                    lang="en"
                  >
                    {rule}
                  </span>
                </>
              ) : (
                <span className="block">{rule}</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {showJa && (
        <p className="text-[11px] text-muted-foreground">
          {t`日本語は自動の翻訳です。正確な内容は原文（英語など）を確認してください`}
        </p>
      )}
    </div>
  )
}

/**
 * 作者・出典・ライセンス。登録者と作者が違うことがわかるように、必ず表示する
 */
function UserModelSource(props: { model: UserModel; isOwner: boolean }) {
  const { t, i18n } = useLingui()
  const { model } = props
  const baseNote = unsupportedBaseNoteText(
    i18n,
    model.baseModel,
    model.kind,
    model.sourceBaseModel,
  )
  const creatorUrl = model.sourceCreator
    ? civitaiCreatorUrl(model.sourceUrl, model.sourceCreator)
    : null
  const hasSource = Boolean(model.sourceUrl || model.sourceCreator)
  return (
    <div className="space-y-2 rounded-xl border bg-muted/30 px-3.5 py-3 text-xs leading-relaxed">
      <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3 gap-y-1.5">
        <dt className="text-muted-foreground">{t`作者`}</dt>
        <dd className="min-w-0 font-medium">
          {model.sourceCreator ? (
            creatorUrl ? (
              <a
                href={creatorUrl}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="inline-flex max-w-full items-center gap-1 text-primary hover:underline"
              >
                <span className="truncate">{model.sourceCreator}</span>
                <ExternalLinkIcon className="size-3 shrink-0" />
              </a>
            ) : (
              <span className="truncate">{model.sourceCreator}</span>
            )
          ) : model.isOriginal ? (
            <span>{t`登録者本人（自作）`}</span>
          ) : (
            <span className="text-amber-700 dark:text-amber-400">{t`未登録`}</span>
          )}
        </dd>
        <dt className="text-muted-foreground">{t`登録者`}</dt>
        <dd className="min-w-0">
          <UserModelAuthor userId={model.userId} user={model.user} linked />
        </dd>
        {model.sourceUrl && (
          <>
            <dt className="text-muted-foreground">{t`元のモデル`}</dt>
            <dd>
              <a
                href={model.sourceUrl}
                target="_blank"
                rel="noopener noreferrer nofollow ugc"
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <Trans>{sourceSiteName(model.sourceUrl)} で見る</Trans>
                <ExternalLinkIcon className="size-3" />
              </a>
            </dd>
          </>
        )}
      </dl>
      {hasSource && (
        <p className="text-muted-foreground">
          {t`モデルの権利は作者にあります。登録者と作者は別の人の場合があります`}
        </p>
      )}
      {!hasSource && !model.isOriginal && (
        <p className="flex gap-1.5 text-amber-700 dark:text-amber-400">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
          {props.isOwner
            ? t`作者・出典が登録されていません。「編集」から作者を登録してください`
            : t`作者・出典が登録されていません。登録者がこのモデルの作者とは限りません`}
        </p>
      )}
      {model.sourceLicense && (
        <div className="space-y-1.5 border-t pt-2">
          <p className="font-medium">
            {t`${sourceSiteName(model.sourceUrl ?? "https://civitai.com")} で作者が設定した利用条件（参考）`}
          </p>
          <ul className="space-y-1">
            {licenseItems(model.sourceLicense, i18n).map((item) => (
              <li
                key={item.key}
                className={cn(
                  "flex gap-1.5",
                  item.ok
                    ? "text-emerald-700 dark:text-emerald-400"
                    : "text-rose-700 dark:text-rose-400",
                )}
              >
                {item.ok ? (
                  <CheckIcon className="mt-0.5 size-3.5 shrink-0" />
                ) : (
                  <XIcon className="mt-0.5 size-3.5 shrink-0" />
                )}
                <span>{item.text}</span>
              </li>
            ))}
          </ul>
          <UserModelDescriptionRules license={model.sourceLicense} />
          <p className="text-muted-foreground">
            {t`モデルのライセンス（FAIPL や CreativeML Open RAIL++-M など）と、作者が Civitai で設定した条件は別のことがあります。生成した画像をどう扱うかは、どちらも元のページで確認してください。迷ったときは、厳しいほうに合わせると安心です`}
          </p>
          {model.sourceUrl && (
            <a
              href={model.sourceUrl}
              target="_blank"
              rel="noopener noreferrer nofollow ugc"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Trans>
                {sourceSiteName(model.sourceUrl)} で元の条件を確認する
              </Trans>
              <ExternalLinkIcon className="size-3" />
            </a>
          )}
          <p className="text-muted-foreground">
            {t`これは作者の希望をまとめた参考情報で、Aipictors が法的な判断をするものではありません`}
          </p>
        </div>
      )}
      {baseNote && (
        <p className="flex gap-1.5 text-amber-700 dark:text-amber-400">
          <AlertTriangleIcon className="mt-0.5 size-3.5 shrink-0" />
          {baseNote}
        </p>
      )}
    </div>
  )
}

function StatItem(props: {
  icon: React.ReactNode
  label: string
  value: string
}) {
  return (
    <div className="flex flex-col gap-0.5 rounded-xl bg-muted/60 px-3 py-2.5">
      <span className="flex items-center gap-1 text-muted-foreground text-xs">
        {props.icon}
        {props.label}
      </span>
      <span className="font-semibold text-sm tabular-nums">{props.value}</span>
    </div>
  )
}

/**
 * みんなのモデルの詳細
 */
export function UserModelDetail(props: Props) {
  const { t, i18n } = useLingui()
  const authContext = useContext(AuthContext)
  const isR18Allowed = useR18Allowed()
  const { data: pickup } = useUserModelPickup()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const query = useUserModel(props.id)
  const model = query.data ?? props.initialModel

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const thumbnailListRef = useRef<HTMLDivElement>(null)
  // 左右キー・ボタンで切り替えたとき、選んでいるサムネイルが列の外に隠れないよう横にだけ送る
  // （scrollIntoView はページも縦に動かすので使わない）
  useEffect(() => {
    const list = thumbnailListRef.current
    const item = list?.children[activeImageIndex]
    if (!list || !(item instanceof HTMLElement)) return
    const left = item.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft) {
      list.scrollTo({ left, behavior: "smooth" })
    } else if (left + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({
        left: left + item.offsetWidth - list.clientWidth,
        behavior: "smooth",
      })
    }
  }, [activeImageIndex])
  const [isEditOpen, setIsEditOpen] = useState(false)
  const [isDeleteOpen, setIsDeleteOpen] = useState(false)
  const [isPublishOpen, setIsPublishOpen] = useState(false)
  const [isReportOpen, setIsReportOpen] = useState(false)

  if (!model) {
    if (query.isLoading) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      )
    }
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-3 p-6 text-center">
        <ImageOffIcon className="size-10 text-muted-foreground" />
        <p className="font-semibold">{t`モデルが見つかりませんでした`}</p>
        <p className="text-muted-foreground text-sm">
          {toLocalizedErrorMessage(
            i18n,
            query.error,
            t`削除されたか、URL が間違っている可能性があります`,
          )}
        </p>
        <Button asChild variant="outline" className="rounded-full">
          <Link to="/models">{t`モデル一覧へ`}</Link>
        </Button>
      </div>
    )
  }

  const isOwner = authContext.isLoggedIn && authContext.userId === model.userId
  // R-18 / R-18G のモデルの画像は、R-18 表示（ログイン中でヘッダーの切り替えが R18）のときだけそのまま出す。登録者本人には出す
  const isImageBlurred =
    isSensitiveUserModelRating(model.rating) && !isR18Allowed && !isOwner
  const images = dedupeModelImages(
    [model.thumbnailUrl, ...model.sampleImageUrls].filter(
      (url): url is string => typeof url === "string" && url.length > 0,
    ),
  )
  const currentImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0
  const mainImage = images[currentImageIndex] ?? null
  const triggerWords = splitTriggerWords(model.triggerWords)
  const weight = normalizeLoraWeight(model.recommendedWeight)
  const isReady = model.status === "READY"

  const loraTag = `<lora:${toUserLoraName(model.id)}:${weight}>`
  const modelName = model.name
  const modelKind = kindLabel(model.kind)
  const sampleImageAlt = t`${modelName}のサンプル画像`
  const sourceBaseModel =
    model.baseModel === "OTHER" && model.sourceBaseModel
      ? model.sourceBaseModel
      : null
  const aboutBaseModel =
    sourceBaseModel ?? baseModelLabel(model.baseModel, i18n)
  const aboutTriggerWords = triggerWords.slice(0, 5).join("」「")
  const useCount = formatCount(model.useCount)
  const sourceSite = model.sourceUrl ? sourceSiteName(model.sourceUrl) : null
  const importSource = sourceSite ?? "URL"
  const sourceCreator = model.sourceCreator || null
  const createdAt = model.createdAt ? toJstMonthDay(model.createdAt) : null
  const createdMonth = createdAt?.month ?? ""
  const createdDay = createdAt?.day ?? ""

  return (
    <div className="mx-auto w-full max-w-(--breakpoint-xl) px-3 py-4 md:px-6 md:py-6">
      <nav
        data-breadcrumb
        aria-label={t`パンくずリスト`}
        className="mb-4 flex items-center gap-1 overflow-x-auto whitespace-nowrap text-muted-foreground text-xs"
      >
        <Link to="/" className="hover:text-foreground">
          {t`ホーム`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <Link to="/models" className="hover:text-foreground">
          {t`モデル`}
        </Link>
        <ChevronRightIcon className="size-3 shrink-0" />
        <span className="truncate text-foreground">{model.name}</span>
      </nav>

      {model.status !== "READY" && (
        <div
          className={cn(
            "mb-4 flex items-start gap-2 rounded-xl border p-3 text-sm",
            model.status === "DISABLED"
              ? "border-destructive/40 bg-destructive/5"
              : "border-amber-500/40 bg-amber-500/5",
          )}
        >
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
          <div>
            {model.status === "UPLOADING" && model.importStatus && (
              <p>
                {t`${importSource} から取り込み中です。完了すると生成に使えるようになります（大きなモデルは少し時間がかかります）`}
              </p>
            )}
            {model.status === "UPLOADING" && !model.importStatus && (
              <p>
                <Trans>
                  アップロードが完了していません。
                  <Link to="/models/upload" className="font-medium underline">
                    同じファイルを選び直すと続きから再開できます
                  </Link>
                </Trans>
              </p>
            )}
            {model.status === "DISABLED" && (
              <p>
                {t`このモデルは現在無効になっています。ファイルの検証に失敗したか、利用規約に沿わない内容として非公開になった可能性があります。`}
              </p>
            )}
          </div>
        </div>
      )}

      {/* 列数を省くと列幅がサムネイル列の全幅まで広がり、スマホで画像が右にはみ出す */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
        {/* 画像 */}
        <div className="flex min-w-0 flex-col gap-3">
          {/* 作品ページと同じ: 押すと拡大表示、左右キー（A / D）・左右のボタン・スワイプで前後の画像へ */}
          {mainImage && isImageBlurred ? (
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl border bg-muted md:aspect-[4/3]">
              <img
                // ぼかして出すだけなので小さい縮小版で足りる
                src={toResizedImageUrl(mainImage, 240, { generative: true })}
                alt=""
                className="size-full scale-110 object-cover blur-2xl"
                draggable={false}
              />
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-1 bg-black/30 p-4 text-center text-white">
                <p className="font-semibold text-sm">
                  {t`R-18 のモデルのため、画像をぼかしています`}
                </p>
                <p className="text-white/90 text-xs">
                  {t`ログインして R-18 表示に切り替えると見られます`}
                </p>
              </div>
            </div>
          ) : mainImage && images.length > 1 ? (
            <ImagesPreview
              isFixedHeight
              thumbnailUrl={mainImage}
              imageURLs={images}
              currentIndex={currentImageIndex}
              setCurrentIndex={setActiveImageIndex}
            />
          ) : mainImage ? (
            <ImagesPreview
              thumbnailUrl={mainImage}
              imageURLs={[mainImage]}
              currentIndex={0}
              setCurrentIndex={() => {}}
            />
          ) : (
            <div className="flex aspect-[4/5] w-full items-center justify-center rounded-2xl border bg-muted md:aspect-[4/3]">
              <ImageOffIcon className="size-10 text-muted-foreground" />
            </div>
          )}
          {images.length > 1 && !isImageBlurred && (
            <div
              ref={thumbnailListRef}
              className="flex gap-2 overflow-x-auto pb-1"
            >
              {images.map((url, index) => (
                <button
                  key={url}
                  type="button"
                  onClick={() => setActiveImageIndex(index)}
                  className={cn(
                    "size-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity",
                    url === mainImage
                      ? "border-primary"
                      : "border-transparent opacity-70 hover:opacity-100",
                  )}
                  aria-label={t`サンプル画像を表示`}
                >
                  <img
                    src={toResizedImageUrl(url, 96, { generative: true })}
                    srcSet={toResizedImageDensitySrcSet(url, 80, {
                      generative: true,
                    })}
                    alt={sampleImageAlt}
                    className="size-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}

          {model.description && (
            <section className="mt-2 hidden rounded-2xl border p-5 lg:block">
              <h2 className="mb-2 font-semibold">{t`説明`}</h2>
              <UserMarkdown text={model.description} />
            </section>
          )}
        </div>

        {/* 情報 */}
        <aside className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-20 lg:self-start">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <UserModelKindBadge kind={model.kind} />
              <UserModelBaseBadge
                baseModel={model.baseModel}
                className="bg-secondary text-secondary-foreground"
              />
              <UserModelRatingBadge rating={model.rating} />
              {model.isPrivate && <UserModelPrivateBadge />}
              {model.isDownloadAllowed === true && (
                <span className="inline-flex items-center gap-1 rounded-md bg-emerald-600 px-1.5 py-0.5 font-bold text-[10px] text-white leading-none">
                  <DownloadIcon className="size-3" />
                  {t`ダウンロード可`}
                </span>
              )}
              {pickup?.modelId === model.id && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 font-semibold text-[11px] text-white">
                  <CrownIcon className="size-3" />
                  {t`今週のピックアップ`}
                </span>
              )}
            </div>
            <h1 className="break-words font-bold text-2xl leading-tight tracking-tight">
              {model.name}
            </h1>
            <UserModelVersionTabs model={model} />
            <UserModelLicenseConflictNote model={model} />
            <UserModelSource model={model} isOwner={isOwner} />
          </div>

          <div className="grid grid-cols-3 gap-2">
            <StatItem
              icon={<PlayIcon className="size-3" />}
              label={t`使用回数`}
              value={formatCount(model.useCount)}
            />
            <StatItem
              icon={<HardDriveIcon className="size-3" />}
              label={t`サイズ`}
              value={formatBytes(model.sizeBytes)}
            />
            <StatItem
              icon={<CalendarIcon className="size-3" />}
              label={t`公開日`}
              value={createdAt ? t`${createdMonth}月${createdDay}日` : "-"}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Button
              asChild={isReady}
              size="lg"
              disabled={!isReady}
              className="h-12 rounded-xl bg-gradient-to-r from-violet-600 to-sky-500 font-bold text-base text-white shadow-lg hover:opacity-95"
            >
              {isReady ? (
                <Link to={`/generation?userModel=${model.id}`}>
                  <WandSparklesIcon className="mr-2 size-5" />
                  {t`このモデルで生成`}
                </Link>
              ) : (
                <span>{t`まだ生成に使えません`}</span>
              )}
            </Button>
            {isReady && (
              <UserModelGenerateFlow
                modelId={model.id}
                isPickup={pickup?.modelId === model.id}
                pickupEventSlug={
                  pickup?.modelId === model.id ? pickup.eventSlug : null
                }
                pickupEventTag={
                  pickup?.modelId === model.id ? pickup.eventTag : null
                }
              />
            )}
            {model.kind === "LORA" && (
              <Button
                variant="outline"
                className="rounded-xl"
                onClick={() => copyText(i18n, loraTag, t`LoRA タグ`)}
              >
                <CopyIcon className="mr-1.5 size-4" />
                <code className="truncate text-xs">{loraTag}</code>
              </Button>
            )}
          </div>

          <UserModelDownloadSection model={model} isOwner={isOwner} />

          <dl className="divide-y rounded-2xl border text-sm">
            {triggerWords.length > 0 && (
              <div className="space-y-2 p-4">
                <dt className="flex items-center justify-between text-muted-foreground text-xs">
                  {t`トリガーワード`}
                  <button
                    type="button"
                    className="text-primary hover:underline"
                    onClick={() =>
                      copyText(i18n, triggerWords.join(", "), t`トリガーワード`)
                    }
                  >
                    {t`すべてコピー`}
                  </button>
                </dt>
                <dd className="flex flex-wrap gap-1.5">
                  {triggerWords.map((word) => (
                    <button
                      key={word}
                      type="button"
                      onClick={() => copyText(i18n, word, t`「${word}」`)}
                      className="rounded-md bg-secondary px-2 py-1 font-mono text-xs hover:bg-secondary/70"
                    >
                      {word}
                    </button>
                  ))}
                </dd>
              </div>
            )}
            {model.kind === "LORA" && (
              <div className="flex items-center justify-between p-4">
                <dt className="text-muted-foreground text-xs">{t`推奨ウェイト`}</dt>
                <dd className="font-semibold tabular-nums">{weight}</dd>
              </div>
            )}
            {model.recommendedSettings && (
              <div className="space-y-1 p-4">
                <dt className="text-muted-foreground text-xs">
                  {t`おすすめの生成設定`}
                </dt>
                <dd className="font-semibold">
                  {describeRecommendedSettings(model.recommendedSettings)}
                </dd>
                {model.recommendedSettings.qualityPrompt && (
                  <dd className="break-words text-xs">
                    <span className="text-muted-foreground">{t`品質:`} </span>
                    {model.recommendedSettings.qualityPrompt}
                  </dd>
                )}
                {model.recommendedSettings.negativePrompt && (
                  <dd className="break-words text-xs">
                    <span className="text-muted-foreground">
                      {t`ネガティブ:`}{" "}
                    </span>
                    {model.recommendedSettings.negativePrompt}
                  </dd>
                )}
                {model.recommendedSettings.source && (
                  <dd className="text-muted-foreground text-xs">
                    {model.recommendedSettings.source === "civitai"
                      ? t`Civitai の作例の生成情報から自動で作成`
                      : t`ベースモデルの定番の設定（自動）`}
                  </dd>
                )}
                <dd className="text-muted-foreground text-xs">
                  {t`生成画面でこのモデルを選ぶと「おすすめ設定を使う」で反映できます`}
                </dd>
              </div>
            )}
            <div className="flex items-center justify-between p-4">
              <dt className="text-muted-foreground text-xs">{t`ベースモデル`}</dt>
              <dd className="font-semibold">
                {sourceBaseModel
                  ? t`その他（${sourceBaseModel}）`
                  : baseModelLabel(model.baseModel, i18n)}
              </dd>
            </div>
            <div className="flex items-center justify-between p-4">
              <dt className="text-muted-foreground text-xs">{t`年齢区分`}</dt>
              <dd className="font-semibold">
                {ratingLabel(model.rating, i18n)}
              </dd>
            </div>
            {model.tags.length > 0 && (
              <div className="space-y-2 p-4">
                <dt className="text-muted-foreground text-xs">{t`タグ`}</dt>
                <dd className="flex flex-wrap gap-1.5">
                  {model.tags.map((tag) => (
                    <Link
                      key={tag}
                      to={`/models?q=${encodeURIComponent(tag)}`}
                      className="rounded-full border px-2.5 py-0.5 text-xs hover:bg-secondary"
                    >
                      #{tag}
                    </Link>
                  ))}
                </dd>
              </div>
            )}
          </dl>

          {model.description && (
            <section className="rounded-2xl border p-4 lg:hidden">
              <h2 className="mb-2 font-semibold text-sm">{t`説明`}</h2>
              <UserMarkdown text={model.description} />
            </section>
          )}

          {isOwner && model.isPrivate && (
            <div className="space-y-2 rounded-2xl border border-dashed p-3">
              <p className="text-sm">
                {t`このモデルは非公開です。あなただけが生成に使えます。`}
              </p>
              <p className="text-muted-foreground text-xs">
                {t`公開すると「みんなのモデル」に表示され、全員が使えるようになります。公開したあとは非公開に戻せません。`}
              </p>
              <Button
                className="w-full rounded-xl"
                onClick={() => setIsPublishOpen(true)}
              >
                {t`公開する`}
              </Button>
            </div>
          )}

          {isOwner && (
            <div className="space-y-2">
              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  className="flex-1 rounded-xl"
                  onClick={() => setIsEditOpen(true)}
                >
                  <PencilIcon className="mr-1.5 size-4" />
                  {t`編集`}
                </Button>
                {model.status === "UPLOADING" && (
                  <Button
                    variant="ghost"
                    className="rounded-xl text-destructive hover:bg-destructive/10 hover:text-destructive"
                    onClick={() => setIsDeleteOpen(true)}
                  >
                    <Trash2Icon className="mr-1.5 size-4" />
                    {t`削除`}
                  </Button>
                )}
              </div>
              {model.status !== "UPLOADING" && (
                <p className="text-muted-foreground text-xs">
                  {t`登録したモデルは削除できません。公開をやめたいときは運営にご連絡ください`}
                </p>
              )}
            </div>
          )}

          {!isOwner && (
            <div className="flex justify-end">
              {authContext.isLoggedIn ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={() => setIsReportOpen(true)}
                >
                  <FlagIcon className="mr-1 size-3.5" />
                  {t`通報`}
                </Button>
              ) : (
                <LoginDialogButton
                  description={t`モデルを通報するにはログインしてください`}
                  triggerChildren={
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-muted-foreground"
                      disabled={authContext.isLoading}
                    >
                      <FlagIcon className="mr-1 size-3.5" />
                      {t`通報`}
                    </Button>
                  }
                />
              )}
            </div>
          )}
        </aside>
      </div>

      <section
        aria-labelledby="model-about-heading"
        className="mt-10 rounded-2xl border bg-muted/30 p-5 md:p-7"
      >
        <h2 id="model-about-heading" className="mb-2 font-bold text-lg">
          <Trans>{model.name}について</Trans>
        </h2>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {t`${modelName}は${aboutBaseModel}向けの${modelKind}です。`}
          {triggerWords.length > 0 &&
            t`トリガーワード「${aboutTriggerWords}」をプロンプトに入れて使います。`}
          {model.kind === "LORA" && t`推奨ウェイトは${weight}です。`}
          {model.useCount > 0
            ? t`Aipictors の画像生成で「このモデルで生成」を押すとそのまま使えます（これまでに${useCount}回使われています）。`
            : t`Aipictors の画像生成で「このモデルで生成」を押すとそのまま使えます。`}
          {sourceSite &&
            (sourceCreator
              ? t`元のモデルは${sourceSite}で公開されています（作者: ${sourceCreator}）。`
              : t`元のモデルは${sourceSite}で公開されています。`)}
          {!sourceSite && sourceCreator && t`作者は${sourceCreator}です。`}
        </p>
      </section>

      {model.status === "READY" && (
        <UserModelWorksSection modelId={model.id} modelRating={model.rating} />
      )}

      {(props.relatedModels?.length ?? 0) > 0 && (
        <section aria-labelledby="related-models-heading" className="mt-10">
          <div className="mb-4 flex items-end justify-between gap-3">
            <h2 id="related-models-heading" className="font-bold text-lg">
              <Trans>
                {baseModelLabel(model.baseModel, i18n)}の{kindLabel(model.kind)}
                をもっと見る
              </Trans>
            </h2>
            <Link
              to={`/models?kind=${model.kind}&base=${model.baseModel}`}
              className="shrink-0 text-primary text-sm hover:underline"
            >
              {t`すべて見る`}
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {props.relatedModels?.map((related) => (
              <UserModelCard key={related.id} model={related} />
            ))}
          </div>
        </section>
      )}

      {!isOwner && authContext.isLoggedIn && (
        <UserModelReportDialog
          model={model}
          isOpen={isReportOpen}
          onOpenChange={setIsReportOpen}
        />
      )}

      {isOwner && (
        <>
          <UserModelEditDialog
            model={model}
            isOpen={isEditOpen}
            onOpenChange={setIsEditOpen}
            onUpdated={(updated) => {
              queryClient.setQueryData(
                userModelsQueryKeys.detail(model.id),
                updated,
              )
            }}
          />
          <UserModelPublishDialog
            model={model}
            isOpen={isPublishOpen}
            onOpenChange={setIsPublishOpen}
          />
          <UserModelDeleteDialog
            model={model}
            isOpen={isDeleteOpen}
            onOpenChange={setIsDeleteOpen}
            onDeleted={() => navigate("/models/library?section=mine")}
          />
        </>
      )}
    </div>
  )
}
