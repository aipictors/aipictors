import { plural } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type { Dispatch } from "react"
import { MosaicEditor } from "~/components/mosaic-editor"
import { config } from "~/config"
import { cn } from "~/lib/utils"
import { ImageGenerationSelectorDialog } from "~/routes/($lang)._main.new.image/components/image-generation-selector-dialog"
import { PostFormItemDraggableImages } from "~/routes/($lang)._main.new.image/components/post-form-item-draggable-images"
import { PostFormItemOgp } from "~/routes/($lang)._main.new.image/components/post-form-item-ogp"
import { PostFormItemThumbnailPositionAdjust } from "~/routes/($lang)._main.new.image/components/post-form-item-thumbnail-position-adjust"
import { PostTextCoverCropButton } from "~/routes/($lang)._main.new.image/components/post-text-cover-crop-button"
import type { PostTextFormAction } from "~/routes/($lang)._main.new.text/reducers/actions/post-text-form-action"
import type { PostTextFormState } from "~/routes/($lang)._main.new.text/reducers/states/post-text-form-state"
import { getExtractInfoFromBase64 } from "~/utils/get-extract-info-from-png"
import { getImageItemsSizeText } from "~/utils/image-items-size-text"

type Props = {
  dispatch: Dispatch<PostTextFormAction>
  state: PostTextFormState
}

export function EditTextFormUploader(props: Props) {
  const { t } = useLingui()

  const selectedFilesSizeText = () =>
    getImageItemsSizeText(props.state.items.map((item) => item.content))

  const selectedImagesCountText = () => {
    const imageCount = props.state.items.filter((item) => item.content).length
    return t`${plural(imageCount, { other: `イラスト${imageCount}枚` })}`
  }

  return (
    <div className="space-y-2">
      <p className="text-muted-foreground text-xs">
        {t`カバー画像は任意です。入れない場合は、本文の最初の画像（なければタイトル入りの画像）が表紙になります。1枚目の画像が表紙で、各画像の削除・差し替えボタンで外したり替えたりできます。`}
      </p>
      <div className="rounded-md">
        <div
          className={cn(
            "relative items-center rounded-b bg-zinc-800",
            props.state.isHovered && "border-2 border-white border-dashed",
          )}
        >
          {props.state.items.length !== 0 && (
            <div className="mb-4 bg-zinc-600 p-1 pl-4 dark:bg-blend-darken">
              <div className="flex space-x-4 text-white">
                <div className="flex">{selectedImagesCountText()}</div>
                <div className="flex">{selectedFilesSizeText()}</div>
              </div>
            </div>
          )}
          {/* 編集でもカバー画像・挿絵を追加・差し替え・外せるようにする（イラストの編集と同じ。以前は並べ替えだけだった） */}
          <PostFormItemDraggableImages
            isOnlyMove={false}
            indexList={props.state.indexList}
            items={props.state.items ?? []}
            setItems={(items) => {
              props.dispatch({ type: "SET_ITEMS", payload: items })
            }}
            onChangeItems={(items) => {
              props.dispatch({ type: "SET_ITEMS", payload: items })
            }}
            maxItemsCount={config.post.maxImageCount}
            setIndexList={(value) => {
              props.dispatch({ type: "SET_INDEX_LIST", payload: value })
            }}
            onChangePngInfo={(value) => {
              props.dispatch({ type: "SET_PNG_INFO", payload: value })
            }}
            onMosaicButtonClick={(value) => {
              props.dispatch({
                type: "SET_EDIT_TARGET_IMAGE_BASE64",
                payload: value,
              })
            }}
            setThumbnailBase64={(base64) => {
              props.dispatch({ type: "SET_THUMBNAIL_BASE64", payload: base64 })
            }}
            setOgpBase64={(base64) => {
              props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
            }}
            setIsThumbnailLandscape={(value) => {
              props.dispatch({
                type: "SET_IS_THUMBNAIL_LANDSCAPE",
                payload: value,
              })
            }}
          />
        </div>
        {props.state.thumbnailBase64 !== null && (
          <PostFormItemThumbnailPositionAdjust
            isThumbnailLandscape={props.state.isThumbnailLandscape}
            thumbnailBase64={props.state.thumbnailBase64}
            thumbnailPosX={props.state.thumbnailPosX}
            thumbnailPosY={props.state.thumbnailPosY}
            setThumbnailPosX={(posX) => {
              props.dispatch({
                type: "SET_THUMBNAIL_POS_X",
                payload: posX,
              })
            }}
            setThumbnailPosY={(posY) => {
              props.dispatch({
                type: "SET_THUMBNAIL_POS_Y",
                payload: posY,
              })
            }}
          />
        )}
        {props.state.thumbnailBase64 !== null &&
          props.state.ogpBase64 !== null && (
            <PostFormItemOgp
              imageBase64={props.state.thumbnailBase64}
              setOgpBase64={(base64) => {
                props.dispatch({ type: "SET_OGP_BASE64", payload: base64 })
              }}
              ogpBase64={props.state.ogpBase64}
            />
          )}
      </div>
      {props.state.items[0]?.content && (
        <div className="flex justify-end">
          <PostTextCoverCropButton
            imageSrc={props.state.items[0].content}
            onCrop={(croppedImage) => {
              props.dispatch({
                type: "SET_ITEMS",
                payload: props.state.items.map((item, index) =>
                  index === 0 ? { ...item, content: croppedImage } : item,
                ),
              })
            }}
          />
        </div>
      )}
      <ImageGenerationSelectorDialog
        isOpen={props.state.isOpenImageGenerationDialog}
        setIsOpen={() => {
          props.dispatch({ type: "CLOSE_IMAGE_GENERATION_DIALOG" })
        }}
        onSubmit={async (
          selectedImage: string[],
          selectedIds: string[],
          lastSelectedOriginalImage: string,
        ) => {
          props.dispatch({
            type: "SUBMIT_IMAGE_GENERATION_DIALOG",
            payload: {
              selectedImageGenerationUrls: selectedImage,
              selectedImageGenerationIds: selectedIds,
            },
          })
          if (selectedImage.length === 0) {
            props.dispatch({
              type: "IS_SELECTED_GENERATION_IMAGE",
              payload: false,
            })
            return
          }
          props.dispatch({
            type: "IS_SELECTED_GENERATION_IMAGE",
            payload: true,
          })

          const pngInfo = await getExtractInfoFromBase64(
            lastSelectedOriginalImage,
          )

          if (pngInfo.src !== null) {
            props.dispatch({
              type: "SET_PNG_INFO",
              payload: pngInfo,
            })
            return
          }
        }}
      />
      {props.state.editTargetImageBase64 !== null && (
        <MosaicEditor
          imageUrl={props.state.editTargetImageBase64}
          isAutoMosaic={true}
          onSubmit={(base64: string) => {
            props.dispatch({
              type: "SET_EDITED_IMAGE",
              payload: { base64 },
            })
          }}
          onClose={() => {
            props.dispatch({
              type: "SET_EDIT_TARGET_IMAGE_BASE64",
              payload: null,
            })
          }}
        />
      )}
    </div>
  )
}
