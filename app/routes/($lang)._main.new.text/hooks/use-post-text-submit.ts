import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useMutation } from "@apollo/client/index"
import type { Dispatch } from "react"
import { toast } from "sonner"
import { notifyAlbumNotAdded } from "~/routes/($lang)._main.new.image/utils/album-not-added-notice"
import { notifyAutoSilent } from "~/routes/($lang)._main.new.image/utils/auto-silent-notice"
import type { SafeParseResult } from "valibot"
import {
  type EventOption,
  getPostEventPeriodError,
  toPostReservedAt,
} from "~/routes/($lang)._main.new.image/utils/post-form-event"
import type { vPostTextForm } from "~/routes/($lang)._main.new.image/validations/post-text-form"
import type { PostTextFormAction } from "~/routes/($lang)._main.new.text/reducers/actions/post-text-form-action"
import type { PostTextFormInputState } from "~/routes/($lang)._main.new.text/reducers/states/post-text-form-input-state"
import type { PostTextFormState } from "~/routes/($lang)._main.new.text/reducers/states/post-text-form-state"
import { CreateWorkMutation } from "~/routes/($lang)._main.new.text/utils/new-text-queries"
import { toTextWorkInput } from "~/routes/($lang)._main.new.text/utils/post-text-work-input"
import { deleteUploadedImage } from "~/utils/delete-uploaded-image"
import { getSizeFromBase64 } from "~/utils/get-size-from-base64"
import { resizeThumbnail } from "~/utils/resize-image"
import { resolveTextCover } from "~/utils/resolve-text-cover"
import { sha256 } from "~/utils/sha256"
import { uploadPublicImage } from "~/utils/upload-public-image"
import { uploadTextFile } from "~/utils/upload-text-file"

type Props = {
  state: PostTextFormState
  inputState: PostTextFormInputState
  dispatch: Dispatch<PostTextFormAction>
  events: EventOption[]
  formResult: SafeParseResult<typeof vPostTextForm>
  token: string | null | undefined
  userId: string | null
  i18n: I18n
}

/**
 * 小説・コラムの投稿
 */
export function usePostTextSubmit(props: Props) {
  const {
    state,
    inputState,
    dispatch,
    events,
    formResult,
    token,
    userId,
    i18n,
  } = props

  const [createWork] = useMutation(CreateWorkMutation)

  const uploadImages = async () => {
    if (userId === null) {
      return []
    }
    const images = state.items.map((item) => item.content)
    const uploads = images.map((image) => {
      if (image === null) {
        return null
      }
      return uploadPublicImage(image, token)
    })
    const imageUrls = await Promise.all(uploads)
    return imageUrls
  }

  const onPost = async () => {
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
      toast(
        i18n._(
          msg({
            message: `予約投稿の時間を入力してください`,
            context: "Please enter the scheduled post time",
          }),
        ),
      )
      return
    }

    if (
      inputState.reservationDate === null &&
      inputState.reservationTime !== null
    ) {
      toast(
        i18n._(
          msg({
            message: `予約投稿の時間を入力してください`,
            context: "Please enter the scheduled post time",
          }),
        ),
      )
      return
    }

    const eventPeriodError = getPostEventPeriodError({
      tags: inputState.tags,
      events,
      reservationDate: inputState.reservationDate,
      reservationTime: inputState.reservationTime,
      i18n,
    })

    if (eventPeriodError !== null) {
      toast(eventPeriodError)
      return
    }

    const uploadedImageUrls = []

    try {
      dispatch({ type: "SET_PROGRESS", payload: 10 })

      // 表紙を入れていなければ、本文の最初の画像（なければタイトル入りの画像）を表紙にする
      const cover = await resolveTextCover({
        cover: formResult.output.thumbnailBase64,
        md: formResult.output.md,
        title: formResult.output.title,
      })

      const smallThumbnail = await resizeThumbnail(
        cover.base64,
        400,
        1200,
        "webp",
      )

      dispatch({ type: "SET_PROGRESS", payload: 20 })

      const largeThumbnail = await resizeThumbnail(
        cover.base64,
        600,
        1600,
        "webp",
      )

      dispatch({ type: "SET_PROGRESS", payload: 30 })

      const smallThumbnailUrl = await uploadPublicImage(
        smallThumbnail.base64,
        token,
      )

      dispatch({ type: "SET_PROGRESS", payload: 40 })

      uploadedImageUrls.push(smallThumbnailUrl)

      const largeThumbnailUrl = await uploadPublicImage(
        largeThumbnail.base64,
        token,
      )

      dispatch({ type: "SET_PROGRESS", payload: 50 })

      uploadedImageUrls.push(largeThumbnailUrl)

      const ogpBase64Url = state.ogpBase64
        ? await uploadPublicImage(state.ogpBase64, token)
        : null

      dispatch({ type: "SET_PROGRESS", payload: 60 })

      if (ogpBase64Url !== null) {
        uploadedImageUrls.push(ogpBase64Url)
      }

      const reservedAt = toPostReservedAt(
        inputState.reservationDate,
        inputState.reservationTime,
      )

      const mainImageSha256 = await sha256(cover.base64)

      const mainImageSize = await getSizeFromBase64(cover.base64)

      dispatch({ type: "SET_PROGRESS", payload: 70 })

      // fileid を渡さないので、投稿ごとに別のファイルになる（失敗は例外で下の catch へ）
      const textFile = await uploadTextFile(inputState.md, "md", token)

      const uploadResults = await uploadImages()

      // 表紙を入れていないときは、作った表紙を作品の画像にする
      const imageUrls =
        state.items.length === 0
          ? [largeThumbnailUrl]
          : uploadResults.filter((url) => url !== null)

      if (imageUrls.length === 0) {
        toast(
          i18n._(
            msg({
              message: `画像のアップロードに失敗しました`,
              context: "Failed to upload images",
            }),
          ),
        )
        return
      }

      const work = await createWork({
        variables: {
          input: toTextWorkInput({
            form: formResult.output,
            inputState,
            state,
            reservedAt,
            mainImageSha256,
            mainImageSize,
            imageUrls,
            smallThumbnail,
            smallThumbnailUrl,
            largeThumbnail,
            largeThumbnailUrl,
            ogpBase64Url,
            mdUrl: textFile,
          }),
        },
      })

      if (work.data?.createWork === undefined) {
        toast(i18n._(msg`作品の投稿に失敗しました`))
        return
      }

      notifyAutoSilent(i18n, inputState.accessType, work.data.createWork.accessType)
      notifyAlbumNotAdded(i18n, inputState.albumId, work.data.createWork.album)

      dispatch({
        type: "MARK_AS_DONE",
        payload: {
          uploadedWorkId: work.data?.createWork.id,
          uploadedWorkUuid: work.data?.createWork.uuid,
        },
      })

      toast(i18n._(msg`作品を投稿しました`))
    } catch (error) {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
      const promises = uploadedImageUrls.map((url) => {
        return deleteUploadedImage(url)
      })
      await Promise.all(promises)
      dispatch({ type: "SET_PROGRESS", payload: 0 })
    }
  }

  return onPost
}
