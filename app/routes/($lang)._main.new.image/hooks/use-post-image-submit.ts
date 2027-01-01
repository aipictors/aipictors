import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLazyQuery, useMutation } from "@apollo/client/index"
import type { I18n } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { Dispatch, MutableRefObject } from "react"
import { toast } from "sonner"
import type { SafeParseResult } from "valibot"
import {
  pickupVerifyMessage,
  verifyPickupByGeneration,
  verifyPickupByPngInfo,
} from "~/lib/user-models/pickup-verify"
import type { UserModelPickup } from "~/lib/user-models/types"
import type { PostImageFormAction } from "~/routes/($lang)._main.new.image/reducers/actions/post-image-form-action"
import type { PostImageFormInputState } from "~/routes/($lang)._main.new.image/reducers/states/post-image-form-input-state"
import type { PostImageFormState } from "~/routes/($lang)._main.new.image/reducers/states/post-image-form-state"
import { notifyAlbumNotAdded } from "~/routes/($lang)._main.new.image/utils/album-not-added-notice"
import { notifyAutoSilent } from "~/routes/($lang)._main.new.image/utils/auto-silent-notice"
import {
  CreateWorkMutation,
  evictPostedGenerations,
  LinkWorkToGenerationsMutation,
  WorkByImageHashQuery,
} from "~/routes/($lang)._main.new.image/utils/new-image-queries"
import {
  countSuggestedMosaicImages,
  isAutoMosaicRating,
  resolvePostMosaicImages,
} from "~/routes/($lang)._main.new.image/utils/post-auto-mosaic"
import {
  type EventOption,
  getPostEventPeriodError,
  toPostReservedAt,
} from "~/routes/($lang)._main.new.image/utils/post-form-event"
import { clearPersistedPostDrafts } from "~/routes/($lang)._main.new.image/utils/post-image-draft"
import {
  toImageWorkInput,
  toVideoWorkInput,
} from "~/routes/($lang)._main.new.image/utils/post-image-work-input"
import type { vPostImageForm } from "~/routes/($lang)._main.new.image/validations/post-image-form"
import type { VideoGenerationInfo } from "~/routes/($lang).video-generation._index/utils/video-generation-info"
import { deleteUploadedImage } from "~/utils/delete-uploaded-image"
import { getSizeFromBase64 } from "~/utils/get-size-from-base64"
import { getVideoUploadToken } from "~/utils/get-video-upload-token"
import { resizeImage, resizeThumbnail } from "~/utils/resize-image"
import { sha256 } from "~/utils/sha256"
import { uploadPostVideo } from "~/utils/upload-post-video"
import {
  uploadPublicFile,
  uploadPublicImage,
} from "~/utils/upload-public-image"

type Props = {
  state: PostImageFormState
  inputState: PostImageFormInputState
  dispatch: Dispatch<PostImageFormAction>
  mediaType: "image" | "video"
  events: EventOption[]
  formResult: SafeParseResult<typeof vPostImageForm>
  token: string | null | undefined
  userId: string | null
  isNotLoggedIn: boolean
  isPostingRef: MutableRefObject<boolean>
  i18n: I18n
  /** 今週のピックアップモデル（お題のタグを付けた投稿は、そのモデルで作った画像か確かめる） */
  pickup?: UserModelPickup | null
  /** 生成画面から渡された生成結果がピックアップモデルを使っているか */
  generationUsesPickup?: boolean
  /** 投稿の段階が変わったとき（処理中・完了の表示に使う） */
  onStageChange?: (stage: PostStage) => void
  /** 動画生成から投稿したときの生成情報（公開しないときは null） */
  videoGeneration?: VideoGenerationInfo | null
}

/**
 * 参照画像を作品用に写しておく（生成履歴の画像は履歴を消すと消えるため）。
 * 写せなかったときは元の URL のまま
 */
export const copyVideoReferenceImage = async (
  info: VideoGenerationInfo,
  token: string | null | undefined,
  deps: {
    fetch: typeof fetch
    upload: (blob: Blob, token: string | null | undefined) => Promise<string>
  } = { fetch, upload: uploadPublicFile },
): Promise<VideoGenerationInfo> => {
  if (!info.referenceImageUrl) return info
  try {
    const response = await deps.fetch(info.referenceImageUrl)
    if (!response.ok) return info
    const blob = await response.blob()
    const url = await deps.upload(blob, token)
    return { ...info, referenceImageUrl: url }
  } catch {
    return info
  }
}

