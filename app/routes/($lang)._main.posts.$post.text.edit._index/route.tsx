import { useLingui } from "@lingui/react/macro"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { useMutation, useQuery } from "@apollo/client/index"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { useBeforeUnload, useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import React, { useContext, useEffect, useReducer, useState } from "react"
import { toast } from "sonner"
import { safeParse } from "valibot"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { ModerationFixBanner } from "~/components/moderation/moderation-fix-banner"
import { AuthContext } from "~/contexts/auth-context"
import { buildCorrectionMessage } from "~/lib/moderation/moderation-report-guide"
import { CreatingWorkDialog } from "~/routes/($lang)._main.new.image/components/creating-work-dialog"
import { PostFormSubmitBar } from "~/routes/($lang)._main.new.image/components/post-form-submit-bar"
import {
  PostTextFormAiModelFragment,
  PostTextFormAlbumFragment,
  PostTextFormInput,
  PostTextFormPassFragment,
  PostTextFormRecentlyUsedTagsFragment,
} from "~/routes/($lang)._main.new.image/components/post-text-form-input"
import { PostTextPreviewDialog } from "~/routes/($lang)._main.new.image/components/post-text-preview-dialog"
import { SuccessCreatedWorkDialog } from "~/routes/($lang)._main.new.image/components/success-created-work-dialog"
import { createPostTextFormSchema } from "~/routes/($lang)._main.new.image/validations/post-text-form"
import { postTextFormInputReducer } from "~/routes/($lang)._main.new.text/reducers/post-text-form-input-reducer"
import { postTextFormReducer } from "~/routes/($lang)._main.new.text/reducers/post-text-form-reducer"
import { EditTextFormUploader } from "~/routes/($lang)._main.posts.$post.text.edit._index/components/edit-text-form-uploader"
import { deleteUploadedImage } from "~/utils/delete-uploaded-image"
import { getReservationDetails } from "~/utils/get-reservation-details"
import { getSizeFromBase64 } from "~/utils/get-size-from-base64"
import { getJstDate } from "~/utils/jst-date"
import { resizeThumbnail } from "~/utils/resize-image"
import { resolveEditThumbnailSource } from "~/utils/resolve-edit-thumbnail-source"
import { resolveTextCover } from "~/utils/resolve-text-cover"
import { sha256 } from "~/utils/sha256"
import { uploadPublicImage } from "~/utils/upload-public-image"
import { uploadTextFile } from "~/utils/upload-text-file"
import { fetchMarkdownText } from "~/utils/fetch-markdown-text"
import { Button } from "~/components/ui/button"
import { toUpdateFanzaUrl } from "~/routes/($lang)._main.new.image/utils/fanza-url-input"

export async function loader(props: LoaderFunctionArgs) {
  if (props.params.post === undefined) {
    throw new Response(null, { status: 404 })
  }

  return {
    id: props.params.post,
  }
}

export const headers: HeadersFunction = () => ({
  // 編集画面なのでキャッシュは不要
  // "Cache-Control": config.cacheControl.oneHour,
})

export default function EditText() {
  const { t, i18n } = useLingui()

  const authContext = useContext(AuthContext)

  const data = useLoaderData<typeof loader>()

  const { data: workWithAuth = null } = useQuery(workQuery, {
    skip: authContext.isLoading,
    variables: {
      id: data.id,
    },
  })

  const work = workWithAuth?.work ?? null

  const [markdownContent, setMarkdownContent] = useState<string>("")

  /**
   * 保存してある本文を読めたか。読めないまま更新すると本文が空（や途中まで）で上書きされるので、
   * 読めるまで「更新する」を押せなくする
   */
  const [markdownLoadState, setMarkdownLoadState] = useState<
    "loading" | "loaded" | "error"
  >("loading")

  useEffect(() => {
    // マークダウンファイルの URL からマークダウンを取得する
    if (work?.mdUrl) {
      setMarkdownLoadState("loading")
      fetchMarkdownText(work.mdUrl)
        .then((text) => {
          setMarkdownContent(text)
          setMarkdownLoadState("loaded")
        })
        .catch((err) => {
          console.error("Error fetching markdown file:", err)
          setMarkdownLoadState("error")
        })
    } else if (work) {
      setMarkdownLoadState("loaded")
    }
  }, [work?.mdUrl, work !== null])

  useEffect(() => {
    // 本文は作品の読み込み（INITIALIZE）より後に届くことが多い。
    // 届いたら入力中の本文にも入れる（入れないと、エディタには本文が出ているのに
    // 本文が空の扱いになって更新・プレビューができない）
    dispatchInput({ type: "SET_MD", payload: markdownContent })
  }, [markdownContent])

  useEffect(() => {
    if (work) {
      dispatch({
        type: "INITIALIZE",
        payload: {
          items: [
            {
              id: 0,
              content: work?.imageURL ?? "",
            },
            ...(work?.subWorks ?? []).map((subWork, index) => ({
              id: index + 1,
              content: subWork.imageUrl ?? "",
            })),
          ],
          indexList: [],
          isThumbnailLandscape:
            (work?.smallThumbnailImageWidth ?? 0) >
            (work?.smallThumbnailImageHeight ?? 0),
          thumbnailBase64: work?.largeThumbnailImageURL ?? "",
          ogpBase64: work?.ogpThumbnailImageUrl ?? "",
          pngInfo: {
            src: work?.pngInfo ?? "",
            params: {
              prompt: work?.prompt ?? "",
              negativePrompt: work?.negativePrompt ?? "",
              seed: work?.seed?.toString() ?? "",
              sampler: work?.sampler ?? "",
              strength: work?.strength ?? "",
              noise: work?.noise ?? "",
              model: work?.model ?? "",
              modelHash: work?.modelHash ?? "",
              steps: work?.steps ? work?.steps.toString() : "",
              scale: work?.scale ? work?.scale.toString() : "",
              vae: "",
            },
          },
          thumbnailPosX:
            (work?.smallThumbnailImageWidth ??
            0 > (work?.smallThumbnailImageHeight ?? 0))
              ? (work?.thumbnailImagePosition ?? 0)
              : 0,
          thumbnailPosY:
            (work?.smallThumbnailImageWidth ??
            0 > (work?.smallThumbnailImageHeight ?? 0))
              ? 0
              : (work?.thumbnailImagePosition ?? 0),
        },
      })

      dispatchInput({
        type: "INITIALIZE",
        payload: {
          accessType: work?.accessType ?? "PUBLIC",
          aiModelId: work?.workModelId?.toString() ?? "1",
          albumId: work?.album?.id ?? null,
          caption: work?.description ?? "",
          isCaptionBeforeBody: work?.isCaptionBeforeBody ?? false,
          date: new Date(work?.createdAt * 1000),
          enCaption: work?.enDescription ?? "",
          enTitle: work?.enTitle ?? "",
          imageInformation: {
            params: {
              prompt: work?.prompt ?? "",
              negativePrompt: work?.negativePrompt ?? "",
              seed: work?.seed?.toString() ?? "",
              steps: work?.steps ? work?.steps.toString() : "",
              strength: work?.strength ?? "",
              noise: work?.noise ?? "",
              scale: work?.scale ? work?.scale.toString() : "",
              sampler: work?.sampler ?? "",
              vae: work?.vae ?? "",
              modelHash: work?.modelHash ?? "",
              model: work?.model ?? "",
            },
            src: work?.pngInfo ?? "",
          },
          imageStyle: work?.style ?? "ILLUSTRATION",
          link: work?.relatedUrl ?? "",
          fanzaUrl: work ? (work.fanzaUrl ?? "") : undefined,
          ratingRestriction: work?.rating ?? "G",
          reservationDate: getReservationDetails(work?.createdAt ?? 0)
            .reservationDate,
          reservationTime: getReservationDetails(work?.createdAt ?? 0)
            .reservationTime,
          tags: work?.tagNames.length
            ? work?.tagNames.map((tag) => ({ id: tag, text: tag }))
            : [],
          themeId: work?.dailyTheme?.id ?? null,
          title: work?.title ?? "",
          useCommentFeature: work?.isCommentsEditable ?? true,
          useGenerationParams: work?.promptAccessType === "PUBLIC",
          usePromotionFeature: work?.isPromotion ?? false,
          useTagFeature: work?.isTagEditable ?? true,
          md: markdownContent ?? "",
          type: work?.type as "COLUMN" | "NOVEL" | "VIDEO" | "WORK",
        },
      })
    }
  }, [work])

  const [state, dispatch] = useReducer(postTextFormReducer, {
    editTargetImageBase64: null,
    indexList: [],
    isDrawing: false,
    isHovered: false,
    isOpenImageGenerationDialog: false,
    isSelectedGenerationImage: false,
    isThumbnailLandscape:
      (work?.smallThumbnailImageWidth ?? 0) >
      (work?.smallThumbnailImageHeight ?? 0),
    items: [
      {
        id: 0,
        content: work?.imageURL ?? "",
      },
      ...(work?.subWorks ?? []).map((subWork, index) => ({
        id: index + 1,
        content: subWork.imageUrl ?? "",
      })),
    ],
    ogpBase64: work?.ogpThumbnailImageUrl ?? "",
    pngInfo: {
      src: work?.pngInfo ?? "",
      params: {
        prompt: work?.prompt ?? "",
        negativePrompt: work?.negativePrompt ?? "",
        seed: work?.seed?.toString() ?? "",
        sampler: work?.sampler ?? "",
        strength: work?.strength ?? "",
        noise: work?.noise ?? "",
        model: work?.model ?? "",
        modelHash: work?.modelHash ?? "",
        steps: work?.steps ? work?.steps.toString() : "",
        scale: work?.scale ? work?.scale.toString() : "",
        vae: "",
      },
    },
    progress: 0,
    selectedImageGenerationIds: [],
    thumbnailBase64: work?.largeThumbnailImageURL ?? "",
    thumbnailPosX:
      (work?.smallThumbnailImageWidth ?? 0) >
      (work?.smallThumbnailImageHeight ?? 0)
        ? (work?.thumbnailImagePosition ?? 0)
        : 0,
    thumbnailPosY:
      (work?.smallThumbnailImageWidth ?? 0) >
      (work?.smallThumbnailImageHeight ?? 0)
        ? 0
        : (work?.thumbnailImagePosition ?? 0),
    uploadedWorkId: null,
    uploadedWorkUuid: null,
    videoFile: null,
    isOpenLoadingAi: false,
  })

  const { reservationDate, reservationTime } = getReservationDetails(
    work?.createdAt ?? 0,
  )

  const [inputState, dispatchInput] = useReducer(postTextFormInputReducer, {
    accessType: work?.accessType ?? "PUBLIC",
    generationParamAccessType:
      work?.promptAccessType === "PUBLIC" ? "PUBLIC" : "PRIVATE",
    aiModelId: work?.workModelId?.toString() ?? null,
    albumId: work?.album?.id ?? null,
    caption: work?.description ?? "",
    isCaptionBeforeBody: work?.isCaptionBeforeBody ?? false,
    date: new Date(work?.createdAt ?? new Date()),
    enCaption: work?.enDescription ?? "",
    enTitle: work?.enTitle ?? "",
    imageInformation: {
      params: {
        prompt: work?.prompt ?? "",
        negativePrompt: work?.negativePrompt ?? "",
        seed: work?.seed?.toString() ?? "",
        steps: work?.steps ? work?.steps.toString() : "",
        strength: work?.strength ?? "",
        noise: work?.noise ?? "",
        scale: work?.scale ? work?.scale.toString() : "",
        sampler: work?.sampler ?? "",
        vae: work?.vae ?? "",
        modelHash: work?.modelHash ?? "",
        model: work?.model ?? "",
      },
      src: work?.pngInfo ?? "",
    },
    imageStyle: work?.style ?? "ILLUSTRATION",
    link: work?.relatedUrl ?? "",
    fanzaUrl: work ? (work.fanzaUrl ?? "") : undefined,
    ratingRestriction: work?.rating ?? "G",
    reservationDate: reservationDate,
    reservationTime: reservationTime,
    tags: work?.tagNames.length
      ? work?.tagNames.map((tag) => ({ id: tag, text: tag }))
      : [],
    themeId: work?.dailyTheme?.id ?? null,
    title: work?.title ?? "",
    useCommentFeature:
      work?.isCommentsEditable === undefined ? true : work?.isCommentsEditable,
    useGenerationParams: work?.promptAccessType === "PUBLIC",
    usePromotionFeature:
      work?.isPromotion === undefined ? false : work?.isPromotion,
    useTagFeature:
      work?.isTagEditable === undefined ? true : work?.isTagEditable,
    md: markdownContent ?? "",
    type: work?.type as "COLUMN" | "NOVEL" | "VIDEO" | "WORK",
    correctionMessage: "",
  })

  const now = getJstDate(new Date())

  const { data: viewer } = useQuery(viewerQuery, {
    skip: authContext.isNotLoggedIn,
    variables: {
      offset: 0,
      limit: 128,
      ownerUserId: authContext.userId,
      startAt: now.toISOString().split("T")[0],
      startDate: new Date(Date.now() - 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
    },
  })

  const [updateWork, { loading: isUpdatedLoading }] =
    useMutation(updateWorkMutation)

  const formResult = safeParse(createPostTextFormSchema(i18n), {
    title: inputState.title,
    caption: inputState.caption,
    enTitle: inputState.enTitle,
    enCaption: inputState.enCaption,
    imagesCount: state.items.length,
    thumbnailBase64: state.thumbnailBase64,
    md: inputState.md,
  })

  const uploadImages = async () => {
    if (authContext.userId === null) {
      return []
    }

    const images = state.items.map((item) => item.content)

    const imageUrls = await Promise.all(
      images.map(async (image) => {
        if (!image) {
          return null
        }
        const imageUrl = image.startsWith("https://")
          ? image
          : await uploadPublicImage(image, viewer?.viewer?.token)
        return imageUrl
      }),
    )

    return imageUrls
  }

  const onPost = async () => {
    if (work === null) {
      return
    }

    if (formResult.success === false) {
      for (const issue of formResult.issues) {
        toast(issue.message)
        return
      }
      return
    }

    if (
      inputState.reservationDate !== null &&
      inputState.reservationTime === null
    ) {
      toast(t`予約投稿の時間を入力してください`)
      return
    }

    if (
      inputState.reservationDate === null &&
      inputState.reservationTime !== null
    ) {
      toast(t`予約投稿の時間を入力してください`)
      return
    }

    const uploadedImageUrls = []

    try {
      dispatch({ type: "SET_PROGRESS", payload: 10 })

      // 表紙を外していれば、本文の最初の画像（なければタイトル入りの画像）を表紙にする
      const thumbnailSource =
        state.items.length === 0 || !formResult.output.thumbnailBase64
          ? (
              await resolveTextCover({
                cover: null,
                md: formResult.output.md,
                title: formResult.output.title,
              })
            ).base64
          : await resolveEditThumbnailSource(
              formResult.output.thumbnailBase64,
              work,
            )

      const smallThumbnail = thumbnailSource.startsWith("https://")
        ? null
        : await resizeThumbnail(thumbnailSource, 400, 1200, "webp")

      dispatch({ type: "SET_PROGRESS", payload: 20 })

      const largeThumbnail = thumbnailSource.startsWith("https://")
        ? null
        : await resizeThumbnail(thumbnailSource, 600, 1600, "webp")

      dispatch({ type: "SET_PROGRESS", payload: 30 })

      const smallThumbnailUrl =
        thumbnailSource.startsWith("https://") || smallThumbnail === null
          ? (work.smallThumbnailImageURL ?? "")
          : await uploadPublicImage(
              smallThumbnail.base64,
              viewer?.viewer?.token,
            )

      dispatch({ type: "SET_PROGRESS", payload: 40 })

      uploadedImageUrls.push(smallThumbnailUrl)

      const largeThumbnailUrl =
        thumbnailSource.startsWith("https://") || largeThumbnail === null
          ? (work.largeThumbnailImageURL ?? "")
          : await uploadPublicImage(
              largeThumbnail.base64,
              viewer?.viewer?.token,
            )

      uploadedImageUrls.push(largeThumbnailUrl)

      dispatch({ type: "SET_PROGRESS", payload: 50 })

      uploadedImageUrls.push(largeThumbnailUrl)

      const ogpBase64Url =
        state.items.length === 0
          ? null
          : state.ogpBase64 === "" || state.ogpBase64?.startsWith("https://")
            ? work.ogpThumbnailImageUrl
            : await uploadPublicImage(
              state.ogpBase64 ?? "",
              viewer?.viewer?.token,
            )

      dispatch({ type: "SET_PROGRESS", payload: 60 })

      if (ogpBase64Url !== null && ogpBase64Url !== "") {
        uploadedImageUrls.push(ogpBase64Url)
      }

      const reservedAt =
        inputState.reservationDate !== null &&
        inputState.reservationTime !== null
          ? new Date(
              `${inputState.reservationDate}T${inputState.reservationTime}`,
            ).getTime() +
            3600000 * 9
          : undefined

      const mainImageSha256 = await sha256(thumbnailSource)

      const mainImageSize = await getSizeFromBase64(thumbnailSource)

      dispatch({ type: "SET_PROGRESS", payload: 70 })

      if (work.mdUrl !== "") {
        await uploadTextFile(
          inputState.md,
          "md",
          viewer?.viewer?.token,
          work.mdUrl,
        )
      }

      const uploadResults = await uploadImages()

      // 表紙を外したときは、作った表紙を作品の画像にする
      const imageUrls =
        state.items.length === 0
          ? [largeThumbnailUrl]
          : uploadResults.filter((url) => url !== null)

      if (imageUrls.length === 0) {
        toast(t`画像の取得に失敗しました`)
        return
      }

      const updatedWork = await updateWork({
        variables: {
          input: {
            id: work?.id,
            title: formResult.output.title,
            entitle: formResult.output.enTitle,
            explanation: formResult.output.caption,
            isCaptionBeforeBody: inputState.isCaptionBeforeBody,
            enExplanation: formResult.output.enCaption,
            rating: inputState.ratingRestriction,
            prompt: state.pngInfo?.params.prompt ?? null,
            negativePrompt: state.pngInfo?.params.negativePrompt ?? null,
            seed: state.pngInfo?.params.seed ?? null,
            sampler: state.pngInfo?.params.sampler ?? null,
            strength: state.pngInfo?.params.strength ?? null,
            noise: state.pngInfo?.params.noise ?? null,
            modelName: state.pngInfo?.params.model ?? null,
            modelHash: state.pngInfo?.params.modelHash ?? null,
            otherGenerationParams: state.pngInfo?.src ?? null,
            pngInfo: state.pngInfo?.src ?? null,
            imageStyle: inputState.imageStyle,
            relatedUrl: inputState.link,
            fanzaUrl: toUpdateFanzaUrl(inputState.fanzaUrl),
            tags: inputState.tags.map((tag) => tag.text),
            isTagEditable: inputState.useTagFeature,
            isCommentEditable: inputState.useCommentFeature,
            thumbnailPosition: state.isThumbnailLandscape
              ? state.thumbnailPosX
              : state.thumbnailPosY,
            modelId: inputState.aiModelId,
            type: inputState.type ?? "COLUMN",
            subjectId: inputState.themeId,
            albumId: inputState.albumId,
            isPromotion: inputState.usePromotionFeature,
            reservedAt: reservedAt,
            mainImageSha256: mainImageSha256,
            accessType: inputState.accessType,
            imageUrls: imageUrls,
            smallThumbnailImageURL: smallThumbnailUrl,
            smallThumbnailImageWidth: smallThumbnail
              ? smallThumbnail.width
              : (work.smallThumbnailImageWidth ?? 0),
            smallThumbnailImageHeight: smallThumbnail
              ? smallThumbnail.height
              : (work.smallThumbnailImageHeight ?? 0),
            largeThumbnailImageURL: largeThumbnailUrl,
            largeThumbnailImageWidth: largeThumbnail
              ? largeThumbnail.width
              : (work.largeThumbnailImageWidth ?? 0),
            largeThumbnailImageHeight: largeThumbnail
              ? largeThumbnail.height
              : (work.largeThumbnailImageHeight ?? 0),
            videoUrl: null,
            ogpImageUrl: ogpBase64Url,
            imageHeight: mainImageSize.height,
            imageWidth: mainImageSize.width,
            accessGenerationType:
              state.isSelectedGenerationImage && inputState.useGenerationParams
                ? "PUBLIC_RESTORABLE"
                : inputState.useGenerationParams
                  ? "PUBLIC"
                  : "PRIVATE",
            // 修正依頼が来ている作品は、保存すると修正完了が自動で届く
            correctionMessage:
              work?.moderatorReport?.status === "UNHANDLED"
                ? buildCorrectionMessage({
                    userMessage: inputState.correctionMessage ?? "",
                    removedImageCount: 0,
                    addedImageCount: 0,
                    isRatingChanged: false,
                  })
                : undefined,
          },
        },
      })

      if (updatedWork?.data?.updateWork === undefined) {
        toast(t`作品の更新に失敗しました`)
        return
      }

      dispatch({
        type: "MARK_AS_DONE",
        payload: {
          uploadedWorkId: updatedWork?.data?.updateWork.id,
          uploadedWorkUuid: updatedWork?.data?.updateWork.uuid,
        },
      })

      toast(t`作品を投稿しました`)
    } catch (error) {
      if (error instanceof Error) {
        toast(toLocalizedErrorMessage(i18n, error, t`エラーが発生しました`))
      }
      const promises = uploadedImageUrls.map((url) => {
        return deleteUploadedImage(url)
      })
      await Promise.all(promises)
      dispatch({ type: "SET_PROGRESS", payload: 0 })
    }
  }

  const createdAt = new Date(
    `${inputState.reservationDate}T${inputState.reservationTime}`,
  )

  const [disabledSubmit, setDisabledSubmit] = React.useState(false)
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)

  const normalizeText = (value: string) => value.replace(/\s+/g, "")
  const isDirty =
    work !== null &&
    (inputState.title !== (work.title ?? "") ||
      inputState.caption !== (work.description ?? "") ||
      normalizeText(inputState.md) !== normalizeText(markdownContent))

  useBeforeUnload(
    React.useCallback(
      (event) => {
        // 変更していないとき・更新が済んだあとは確認しない
        if (isDirty && state.progress !== 100) {
          const confirmationMessage = t`ページ遷移すると変更が消えますが問題無いですか？`
          event.returnValue = confirmationMessage
          return confirmationMessage
        }
      },
      [isDirty, state.progress, t],
    ),
  )

  return work?.user !== null && work?.user.id === authContext.userId ? (
    <div className="m-auto w-full max-w-[1200px] space-y-4 pb-4">
      <div className="space-y-4">
        {work?.moderatorReport?.status === "UNHANDLED" && (
          <ModerationFixBanner
            reportType={work.moderatorReport.reportType ?? null}
            reportMessage={work.moderatorReport.reportMessage ?? null}
            isTemporaryPrivate={work.adminAccessType === "TEMPORARY_PRIVATE"}
          />
        )}
        {markdownLoadState === "error" && (
          <div
            role="alert"
            className="flex flex-wrap items-center gap-3 rounded-lg border border-destructive/40 bg-destructive/10 p-3 text-sm"
          >
            <p className="min-w-0 flex-1">
              {t`保存してある本文を読み込めませんでした。通信が途中で切れた可能性があります。本文が消えないよう、読み込めるまで更新はできません。`}
            </p>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => window.location.reload()}
            >
              {t`もう一度読み込む`}
            </Button>
          </div>
        )}
        <PostTextFormInput
          afterBody={<EditTextFormUploader state={state} dispatch={dispatch} />}
          isEditMode
          imageInformation={state.pngInfo}
          state={inputState}
          dispatch={dispatchInput}
          albums={viewer?.albums ?? []}
          currentPass={viewer?.viewer?.currentPass ?? null}
          recentlyUsedTags={viewer?.viewer?.recentlyUsedTags ?? []}
          eventInputHidden={false}
          setDisabledSubmit={setDisabledSubmit}
          themes={
            viewer?.dailyThemes
              ? viewer.dailyThemes.map((theme) => ({
                  date: theme.dateText,
                  title: theme.title,
                  id: theme.id,
                }))
              : null
          }
          aiModels={viewer?.aiModels ?? []}
          events={(viewer?.appEvents ?? []).map((event) => ({
            ...event,
            source: "OFFICIAL" as const,
          }))}
          needFix={work?.moderatorReport?.status === "UNHANDLED"}
          mdUrl={work?.mdUrl ?? ""}
        />
        <PostFormSubmitBar
          requirements={[
            { label: t`タイトル`, isDone: inputState.title.trim().length > 0 },
            { label: t`本文`, isDone: inputState.md.trim().length > 0 },
          ]}
          isNotLoggedIn={authContext.isNotLoggedIn}
          isLoading={authContext.isLoading}
          isDisabled={
            disabledSubmit ||
            state.progress !== 0 ||
            markdownLoadState !== "loaded"
          }
          onSubmit={onPost}
          submitLabel={t`更新する`}
          onPreview={() => setIsPreviewOpen(true)}
          note={isDirty ? t`未保存の変更があります` : undefined}
        />
      </div>
      <PostTextPreviewDialog
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={inputState.title}
        caption={inputState.caption}
        isCaptionBeforeBody={inputState.isCaptionBeforeBody}
        md={inputState.md}
        type={inputState.type === "NOVEL" ? "NOVEL" : "COLUMN"}
        coverUrl={state.thumbnailBase64 || null}
      />
      <SuccessCreatedWorkDialog
        isOpen={state.progress === 100}
        title={inputState.title}
        description={inputState.caption}
        imageBase64={state.thumbnailBase64}
        workId={state.uploadedWorkId}
        uuid={state.uploadedWorkUuid}
        shareTags={["Aipictors", "AIイラスト", "AIart"]}
        createdAt={createdAt.getTime()}
        accessType={inputState.accessType}
      />
      <CreatingWorkDialog
        progress={state.progress}
        isOpen={state.progress !== 0 && state.progress !== 100}
        text={t`更新中`}
      />
    </div>
  ) : (
    <div>
      <AppLoadingPage />
    </div>
  )
}

