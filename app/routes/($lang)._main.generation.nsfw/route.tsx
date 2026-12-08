import { msg } from "@lingui/core/macro"
import type { HeadersFunction, MetaFunction } from "@remix-run/cloudflare"
import { useLoaderData } from "@remix-run/react"
import { config } from "~/config"
import showcase from "~/lib/nsfw-showcase/nsfw-showcase.json"
import {
  findHubTag,
  listHubTags,
  toHubTagPath,
} from "~/lib/seo-hubs/seo-hub-catalog.server"
import { NsfwGenerationPage } from "~/routes/($lang)._main.generation.nsfw/components/nsfw-generation-page"
import { createMeta } from "~/utils/create-meta"
import { isFeaturableSensitiveTag } from "~/utils/sensitive-tag-filter"

/** 「人気の R18 ジャンル」に出すタグの数 */
const GENRE_TAG_COUNT = 30

/**
 * R18 の画像生成の紹介ページ（日本語「エロ画像 生成 AI」・英語「NSFW AI image generator」などで探す人の入口）
 * - 作例は Aipictors の生成機の R18 向けモデルで作った画像（イラスト調・リアル調）の、全体を粗いモザイクにした縮小画像だけ
 *   （scripts/nsfw-showcase/generate.ts が作る同梱の JSON）。年齢確認なしで開けるページなので、元の画像は出さない
 * - 画面の表示時に API・D1 は読まない
 */
export async function loader() {
  const tags = listHubTags(true)
    .filter((tag) => isFeaturableSensitiveTag(tag.name))
    .slice(0, GENRE_TAG_COUNT)
    .map((tag) => ({
      name: tag.name,
      count: tag.count,
      path: findHubTag(tag.name, true)
        ? toHubTagPath(tag.name, true)
        : `/r/tags/${encodeURIComponent(tag.name)}`,
    }))
  return { items: showcase.items, tags }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneDay,
})

export const meta: MetaFunction = (props) => [
  ...createMeta(
    {
      title: msg({
        message: "エロ画像生成AI｜無料でR18のAIイラストを作れる",
        context: "meta",
      }),
      description: msg({
        message:
          "AIでエロ画像を無料で生成。Aipictorsの画像生成はR18向けのモデルで、アニメ・イラスト調からリアルな実写風まで、えっちな画像を作れます。実際に生成した作例を呪文つき・モザイク付きで紹介。毎日無料コインつき、ブラウザだけで使えます（18歳以上）。",
        context: "meta",
      }),
      isIndex: true,
    },
    undefined,
    props.params.lang,
  ),
  // 成人向けのページとして検索エンジンのセーフサーチに扱わせる（/r 以下は root が出している）
  { name: "rating", content: "adult" },
]

export default function NsfwGenerationRoute() {
  const data = useLoaderData<typeof loader>()
  return <NsfwGenerationPage items={data.items} tags={data.tags} />
}