/** 投稿の段階（処理中・完了の画面に出す） */
export type PostStage =
  | { kind: "idle" }
  | {
      kind: "mosaic"
      done: number
      total: number
      preview: string | null
    }
  | { kind: "upload" }
  | { kind: "create" }
  | {
      kind: "done"
      /** 自動でモザイクをかけた画像の枚数（今は出さないので null） */
      mosaicImageCount: number | null
      /** 投稿した作品のサムネイル（モザイク後） */
      thumbnail: string | null
    }

/**
 * ピックアップモデルのお題のタグが付いているとき、そのモデルで作った画像か確かめる（参加できなければ案内の文）
 * - 生成機から選んだ画像: 生成履歴のプロンプト・モデル名
 * - アップロードした画像: PNG に書かれたハッシュ（書き換えられる欄ではなく、読み込んだときの元の文）
 */
export const getPickupJoinError = (props: {
  pickup: UserModelPickup | null | undefined
  tags: PostImageFormInputState["tags"]
  imageInformation: PostImageFormInputState["imageInformation"]
  isSelectedGenerationImage: boolean
  generationUsesPickup?: boolean
  mediaType: "image" | "video"
}): string | null => {
  const { pickup } = props
  if (!pickup?.eventTag || !pickup.model) return null
  if (!props.tags.some((tag) => tag.text === pickup.eventTag)) return null
  if (props.mediaType === "video") return pickupVerifyMessage(pickup, "NO_INFO")
  if (props.isSelectedGenerationImage) {
    if (props.generationUsesPickup) return null
    const params = props.imageInformation?.params
    if (
      verifyPickupByGeneration(pickup.model, {
        prompt: params?.prompt,
        modelName: params?.model,
      })
    ) {
      return null
    }
  }
  const result = verifyPickupByPngInfo(
    pickup.model,
    props.imageInformation?.src ?? null,
  )
  return result.ok ? null : pickupVerifyMessage(pickup, result.reason)
}

/**
 * 作品の投稿（画像・動画）
 */
/** 端末とサーバーの時計のずれの許容（秒） */
const POST_CLOCK_SKEW_SECONDS = 120

