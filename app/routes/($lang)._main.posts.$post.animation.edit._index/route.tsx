import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import type { HeadersFunction, LoaderFunctionArgs } from "@remix-run/cloudflare"
import { useBeforeUnload, useLoaderData } from "@remix-run/react"
import { graphql } from "gql.tada"
import React, { useContext, useEffect, useReducer, useState } from "react"
import { toast } from "sonner"
import { safeParse } from "valibot"
import { AppLoadingPage } from "~/components/app/app-loading-page"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import {
  PostAnimationFormAiModelFragment,
  PostAnimationFormAlbumFragment,
  PostAnimationFormInput,
  PostAnimationFormPassFragment,
} from "~/routes/($lang)._main.new.animation/components/post-animation-form-input"
import { postAnimationFormInputReducer } from "~/routes/($lang)._main.new.animation/reducers/post-animation-form-input-reducer"
import { postAnimationFormReducer } from "~/routes/($lang)._main.new.animation/reducers/post-animation-form-reducer"
import { CreatingWorkDialog } from "~/routes/($lang)._main.new.image/components/creating-work-dialog"
import { PostImageFormRecentlyUsedTagsFragment } from "~/routes/($lang)._main.new.image/components/post-image-form-input"
import { SuccessCreatedWorkDialog } from "~/routes/($lang)._main.new.image/components/success-created-work-dialog"
import { toUpdateFanzaUrl } from "~/routes/($lang)._main.new.image/utils/fanza-url-input"
import { createPostImageFormSchema } from "~/routes/($lang)._main.new.image/validations/post-image-form"
import { EditAnimationFormUploader } from "~/routes/($lang)._main.posts.$post.animation.edit._index/components/edit-animation-form-uploader"
import {
  getVideoReplaceAvailability,
  toVideoUpdateFields,
} from "~/routes/($lang)._main.posts.$post.animation.edit._index/utils/video-replace"
import { deleteUploadedImage } from "~/utils/delete-uploaded-image"
import { getReservationDetails } from "~/utils/get-reservation-details"
import { getSizeFromBase64 } from "~/utils/get-size-from-base64"
import { getVideoUploadToken } from "~/utils/get-video-upload-token"
import { getJstDate } from "~/utils/jst-date"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"
import { resizeThumbnail } from "~/utils/resize-image"
import { sha256 } from "~/utils/sha256"
import { uploadPostVideo } from "~/utils/upload-post-video"
import { uploadPublicImage } from "~/utils/upload-public-image"

export async function loader(props: LoaderFunctionArgs) {
  if (props.params.post === undefined) {
    throw new Response(null, { status: 404 })
  }

  return {
    id: props.params.post,
  }
}

