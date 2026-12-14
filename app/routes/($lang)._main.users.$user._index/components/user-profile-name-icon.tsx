import { useLingui } from "@lingui/react/macro"
import { toProfileWebsiteUrl } from "~/utils/to-profile-website-url"
import { type FragmentOf, graphql, readFragment } from "gql.tada"
import {
  CheckIcon,
  ExternalLinkIcon,
  PencilIcon,
  PenLine,
  SquarePlusIcon,
} from "lucide-react"
import { useContext, useState } from "react"
import { UserAchievementShowcase } from "~/components/achievements/user-achievement-showcase"
import { AutoTranslationToggle } from "~/components/auto-translated-text"
import { FollowButton } from "~/components/button/follow-button"
import { UserMarketStrip } from "~/components/market/user-market-strip"
import { OfficialBadge } from "~/components/official-badge"
import { UserNameReading } from "~/components/user-name-reading"
import { OmissionNumber } from "~/components/omission-number"
import { SnsIconLink } from "~/components/sns-icon"
import { SupportButton } from "~/components/support-button"
import { Button } from "~/components/ui/button"
import { FollowSuggestions } from "~/components/user/follow-suggestions"
import { AuthContext } from "~/contexts/auth-context"
import { useAutoTranslation } from "~/hooks/use-auto-translation"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import { hasViewerRequestSession } from "~/lib/viewer-request-headers"
import { ProfileEditDialog } from "~/routes/($lang)._main.users.$user._index/components/profile-edit-dialog"
import { UserActionOther } from "~/routes/($lang)._main.users.$user._index/components/user-action-other"
import { UserActionShare } from "~/routes/($lang)._main.users.$user._index/components/user-action-share"
import { UserBiography } from "~/routes/($lang)._main.users.$user._index/components/user-biography"
import { UserLoginEditDialog } from "~/routes/($lang)._main.users.$user._index/components/user-login-edit-dialog"
import { UserProfileAvatar } from "~/routes/($lang)._main.users.$user._index/components/user-profile-avatar"
import { UserProfileModeSwitch } from "~/routes/($lang)._main.users.$user._index/components/user-profile-mode-switch"
import { UserProfileStatus } from "~/routes/($lang)._main.users.$user._index/components/user-profile-status"
import { UserSubscriptionIcon } from "~/routes/($lang)._main.users.$user._index/components/user-subscription-icon"
import { toProfileLinkServiceName } from "~/utils/profile-link-service"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"

type Props = {
  user: FragmentOf<typeof UserProfileIconFragment>
  r18WorksCount?: number
  /** 今見ているページ（全年齢か R18 か） */
  mode?: "all" | "r18"
  /** R18 用のプロフィールを登録しているか（全年齢のページでは中身は出さず、あることだけ伝える） */
  hasSensitiveProfile?: boolean
  /** R18 のページだけで渡す R18 用の紹介・リンク（紹介が空ならいつもの紹介を出す） */
  sensitiveProfile?: {
    biography: string | null
    enBiography: string | null
    links: string[]
  } | null
}

/**
 * プロフィール（アイコン・名前・操作・数字・自己紹介）
 * スマホとパソコンで同じ要素を 1 つずつだけ出して、並びだけ変える
 * （以前は両方の分を出して片方を隠していたので、見出し h1 も 2 つあった）
 */