export function usePostImageSubmit(props: Props) {
  const {
    state,
    inputState,
    dispatch,
    mediaType,
    events,
    formResult,
    token,
    userId,
    isNotLoggedIn,
    isPostingRef,
    i18n,
    pickup,
    generationUsesPickup,
    onStageChange,
  } = props

  const setStage = (stage: PostStage) => onStageChange?.(stage)

  const [createWork] = useMutation(CreateWorkMutation)
  const [linkWorkToGenerations] = useMutation(LinkWorkToGenerationsMutation, {
    update: evictPostedGenerations,
  })
  const [checkWorkByImageHash] = useLazyQuery(WorkByImageHashQuery, {
    // 前回のリトライで「なし」だった結果をキャッシュから返さない
    fetchPolicy: "network-only",
  })

  const uploadImages = async (images: (string | null)[]) => {
    if (userId === null) {
      return []
    }
    // 全部を同時に送ると回線を分け合って 1 枚ごとが遅くなり、モバイル通信ではタイムアウトしやすい。
    // 2 枚ずつ送る
    const imageUrls: (string | null)[] = new Array(images.length).fill(null)
    let next = 0
    const worker = async () => {
      while (next < images.length) {
        const index = next++
        const image = images[index]
        if (image !== null) {
          imageUrls[index] = await uploadPublicImage(image, token)
        }
      }
    }
    await Promise.all([worker(), worker()])
    return imageUrls
  }

  const uploadVideo = async () => {
    if (state.videoFile === null) {
      return null
    }

    // 動画の送信は時間がかかるので、送った量に合わせてメーターを 70 → 95 まで進める（止まって見えないように）
    // 動画は Firebase のログイントークンで送る（viewer.token だと Unauthorized になる）
    const videoToken = await getVideoUploadToken(token)
    return uploadPostVideo(state.videoFile as File, videoToken, {
      durationSeconds: state.videoDurationSeconds,
      messages: {
        limitFallback: (reason) =>
          i18n._(msg`${reason}。今回は通常の画質で投稿します`),
        failedFallback: i18n._(
          msg`高画質で送れなかったため、通常の画質で投稿します`,
        ),
      },
      onProgress: (ratio) => {
        dispatch({
          type: "SET_PROGRESS",
          payload: Math.round(70 + ratio * 25),
        })
      },
    })
  }

  const onPost = async () => {
    if (isPostingRef.current) {
      return
    }

    if (isNotLoggedIn) {
      toast(i18n._(msg`ログインしてください`))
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
      toast(i18n._(msg`予約投稿の時間を入力してください`))
      return
    }

    if (
      inputState.reservationDate === null &&
      inputState.reservationTime !== null
    ) {
      toast(i18n._(msg`予約投稿の時間を入力してください`))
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

    const pickupJoinError = getPickupJoinError({
      pickup,
      tags: inputState.tags,
      imageInformation: inputState.imageInformation,
      isSelectedGenerationImage: state.isSelectedGenerationImage,
      generationUsesPickup,
      mediaType,
    })

    if (pickupJoinError !== null) {
      toast(pickupJoinError, { duration: 10000 })
      return
    }

    if (
      inputState.ratingRestriction === null ||
      inputState.ratingRestriction === undefined
    ) {
      toast(i18n._(msg`年齢制限を選択してください`))
      return
    }

    if (mediaType === "video" && state.videoFile === null) {
      toast(i18n._(msg`動画ファイルを選択してください`))
      return
    }

    if (mediaType === "image" && state.items.length === 0) {
      toast(
        i18n._(
          msg({
            message: "画像を選択してください",
            context: "Please select at least one image",
          }),
        ),
      )
      return
    }

    isPostingRef.current = true

    const finishPosting = () => {
      isPostingRef.current = false
    }

    if (mediaType === "video") {
      const uploadedImageUrls: string[] = []

      try {
        setStage({ kind: "upload" })
        dispatch({ type: "SET_PROGRESS", payload: 10 })

        const smallThumbnail = await resizeThumbnail(
          formResult.output.thumbnailBase64,
          400,
          1200,
          "webp",
        )

        dispatch({ type: "SET_PROGRESS", payload: 20 })

        const largeThumbnail = await resizeThumbnail(
          formResult.output.thumbnailBase64,
          600,
          1600,
          "webp",
        )

        dispatch({ type: "SET_PROGRESS", payload: 30 })

        const thumbnailUrl = await uploadPublicImage(
          formResult.output.thumbnailBase64,
          token,
        )

        dispatch({ type: "SET_PROGRESS", payload: 40 })
        uploadedImageUrls.push(thumbnailUrl)

        const smallThumbnailUrl = await uploadPublicImage(
          smallThumbnail.base64,
          token,
        )

        dispatch({ type: "SET_PROGRESS", payload: 45 })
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

        const mainImageSha256 = await sha256(formResult.output.thumbnailBase64)
        const mainImageSize = await getSizeFromBase64(
          formResult.output.thumbnailBase64,
        )

        dispatch({ type: "SET_PROGRESS", payload: 70 })

        const uploadedVideo = await uploadVideo()

        if (!uploadedVideo) {
          throw new Error(i18n._(msg`動画のアップロードに失敗しました`))
        }

        const videoGeneration = props.videoGeneration
          ? await copyVideoReferenceImage(props.videoGeneration, token)
          : null

        setStage({ kind: "create" })
        const work = await createWork({
          variables: {
            input: toVideoWorkInput({
              videoGeneration,
              form: formResult.output,
              inputState,
              state,
              reservedAt,
              mainImageSha256,
              mainImageSize,
              thumbnailUrl,
              smallThumbnail,
              smallThumbnailUrl,
              largeThumbnail,
              largeThumbnailUrl,
              ogpBase64Url,
              uploadedVideo,
            }),
          },
        })

        if (work.data?.createWork === undefined) {
          throw new Error(i18n._(msg`作品の投稿に失敗しました`))
        }

        notifyAutoSilent(
          i18n,
          inputState.accessType,
          work.data.createWork.accessType,
        )
        notifyAlbumNotAdded(
          i18n,
          inputState.albumId,
          work.data.createWork.album,
        )

        // 生成履歴に「投稿済み」の印を付ける（失敗しても投稿には関係ない）
        const generationNanoidsOfWork = state.items.flatMap((item) =>
          item.generationNanoid ? [item.generationNanoid] : [],
        )
        if (generationNanoidsOfWork.length > 0) {
          void linkWorkToGenerations({
            variables: {
              workId: work.data.createWork.id,
              generationNanoids: generationNanoidsOfWork,
            },
          }).catch(() => {})
        }

        setStage({
          kind: "done",
          mosaicImageCount: null,
          thumbnail: formResult.output.thumbnailBase64,
        })
        dispatch({
          type: "MARK_AS_DONE",
          payload: {
            uploadedWorkId: work.data.createWork.id,
            uploadedWorkUuid: work.data.createWork.uuid,
          },
        })

        await clearPersistedPostDrafts()
      } catch (error) {
        if (error instanceof Error) {
          toast(toDisplayErrorMessage(error))
        }

        await Promise.all(
          uploadedImageUrls.map((url) => deleteUploadedImage(url)),
        )
        dispatch({ type: "SET_PROGRESS", payload: 0 })
        setStage({ kind: "idle" })
      } finally {
        finishPosting()
      }

      return
    }

    dispatch({ type: "SET_PROGRESS", payload: 5 })

    // 自動ではモザイクをかけず、年齢種別も変えない（おすすめは投稿画面に出し、押したときだけ反映する）
    // R18 / R18G で、おすすめのモザイクをまだかけていない画像があるときだけ確かめる
    if (isAutoMosaicRating(inputState.ratingRestriction)) {
      const suggestedCount = countSuggestedMosaicImages(state.items)
      if (
        suggestedCount > 0 &&
        !window.confirm(
          i18n._(
            msg`${suggestedCount}枚に、モザイクが必要そうな所が見つかっています（おすすめのモザイクはまだかけていません）。このまま投稿しますか？\n（自動の判定なので見間違えることもあります。キャンセルすると投稿画面に戻ります）`,
          ),
        )
      ) {
        dispatch({ type: "SET_PROGRESS", payload: 0 })
        finishPosting()
        return
      }
    }

    const resolved = resolvePostMosaicImages({
      items: state.items,
      thumbnailBase64: formResult.output.thumbnailBase64,
      ogpBase64: state.ogpBase64,
    })
    const imageContents = resolved.contents
    const thumbnailBase64 = resolved.thumbnailBase64
    const ogpBase64 = resolved.ogpBase64
    const postInputState = inputState

    setStage({ kind: "upload" })

    const MAX_RETRIES = 3
    const uploadedImageUrls: string[] = []

    const failPost = async (error: unknown) => {
      if (error instanceof Error) {
        toast(toDisplayErrorMessage(error))
      }
      await Promise.all(
        uploadedImageUrls.map((url) => deleteUploadedImage(url)),
      )
      dispatch({ type: "SET_PROGRESS", payload: 0 })
      setStage({ kind: "idle" })
      finishPosting()
    }

    const completePost = async (
      uploadedWorkId: string,
      uploadedWorkUuid: string | null,
    ) => {
      // 生成履歴に「投稿済み」の印を付ける（選んだ画像すべて。失敗しても投稿には関係ない）
      const generationNanoidsOfWork = state.items.flatMap((item) =>
        item.generationNanoid ? [item.generationNanoid] : [],
      )
      if (generationNanoidsOfWork.length > 0) {
        void linkWorkToGenerations({
          variables: {
            workId: uploadedWorkId,
            generationNanoids: generationNanoidsOfWork,
          },
        }).catch(() => {})
      }

      setStage({
        kind: "done",
        mosaicImageCount: null,
        thumbnail: thumbnailBase64,
      })
      dispatch({
        type: "MARK_AS_DONE",
        payload: { uploadedWorkId, uploadedWorkUuid },
      })

      await clearPersistedPostDrafts()

      finishPosting()
    }

    // アップロードは 1 回だけ。失敗したら作品を作らずに終える（投稿し直せばやり直せる）
    let prepared: Pick<
      Parameters<typeof toImageWorkInput>[0],
      | "reservedAt"
      | "mainImageSha256"
      | "mainImageSize"
      | "smallThumbnail"
      | "largeThumbnail"
    >

    try {
      dispatch({ type: "SET_PROGRESS", payload: 30 })

      // 順番に待たない（1 枚ずつ往復すると画像の数だけ投稿が遅くなる）
      const [smallThumbnail, largeThumbnail, botGradingImage] =
        await Promise.all([
          resizeThumbnail(thumbnailBase64, 400, 1200, "webp"),
          resizeThumbnail(thumbnailBase64, 600, 1600, "webp"),
          // AI評価用のJPEG画像
          resizeImage(thumbnailBase64, 400, 400, "jpeg"),
        ])

      dispatch({ type: "SET_PROGRESS", payload: 45 })

      // 順に小サムネイル・大サムネイル・OGP（なければ空文字）・AI 評価用
      const [thumbnails, images] = await Promise.all([
        Promise.allSettled(
          [
            smallThumbnail.base64,
            largeThumbnail.base64,
            ogpBase64,
            botGradingImage.base64,
          ].map((base64) => (base64 ? uploadPublicImage(base64, token) : "")),
        ),
        uploadImages(imageContents)
          .then((value) => ({ ok: true as const, value }))
          .catch((reason: unknown) => ({ ok: false as const, reason })),
      ])

      const thumbnailUrls = thumbnails.flatMap((result) =>
        result.status === "fulfilled" ? [result.value] : [],
      )
      const failedThumbnail = thumbnails.find(
        (result) => result.status === "rejected",
      )

      // 途中で失敗しても、届いた分は failPost で消せるように覚える
      uploadedImageUrls.push(...thumbnailUrls)

      if (failedThumbnail !== undefined) {
        throw failedThumbnail.reason
      }
      if (!images.ok) {
        throw images.reason
      }

      const uploadResults = images.value
      const imageUrls = uploadResults.filter((url) => url !== null)

      if (imageUrls.length === 0) {
        throw new Error(
          i18n._(
            msg({
              message: "画像のアップロードに失敗しました",
              context: "Failed to upload the images",
            }),
          ),
        )
      }

      uploadedImageUrls.push(...imageUrls)

      prepared = {
        reservedAt: toPostReservedAt(
          postInputState.reservationDate,
          postInputState.reservationTime,
        ),
        mainImageSha256: await sha256(thumbnailBase64),
        mainImageSize: await getSizeFromBase64(thumbnailBase64),
        smallThumbnail,
        largeThumbnail,
      }

      dispatch({ type: "SET_PROGRESS", payload: 70 })
      setStage({ kind: "create" })
    } catch (error) {
      await failPost(error)
      return
    }

    // 投稿を始めた時刻（秒）。再試行で見つかった作品が今回の投稿かを見分ける
    const postStartedAt = Math.floor(Date.now() / 1000)

    // 作品の作成だけをリトライする
    const performPost = async (retryCount = 0): Promise<void> => {
      try {
        console.log(
          `[投稿処理] リトライ回数: ${retryCount}, rating: ${postInputState.ratingRestriction}`,
        )

        // 前回の createWork は応答が返らなかっただけで届いていることがある。
        // 作品の有無を確かめられないときは送らない（二重に作らない）
        if (retryCount > 0) {
          const { data, error } = await checkWorkByImageHash({
            variables: { imageHash: prepared.mainImageSha256 },
          })

          if (error !== undefined) {
            throw error
          }

          const existingWork = data?.workByImageHash

          // 同じハッシュの他人の作品は今回の投稿ではない（createWork が重複として断る）。
          // 自分の作品でも、投稿を始める前からある作品（コラムの表紙に同じ画像を使った等）は今回の投稿ではない
          if (
            existingWork &&
            existingWork.user?.id === userId &&
            existingWork.createdAt >= postStartedAt - POST_CLOCK_SKEW_SECONDS
          ) {
            await completePost(existingWork.id, existingWork.uuid)
            return
          }
        }

        const work = await createWork({
          variables: {
            input: toImageWorkInput({
              form: formResult.output,
              inputState: postInputState,
              state,
              ...prepared,
              uploadedImageUrls,
            }),
          },
        })

        if (work.data?.createWork === undefined) {
          throw new Error(i18n._(msg`作品の投稿に失敗しました`))
        }

        notifyAutoSilent(
          i18n,
          postInputState.accessType,
          work.data.createWork.accessType,
        )
        notifyAlbumNotAdded(
          i18n,
          postInputState.albumId,
          work.data.createWork.album,
        )
        await completePost(work.data.createWork.id, work.data.createWork.uuid)
      } catch (error) {
        if (retryCount < MAX_RETRIES) {
          // リトライ前に少し待機
          const waitTime = 2 ** retryCount * 1000 // 指数バックオフ: 1秒, 2秒, 4秒
          toast(
            i18n._(
              msg`投稿に失敗しました。${waitTime / 1000}秒後にリトライします...`,
            ),
          )

          setTimeout(() => {
            performPost(retryCount + 1)
          }, waitTime)
        } else {
          await failPost(error)
        }
      }
    }

    await performPost()
  }

  return onPost
}
