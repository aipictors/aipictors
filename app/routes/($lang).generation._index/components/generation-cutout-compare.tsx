import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { useState } from "react"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"

type Props = {
  /** 元の履歴の nanoid */
  sourceNanoid: string
  /** 透過した画像の URL */
  cutoutUrl: string
}

/**
 * 背景を透過した画像を、元の画像と左右のスライダーで比べる（左が元、右が透過後。透過後は市松模様の上）
 */
export function GenerationCutoutCompare(props: Props) {
  const { t } = useLingui()
  const [position, setPosition] = useState(50)
  const { data } = useQuery(cutoutSourceQuery, {
    variables: { id: props.sourceNanoid },
    fetchPolicy: "cache-first",
  })
  const sourceUrl = data?.imageGenerationResult.imageUrl
  if (!sourceUrl) return null

  return (
    <section className="space-y-2 rounded-xl border p-3">
      <p className="font-semibold text-sm">{t`元の画像と比べる`}</p>
      <div className="generation-checker relative mx-auto max-w-[480px] select-none overflow-hidden rounded-lg">
        <img
          src={normalizeGenerativeFileUrl(props.cutoutUrl)}
          alt={t`背景を透過した画像`}
          className="block h-auto w-full"
          draggable={false}
        />
        <img
          src={normalizeGenerativeFileUrl(sourceUrl)}
          alt={t`元の画像`}
          className="absolute inset-0 block h-full w-full bg-background object-contain"
          style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}
          draggable={false}
        />
        <div
          className="pointer-events-none absolute inset-y-0 w-0.5 bg-white shadow"
          style={{ left: `${position}%` }}
        />
      </div>
      <div className="mx-auto flex max-w-[480px] items-center gap-2 text-muted-foreground text-xs">
        <span>{t`元`}</span>
        <input
          type="range"
          min={0}
          max={100}
          value={position}
          onChange={(event) => setPosition(Number(event.target.value))}
          aria-label={t`元の画像と透過後を比べるスライダー`}
          className="flex-1"
        />
        <span>{t`透過後`}</span>
      </div>
    </section>
  )
}

const cutoutSourceQuery = graphql(
  `query GenerationCutoutSource($id: ID!) {
    imageGenerationResult(id: $id) {
      id
      imageUrl
    }
  }`,
)