export function UserProfileNameIcon(props: Props) {
  const user = readFragment(UserProfileIconFragment, props.user)
  const t = useContentText()
  const { t: tl } = useLingui()
  const authContext = useContext(AuthContext)
  const hasViewerSession = hasViewerRequestSession()

  const r18WorksCount = props.r18WorksCount ?? 0
  const isMyPage = authContext.userId === user.id
  const canShowSupportButton =
    !isMyPage &&
    (!authContext.isLoading || hasViewerSession) &&
    (!authContext.isNotLoggedIn || hasViewerSession)

  const sensitiveProfile = props.sensitiveProfile ?? null
  const biography = sensitiveProfile?.biography || user.biography
  const enBiography = sensitiveProfile?.biography
    ? sensitiveProfile.enBiography
    : user.enBiography
  const biographyText = t.text(biography, enBiography).trim()
  const sensitiveLinks = sensitiveProfile?.links ?? []

  const externalLinks = [
    user.twitterAccountId
      ? {
          key: "twitter",
          url: `https://x.com/${user.twitterAccountId}`,
          label: "X",
        }
      : null,
    user.instagramAccountId
      ? {
          key: "instagram",
          url: `https://www.instagram.com/${user.instagramAccountId}`,
          label: "Instagram",
        }
      : null,
    user.githubAccountId
      ? {
          key: "github",
          url: `https://github.com/${user.githubAccountId}`,
          label: "GitHub",
        }
      : null,
    toProfileWebsiteUrl(user.siteURL)
      ? {
          key: "website",
          url: toProfileWebsiteUrl(user.siteURL) as string,
          label: tl`Webサイト`,
        }
      : null,
    user.mailAddress
      ? {
          key: "mail",
          url: `mailto:${user.mailAddress}`,
          label: tl`メール`,
        }
      : null,
  ].filter(
    (link): link is { key: string; url: string; label: string } =>
      link !== null,
  )

  /** 押したあとのフォロー状態（フォロワー数は読み直さずに差で合わせる） */
  const [viewerIsFollow, setViewerIsFollow] = useState<boolean | null>(null)

  const [isShowingSuggestions, setIsShowingSuggestions] = useState(false)

  const followersCountDelta =
    viewerIsFollow === null
      ? 0
      : Number(viewerIsFollow) - Number(Boolean(user.isFollowee))

  const onFollowChange = (nextIsFollow: boolean) => {
    setViewerIsFollow(nextIsFollow)
    setIsShowingSuggestions(nextIsFollow)
  }

  const stats = [
    { label: tl`作品`, value: user.worksCount },
    {
      label: tl`フォロワー`,
      value: Math.max(0, user.followersCount + followersCountDelta),
    },
    {
      label: tl({ message: `いいね`, context: "Likes" }),
      value: user.receivedLikesCount,
    },
    { label: tl`閲覧`, value: user.receivedViewsCount },
    { label: tl`入賞`, value: user.awardsCount },
  ]

  const startedAtText = new Date(user.createdAt * 1000).toLocaleDateString(
    "ja-JP",
    { timeZone: "Asia/Tokyo", year: "numeric", month: "2-digit" },
  )

  return (
    <div className="space-y-4">
      <div className="grid gap-x-4 gap-y-3 md:grid-cols-[minmax(0,1fr)_auto]">
        {/* flex にする（枠付きのアイコンは inline-flex なので、ブロックの中だと文字の行の下の余白が付いて下だけ白く空いていた）。
            ヘッダー枠を着けている人も同じ位置に重ねる（枠の左下の飾りに少しかかるのはオーナーの判断で可） */}
        <div className="-mt-14 md:-mt-20 relative flex w-fit rounded-full bg-background p-1 shadow-lg">
          <UserProfileAvatar
            alt={user.name}
            frame={user.avatarFrame}
            // 動くアイコンは Aipictors+ に入っている間だけ動く（やめたら 1 コマ目の静止画。ファイルは消さない）
            src={toIconImageUrl(user.iconUrl, 240, {
              animated: Boolean(user.pass),
            })}
            isIconAnimated={Boolean(user.pass)}
            size="auto"
          />
          <UserProfileStatus
            statusText={user.statusText}
            statusTextEn={user.statusTextEn}
            isOwn={isMyPage}
          />
        </div>
        <div className="order-2 min-w-0 md:order-3 md:col-span-2">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1 className="break-words font-bold text-2xl leading-tight tracking-tight md:text-3xl">
              {user.name.length > 0 ? user.name : tl`名無し`}
            </h1>
            <UserNameReading name={user.name} enName={user.enName} />
            <OfficialBadge
              isOfficial={user.isOfficial}
              isModerator={user.isModerator}
              className="size-5"
            />
            <UserSubscriptionIcon passType={user.pass?.type} />
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 break-all text-muted-foreground text-sm">
            {isMyPage ? (
              <UserLoginEditDialog
                currentLogin={user.login}
                triggerChildren={
                  <button
                    type="button"
                    className="group inline-flex items-center gap-1 rounded-full py-0.5 pr-1.5 hover:text-foreground"
                    aria-label={tl`ユーザー ID を変更`}
                  >
                    <span>@{user.login}</span>
                    <PencilIcon className="size-3.5 opacity-60 group-hover:opacity-100" />
                  </button>
                }
              />
            ) : (
              <span>@{user.login}</span>
            )}
            {!isMyPage && user.isFollower && (
              <span className="rounded-full bg-muted px-2 py-0.5 text-xs">
                {tl`フォローされています`}
              </span>
            )}
          </p>
        </div>
        <div className="order-3 flex items-center gap-2 md:order-2 md:justify-end md:self-end">
          {isMyPage ? (
            <>
              {/* 下のタブの「マイページ」はここに来るので、投稿の入口を一番目立つボタンにする */}
              <Button
                asChild
                className="h-11 flex-1 gap-1.5 rounded-full font-bold md:flex-none md:px-6"
              >
                <Link to="/new/image">
                  <SquarePlusIcon className="size-4" />
                  {tl`作品を投稿`}
                </Link>
              </Button>
              <ProfileEditDialog
                triggerChildren={
                  <Button
                    variant="secondary"
                    className="h-11 flex-1 gap-1.5 rounded-full font-bold md:flex-none md:px-6"
                  >
                    <PenLine className="size-4" />
                    {tl`プロフィールを編集`}
                  </Button>
                }
              />
            </>
          ) : (
            <FollowButton
              targetUserId={user.id}
              targetUserName={user.name}
              isFollow={Boolean(user.isFollowee)}
              isFollower={Boolean(user.isFollower)}
              onFollowChange={onFollowChange}
              triggerChildren={
                <Button className="h-11 flex-1 whitespace-nowrap rounded-full px-3 font-bold active:scale-95 md:flex-none md:px-6">
                  {user.isFollower ? tl`フォローバック` : tl`フォロー`}
                </Button>
              }
              unFollowTriggerChildren={
                <Button
                  variant="secondary"
                  className="group h-11 flex-1 gap-1 whitespace-nowrap rounded-full px-3 font-bold hover:bg-destructive/10 hover:text-destructive active:scale-95 md:flex-none md:px-6"
                >
                  <CheckIcon className="size-4 group-hover:hidden" />
                  <span className="group-hover:hidden">{tl`フォロー中`}</span>
                  <span className="hidden group-hover:inline">
                    {tl`フォロー解除`}
                  </span>
                </Button>
              }
            />
          )}
          {canShowSupportButton && (
            <SupportButton
              targetUserId={user.id}
              targetUserName={user.name}
              targetUserIconUrl={user.iconUrl}
              variant="profile"
              triggerClassName="px-3 md:px-6"
            />
          )}
          <UserActionShare login={user.login} name={user.name} />
          <UserActionOther
            id={user.id}
            isMuted={Boolean(user.isMuted)}
            isBlocked={Boolean(user.isBlocked)}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between md:gap-8">
        <div className="min-w-0 flex-1 space-y-3">
          {biographyText.length > 0 && (
            <UserProfileBiography text={biographyText} />
          )}
          {sensitiveLinks.length > 0 && (
            <UserProfileSensitiveLinks links={sensitiveLinks} />
          )}
          <UserMarketStrip
            userId={user.id}
            isMyPage={isMyPage}
            isSensitive={props.mode === "r18"}
          />
        </div>

        <div className="flex shrink-0 flex-col gap-3 md:items-end">
          <dl className="grid grid-cols-5 rounded-2xl bg-muted/50 px-1 py-3 md:px-1">
            {stats.map((stat) => (
              <div
                key={stat.label}
                className="flex min-w-0 flex-col-reverse items-center gap-0.5 md:px-4"
              >
                <dt className="truncate text-[11px] text-muted-foreground md:text-xs">
                  {stat.label}
                </dt>
                <dd className="whitespace-nowrap font-bold text-sm tabular-nums md:text-lg">
                  <OmissionNumber number={stat.value} />
                </dd>
              </div>
            ))}
          </dl>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-2 md:justify-end">
            <UserAchievementShowcase userId={user.id} isOwn={isMyPage} />
            {isMyPage && (
              <Link
                to="/review-2026"
                className="inline-flex h-9 items-center rounded-full bg-gradient-to-r from-pink-500 to-sky-500 px-3 font-bold text-white text-xs shadow transition hover:brightness-110"
              >
                {tl`2026年の振り返り`}
              </Link>
            )}
            <div className="flex items-center gap-1 text-muted-foreground">
              {externalLinks.map((link) => (
                <SnsIconLink
                  key={link.key}
                  url={link.url}
                  variant="compact"
                  ariaLabel={link.label}
                />
              ))}
            </div>
            <span className="text-muted-foreground text-xs">
              {startedAtText} {tl`開始`}
            </span>
          </div>
        </div>
      </div>

      <UserProfileModeSwitch
        login={user.login}
        mode={props.mode ?? "all"}
        r18WorksCount={r18WorksCount}
        hasSensitiveProfile={props.hasSensitiveProfile ?? false}
        isMyPage={isMyPage}
      />

      {isShowingSuggestions && (
        <FollowSuggestions
          userId={user.id}
          userName={user.name}
          onClose={() => setIsShowingSuggestions(false)}
        />
      )}
    </div>
  )
}

