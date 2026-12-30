import { useLingui } from "@lingui/react/macro"
import { UserNameReading } from "~/components/user-name-reading"
import { WorkGenerationRecipeButton } from "~/routes/($lang)._main.posts.$post._index/components/work-generation-recipe-button"
import { useQuery } from "@apollo/client/index"
import { type FragmentOf, graphql } from "gql.tada"
import { Clapperboard, Heart, ShieldAlert, ShoppingCartIcon } from "lucide-react"
import type React from "react"
import { startTransition, useContext, useEffect, useState } from "react"
import { AutoTranslationToggle } from "~/components/auto-translated-text"
import { CarouselWithGradation } from "~/components/carousel-with-gradation"
import { OfficialBadge } from "~/components/official-badge"
import { ToggleContent } from "~/components/toggle-content"
import { Button } from "~/components/ui/button"
import { Card, CardContent } from "~/components/ui/card"
import { Separator } from "~/components/ui/separator"
import { UserAvatarWithFrame } from "~/components/user/user-avatar-with-frame"
import { WorkPromotionBanner } from "~/components/work/work-promotion"
import { AuthContext } from "~/contexts/auth-context"
import { useAutoTranslations } from "~/hooks/use-auto-translation"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import { AiEvaluationDisplay } from "~/routes/($lang)._main.posts.$post._index/components/ai-evaluation-display"
import { WorkMarkdownView } from "~/routes/($lang)._main.posts.$post._index/components/lazy-work-markdown-view"
import { PostAccessTypeBanner } from "~/routes/($lang)._main.posts.$post._index/components/post-acess-type-banner"
import { WorkActionContainer } from "~/routes/($lang)._main.posts.$post._index/components/work-action-container"
import { WorkAlbumCard } from "~/routes/($lang)._main.posts.$post._index/components/work-album-card"
import { WorkArticleBadges } from "~/routes/($lang)._main.posts.$post._index/components/work-article-badges"
import {
  parseTextWithLinks,
  WorkArticleDescription,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article-description"
import type {
  userSettingFragment,
  workArticleFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article-fragments"
import { WorkArticleGenerationParameters } from "~/routes/($lang)._main.posts.$post._index/components/work-article-generation-parameters"
import { WorkArticleTags } from "~/routes/($lang)._main.posts.$post._index/components/work-article-tags"
import { WorkCreatorNote } from "~/routes/($lang)._main.posts.$post._index/components/work-creator-note"
import { WorkAuthorFollowButton } from "~/routes/($lang)._main.posts.$post._index/components/work-author-follow-button"
import { WorkImageView } from "~/routes/($lang)._main.posts.$post._index/components/work-image-view"
import { WorkImagesEndCard } from "~/routes/($lang)._main.posts.$post._index/components/work-images-end-card"
import { WorkLikedUser } from "~/routes/($lang)._main.posts.$post._index/components/work-liked-user"
import { WorkVideoView } from "~/routes/($lang)._main.posts.$post._index/components/work-video-view"
import {
  parseVideoGenerationParams,
  toVideoReferencePath,
} from "~/routes/($lang).video-generation._index/utils/video-generation-info"
import { fetchMarkdownText } from "~/utils/fetch-markdown-text"
import { toDateTimeText } from "~/utils/to-date-time-text"
import { toIconImageUrl } from "~/utils/with-icon-url-fallback"
import { getWorkThumbnailHint } from "~/utils/work-thumbnail-hint"

export {
  sensitiveWorkArticleFragment,
  userSettingFragment,
  workArticleFragment,
} from "~/routes/($lang)._main.posts.$post._index/components/work-article-fragments"

type Props = {
  work: FragmentOf<typeof workArticleFragment>
  userSetting?: FragmentOf<typeof userSettingFragment>
  mode?: "dialog" | "page"
  /** 作者の表示（渡すとタイトルの下に置き、記事の末尾の作者の行は出さない） */
  authorSlot?: React.ReactNode
  /** R18 の作品ページ */
  isSensitive?: boolean
  /** アルバムを親が別の場所に出す（作品ページは「XXさんの作品」の下） */
  isAlbumHidden?: boolean
  /** ダイアログで最後の画像のあとに出すカード（押したときだけ次の作品へ進む） */
  dialogEndCard?: React.ReactNode
}

/**
 * 作品詳細情報
 */
export function WorkArticle(props: Props) {
  const appContext = useContext(AuthContext)

  const { data } = useQuery(viewerBookmarkFolderIdQuery, {
    skip: appContext.isLoading || appContext.isNotLoggedIn,
  })

  const [tagNames, setTagNames] = useState<string[]>(props.work.tagNames)

  // タグ名 → 英語名（タグを編集して増えたタグは英語名がわからないので含まない）
  const enTagNames = new Map(
    props.work.tagNames.map((name, index) => [
      name,
      props.work.enTagNames?.[index] ?? null,
    ]),
  )
  // タグ名 → 画面の言語の名前（API の localizedTagNames。取っていなければ英語名から決める）
  const localizedTagNames = props.work.localizedTagNames
    ? new Map(
        props.work.tagNames.map((name, index) => [
          name,
          props.work.localizedTagNames?.[index] ?? null,
        ]),
      )
    : undefined

  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false)

  const bookmarkFolderId = data?.viewer?.bookmarkFolderId ?? null

  useEffect(() => {
    setTagNames(props.work.tagNames)
  }, [props.work.tagNames])

  const t = useContentText()
  const { t: tl } = useLingui()

  // 動画生成で作って投稿した動画（生成情報が公開のときだけ読める）
  const videoGeneration =
    props.work.type === "VIDEO"
      ? parseVideoGenerationParams(
          props.work.otherGenerationParams,
          props.work.prompt,
        )
      : null

  const [markdownContent, setMarkdownContent] = useState<string>("")

  useEffect(() => {
    // 別の作品へ移動したら、前の作品の本文を残さない
    setMarkdownContent("")
    // マークダウンファイルの URL からマークダウンを取得する
    if (!props.work.mdUrl) return
    let isCurrent = true
    fetchMarkdownText(props.work.mdUrl)
      .then((text) => {
        // 先に開いた作品の本文が後から届いても上書きしない
        if (!isCurrent) return
        // hydration が終わる前に急ぎの更新として届くと、遅延読み込みの Suspense の中身を
        // React が作り直してしまう（React error #421）
        startTransition(() => {
          setMarkdownContent(text)
        })
      })
      .catch((err) => console.error("Error fetching markdown file:", err))
    return () => {
      isCurrent = false
    }
  }, [props.work.mdUrl])

  const [selectedImageUrl, setSelectedImageUrl] = useState<string>(
    props.work.imageURL,
  )

  useEffect(() => {}, [props.work.id])

  // 用意した訳（API）があれば最初から訳を出し、なければ「〇〇語に翻訳」で訳す。どちらも原文に戻せる
  // （訳がなくて出せない文は、Untitled や空にせず原文のまま出して訳せるようにする）
  const preTranslatedTitle = t.workTitle(
    props.work.title,
    props.work.enTitle,
    props.work,
  )
  const translation = useAutoTranslations(
    [props.work.title, props.work.description],
    {
      preTranslated: [
        preTranslatedTitle === "Untitled" ? null : preTranslatedTitle,
        t.text(props.work.description, props.work.enDescription, {
          translations: props.work.descriptionTranslations,
          sourceLocale: props.work.sourceLocale,
        }),
      ],
      manual: true,
    },
  )
  const displayTitle = translation.texts[0] || preTranslatedTitle
  const displayDescription = translation.texts[1] ?? ""

  // 長い説明は畳んで、コメントや他の作品まで早くたどり着けるようにする
  const isDescriptionLong =
    displayDescription.length > 240 || displayDescription.split("\n").length > 6

  const workImageAspectRatio =
    props.work.largeThumbnailImageHeight > 0
      ? props.work.largeThumbnailImageWidth /
        props.work.largeThumbnailImageHeight
      : undefined

  // 小説・コラムは作者が選べば、キャプションを本文の前（前書き）に出す
  const isCaptionBeforeBody =
    (props.work.type === "NOVEL" || props.work.type === "COLUMN") &&
    props.work.isCaptionBeforeBody === true &&
    displayDescription.trim() !== ""

  // 画像の拡大表示や動画の下で、作品を見ながら読めるようにするキャプション（下の説明と同じ文）
  const captionForViewer =
    displayDescription.trim() !== ""
      ? parseTextWithLinks(displayDescription)
      : undefined

  const descriptionView = (
    <WorkArticleDescription
      displayDescription={displayDescription}
      isDescriptionExpanded={isDescriptionExpanded}
      isDescriptionLong={isDescriptionLong}
      setIsDescriptionExpanded={setIsDescriptionExpanded}
    />
  )

  return (
    <article className="flex flex-col space-y-4">
      <PostAccessTypeBanner
        createdAt={props.work.createdAt}
        postAccessType={props.work.accessType}
      />
      {props.work.type === "WORK" && (
        <WorkImageView
          workImageURL={props.work.imageURL}
          subWorkImageURLs={props.work.subWorks
            .filter((subWork) => subWork.imageUrl !== null)
            .map((subWork) => {
              return subWork.imageUrl ?? ""
            })}
          onSelectedImage={setSelectedImageUrl}
          doubleTapLikeWorkId={props.work.id}
          alt={displayTitle || undefined}
          workImageAspectRatio={workImageAspectRatio}
          workImageWidth={props.work.imageWidth}
          placeholderUrl={getWorkThumbnailHint(
            props.work.id,
            workImageAspectRatio,
          )}
          mode={props.mode}
          caption={captionForViewer}
          endCard={
            // ダイアログの中では作品ページへ移らない
            props.mode === "dialog" ? (
              props.dialogEndCard
            ) : (
              <WorkImagesEndCard
                work={props.work}
                isSensitive={props.isSensitive}
              />
            )
          }
        />
      )}
      {props.work.type === "VIDEO" && (
        <WorkVideoView
          videoUrl={props.work.url ?? ""}
          posterUrl={props.work.smallThumbnailImageURL}
          title={displayTitle}
          caption={captionForViewer}
          aspectRatio={workImageAspectRatio}
        />
      )}
      {isCaptionBeforeBody && descriptionView}
      {props.work.type === "COLUMN" && (
        <WorkMarkdownView
          thumbnailUrl={props.work.imageURL}
          md={markdownContent}
          title={displayTitle}
          workId={props.work.id}
          workType="COLUMN"
          authorName={props.work.user?.name}
          foreword={isCaptionBeforeBody ? displayDescription : undefined}
        />
      )}
      {props.work.type === "NOVEL" && (
        <WorkMarkdownView
          thumbnailUrl={props.work.imageURL}
          md={markdownContent}
          title={displayTitle}
          workId={props.work.id}
          workType="NOVEL"
          authorName={props.work.user?.name}
          foreword={isCaptionBeforeBody ? displayDescription : undefined}
        />
      )}
      <section className="mt-4 flex flex-col space-y-4">
        {props.work.isPromotion === true && (
          <WorkPromotionBanner
            relatedUrl={props.work.relatedUrl}
            userName={props.work.user?.name}
          />
        )}
        {/* 参照生成。生成履歴から投稿した作品（生成情報が公開）は「この構成で生成」に置き換わる */}
        {videoGeneration ? (
          // 動画生成で作った動画: 同じ参照画像・プロンプト・設定で動画生成を開く
          <Link to={toVideoReferencePath(videoGeneration)}>
            <Button
              variant={"secondary"}
              className="w-full gap-2"
              data-testid="work-video-reference-button"
            >
              <Clapperboard className="size-4" />
              {videoGeneration.referenceImageUrl
                ? tl`同じ画像・プロンプトで動画を作る`
                : tl`同じプロンプトで動画を作る`}
            </Button>
          </Link>
        ) : (
          <WorkGenerationRecipeButton
            workId={props.work.id}
            canUseRecipe={props.work.promptAccessType !== "PRIVATE"}
          />
        )}
        <h1 className="break-words font-bold text-xl leading-snug tracking-tight md:text-2xl">
          {displayTitle}
        </h1>
        {/* タイトルと説明をまとめて訳・原文に切り替える（結果がボタンのすぐ近くで見えるようにタイトルの下） */}
        <AutoTranslationToggle
          translation={translation}
          className="-mt-3 mb-0"
        />
        <WorkActionContainer
          accessType={props.work.accessType}
          workLikesCount={props.work.likesCount}
          title={displayTitle}
          description={
            (props.work.description?.length ?? 0) > 100
              ? `${props.work.description?.slice(0, 100)}...`
              : (props.work.description ?? "")
          }
          currentImageUrl={selectedImageUrl}
          imageUrls={[
            props.work.imageURL,
            ...props.work.subWorks.map((subWork) => subWork.imageUrl ?? ""),
          ]}
          targetWorkId={props.work.id}
          bookmarkFolderId={bookmarkFolderId}
          defaultLiked={props.work.isLiked}
          defaultBookmarked={props.work.isBookmarked}
          targetWorkOwnerUserId={props.work.user?.id ?? ""}
          isRecommended={props.work.isMyRecommended}
          isDisabledShare={false}
          isSensitive={props.work.isSensitive}
          rating={props.work.rating}
          workType={props.work.type}
          isTargetUserBlocked={Boolean(props.work.user?.isBlocked)}
        />
        {props.authorSlot}
        <div className="flex flex-col space-y-3">
          {/* いいねしたユーザ一覧 */}
          {props.work.user && appContext.userId === props.work.user.id ? (
            <ToggleContent
              trigger={
                <div className="flex items-center space-x-2">
                  <Heart
                    className={"fill-white text-black dark:text-white"}
                    size={16}
                    strokeWidth={1}
                  />
                  <p className="font-bold text-sm">{`${props.work.likesCount}`}</p>
                </div>
              }
            >
              <div>
                <Separator className="mt-2 mb-2" />
                {props.work.likesCount > 0 &&
                  props.work.likedUsers.length === 0 && (
                    <p className="mb-2 text-muted-foreground text-sm">
                      {tl`匿名いいねのみのため表示できるユーザはいません`}
                    </p>
                  )}
                <CarouselWithGradation
                  items={props.work.likedUsers.map((user) => (
                    <WorkLikedUser
                      key={user.id}
                      name={user.name}
                      avatarFrame={user.avatarFrame}
                      iconUrl={user.iconUrl}
                      login={user.login}
                    />
                  ))}
                />
              </div>
            </ToggleContent>
          ) : null}
          <span className="text-muted-foreground text-sm">
            {toDateTimeText(props.work.createdAt)}
          </span>
          <WorkArticleBadges work={props.work} />
          {props.work.dailyTheme && (
            <Link
              to={`/themes/${props.work.dailyTheme.dateText.replace(/-/g, "/")}`}
              className="inline-flex min-h-6 w-fit items-center gap-1 text-sm hover:underline"
            >
              <span className="text-muted-foreground">{tl`参加お題`}:</span>{" "}
              <span className="font-medium">
                {t.tag(
                  props.work.dailyTheme.title,
                  props.work.dailyTheme.enTitle,
                ) ?? props.work.dailyTheme.dateText}
              </span>
            </Link>
          )}
          <WorkArticleTags
            isSensitive={props.isSensitive}
            postId={props.work.id}
            tagNames={tagNames}
            enTagNames={enTagNames}
            localizedTagNames={localizedTagNames}
            setTagNames={setTagNames}
            isEditable={props.work.isTagEditable}
          />
        </div>
        {!isCaptionBeforeBody && descriptionView}
        <WorkCreatorNote
          workId={props.work.id}
          note={props.work.creatorNote ?? null}
          isOwner={
            props.work.user !== null &&
            props.work.user !== undefined &&
            props.work.user.id === appContext.userId
          }
        />
        {props.work.relatedUrl !== null &&
          props.work.relatedUrl !== "undefined" &&
          props.work.relatedUrl?.length > 0 && (
            <Card>
              <CardContent className="p-2">
                <div className="flex flex-col">
                  <p>{tl({ message: `関連リンク`, context: "related url" })}</p>
                  <a
                    href={props.work.relatedUrl}
                    target="_blank"
                    rel="noopener noreferrer nofollow ugc"
                    className="text-blue-500"
                  >
                    {props.work.relatedUrl}
                  </a>
                </div>
              </CardContent>
            </Card>
          )}
        {props.work.fanzaLinkUrl && (
          <a
            href={props.work.fanzaLinkUrl}
            target="_blank"
            rel="sponsored noopener noreferrer"
          >
            <Button variant={"secondary"} className="w-full gap-2">
              <ShoppingCartIcon className="size-4" />
              {tl`FANZA で販売中`}
            </Button>
          </a>
        )}
        {props.work.promptAccessType === "PRIVATE" &&
          props.work.user &&
          props.work.user.id === appContext.userId && (
            <p className="flex items-center gap-x-2 font-bold opacity-60">
              <ShieldAlert className="block size-6" />
              <p>{tl`生成情報は非公開状態です、ご自身のみ閲覧可能です`}</p>
            </p>
          )}
        {videoGeneration?.referenceImageUrl && (
          <div
            className="flex flex-col gap-1.5"
            data-testid="work-video-reference-image"
          >
            <p className="font-bold text-sm">{tl`参照画像`}</p>
            <a
              href={videoGeneration.referenceImageUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-fit"
            >
              <img
                src={videoGeneration.referenceImageUrl}
                alt={tl`参照画像`}
                loading="lazy"
                className="max-h-48 w-auto max-w-full rounded-md border object-contain"
              />
            </a>
          </div>
        )}
        <WorkArticleGenerationParameters
          prompt={props.work.prompt}
          negativePrompt={props.work.negativePrompt}
          steps={props.work.steps}
          scale={props.work.scale}
          seed={props.work.seed}
          sampler={props.work.sampler}
          strength={props.work.strength}
          otherGenerationParams={props.work.otherGenerationParams}
        />
        {/* AI評価表示 */}
        <div className="flex justify-start">
          <AiEvaluationDisplay
            isBotGradingEnabled={props.work.isBotGradingEnabled ?? false}
            evaluation={props.work.botEvaluation}
            personality={props.work.botEvaluation?.personality}
            status={props.work.botEvaluationStatus}
            isVisible={true}
            isBotGradingPublic={props.work.isBotGradingPublic ?? false}
            isOwner={props.work.user?.id === appContext.userId}
            workId={props.work.id}
            isSensitive={props.work.isSensitive}
          />
        </div>

        {props.work.album && !props.isAlbumHidden && (
          <WorkAlbumCard album={props.work.album} />
        )}

        {props.work.user && !props.authorSlot && (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex min-w-0 items-center space-x-4">
              <Link
                className="flex items-center space-x-2"
                to={`/users/${props.work.user.login}`}
              >
                <UserAvatarWithFrame
                  alt={props.work.user.name}
                  frame={props.work.user.avatarFrame}
                  isAnimated={false}
                  sizeClassName="size-10"
                  src={toIconImageUrl(props.work.user.iconUrl)}
                />
                <span className="flex flex-col leading-tight">
                  <span>{props.work.user.name}</span>
                  <UserNameReading
                    name={props.work.user.name}
                    enName={props.work.user.enName}
                  />
                </span>
              </Link>
              <OfficialBadge
                isOfficial={props.work.user.isOfficial}
                isModerator={props.work.user.isModerator}
              />
            </div>
            <WorkAuthorFollowButton
              userId={props.work.user.id}
              userName={props.work.user.name}
            />
          </div>
        )}
      </section>
    </article>
  )
}

const viewerBookmarkFolderIdQuery = graphql(
  `query ViewerBookmarkFolderId {
    viewer {
      id
      bookmarkFolderId
    }
  }`,
)
