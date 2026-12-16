import { useLingui } from "@lingui/react/macro"
import { type FragmentOf, graphql, readFragment } from "gql.tada"
import { FollowButton } from "~/components/button/follow-button"
import { findStyleName } from "~/components/style-creators/style-names"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"
import {
  isFeaturableSensitiveWork,
  isMinorLeaningTag,
  isSuggestableSensitiveTag,
} from "~/utils/sensitive-tag-filter"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

export const StyleCreatorFragment = graphql(
  `fragment StyleCreator on StyleCreatorNode @_unmask {
    styles
    topTags
    workCount
    lastPostedAt
    isActive
    user {
      id
      login
      name
      iconUrl
      isFollowee
      isFollower
    }
    works {
      id
      title
      enTitle
      titleTranslations { locale text }
      sourceLocale
      smallThumbnailImageURL
      tagNames
    }
  }`,
)

export type StyleCreatorItem = FragmentOf<typeof StyleCreatorFragment>

/**
 * R18 の一覧に出す形にする: 見本からガイドラインに触れそうなタグの作品を外し（R18 トップと同じ基準）、
 * タグもおすすめできるものだけにする。見本が残らない作家は出さない
 */
export const toDisplayStyleCreators = (
  creators: StyleCreatorItem[],
  isSensitive: boolean | undefined,
): StyleCreatorItem[] => {
  if (!isSensitive) return creators
  return creators.flatMap((creator) => {
    const works = creator.works.filter(isFeaturableSensitiveWork)
    if (works.length === 0) return []
    return [
      {
        ...creator,
        works,
        topTags: creator.topTags.filter(isSuggestableSensitiveTag),
      },
    ]
  })
}

/** 最初の 1 画面に出さない作家を後ろへ回すときの、先頭に固める件数 */
const TOP_SLOTS = 6

/** 未成年を連想させるタグを作品・タグに多く含む作家か */
const hasManyMinorTags = (creator: StyleCreatorItem) =>
  creator.topTags.some(isMinorLeaningTag) ||
  creator.works.filter((work) => (work.tagNames ?? []).some(isMinorLeaningTag))
    .length >= 2

/**
 * 全年齢の一覧で、未成年を連想させるタグの多い作家を最初の 1 画面（上位 6 件）に出さず後ろへ回す。一覧からは消さない
 */
export const demoteMinorStyleCreators = (
  creators: StyleCreatorItem[],
  isSensitive: boolean | undefined,
): StyleCreatorItem[] => {
  if (isSensitive) return creators
  const top = creators.filter((c) => !hasManyMinorTags(c)).slice(0, TOP_SLOTS)
  const topSet = new Set(top)
  return [...top, ...creators.filter((c) => !topSet.has(c))]
}

/** 最後に投稿してからの日数（分からなければ null） */
const toDaysSincePost = (lastPostedAt: number | null) =>
  lastPostedAt === null
    ? null
    : Math.max(0, Math.floor((Date.now() / 1000 - lastPostedAt) / 86_400))

type Props = {
  creator: StyleCreatorItem
  /** R18 の一覧（作家・タグ・テイストのリンクを /r に） */
  isSensitive?: boolean
  /** 横に流す一覧の中で使う（幅を固定する） */
  isCompact?: boolean
  /** フォローのボタンを出さない（ページのキャッシュに載せる一覧では、見る人のフォロー状態が分からないので出さない） */
  hideFollow?: boolean
  className?: string
}

/**
 * 絵柄・テイストでさがすの作家のカード: 見本の作品 4 枚・主なテイスト・よく付けるタグ・フォロー
 */
