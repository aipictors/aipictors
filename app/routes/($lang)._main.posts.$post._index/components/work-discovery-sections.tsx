import { useLingui } from "@lingui/react/macro"
import { ChevronRightIcon } from "lucide-react"
import { ResponsivePhotoWorksAlbum } from "~/components/responsive-photo-works-album"
import { ShelfTracker } from "~/components/shelf-tracker"
import { StyleCreatorsShelf } from "~/components/style-creators/style-creators-shelf"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import type { WorkDiscovery } from "~/routes/($lang)._main.posts.$post._index/utils/work-discovery"

/**
 * 作品ページの下に並べる「おすすめ（同じタグ）」「前日ランキング」「同じお題の作品」。
 * 作品ページの loader で取り（utils/work-discovery.server.ts）、最初の HTML に入れる（検索エンジンが作品同士のリンクを
 * たどれるように。以前はブラウザで画面に近づいてから読み、HTML に入る作品へのリンクは 15 件ほどだった）
 */

/**
 * 作品の棚。画面の外にある間はスタイルの計算・レイアウト・描画を省く（content-visibility: auto。高さは描画するまでの仮の値）。
 * 下の一覧は約 120 作品・3,600 要素あり（ページ全体の 7 割）、スマホの PageSpeed Insights でスタイルの計算・レイアウトに
 * 0.4 秒、描画に 0.2 秒かかって、最初の画像の表示（LCP）と操作できるまでの時間（TBT）を遅らせていた。
 * 仮の高さは 1 棚の実際の高さ（スマホ 2,100〜4,200px・パソコン 900〜1,700px）に近づける
 */
const WORK_SHELF_CLASS_NAME =
  "space-y-3 border-t pt-6 [content-visibility:auto] [contain-intrinsic-height:auto_3000px] md:[contain-intrinsic-height:auto_1100px]"

function SectionHeader(props: { title: string; to?: string }) {
  const { t } = useLingui()
  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="truncate font-bold text-base">{props.title}</h2>
      {props.to && (
        <Link
          to={props.to}
          className="flex min-h-6 shrink-0 items-center text-muted-foreground text-sm hover:text-foreground"
        >
          {t`すべて見る`}
          <ChevronRightIcon className="size-4" />
        </Link>
      )}
    </div>
  )
}

/**
 * おすすめ → この絵柄が好きなら → 前日ランキング → 同じお題の作品 → 同じモデルの作品 → 新着 → 人気のタグ
 * （ちちぷいの作品ページの下と同じく、作品を一覧で何段も並べ、最後にタグへの入口を置く）
 */
