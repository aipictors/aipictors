import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { graphql } from "gql.tada"
import {
  CheckIcon,
  ExternalLinkIcon,
  ImageOffIcon,
  MinusCircleIcon,
  TimerIcon,
  WandSparklesIcon,
} from "lucide-react"
import { CoinIcon } from "~/components/coin-icon"
import {
  KindIcon,
  useKindDescriptions,
} from "~/components/model-library/model-library-kind-help"
import {
  canUseLibraryItem,
  libraryItemHref,
  toLibraryItemGenerationCost,
} from "~/components/model-library/model-library-items"
import type { ModelLibraryItem } from "~/components/model-library/model-library-types"
import {
  ModelLibraryVersionSelect,
  useLibraryItemVersions,
} from "~/components/model-library/model-library-version-select"
import { Button } from "~/components/ui/button"
import type { UserModelVersion } from "~/lib/user-models/types"
import { hasVersions, resolveSelectedVersion } from "~/lib/user-models/versions"
import { useState } from "react"
import { useR18Allowed } from "~/hooks/use-r18-allowed"
import { isSensitiveUserModelRating } from "~/lib/user-models/constants"
import { formatBytes, splitTriggerWords } from "~/lib/user-models/generation"
import { cn } from "~/lib/utils"

/** 作例の最大枚数 */
const MAX_EXAMPLES = 6

/**
 * 公式チェックポイントで作られた作品（全年齢・プロンプトなし可）の先頭から数枚
 */
const officialModelExamplesQuery = graphql(
  `
    query ModelLibraryOfficialExamples($search: String!, $limit: Int!) {
      aiModel(where: { search: $search }) {
        id
        works(
          offset: 0
          limit: $limit
          where: { ratings: [G], isSensitive: false, orderBy: LIKES_COUNT }
        ) {
          id
          smallThumbnailImageURL
        }
      }
    }
  `
)

/** 作例の URL（みんなのモデルは登録された作例、それ以外は一覧のサムネイル） */
export const staticLibraryItemExamples = (item: ModelLibraryItem): string[] => {
  if (item.userModel) {
    return [
      ...new Set(
        [item.userModel.thumbnailUrl, ...item.userModel.sampleImageUrls].filter(
          (url): url is string => Boolean(url)
        )
      ),
    ].slice(0, MAX_EXAMPLES)
  }
  return item.thumbnailUrl ? [item.thumbnailUrl] : []
}

function ExamplesGrid(props: { urls: string[]; isBlurred: boolean }) {
  const { t } = useLingui()
  if (props.urls.length === 0) {
    return (
      <p className="text-muted-foreground text-xs">
        {t`作例はまだ登録されていません`}
      </p>
    )
  }
  return (
    <div
      data-testid="model-library-detail-examples"
      className="grid grid-cols-3 gap-1.5"
    >
      {props.urls.map((url) => (
        <span
          key={url}
          className="block aspect-square overflow-hidden rounded-lg bg-muted"
        >
          <img
            src={url}
            alt=""
            loading="lazy"
            draggable={false}
            className={cn(
              "size-full object-cover",
              props.isBlurred && "scale-110 blur-lg"
            )}
          />
        </span>
      ))}
    </div>
  )
}

/**
 * 公式チェックポイントの作例: そのモデルで作られた作品（無ければサムネイル）
 */
function OfficialCheckpointExamples(props: { item: ModelLibraryItem }) {
  const query = useQuery(officialModelExamplesQuery, {
    variables: {
      search: props.item.officialCheckpoint?.name ?? "",
      limit: MAX_EXAMPLES,
    },
    fetchPolicy: "cache-first",
  })
  const works = (query.data?.aiModel?.works ?? [])
    .map((work) => work.smallThumbnailImageURL)
    .filter((url): url is string => Boolean(url))
    .slice(0, MAX_EXAMPLES)
  return (
    <ExamplesGrid
      urls={works.length > 0 ? works : staticLibraryItemExamples(props.item)}
      isBlurred={false}
    />
  )
}

/**
 * 説明文（公式・みんなのモデルそれぞれの説明。無ければ種類の説明）
 */