const viewerQuery = graphql(
  `query ViewerQuery(
    $limit: Int!,
    $offset: Int!,
    $ownerUserId: ID,
    $startDate: String!,
    $endDate: String!,
    $startAt: String!,
  ) {
    viewer {
      id
      token
      currentPass {
        id
        ...PostTextFormPass
      }
      recentlyUsedTags {
        ...PostTextFormRecentlyUsedTags
      }
    }
    albums(
      offset: $offset,
      limit: $limit,
      where: {
        ownerUserId: $ownerUserId,
        needInspected: false,
        needsThumbnailImage: false,
      }
    ) {
      ...PostTextFormAlbum
    }
    aiModels(offset: 0, limit: 300, where: {}) {
      ...PostTextFormAiModel
    }
    dailyThemes(
      limit: 8,
      offset: 0,
      where: {
        startDate: $startDate,
        endDate: $endDate,
      }) {
      id
      title
      dateText
    }
    appEvents(
      limit: 8,
      offset: 0,
      where: {
        endAt: $startAt,
      }
    ) {
      id
      description
      title
      thumbnailImageUrl
      headerImageUrl
      tag
      slug
      startAt
      endAt
    }
  }`,
  [
    PostTextFormAiModelFragment,
    PostTextFormAlbumFragment,
    PostTextFormPassFragment,
    PostTextFormRecentlyUsedTagsFragment,
  ],
)