export function WorkDiscoverySections(props: {
  discovery: WorkDiscovery
  isSensitive?: boolean
}) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const { discovery } = props
  const pathPrefix = props.isSensitive ? "/r" : ""
  // 項目を足す前にキャッシュされた HTML（loader の値に新しい項目がない）でも落ちないように
  const modelWorks = discovery.modelWorks ?? []
  const newWorks = discovery.newWorks ?? []
  const hotTags = discovery.hotTags ?? []
  const styleCreators = discovery.styleCreators ?? []
  // 棚の名前（クリック計測）。R18 は r18_ を付ける
  const shelf = (name: string) =>
    props.isSensitive ? `r18_work_${name}` : `work_${name}`
  const tagLabel = discovery.tagName
    ? t.tag(
        discovery.tagName,
        discovery.tagEnName,
        null,
        discovery.tagLocalizedName,
      )
    : null
  const themeLabel = discovery.theme
    ? t.tag(discovery.theme.title, discovery.theme.enTitle)
    : null
  const awardRanks = new Map(
    discovery.awardWorks.map((work, index) => [work.id.toString(), index + 1]),
  )

  return (
    <>
      {discovery.tagWorks.length > 0 && (
        <ShelfTracker name={shelf("tag")}>
        <section className={WORK_SHELF_CLASS_NAME}>
          <SectionHeader
            title={
              discovery.tagName
                ? // 日本語の画面では tagLabel は元のタグ名（英語の画面で英語名がなければ null）
                  tagLabel != null
                  ? tl`#${tagLabel} のおすすめ`
                  : tl`おすすめ作品`
                : tl`新着作品`
            }
            to={
              discovery.tagName
                ? `${pathPrefix}/tags/${encodeURIComponent(discovery.tagName)}`
                : `${pathPrefix}/posts`
            }
          />
          <ResponsivePhotoWorksAlbum
            works={discovery.tagWorks}
            layout="square"
            isShowProfile
            fillRows
          />
        </section>
        </ShelfTracker>
      )}
      {styleCreators.length > 0 && (
        <ShelfTracker name={shelf("style")}>
          <div className="border-t pt-6">
            <StyleCreatorsShelf
              title={tl`この絵柄が好きなら`}
              description={tl`作者と絵柄やよく描くものが近い作家`}
              creators={styleCreators}
              link={props.isSensitive ? "/r/styles" : "/styles"}
              isSensitive={props.isSensitive}
              hideFollow
            />
          </div>
        </ShelfTracker>
      )}
      {discovery.awardWorks.length > 0 && discovery.awardDate && (
        <ShelfTracker name={shelf("award")}>
        <section className={WORK_SHELF_CLASS_NAME}>
          <SectionHeader
            title={tl`デイリーランキング（${discovery.awardDate.month}/${discovery.awardDate.day}）`}
            // R18 の日別ランキングのページはないので、全年齢のときだけ
            to={
              props.isSensitive
                ? undefined
                : `/rankings/${discovery.awardDate.year}/${discovery.awardDate.month}/${discovery.awardDate.day}`
            }
          />
          <ResponsivePhotoWorksAlbum
            works={discovery.awardWorks}
            layout="square"
            isShowProfile
            fillRows
            renderItemOverlay={(workId) => {
              const rank = awardRanks.get(workId)
              return rank ? (
                <span className="pointer-events-none absolute top-1.5 left-1.5 flex size-6 items-center justify-center rounded-full bg-background/80 font-bold text-foreground text-xs backdrop-blur-sm">
                  {rank}
                </span>
              ) : null
            }}
          />
        </section>
        </ShelfTracker>
      )}
      {discovery.theme && discovery.themeWorks.length > 0 && (
        <ShelfTracker name={shelf("theme")}>
        <section className={WORK_SHELF_CLASS_NAME}>
          <SectionHeader
            title={
              themeLabel != null
                ? tl`お題「${themeLabel}」の作品`
                : tl`同じお題の作品`
            }
            to={`/themes/${discovery.theme.dateText.replace(/-/g, "/")}`}
          />
          <ResponsivePhotoWorksAlbum
            works={discovery.themeWorks}
            layout="square"
            isShowProfile
            fillRows
          />
        </section>
        </ShelfTracker>
      )}
      {discovery.modelName && modelWorks.length > 0 && (
        <ShelfTracker name={shelf("model")}>
        <section className={WORK_SHELF_CLASS_NAME}>
          <SectionHeader
            title={tl`${discovery.modelName}のイラスト`}
            to={`${pathPrefix}/models/${encodeURIComponent(discovery.modelName)}`}
          />
          <ResponsivePhotoWorksAlbum
            works={modelWorks}
            layout="square"
            isShowProfile
            fillRows
          />
        </section>
        </ShelfTracker>
      )}
      {newWorks.length > 0 && (
        <ShelfTracker name={shelf("new")}>
        <section className={WORK_SHELF_CLASS_NAME}>
          <SectionHeader
            title={tl`新着イラスト`}
            // R18 の新着だけの一覧はないので、R18 は R18 のトップへ
            to={props.isSensitive ? "/r" : "/new-works"}
          />
          <ResponsivePhotoWorksAlbum
            works={newWorks}
            layout="square"
            isShowProfile
            fillRows
          />
        </section>
        </ShelfTracker>
      )}
      {hotTags.length > 0 && (
        <ShelfTracker name={shelf("hot_tags")}>
        <section className="space-y-3 border-t pt-6">
          <SectionHeader title={tl`人気のタグ`} to={`${pathPrefix}/tags`} />
          <ul className="flex flex-wrap gap-2">
            {hotTags.map((tag, index) => {
              const label = t.tag(
                tag,
                discovery.hotTagEnNames?.[index],
                discovery.hotTagTranslations?.[index],
              )
              if (label === null) return null
              return (
                <li key={tag}>
                  <Link
                    to={`${pathPrefix}/tags/${encodeURIComponent(tag)}`}
                    className="block rounded-full bg-muted px-3 py-1 text-sm hover:bg-muted/70"
                  >
                    #{label}
                  </Link>
                </li>
              )
            })}
          </ul>
        </section>
        </ShelfTracker>
      )}
    </>
  )
}