export const libraryItemDescription = (
  item: ModelLibraryItem,
  fallback: string
): string => {
  const text =
    item.userModel?.description ??
    item.officialCheckpoint?.description ??
    item.officialLora?.description ??
    ""
  const trimmed = text.trim()
  return trimmed === "" ? fallback : trimmed
}

/**
 * PC で、一覧で選んだモデルの説明と作例を出す右のパネル
 */
type PanelProps = {
  item: ModelLibraryItem | null
  isSelected: boolean
  isUsable: boolean | null
  onUse?(item: ModelLibraryItem): void
  /**
   * まとまったモデルでバージョンを選んで使う（versionId は選んだバージョンの id）
   */
  onUseVersion?(item: ModelLibraryItem, versionId: string): void
  /**
   * そのキー（user:<id>）のモデルを今使っているか
   */
  isSelectedKey?(key: string): boolean
}

type BodyProps = PanelProps & {
  /** まとまったモデルの、生成に使えるバージョン（まとまっていなければ空） */
  versions: UserModelVersion[]
  pickedVersionId: string | null
  onPickVersion?(id: string): void
}

function ModelLibraryDetailPanelBody(props: BodyProps) {
  const { versions } = props
  const { t } = useLingui()
  const selectedVersion =
    versions.length > 1
      ? resolveSelectedVersion(versions, props.pickedVersionId)
      : null
  const isR18Allowed = useR18Allowed()
  const kindDescriptions = useKindDescriptions()
  const { item } = props

  if (!item) {
    return (
      <aside
        data-testid="model-library-detail-empty"
        className="hidden w-80 shrink-0 flex-col items-center justify-center gap-2 border-l bg-muted/20 p-6 text-center text-muted-foreground text-sm lg:flex"
      >
        <ImageOffIcon className="size-6 opacity-60" />
        <p>{t`モデルを選ぶと、説明と作例がここに出ます`}</p>
      </aside>
    )
  }

  const isBlurred =
    item.userModel !== null &&
    isSensitiveUserModelRating(item.userModel.rating) &&
    !isR18Allowed
  const cost = toLibraryItemGenerationCost(item)
  const canUse = props.onUse !== undefined && canUseLibraryItem(item)
  const href = libraryItemHref(item)
  const triggerWords = item.userModel
    ? splitTriggerWords(item.userModel.triggerWords)
    : typeof item.officialLora?.triggerWord === "string" &&
      item.officialLora.triggerWord !== ""
    ? splitTriggerWords(item.officialLora.triggerWord)
    : []
  const isItemSelected =
    selectedVersion && props.isSelectedKey
      ? props.isSelectedKey(`user:${selectedVersion.id}`)
      : props.isSelected
  const isRemoving = item.kind === "LORA" && isItemSelected
  const description = libraryItemDescription(item, kindDescriptions[item.kind])

  return (
    <aside
      data-testid="model-library-detail"
      aria-label={t`モデルの詳細`}
      className="hidden w-80 shrink-0 flex-col overflow-y-auto border-l bg-muted/20 lg:flex"
    >
      <div className="space-y-4 p-4">
        <div className="pr-8">
          <p className="font-semibold text-base leading-snug">{item.name}</p>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-muted-foreground text-xs">
            <span className="inline-flex items-center gap-1">
              <KindIcon
                kind={item.kind}
                className={
                  item.kind === "LORA" ? "text-violet-500" : "text-sky-500"
                }
              />
              {item.kind === "LORA" ? "LoRA" : t`チェックポイント`}
            </span>
            {item.baseLabel && (
              <span
                data-testid="model-library-detail-base"
                className="rounded-md bg-muted px-1.5 py-0.5 font-medium text-foreground"
              >
                {item.baseLabel}
              </span>
            )}
            {item.sizeBytes ? (
              <span className="tabular-nums">
                {formatBytes(item.sizeBytes)}
              </span>
            ) : null}
          </p>
        </div>

        {cost && (
          <p
            data-testid="model-library-detail-cost"
            className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums"
            title={t`生成時間は1枚の目安です（待ち人数による待ち時間は含みません）`}
          >
            <span className="inline-flex items-center gap-1 font-medium text-sky-600 dark:text-sky-400">
              <CoinIcon className="size-3.5" />
              {t`${cost.coins}コイン`}
            </span>
            <span className="inline-flex items-center gap-1 text-muted-foreground">
              <TimerIcon className="size-3.5" />
              {t`生成 約${cost.seconds}秒`}
            </span>
          </p>
        )}

        <p
          data-testid="model-library-detail-description"
          className="whitespace-pre-line break-words text-sm leading-relaxed"
        >
          {description.length > 400
            ? `${description.slice(0, 400)}…`
            : description}
        </p>

        {triggerWords.length > 0 && (
          <div>
            <p className="mb-1 font-medium text-muted-foreground text-xs">
              {t`トリガーワード`}
            </p>
            <p className="flex flex-wrap gap-1">
              {triggerWords.slice(0, 8).map((word) => (
                <span
                  key={word}
                  className="rounded-md bg-muted px-1.5 py-0.5 text-xs"
                >
                  {word}
                </span>
              ))}
            </p>
          </div>
        )}

        <div>
          <p className="mb-1.5 font-medium text-muted-foreground text-xs">
            {t`作例`}
          </p>
          {item.officialCheckpoint ? (
            <OfficialCheckpointExamples item={item} />
          ) : (
            <ExamplesGrid
              urls={staticLibraryItemExamples(item)}
              isBlurred={isBlurred}
            />
          )}
        </div>

        {props.isUsable === false && item.kind === "LORA" && (
          <p className="rounded-lg bg-amber-500/10 px-3 py-2 text-amber-700 text-xs dark:text-amber-400">
            {t`種類の違うモデルを選んでいるため、この LoRA は今のモデルでは効きません`}
          </p>
        )}
      </div>

      <div className="sticky bottom-0 mt-auto flex flex-col gap-2 border-t bg-background/95 p-4 backdrop-blur">
        {canUse && selectedVersion && (
          <ModelLibraryVersionSelect
            versions={versions}
            value={selectedVersion.id}
            onChange={(id) => props.onPickVersion?.(id)}
          />
        )}
        {canUse && (
          <Button
            data-testid="model-library-detail-use"
            onClick={() =>
              selectedVersion && props.onUseVersion
                ? props.onUseVersion(item, selectedVersion.id)
                : props.onUse?.(item)
            }
            variant={isRemoving ? "outline" : "default"}
            className="w-full rounded-full"
          >
            {isRemoving ? (
              <MinusCircleIcon className="mr-1.5 size-4" />
            ) : isItemSelected ? (
              <CheckIcon className="mr-1.5 size-4" />
            ) : (
              <WandSparklesIcon className="mr-1.5 size-4" />
            )}
            {isRemoving
              ? t`LoRA から外す`
              : isItemSelected
              ? t`使用中`
              : t`使う`}
          </Button>
        )}
        {href && (
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center justify-center gap-1 text-muted-foreground text-xs hover:text-foreground hover:underline"
          >
            <ExternalLinkIcon className="size-3.5" />
            {t`公開ページを開く`}
          </a>
        )}
      </div>
    </aside>
  )
}

/**
 * まとまったモデル（バージョンが 2 つ以上）: バージョンを取って選べるようにする
 */
function GroupedDetailPanel(props: PanelProps & { item: ModelLibraryItem }) {
  const { versions } = useLibraryItemVersions(props.item)
  const [picked, setPicked] = useState<{ itemKey: string; id: string } | null>(
    null,
  )
  return (
    <ModelLibraryDetailPanelBody
      {...props}
      versions={versions}
      pickedVersionId={picked && picked.itemKey === props.item.key ? picked.id : null}
      onPickVersion={(id) => setPicked({ itemKey: props.item.key, id })}
    />
  )
}

export function ModelLibraryDetailPanel(props: PanelProps) {
  const model = props.item?.userModel
  if (props.item && model && hasVersions(model)) {
    return <GroupedDetailPanel {...props} item={props.item} />
  }
  return (
    <ModelLibraryDetailPanelBody
      {...props}
      versions={[]}
      pickedVersionId={null}
    />
  )
}
