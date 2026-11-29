import { useLingui } from "@lingui/react/macro"
import { CoinIcon } from "~/components/coin-icon"
import { Badge } from "~/components/ui/badge"
import { getGenerationModelSeconds } from "~/routes/($lang).generation._index/utils/generation-model-seconds"
import { getGenerationModelCoinMultiplier } from "~/routes/($lang).generation._index/utils/generation-submit-coin"
import { toResizedImageUrl } from "~/utils/resized-image-url"

type Props = {
  displayName: string | null
  description?: string | null
  type?: string | null
  thumbnailImageURL: string | null
  isActive: boolean
  showCoinCost?: boolean
  onSelect(): void
}

export function ImageModelCard(props: Props) {
  const { t } = useLingui()

  /**
   * v2などのバージョン情報は残した状態でモデル名のアンダーバー以降の詳細文字列を削除する
   * @param input
   * @returns
   */
  const trimString = (input: string) => {
    if (input === "blue_pencil-v10") {
      return "blue_pencil"
    }
    if (input === "lametta_v1745_fp16") {
      return "lametta"
    }
    if (input === "bluePencil_ex") {
      return "bluePencil_ex"
    }
    if (input === "animaPencilXL_v310") {
      return "animaPencilXL_v3.1"
    }

    const suffix = input.match(/_v\d+.*$/)?.[0]

    const underscoreIndex = input.indexOf("_")

    if (underscoreIndex !== -1) {
      return (
        input.substring(0, underscoreIndex) +
        (suffix !== undefined ? suffix : "")
      )
    }

    return input
  }

  const classes = `flex h-full relative cursor-pointer flex-col rounded-md border border-neutral-1100 bg-neutral-1100 transition-all hover:bg-gray-200 dark:hover:bg-gray-600 ${
    props.isActive ? "border-2 border-blue-500" : ""
  }`

  const showCoinCost = props.showCoinCost ?? true

  const isNoQueueModel =
    props.type === "FLUX" ||
    props.type === "SD5" ||
    props.displayName?.toLowerCase().includes("gemini")
  const trimmedDisplayName = trimString(props.displayName ?? "")

  const getCoinCost = () => {
    if (props.displayName === "flux.1 schnell") {
      return 30
    }

    if (props.displayName === "flux.1 pro") {
      return 50
    }

    if (
      props.displayName === "GeminiNanoBanana" ||
      props.displayName === "Gemini 2.5"
    ) {
      return 50
    }

    if (
      props.displayName === "GeminiNanoBanana2" ||
      props.displayName === "Gemini 3.1"
    ) {
      return 100
    }

    return (
      10 * getGenerationModelCoinMultiplier({ modelName: props.displayName })
    )
  }

  const coinCost = getCoinCost()
  // 1 枚のおおよその生成時間（時間のかかるモデルほどコインが多い目安として出す）
  const generationSeconds = getGenerationModelSeconds({
    modelName: props.displayName,
    modelType: props.type,
  })

  return (
    <div className={classes} onClick={props.onSelect} onKeyUp={() => {}}>
      <div className="relative">
        <img
          className={
            "relative w-full rounded-lg border-2 bg-center bg-cover focus:outline-hidden"
          }
          src={toResizedImageUrl(props.thumbnailImageURL, 480) ?? ""}
          alt={props.displayName ?? ""}
          loading="lazy"
          decoding="async"
          style={{ transformOrigin: "center" }}
        />
        {props.type && (
          <div className="absolute top-2 left-2 right-12 z-10 flex flex-wrap gap-1">
            {props.type === "FLUX" && (
              <Badge variant={"destructive"}>{props.type}</Badge>
            )}
            {showCoinCost && (
              <Badge className="gap-1">
                <CoinIcon className="h-4 w-4 shrink-0" />
                <span>{coinCost}</span>
                <span>{t({ message: `コイン`, context: "coins" })}</span>
              </Badge>
            )}
            {props.displayName === "flux.1 schnell" && (
              <Badge>{t`超高速生成`}</Badge>
            )}
            {props.displayName === "flux.1 pro" && <Badge>{t`高速生成`}</Badge>}
            {(props.displayName === "GeminiNanoBanana" ||
              props.displayName === "GeminiNanoBanana2") && (
              <Badge variant={"destructive"}>
                {props.displayName === "GeminiNanoBanana2"
                  ? t`STANDARD以上限定`
                  : t`LITE以上限定`}
              </Badge>
            )}
            {props.type !== "FLUX" && <Badge>{props.type}</Badge>}
          </div>
        )}
        <div className="absolute right-2 bottom-2 left-2 z-10 flex flex-wrap gap-1">
          {props.type === "FLUX" && (
            <Badge>
              {t({ message: `STANDARD以上`, context: "super fast generation" })}
            </Badge>
          )}
          {isNoQueueModel && (
            <Badge variant={"outline"}>{t`待ち人数なし`}</Badge>
          )}
        </div>
      </div>
      <div className="flex flex-1 flex-col gap-1 p-2">
        <p className="min-h-10 break-words font-bold text-sm leading-5">
          {trimmedDisplayName}
        </p>
        {showCoinCost && (
          <p className="flex items-center gap-1 font-semibold text-sky-600 text-xs dark:text-sky-400">
            <CoinIcon className="h-4 w-4 shrink-0" />
            <span>{coinCost}</span>
            <span>{t({ message: `コイン`, context: "coins" })}</span>
            {generationSeconds !== null && (
              <span className="font-normal text-muted-foreground">
                {t`・1枚 約${generationSeconds}秒`}
              </span>
            )}
          </p>
        )}
        <div className="mt-auto space-y-1">
          {isNoQueueModel && (
            <p className="text-muted-foreground text-xs">
              {t`Gemini/Fluxは待ち人数なしで開始されます`}
            </p>
          )}
          {(props.displayName === "GeminiNanoBanana" ||
            props.displayName === "GeminiNanoBanana2") && (
            <p className="text-amber-600 text-xs dark:text-amber-400">
              {t`Nano Banana はLite以上、Nano Banana 2 はStandard以上限定です`}
            </p>
          )}
        </div>
        {props.description && (
          <span className="whitespace-pre-wrap break-words text-sm">
            {props.description}
          </span>
        )}
      </div>
    </div>
  )
}
