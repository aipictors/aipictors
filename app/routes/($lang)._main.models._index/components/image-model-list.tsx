import { useLingui } from "@lingui/react/macro"
import { Link } from "~/lib/app/locale-router"
import { type FragmentOf, graphql } from "gql.tada"
import { toResizedImageUrl } from "~/utils/resized-image-url"
import { getGenerationModelSeconds } from "~/routes/($lang).generation._index/utils/generation-model-seconds"
import { getGenerationModelCoinMultiplier } from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { ModelList } from "~/routes/($lang)._main.posts._index/components/model-list"

type Props = {
  imageModels: FragmentOf<typeof imageModelCardFragment>[]
}

export function ImageModelList(props: Props) {
  const { t } = useLingui()

  return (
    <div className="flex flex-col space-y-4">
      <h2 className="text-md text-xl">
        {t({ message: `モデル一覧`, context: "Model List" })}
      </h2>
      <h3 className="text-md">{t`StableDiffusionなど`}</h3>
      <ModelList />
      <h3 className="text-md">{t`Aipictors生成機 - 搭載モデル一覧`}</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
        {props.imageModels.map((imageModel) => {
          const modelName = imageModel.modelName || imageModel.name
          // 1 枚のおおよその生成時間とコイン（時間のかかるモデルほどコインが多い）
          const generationSeconds = getGenerationModelSeconds({
            modelName,
            modelType: imageModel.type,
          })
          const coinCost = 10 * getGenerationModelCoinMultiplier({ modelName })
          return (
            <div
              key={imageModel.id}
              className="overflow-hidden rounded-lg border shadow-lg"
            >
              <Link
                to={`/models/${encodeURIComponent(imageModel.modelName || imageModel.displayName)}`}
              >
                <img
                  src={
                    toResizedImageUrl(imageModel.thumbnailImageURL, 480) ?? ""
                  }
                  alt={imageModel.displayName}
                  loading="lazy"
                  decoding="async"
                  className="aspect-square h-auto w-full object-cover"
                />
              </Link>
              <p className="p-2 text-center text-sm">
                {imageModel.displayName}
              </p>
              {generationSeconds !== null && (
                <p className="px-2 pb-2 text-center text-muted-foreground text-xs">
                  {t`1枚 ${coinCost}コイン・約${generationSeconds}秒`}
                </p>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}

export const imageModelCardFragment = graphql(
  `fragment ImageModelCard on ImageModelNode @_unmask {
    id
    name
    modelName
    displayName
    category
    description
    license
    prompts
    slug
    style
    thumbnailImageURL
    type
    isNew
  }`,
)
