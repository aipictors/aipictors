import { useLingui } from "@lingui/react/macro"
import type { ResultOf } from "gql.tada"
import {
  BoxIcon,
  HeartIcon,
  ImageIcon,
  PencilIcon,
  UserRoundIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react"
import { cn } from "~/lib/utils"
import type {
  StudioShareKind,
  StudioShareLicense,
  StudioShareRating,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import type { studioSceneCardFields } from "~/routes/($lang).generation_.studio/utils/studio-share-queries"

export type StudioSceneCardData = ResultOf<typeof studioSceneCardFields>

export const studioShareKindIcons: Record<StudioShareKind, typeof BoxIcon> = {
  SCENE: ImageIcon,
  POSE: WandSparklesIcon,
  PERSON: UserRoundIcon,
  OBJECT: BoxIcon,
  DRAWING: PencilIcon,
}

/** 種類・ライセンス・年齢区分の表示名 */
export function useStudioShareLabels() {
  const { t } = useLingui()
  const kind: Record<StudioShareKind, string> = {
    SCENE: t`シーン`,
    POSE: t`ポーズ`,
    PERSON: t`人物`,
    OBJECT: t`家具・小物`,
    DRAWING: t`描画`,
  }
  const license: Record<StudioShareLicense, string> = {
    FREE: t`自由に使ってよい`,
    CREDIT: t`作者の表記が必要`,
    NO_MODIFY: t`改変しない`,
    NON_COMMERCIAL: t`商用不可`,
  }
  const licenseDescription: Record<StudioShareLicense, string> = {
    FREE: t`改変・商用を含めて自由に使えます`,
    CREDIT: t`作品の説明などに作者の名前を書いて使ってください`,
    NO_MODIFY: t`そのまま使ってください（改変したものを公開しない）`,
    NON_COMMERCIAL: t`商用の作品・依頼には使わないでください`,
  }
  const rating: Record<StudioShareRating, string> = {
    G: t`全年齢`,
    R15: "R15",
    R18: "R18",
    R18G: "R18G",
  }
  return { kind, license, licenseDescription, rating }
}

type Props = {
  scene: StudioSceneCardData
  isSelected?: boolean
  className?: string
}

/**
 * 公開されたシーン・素材のカード（検索ページ・スタジオの「みんなのシーン」）
 */
export function StudioSceneCard(props: Props) {
  const labels = useStudioShareLabels()
  const kind = props.scene.kind as StudioShareKind
  const Icon = studioShareKindIcons[kind] ?? ImageIcon
  const isSensitive =
    props.scene.rating === "R18" || props.scene.rating === "R18G"

  return (
    <div
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border bg-card text-left transition hover:shadow-md",
        props.isSelected && "ring-2 ring-primary",
        props.className,
      )}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
        {props.scene.thumbnailUrl ? (
          <img
            src={props.scene.thumbnailUrl}
            alt={props.scene.title}
            loading="lazy"
            className={cn(
              "size-full object-cover transition group-hover:scale-[1.02]",
              isSensitive && "blur-md",
            )}
          />
        ) : (
          <div className="flex size-full items-center justify-center text-muted-foreground">
            <Icon className="size-10 opacity-40" />
          </div>
        )}
        <span className="absolute top-2 left-2 flex items-center gap-1 rounded-full bg-black/60 px-2 py-0.5 text-[11px] text-white">
          <Icon className="size-3" />
          {labels.kind[kind] ?? kind}
        </span>
        {props.scene.rating !== "G" && (
          <span className="absolute top-2 right-2 rounded-full bg-rose-600 px-2 py-0.5 font-bold text-[11px] text-white">
            {labels.rating[props.scene.rating as StudioShareRating]}
          </span>
        )}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1 p-2.5">
        <div className="line-clamp-1 font-medium text-sm">
          {props.scene.title}
        </div>
        {props.scene.tags.length > 0 && (
          <div className="line-clamp-1 text-[11px] text-muted-foreground">
            {props.scene.tags.map((tag) => `#${tag}`).join(" ")}
          </div>
        )}
        <div className="mt-auto flex items-center gap-2 pt-1 text-[11px] text-muted-foreground">
          {props.scene.user?.iconUrl ? (
            <img
              src={props.scene.user.iconUrl}
              alt=""
              className="size-4 rounded-full object-cover"
            />
          ) : (
            <UserRoundIcon className="size-4" />
          )}
          <span className="min-w-0 flex-1 truncate">
            {props.scene.user?.name}
          </span>
          <span className="flex items-center gap-0.5">
            <HeartIcon
              className={cn(
                "size-3",
                props.scene.isLiked && "fill-rose-500 text-rose-500",
              )}
            />
            {props.scene.likesCount}
          </span>
          <span className="flex items-center gap-0.5">
            <UsersIcon className="size-3" />
            {props.scene.usesCount}
          </span>
        </div>
      </div>
    </div>
  )
}
