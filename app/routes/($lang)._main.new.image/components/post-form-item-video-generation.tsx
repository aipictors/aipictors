import { useLingui } from "@lingui/react/macro"
import { Clapperboard } from "lucide-react"
import { Card, CardContent } from "~/components/ui/card"
import { Switch } from "~/components/ui/switch"
import {
  formatVideoGenerationParams,
  type VideoGenerationInfo,
} from "~/routes/($lang).video-generation._index/utils/video-generation-info"

type Props = {
  info: VideoGenerationInfo
  isPublic: boolean
  onIsPublicChange: (value: boolean) => void
}

/**
 * 動画生成の履歴から投稿したときの生成情報（プロンプト・参照画像・設定）。
 * 公開すると作品ページに載り、見た人が同じ画像・プロンプトで参照生成できる
 */
export function PostFormItemVideoGeneration(props: Props) {
  const { t } = useLingui()
  const { info } = props

  return (
    <Card data-testid="post-video-generation">
      <CardContent className="flex flex-col gap-3 p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 font-bold text-sm">
            <Clapperboard className="size-4" />
            {t`動画の生成情報`}
          </div>
          <label className="flex items-center gap-2 text-sm">
            <span>{t`公開する`}</span>
            <Switch
              checked={props.isPublic}
              onCheckedChange={props.onIsPublicChange}
              data-testid="post-video-generation-public"
            />
          </label>
        </div>
        <div className="flex gap-3">
          {info.referenceImageUrl && (
            <div className="flex shrink-0 flex-col gap-1">
              <img
                src={info.referenceImageUrl}
                alt={t`参照画像`}
                className="h-24 w-auto max-w-28 rounded-md border object-contain"
              />
              <span className="text-center text-muted-foreground text-xs">{t`参照画像`}</span>
            </div>
          )}
          <div className="flex min-w-0 flex-col gap-1.5 text-sm">
            <p className="line-clamp-4 whitespace-pre-wrap break-words">
              {info.prompt || (
                <span className="text-muted-foreground">{t`（プロンプトなし）`}</span>
              )}
            </p>
            <p className="text-muted-foreground text-xs">
              {formatVideoGenerationParams({ ...info, referenceImageUrl: null })}
            </p>
          </div>
        </div>
        <p className="text-muted-foreground text-xs">
          {props.isPublic
            ? t`作品ページにプロンプトと参照画像が載り、見た人が同じ画像・プロンプトで動画を参照生成できます。`
            : t`生成情報は作品に載せません。`}
        </p>
      </CardContent>
    </Card>
  )
}
