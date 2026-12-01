import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import { BoxIcon, Loader2Icon, SearchIcon, XIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { SensitiveAgeGate } from "~/components/sensitive/sensitive-age-gate"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  StudioSceneCard,
  studioShareKindIcons,
  useStudioShareLabels,
} from "~/routes/($lang).generation_.studio/components/studio-scene-card"
import {
  normalizeStudioShareTags,
  studioShareKinds,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import { studioScenesQuery } from "~/routes/($lang).generation_.studio/utils/studio-share-queries"
import {
  parseStudioScenesSearch,
  type StudioScenesRatingFilter,
  type StudioScenesSort,
  toStudioScenesWhere,
} from "~/routes/($lang)._main.generation.studio.scenes._index/utils/studio-scenes-search"

const pageSize = 24

/**
 * みんなの3Dシーン・素材の検索（/generation/studio/scenes）
 * 条件は URL に持つ（?q=&tags=a,b&sort=POPULAR&rating=r18&kind=POSE）
 */
export function StudioScenesPage() {
  const { t } = useLingui()
  const labels = useStudioShareLabels()
  const [searchParams, setSearchParams] = useSearchParams()
  const search = parseStudioScenesSearch(searchParams)
  const [text, setText] = useState(search.q)

  useEffect(() => {
    setText(search.q)
  }, [search.q])

  const result = useQuery(studioScenesQuery, {
    variables: {
      offset: search.page * pageSize,
      limit: pageSize,
      where: toStudioScenesWhere(search),
    },
  })
  const scenes = result.data?.studioScenes ?? []
  const count = result.data?.studioScenesCount ?? 0

  const pageCount = Math.ceil(count / pageSize)

  const change = (patch: Partial<typeof search>) => {
    // 条件を変えたら 1 ページ目に戻す
    const next = { ...search, page: 0, ...patch }
    const params = new URLSearchParams()
    if (next.page > 0) params.set("page", String(next.page + 1))
    if (next.q) params.set("q", next.q)
    if (next.tags.length > 0) params.set("tags", next.tags.join(","))
    if (next.sort !== "NEW") params.set("sort", next.sort)
    if (next.rating !== "all-ages") params.set("rating", next.rating)
    if (next.kind) params.set("kind", next.kind)
    setSearchParams(params, { preventScrollReset: true })
  }

  const sorts: { value: StudioScenesSort; label: string }[] = [
    { value: "NEW", label: t`新着` },
    { value: "POPULAR", label: t`人気` },
    { value: "USED", label: t`よく使われる` },
  ]
  const ratings: { value: StudioScenesRatingFilter; label: string }[] = [
    { value: "all-ages", label: t`全年齢・R15` },
    { value: "g", label: t`全年齢だけ` },
    { value: "r18", label: "R18" },
  ]

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4 px-3 py-4 md:px-6">
      {search.rating === "r18" && <SensitiveAgeGate />}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div className="space-y-1">
          <h1 className="font-bold text-xl md:text-2xl">{t`みんなの3Dシーン・素材`}</h1>
          <p className="text-muted-foreground text-sm">
            {t`3Dスタジオで公開されたシーン・ポーズ・人物・家具の配置。スタジオに読み込んで構図に使えます`}
          </p>
        </div>
        <Button asChild variant="outline" className="shrink-0">
          <Link to="/generation/studio">
            <BoxIcon className="mr-1.5 size-4" />
            {t`3Dスタジオを開く`}
          </Link>
        </Button>
      </div>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          // 「#教室」のように書いたらタグとして絞る
          const words = text.trim().split(/\s+/).filter(Boolean)
          const tags = words.filter((word) => /^[#＃]/.test(word))
          const rest = words.filter((word) => !/^[#＃]/.test(word))
          change({
            q: rest.join(" "),
            tags: normalizeStudioShareTags([...search.tags, ...tags]),
          })
        }}
      >
        <div className="relative flex-1">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={t`キーワード・#タグで探す`}
            className="pl-9"
            enterKeyHint="search"
          />
        </div>
        <Button type="submit">{t`検索`}</Button>
      </form>

      {search.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {search.tags.map((tag) => (
            <button
              key={tag}
              type="button"
              className="flex items-center gap-1 rounded-full bg-primary/10 px-3 py-1 text-primary text-sm"
              onClick={() => change({ tags: search.tags.filter((item) => item !== tag) })}
            >
              #{tag}
              <XIcon className="size-3.5" />
            </button>
          ))}
        </div>
      )}

      <div className="space-y-2">
        <div className="-mx-3 flex gap-1.5 overflow-x-auto px-3 pb-1 md:mx-0 md:flex-wrap md:px-0">
          <Button size="sm" variant={search.kind === null ? "default" : "outline"} className="shrink-0" onClick={() => change({ kind: null })}>
            {t`すべて`}
          </Button>
          {studioShareKinds.map((kind) => {
            const Icon = studioShareKindIcons[kind]
            return (
              <Button
                key={kind}
                size="sm"
                variant={search.kind === kind ? "default" : "outline"}
                className="shrink-0 gap-1"
                onClick={() => change({ kind })}
              >
                <Icon className="size-3.5" />
                {labels.kind[kind]}
              </Button>
            )
          })}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex rounded-lg border p-0.5">
            {sorts.map((sort) => (
              <button
                key={sort.value}
                type="button"
                onClick={() => change({ sort: sort.value })}
                className={cn(
                  "rounded-md px-3 py-1 text-sm",
                  search.sort === sort.value ? "bg-muted font-semibold" : "text-muted-foreground",
                )}
              >
                {sort.label}
              </button>
            ))}
          </div>
          <div className="flex rounded-lg border p-0.5">
            {ratings.map((rating) => (
              <button
                key={rating.value}
                type="button"
                onClick={() => change({ rating: rating.value })}
                className={cn(
                  "rounded-md px-2.5 py-1 text-xs",
                  search.rating === rating.value ? "bg-muted font-semibold" : "text-muted-foreground",
                )}
              >
                {rating.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {result.loading && scenes.length === 0 ? (
        <div className="flex justify-center py-16">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      ) : scenes.length === 0 ? (
        <div className="space-y-3 rounded-xl border border-dashed py-16 text-center">
          <p className="text-muted-foreground text-sm">
            {result.error ? t`読み込めませんでした。時間をおいてもう一度開いてください` : t`見つかりませんでした`}
          </p>
          <Button asChild size="sm" variant="outline">
            <Link to="/generation/studio">{t`3Dスタジオでシーンを作って公開する`}</Link>
          </Button>
        </div>
      ) : (
        <>
          <p className="text-muted-foreground text-xs">{t`${count} 件`}</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4">
            {scenes.map((scene) => (
              <Link key={scene.id} to={`/generation/studio/scenes/${scene.nanoid}`}>
                <StudioSceneCard scene={scene} className="h-full" />
              </Link>
            ))}
          </div>
          {pageCount > 1 && (
            <div className="flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" disabled={search.page === 0} onClick={() => change({ page: search.page - 1 })}>
                {t`前へ`}
              </Button>
              <span className="text-muted-foreground text-sm">
                {search.page + 1} / {pageCount}
              </span>
              <Button
                variant="outline"
                size="sm"
                disabled={search.page + 1 >= pageCount}
                onClick={() => change({ page: search.page + 1 })}
              >
                {t`次へ`}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  )
}

