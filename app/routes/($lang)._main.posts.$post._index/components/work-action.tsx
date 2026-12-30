import { useLingui } from "@lingui/react/macro"
import { useContext } from "react"
import { LikeButton } from "~/components/like-button"
import { DialogLikeButton } from "~/components/work/dialog-like-button"
import { AuthContext } from "~/contexts/auth-context"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import { RecommendButton } from "~/routes/($lang)._main.posts.$post._index/components/recommend-button"
import { WorkActionBookmark } from "~/routes/($lang)._main.posts.$post._index/components/work-action-bookmark"
import { WorkEditorButton } from "~/routes/($lang)._main.posts.$post._index/components/work-editor-button"
import { WorkPromotionButton } from "~/routes/($lang)._main.posts.$post._index/components/work-promotion-button"
import { createImageFileFromUrl } from "~/routes/($lang).generation._index/utils/create-image-file-from-url"
import { downloadImageFileAsPng } from "~/routes/($lang).generation._index/utils/download-image-file-as-png"
import { downloadZipFile } from "~/routes/($lang).generation._index/utils/download-zip-file"
import { WorkActionMenu } from "./work-action-menu"
import { SharePopover } from "./work-action-share"

type Props = {
  id: string
  accessType?: string
  uuid?: string | null
  title?: string
  description?: string
  currentImageUrl?: string
  imageUrls?: string[]
  workType: IntrospectionEnum<"WorkType">
  isSensitive?: boolean
  likeButtonLabel?: string
  isAnonymousLike?: boolean
  bookmarkFolderId: string | null
  workLikesCount: number
  defaultLiked: boolean
  defaultBookmarked: boolean
  targetWorkId: string
  targetWorkOwnerUserId: string
  isHideEditButton: boolean
  isRecommended: boolean
  isDisabledShare?: boolean
  isTargetUserBlocked?: boolean
  prompt?: string | null
  negativePrompt?: string | null
  mode?: "default" | "dialogLikeOnly"
}

/**
 * 作品への操作一覧（いいね、フォルダに追加、シェア、メニュー、ZIPダウンロード）
 */
export function WorkAction(props: Props) {
  const appContext = useContext(AuthContext)
  const { t } = useLingui()

  const stripFileExtension = (name: string): string => {
    return name.replace(/\.[^./\\]+$/, "")
  }

  const onDownload = async () => {
    if (!props.currentImageUrl) {
      return
    }
    await downloadImageFileAsPng(props.targetWorkId, props.currentImageUrl)
  }

  const onZipAllDownload = async () => {
    if (props.imageUrls && props.imageUrls.length > 0) {
      const files = await Promise.all(
        props.imageUrls.map(async (url) => {
          const fileName = url.split("/").pop()
          if (!fileName) {
            throw new Error("ファイル名が取得できませんでした")
          }

          const baseName = stripFileExtension(fileName)

          return await createImageFileFromUrl({
            url: url,
            name: baseName,
            extension: "png",
          })
        }),
      )

      await downloadZipFile({
        files: files,
        name: props.id,
      })
    }
  }

  return (
    <div
      className={
        props.mode === "dialogLikeOnly" ? "w-full" : "flex min-w-0 justify-end"
      }
    >
      <div
        className={
          // 幅が足りないときは折り返す（320px で いいね の左が画面の外に切れていた）
          props.mode === "dialogLikeOnly"
            ? "w-full"
            : "flex min-w-0 flex-wrap items-center justify-end gap-2"
        }
      >
        {props.mode === "dialogLikeOnly" ? (
          // ダイアログ専用のいいねボタン - フル幅対応
          <DialogLikeButton
            countLabel=""
            defaultLiked={props.defaultLiked}
            defaultLikedCount={props.workLikesCount}
            isSensitive={props.isSensitive}
            targetWorkId={props.targetWorkId}
            targetWorkOwnerUserId={props.targetWorkOwnerUserId}
            isUsedShortcutKey={true}
            isTargetUserBlocked={props.isTargetUserBlocked}
          />
        ) : (
          // 通常モード：全てのアクションボタンを表示
          <>
            <LikeButton
              size={40}
              isEmphasized={true}
              // 「匿名いいね」のときと同じ幅にして押しやすくする（せまい画面では 1 行に収まるよう広げない）
              className="min-[375px]:min-w-36"
              countLabel={props.likeButtonLabel ?? t`いいね`}
              defaultLiked={props.defaultLiked}
              defaultLikedCount={props.workLikesCount}
              isSensitive={props.isSensitive}
              isAnonymous={props.isAnonymousLike}
              targetWorkId={props.targetWorkId}
              isBackgroundNone={false}
              targetWorkOwnerUserId={props.targetWorkOwnerUserId}
              isUsedShortcutKey={true}
              isTargetUserBlocked={props.isTargetUserBlocked}
            />
            {/* Suspense で囲まない（遅延読み込みではないので不要。囲むと hydration が終わる前のログイン状態の更新でこの枠を作り直し、React error #421 になっていた） */}
            <RecommendButton
              workId={props.targetWorkId}
              ownerUserId={props.targetWorkOwnerUserId}
              isRecommended={props.isRecommended}
            />
            {!props.isHideEditButton && (
              <WorkEditorButton
                targetWorkId={props.targetWorkId}
                targetWorkOwnerUserId={props.targetWorkOwnerUserId}
                type={props.workType}
              />
            )}
            {!props.isHideEditButton && (
              <WorkPromotionButton
                workId={props.targetWorkId}
                ownerUserId={props.targetWorkOwnerUserId}
                accessType={props.accessType}
                isSensitive={props.isSensitive}
              />
            )}
            {props.targetWorkOwnerUserId !== appContext.userId && (
              <WorkActionBookmark
                targetWorkId={props.targetWorkId}
                bookmarkFolderId={props.bookmarkFolderId}
                defaultBookmarked={props.defaultBookmarked}
              />
            )}
            <SharePopover
              isDisabledShare={props.isDisabledShare}
              title={props.title ?? ""}
              description={props.description ?? ""}
              id={props.targetWorkId}
              accessType={props.accessType}
              uuid={props.uuid}
              imageUrl={props.currentImageUrl}
              isSensitive={props.isSensitive}
            />
            <WorkActionMenu
              onDownload={onDownload}
              onZipDownload={onZipAllDownload}
              isEnabledDelete={
                props.targetWorkOwnerUserId === appContext.userId
              }
              postId={props.targetWorkId}
              targetWorkOwnerUserId={props.targetWorkOwnerUserId}
              disabledZipDownload={(props.imageUrls?.length ?? 0) <= 1}
            />
          </>
        )}
      </div>
    </div>
  )
}