const workQuery = graphql(
  `query Work($id: ID!) {
    work(id: $id) {
      id
      uuid
      isMyRecommended
      title
      accessType
      type
      promptAccessType
      rating
      description
      isCaptionBeforeBody
      isSensitive
      enTitle
      titleTranslations { locale text }
      sourceLocale
      enDescription
      imageURL
      largeThumbnailImageURL
      largeThumbnailImageWidth
      largeThumbnailImageHeight
      smallThumbnailImageURL
      smallThumbnailImageWidth
      smallThumbnailImageHeight
      thumbnailImagePosition
      subWorksCount
      ogpThumbnailImageUrl
      tagNames
      createdAt
      model
      modelHash
      generationModelId
      workModelId
      isTagEditable
      isCommentsEditable
      isPromotion
      isGeneration
      ogpThumbnailImageUrl
      prompt
      negativePrompt
      noise
      seed
      steps
      sampler
      scale
      strength
      vae
      clipSkip
      otherGenerationParams
      pngInfo
      style
      url
      relatedUrl
      fanzaUrl
      mdUrl
      user {
        id
        works(offset: 0, limit: 16) {
          id
          userId
          largeThumbnailImageURL
          largeThumbnailImageWidth
          largeThumbnailImageHeight
          smallThumbnailImageURL
          smallThumbnailImageWidth
          smallThumbnailImageHeight
          thumbnailImagePosition
          subWorksCount
        }
      }
      album {
        id
      }
      dailyTheme {
        id
        title
      }
      subWorks {
        id
        imageUrl
      }
      adminAccessType
      moderatorReport {
        id
        status
        reportMessage
        reportType
      }
    }
  }`,
)

const updateWorkMutation = graphql(
  `mutation UpdateWork($input: UpdateWorkInput!) {
    updateWork(input: $input) {
      id
      title
      description
      rating
      accessType
      nanoid
      uuid
    }
  }`,
)