/** R18 用のリンク（Fantia・FANBOX・FANZA など）。サービス名のボタンで並べる */
function UserProfileSensitiveLinks(props: { links: string[] }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {props.links.map((url) => (
        <li key={url}>
          <a
            href={url}
            target="_blank"
            rel="noopener noreferrer nofollow"
            className="inline-flex h-8 items-center gap-1.5 rounded-full border bg-background px-3 font-medium text-sm transition-colors hover:bg-muted"
          >
            <ExternalLinkIcon className="size-3.5 text-muted-foreground" />
            {toProfileLinkServiceName(url)}
          </a>
        </li>
      ))}
    </ul>
  )
}

/** 自己紹介。長いものは畳んで、作品がすぐ見えるようにする */
function UserProfileBiography(props: { text: string }) {
  const { t } = useLingui()
  const [isExpanded, setIsExpanded] = useState(false)
  // 英語の画面では日本語のプロフィール文を自動で英語にする
  const translation = useAutoTranslation(props.text)
  const text = translation.text
  const isLong = text.split("\n").length > 4 || text.length > 160

  return (
    <div className="max-w-3xl">
      <p
        className={cn(
          "whitespace-pre-wrap break-words text-sm leading-relaxed",
          isLong && !isExpanded && "line-clamp-4",
        )}
      >
        <UserBiography text={text} />
      </p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        {isLong && (
          <button
            type="button"
            className="text-muted-foreground text-xs hover:text-foreground"
            onClick={() => setIsExpanded((value) => !value)}
          >
            {isExpanded
              ? t({ message: `閉じる`, context: "Show less" })
              : t`もっと見る`}
          </button>
        )}
        <AutoTranslationToggle translation={translation} />
      </div>
    </div>
  )
}

export const UserProfileIconFragment = graphql(
  `fragment UserProfileIconFragment on UserNode {
    id
    name
    isModerator
    isOfficial
    login
    isFollowee
    isFollower
    isMuted
    isBlocked
    biography
    enBiography
    statusText
    statusTextEn
    enName
    createdAt
    worksCount
    receivedLikesCount
    receivedSensitiveLikesCount
    followersCount
    awardsCount
    receivedViewsCount
    iconUrl
    avatarFrame {
      id
      frameType
      backgroundStyle
      overlayImageUrl
      borderPadding
    }
    twitterAccountId
    instagramAccountId
    githubAccountId
    siteURL
    mailAddress
    pass {
      id
      type
    }
  }`,
)