export default function EditImage() {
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

  useEffect(() => {
    if (work) {
      dispatch({
        type: "INITIALIZE",
        payload: {
          thumbnailBase64: work?.largeThumbnailImageURL ?? "",
          videoFile: null,
          ogpBase64: work?.ogpThumbnailImageUrl ?? "",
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
          isThumbnailLandscape:
            (work?.smallThumbnailImageWidth ?? 0) >
            (work?.smallThumbnailImageHeight ?? 0),
          progress: 0,
          uploadedWorkId: work?.id,
          uploadedWorkUuid: work?.uuid,
        },
      })

      dispatchInput({
        type: "INITIALIZE",
        payload: {
          accessType: work?.accessType ?? "PUBLIC",
          aiModelId: work?.workModelId?.toString() ?? "1",
          albumId: work?.album?.id ?? null,
          caption: work?.description ?? "",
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
          useCommentFeature:
            work?.isCommentsEditable === undefined
              ? true
              : work?.isCommentsEditable,
          useGenerationParams: work?.promptAccessType === "PUBLIC",
          usePromotionFeature:
            work?.isPromotion === undefined ? false : work?.isPromotion,
          useTagFeature:
            work?.isTagEditable === undefined ? true : work?.isTagEditable,
          correctionMessage: "",
        },
      })
    }
  }, [work])

  const [state, dispatch] = useReducer(postAnimationFormReducer, {
    isHovered: false,
    isThumbnailLandscape:
      (work?.smallThumbnailImageWidth ?? 0) >
      (work?.smallThumbnailImageHeight ?? 0),
    ogpBase64: work?.ogpThumbnailImageUrl ?? "",
    progress: 0,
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
  })

  const now = getJstDate(new Date())

  const [inputState, dispatchInput] = useReducer(
    postAnimationFormInputReducer,
    {
      accessType: "PUBLIC",
      aiModelId: "1",
      albumId: null,
      caption: "",
      date: new Date(),
      enCaption: "",
      enTitle: "",
      animationStyle: "ILLUSTRATION",
      link: "",
      ratingRestriction: "G",
      reservationDate: null,
      reservationTime: null,
      tags: [],
      themeId: null,
      title: "",
      useCommentFeature: true,
      useGenerationParams: true,
      usePromotionFeature: false,
      useTagFeature: true,
      correctionMessage: "",
    },
  )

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

  const [updateWork] = useMutation(updateWorkMutation)

  // 差し替える動画の長さ（秒）
  const [videoDurationSeconds, setVideoDurationSeconds] = useState<
    number | null
  >(null)

  const formResult = safeParse(createPostImageFormSchema(i18n), {
    title: inputState.title,
    caption: inputState.caption,
    enTitle: inputState.enTitle,
    enCaption: inputState.enCaption,
    thumbnailBase64: state.thumbnailBase64,
  })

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
      !inputState.correctionMessage &&
      work?.moderatorReport?.status === "UNHANDLED"
    ) {
      toast(t`修正メッセージを入力してください`)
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

    // 動画を差し替えるときの条件（画面でも止める。同じ条件をサーバーでも止めている）
    if (state.videoFile !== null) {
      const availability = getVideoReplaceAvailability({
        passType: viewer?.viewer?.currentPass?.type ?? null,
        quota: work?.replaceQuota,
      })
      if (availability.status !== "ok") {
        toast(t`今は動画を差し替えられません`)
        return
      }
    }

    const uploadedImageUrls = []

    try {
      dispatch({ type: "SET_PROGRESS", payload: 10 })

      const smallThumbnail = formResult.output.thumbnailBase64.startsWith(
        "https://",
      )
        ? null
        : await resizeThumbnail(
            formResult.output.thumbnailBase64,
            400,
            1200,
            "webp",
          )

      dispatch({ type: "SET_PROGRESS", payload: 20 })

      const largeThumbnail = formResult.output.thumbnailBase64.startsWith(
        "https://",
      )
        ? null
        : await resizeThumbnail(
            formResult.output.thumbnailBase64,
            600,
            1600,
            "webp",
          )

      dispatch({ type: "SET_PROGRESS", payload: 30 })

      const smallThumbnailUrl =
        formResult.output.thumbnailBase64.startsWith("https://") ||
        smallThumbnail === null
          ? (work.smallThumbnailImageURL ?? "")
          : await uploadPublicImage(
              smallThumbnail.base64,
              viewer?.viewer?.token,
            )

      dispatch({ type: "SET_PROGRESS", payload: 40 })

      uploadedImageUrls.push(smallThumbnailUrl)

      const largeThumbnailUrl =
        formResult.output.thumbnailBase64.startsWith("https://") ||
        largeThumbnail === null
          ? (work.largeThumbnailImageURL ?? "")
          : await uploadPublicImage(
              largeThumbnail.base64,
              viewer?.viewer?.token,
            )

      uploadedImageUrls.push(largeThumbnailUrl)

      dispatch({ type: "SET_PROGRESS", payload: 50 })

      uploadedImageUrls.push(largeThumbnailUrl)

      // サムネイルのコマを選び直したときは、古い OGP（ネタバレのコマのことがある）を残さず、新しいサムネイルから作らせる
      const isThumbnailChanged =
        !formResult.output.thumbnailBase64.startsWith("https://")
      const ogpBase64Url =
        state.ogpBase64 === "" && isThumbnailChanged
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

      const mainImageSha256 = await sha256(formResult.output.thumbnailBase64)

      const mainImageSize = await getSizeFromBase64(
        formResult.output.thumbnailBase64,
      )

      dispatch({ type: "SET_PROGRESS", payload: 70 })

      // 動画を差し替えるときは、新規の動画投稿と同じ仕組みで先に送る
      const uploadedVideo =
        state.videoFile === null
          ? null
          : await uploadPostVideo(
              state.videoFile as File,
              await getVideoUploadToken(viewer?.viewer?.token),
              {
                durationSeconds: videoDurationSeconds,
                messages: {
                  limitFallback: (reason) =>
                    t`${reason}。今回は通常の画質で投稿します`,
                  failedFallback: t`高画質で送れなかったため、通常の画質で投稿します`,
                },
                onProgress: (ratio) => {
                  dispatch({
                    type: "SET_PROGRESS",
                    payload: Math.round(70 + ratio * 25),
                  })
                },
              },
            )

      const updatedWork = await updateWork({
        variables: {
          input: {
            id: work?.id,
            title: formResult.output.title,
            entitle: formResult.output.enTitle,
            explanation: formResult.output.caption,
            enExplanation: formResult.output.enCaption,
            rating: inputState.ratingRestriction,
            prompt: null,
            negativePrompt: null,
            seed: null,
            sampler: null,
            strength: null,
            noise: null,
            modelName: null,
            modelHash: null,
            otherGenerationParams: null,
            pngInfo: null,
            imageStyle: work?.style,
            relatedUrl: inputState.link,
            fanzaUrl: toUpdateFanzaUrl(inputState.fanzaUrl),
            tags: inputState.tags.map((tag) => tag.text),
            isTagEditable: inputState.useTagFeature,
            isCommentEditable: inputState.useCommentFeature,
            thumbnailPosition: state.isThumbnailLandscape
              ? state.thumbnailPosX
              : state.thumbnailPosY,
            modelId: inputState.aiModelId,
            type: "VIDEO",
            subjectId: inputState.themeId,
            albumId: inputState.albumId,
            isPromotion: inputState.usePromotionFeature,
            reservedAt: reservedAt,
            mainImageSha256: mainImageSha256,
            accessType: inputState.accessType,
            imageUrls: [largeThumbnailUrl],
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
            ...toVideoUpdateFields({
              work,
              uploaded: uploadedVideo,
              durationSeconds: videoDurationSeconds,
            }),
            ogpImageUrl: ogpBase64Url,
            imageHeight: mainImageSize.height,
            imageWidth: mainImageSize.width,
            accessGenerationType: "PUBLIC",
            correctionMessage:
              work?.moderatorReport?.status === "UNHANDLED"
                ? inputState.correctionMessage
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

  useBeforeUnload(
    React.useCallback(
      (event) => {
        if (state) {
          const confirmationMessage = t`ページ遷移すると変更が消えますが問題無いですか？`
          event.returnValue = confirmationMessage
          return confirmationMessage
        }
      },
      [state, t],
    ),
  )

  return work?.user !== null && work?.user.id === authContext.userId ? (
    <div className="m-auto w-full max-w-[1200px] space-y-4 pb-4">
      <div className="space-y-4">
        <EditAnimationFormUploader
          state={state}
          dispatch={dispatch}
          currentPassType={viewer?.viewer?.currentPass?.type ?? null}
          previewVideoUrl={work?.url ?? ""}
          replaceQuota={work?.replaceQuota ?? null}
          originalThumbnailUrl={work?.largeThumbnailImageURL ?? null}
          originalOgpUrl={work?.ogpThumbnailImageUrl ?? null}
          originalIsThumbnailLandscape={
            (work?.smallThumbnailImageWidth ?? 0) >
            (work?.smallThumbnailImageHeight ?? 0)
          }
          onChangeVideoDuration={setVideoDurationSeconds}
        />
        <PostAnimationFormInput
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
        />
        <div className="h-4" />
        <Button
          disabled={disabledSubmit}
          className="fixed bottom-0 left-0 z-30 ml-0 h-[calc(2.75rem+env(safe-area-inset-bottom))] w-full rounded-none p-0 pb-[env(safe-area-inset-bottom)] md:ml-[72px] md:pr-[72px] lg:ml-[224px] lg:pr-[224px] xl:left-auto xl:m-0 xl:max-w-[1200px] xl:pl-[8%]"
          size={"lg"}
          type="submit"
          onClick={onPost}
        >
          {t({ message: "更新", context: "Update" })}
        </Button>
      </div>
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

export const headers: HeadersFunction = () => ({
  // 編集画面なのでキャッシュは不要
  // "Cache-Control": config.cacheControl.oneHour,
})

const viewerQuery = graphql(
  `query ViewerQuery(
    $limit: Int!,
    $offset: Int!,
    $ownerUserId: ID
    $startDate: String!,
    $endDate: String!,
    $startAt: String!,
  ) {
    viewer {
      id
      token
      user {
        id
        nanoid
        hasSignedImageGenerationTerms
      }
      currentPass {
        ...PostAnimationFormPass
      }
      recentlyUsedTags {
        ...PostImageFormRecentlyUsedTags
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
      ...PostAnimationFormAlbum
    }
    aiModels(offset: 0, limit: 300, where: {}) {
      id
      ...PostAnimationFormAiModel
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
    PostAnimationFormAiModelFragment,
    PostAnimationFormAlbumFragment,
    PostAnimationFormPassFragment,
    PostImageFormRecentlyUsedTagsFragment,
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
      streamUid
      replaceQuota {
        remainingForWork
        remainingForMonth
        limitPerWork
        limitPerMonth
      }
      relatedUrl
      fanzaUrl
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
      moderatorReport {
        status
        reportMessage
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