export function StyleCreatorCard(props: Props) {
  const { t, i18n } = useLingui()
  const text = useContentText()
  const creator = readFragment(StyleCreatorFragment, props.creator)
  const user = creator.user
  const prefix = props.isSensitive ? "/r" : ""
  const userPath = `${prefix}/users/${encodeURIComponent(user.login)}`
  const days = toDaysSincePost(creator.lastPostedAt)
  const months = days === null ? 0 : Math.floor(days / 30)
  const years = days === null ? 0 : Math.floor(days / 365)
  const postedLabel =
    days === null
      ? null
      : days === 0
        ? t`今日投稿`
        : days < 30
          ? t`${days}日前に投稿`
          : days < 365
            ? t`${months}か月前に投稿`
            : t`${years}年前に投稿`
  // 見本の枠はいつも正方形（作品が 1・2 枚の作家だけカードが低くなり、横に並べたとき下に余白が出ないように）。
  // 4 枚は 2×2、2 枚は縦長 2 枚、1 枚は全面
  const shownWorkCount =
    creator.works.length >= 4 ? 4 : creator.works.length >= 2 ? 2 : 1

  return (
    <article
      className={cn(
        "flex flex-col gap-2 rounded-xl border bg-card p-2.5",
        props.isCompact && "w-60 shrink-0 snap-start sm:w-64",
        props.className,
      )}
    >
      <div
        className={cn(
          "grid aspect-square gap-0.5 overflow-hidden rounded-lg",
          shownWorkCount === 1 ? "grid-cols-1" : "grid-cols-2",
          shownWorkCount === 4 ? "grid-rows-2" : "grid-rows-1",
        )}
      >
        {creator.works.slice(0, shownWorkCount).map((work) => (
          <Link
            key={work.id}
            to={`${prefix}/posts/${work.id}`}
            className="block min-h-0 bg-muted"
          >
            <img
              src={toResizedImageUrl(work.smallThumbnailImageURL, 320)}
              // 2 倍・3 倍の画面では大きい版（縦長の枠に横長の絵を切り抜くと 320px 版では足りずぼける）
              srcSet={toResizedImageDensitySrcSet(
                work.smallThumbnailImageURL,
                320,
              )}
              alt={text.workTitle(work.title, work.enTitle, work)}
              loading="lazy"
              decoding="async"
              className="size-full object-cover"
            />
          </Link>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <Link to={userPath} className="flex min-w-0 flex-1 items-center gap-2">
          <UserAvatarWithFrame
            alt={user.name}
            frame={null}
            sizeClassName="size-8"
            src={toIconImageUrl(user.iconUrl)}
          />
          <span className="min-w-0">
            <span className="block min-h-6 truncate font-bold text-sm">
              {user.name}
            </span>
            <span className="flex items-start gap-1 text-[11px] text-muted-foreground leading-tight">
              {creator.isActive && (
                <span
                  className="mt-1 size-1.5 shrink-0 rounded-full bg-emerald-500"
                  title={t`最近アクティブ`}
                />
              )}
              <span className="line-clamp-2">
                {postedLabel
                  ? t`${creator.workCount} 作品・${postedLabel}`
                  : t`${creator.workCount} 作品`}
              </span>
            </span>
          </span>
        </Link>
        {!props.hideFollow && (
          <FollowButton
            targetUserId={user.id}
            targetUserName={user.name}
            isFollow={user.isFollowee}
            isFollower={user.isFollower}
            className="h-7 w-auto shrink-0 px-3 text-xs"
          />
        )}
      </div>
      {(creator.styles.length > 0 || creator.topTags.length > 0) && (
        <ul className="flex flex-wrap gap-1">
          {creator.styles.map((id) => {
            const name = findStyleName(id)
            if (name === null) return null
            return (
              <li key={id}>
                <Link
                  to={`${prefix}/styles/${encodeURIComponent(id)}`}
                  className="block rounded-full bg-primary/10 px-2 py-1 font-medium text-[11px] text-primary hover:bg-primary/20"
                >
                  {i18n._(name)}
                </Link>
              </li>
            )
          })}
          {creator.topTags.slice(0, 3).map((tag) => (
            <li key={tag} className="min-w-0">
              <Link
                to={`${prefix}/tags/${encodeURIComponent(tag)}`}
                className="block max-w-32 truncate rounded-full bg-muted px-2 py-1 text-[11px] text-muted-foreground hover:text-foreground"
              >
                #{tag}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </article>
  )
}
