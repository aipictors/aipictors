import { Trans, useLingui } from "@lingui/react/macro"
import { useLocation, useSearchParams } from "@remix-run/react"
import {
  ChevronDownIcon,
  HashIcon,
  SearchIcon,
  SparklesIcon,
  TrendingUpIcon,
  UsersIcon,
} from "lucide-react"
import { type FormEvent, useState } from "react"
import { AppJsonLdScript } from "~/components/app/app-jsonld-script"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { config } from "~/config"
import { useContentText } from "~/hooks/use-content-text"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import type { FanWorkTagGroup } from "~/routes/($lang)._main.tags._index/fan-work-tags.server"
import {
  parseTagPageQuery,
  type TagPageStyle,
  toTagPageSearch,
} from "~/routes/($lang)._main.tags.$tag._index/tag-page-query"
import { ALL_AGES_SWITCH_LINK_ATTRIBUTE } from "~/utils/content-mode"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"
import {
  toResizedImageDensitySrcSet,
  toResizedImageUrl,
} from "~/utils/resized-image-url"

type TagName = { name: string; enName: string | null }

type Props = {
  isSensitive: boolean
  hotTags: (TagName & { worksCount: number; thumbnailUrl: string | null })[]
  popularTags: (TagName & { thumbnailUrl: string | null })[]
  commonTags: TagName[]
  fanWorkGroups: FanWorkTagGroup[]
}

/** 最初に開いて見せる作品の数（残りは「もっと見る」） */
const FAN_WORK_VISIBLE = 24

function TagImageCard(props: {
  to: string
  name: string
  thumbnailUrl: string | null
  caption?: string
  isPriority?: boolean
}) {
  return (
    <Link
      to={props.to}
      className="group relative block aspect-[4/3] overflow-hidden rounded-xl bg-muted"
    >
      {props.thumbnailUrl && (
        <img
          src={toResizedImageUrl(props.thumbnailUrl, 480)}
          srcSet={toResizedImageDensitySrcSet(props.thumbnailUrl, 480)}
          alt=""
          loading={props.isPriority ? "eager" : "lazy"}
          className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-2.5">
        <p className="truncate font-bold text-sm text-white drop-shadow md:text-base">
          <span className="mr-0.5 opacity-70">#</span>
          {props.name}
        </p>
        {props.caption && (
          <p className="mt-0.5 text-[11px] text-white/80">{props.caption}</p>
        )}
      </div>
    </Link>
  )
}

/**
 * タグ一覧（/tags）
 */
export function TagsIndexView(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()
  const navigate = useNavigate()
  const location = useLocation()
  const locale = getPathLocale(location.pathname)
  const [text, setText] = useState("")
  const [searchParams, setSearchParams] = useSearchParams()

  // 絵柄・フォロー中はタグページの絞り込みと同じ URL（?style= / ?following=1）。選ぶと各タグのリンクに付けて開く
  // （一覧のタグやサムネイルはキャッシュしたものなので変えない）
  const { style, isFollowing } = parseTagPageQuery(searchParams)
  const filterSearch = toTagPageSearch({ style, isFollowing })
  const setFilter = (patch: {
    style?: TagPageStyle | null
    isFollowing?: boolean
  }) => {
    const next = { style, isFollowing, ...patch }
    setSearchParams(new URLSearchParams(toTagPageSearch(next)), {
      replace: true,
      preventScrollReset: true,
    })
  }
  const styleItems: { value: TagPageStyle | null; label: string }[] = [
    { value: null, label: tl`すべて` },
    { value: "ILLUSTRATION", label: tl`イラスト` },
    {
      value: "SEMI_REAL",
      label: tl({ message: "セミリアル", context: "SemiReal" }),
    },
    { value: "REAL", label: tl`リアル` },
  ]

  // 英語の画面ではタグを英語名で出す。全年齢の一覧は英語名のないタグを出さない（R18 は訳さないので日本語のまま）
  const withLabel = <T extends TagName>(tags: T[]) =>
    tags.flatMap((tag) => {
      const label =
        t.tag(tag.name, tag.enName) ?? (props.isSensitive ? tag.name : null)
      return label === null ? [] : [{ ...tag, label }]
    })
  const hotTags = withLabel(props.hotTags)
  const popularTags = withLabel(props.popularTags)
  const commonTags = withLabel(props.commonTags)

  const tagPath = (name: string) =>
    `${props.isSensitive ? "/r" : ""}/tags/${encodeURIComponent(name)}${filterSearch}`

  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const value = text.trim().replace(/^#+/, "")
    if (!value) return
    navigate(tagPath(value))
  }

  const homeUrl = `${config.siteURL}${toLocalePathPrefix(locale)}`
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: tl({ message: "タグ一覧", context: "Tags" }),
    url: `${homeUrl}/tags`,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: [...hotTags, ...popularTags].map((tag, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: tag.label,
        url: `${homeUrl}/tags/${encodeURIComponent(tag.name)}`,
      })),
    },
  }

  return (
    <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-10 pb-12">
      {!props.isSensitive && (
        <AppJsonLdScript
          jsonLd={
            jsonLd as unknown as Parameters<typeof AppJsonLdScript>[0]["jsonLd"]
          }
        />
      )}

      {/* ヘッダー */}
      <header className="relative overflow-hidden rounded-2xl border bg-card p-5 md:p-8">
        <div className="-top-10 -right-10 pointer-events-none absolute size-56 rounded-full bg-sky-400/15 blur-3xl" />
        <div className="-bottom-16 -left-10 pointer-events-none absolute size-56 rounded-full bg-violet-400/15 blur-3xl" />
        <div className="relative max-w-2xl space-y-3">
          <p className="flex items-center gap-1 font-medium text-muted-foreground text-xs">
            <HashIcon className="size-3.5" />
            {tl`タグ`}
          </p>
          <h1 className="font-bold text-2xl tracking-tight md:text-3xl">
            {props.isSensitive
              ? tl`タグからR18 AIイラストを探す`
              : tl`タグからAIイラストを探す`}
          </h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            {tl`作品に付けられたタグから、好きなジャンル・キャラクター・雰囲気のAIイラストを探せます。タグ名を入れるとそのタグの作品一覧を開きます。`}
          </p>
          <form onSubmit={onSubmit} className="flex gap-2 pt-1">
            <div className="relative flex-1">
              <HashIcon className="-translate-y-1/2 absolute top-1/2 left-3 size-4 text-muted-foreground" />
              <Input
                value={text}
                onChange={(event) => setText(event.target.value)}
                placeholder={tl`タグ名（例: 猫耳、夜景）`}
                className="h-11 rounded-full pl-9"
                aria-label={tl`タグ名`}
              />
            </div>
            <Button type="submit" className="h-11 rounded-full px-5">
              <SearchIcon className="mr-1 size-4" />
              {tl`開く`}
            </Button>
          </form>
          {/* 全年齢 / R18・絵柄・フォロー中（タグページの切り替え・絞り込みと同じ見た目） */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <nav
              aria-label={tl`年齢区分の切り替え`}
              className="inline-flex shrink-0 rounded-full border bg-muted/40 p-0.5"
            >
              <Link
                to={`/tags${filterSearch}`}
                aria-current={props.isSensitive ? undefined : "page"}
                {...{ [ALL_AGES_SWITCH_LINK_ATTRIBUTE]: "" }}
                className={cn(
                  "flex h-8 items-center rounded-full px-3.5 font-bold text-xs transition-colors",
                  props.isSensitive
                    ? "text-muted-foreground hover:text-foreground"
                    : "bg-background text-foreground shadow-sm",
                )}
              >
                {tl`全年齢`}
              </Link>
              <Link
                to={`/r/tags${filterSearch}`}
                aria-current={props.isSensitive ? "page" : undefined}
                rel="nofollow"
                className={cn(
                  "flex h-8 items-center rounded-full px-3.5 font-bold text-xs transition-colors",
                  props.isSensitive
                    ? "bg-rose-600 text-white shadow-sm"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                R18
              </Link>
            </nav>
            <fieldset className="inline-flex shrink-0 rounded-full border bg-muted/40 p-0.5">
              <legend className="sr-only">{tl`絵柄`}</legend>
              {styleItems.map((item) => {
                const isActive = style === item.value
                return (
                  <button
                    key={item.value ?? "all"}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setFilter({ style: item.value })}
                    className={cn(
                      "flex h-8 items-center whitespace-nowrap rounded-full px-2.5 font-medium text-xs transition-colors sm:px-3",
                      isActive
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    {item.label}
                  </button>
                )
              })}
            </fieldset>
            <button
              type="button"
              aria-pressed={isFollowing}
              onClick={() => setFilter({ isFollowing: !isFollowing })}
              className={cn(
                "inline-flex h-9 items-center gap-1 whitespace-nowrap rounded-full border px-3 font-medium text-xs transition-colors",
                isFollowing
                  ? "border-foreground bg-foreground text-background"
                  : "bg-background text-muted-foreground hover:border-foreground/40 hover:text-foreground",
              )}
            >
              <UsersIcon className="size-3.5" />
              {tl`フォロー中のユーザー`}
            </button>
          </div>
          {(style !== null || isFollowing) && (
            <p className="text-muted-foreground text-xs">
              {tl`タグを開くと、選んだ絵柄・フォロー中のユーザーで絞り込んだ作品を表示します`}
            </p>
          )}
          <p className="text-muted-foreground text-xs">
            <Trans>
              タイトルや説明からも探したいときは
              <Link to="/search" className="text-primary hover:underline">
                作品検索
              </Link>
              へ
            </Trans>
          </p>
        </div>
      </header>

      {/* いま増えているタグ */}
      {hotTags.length > 0 && (
        <section aria-labelledby="hot-tags-heading" className="space-y-4">
          <div className="flex items-end justify-between">
            <h2
              id="hot-tags-heading"
              className="flex items-center gap-1.5 font-bold text-lg md:text-xl"
            >
              <TrendingUpIcon className="size-5 text-rose-500" />
              {tl`いま増えているタグ`}
            </h2>
            <p className="text-muted-foreground text-xs">
              {tl`最近の投稿で多く使われているタグ`}
            </p>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
            {hotTags.map((tag, index) => (
              <TagImageCard
                key={tag.name}
                to={tagPath(tag.name)}
                name={tag.label}
                thumbnailUrl={tag.thumbnailUrl}
                isPriority={index < 6}
                caption={tl`最近 ${tag.worksCount.toLocaleString()}件`}
              />
            ))}
          </div>
        </section>
      )}

      {/* 二次創作（作品名・キャラクター） */}
      {props.fanWorkGroups.length > 0 && (
        <section aria-labelledby="fan-work-tags-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <h2
              id="fan-work-tags-heading"
              className="flex items-center gap-1.5 font-bold text-lg md:text-xl"
            >
              <SparklesIcon className="size-5 text-violet-500" />
              {tl`二次創作（作品名・キャラクター）`}
            </h2>
            <p className="text-muted-foreground text-xs">
              {tl`アニメ・ゲームなどの作品名とキャラクター名のタグ（直近 1 年の件数）`}
            </p>
          </div>
          <FanWorkGroupList
            groups={props.fanWorkGroups.slice(0, FAN_WORK_VISIBLE)}
            tagPath={tagPath}
          />
          {props.fanWorkGroups.length > FAN_WORK_VISIBLE && (
            <details className="group">
              <summary className="mx-auto flex w-fit cursor-pointer list-none items-center gap-1 rounded-full border px-4 py-2 font-medium text-sm hover:bg-muted [&::-webkit-details-marker]:hidden">
                {tl`ほかの作品も見る（${props.fanWorkGroups.length - FAN_WORK_VISIBLE}）`}
                <ChevronDownIcon className="size-4 transition-transform group-open:rotate-180" />
              </summary>
              <div className="pt-4">
                <FanWorkGroupList
                  groups={props.fanWorkGroups.slice(FAN_WORK_VISIBLE)}
                  tagPath={tagPath}
                />
              </div>
            </details>
          )}
        </section>
      )}

      {/* 人気のタグ */}
      {popularTags.length > 0 && (
        <section aria-labelledby="popular-tags-heading" className="space-y-4">
          <h2
            id="popular-tags-heading"
            className="font-bold text-lg md:text-xl"
          >
            {tl`人気のタグ`}
          </h2>
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 md:gap-3 lg:grid-cols-6 xl:grid-cols-8">
            {popularTags.map((tag) => (
              <TagImageCard
                key={tag.name}
                to={tagPath(tag.name)}
                name={tag.label}
                thumbnailUrl={tag.thumbnailUrl}
              />
            ))}
          </div>
        </section>
      )}

      {/* よく使われるタグ */}
      {commonTags.length > 0 && (
        <section aria-labelledby="common-tags-heading" className="space-y-4">
          <h2 id="common-tags-heading" className="font-bold text-lg md:text-xl">
            {tl`定番のタグ`}
          </h2>
          <div className="flex flex-wrap gap-2">
            {commonTags.map((tag) => (
              <Link
                key={tag.name}
                to={tagPath(tag.name)}
                className="inline-flex h-9 items-center rounded-full border bg-background px-4 font-medium text-sm transition-colors hover:border-foreground/40"
              >
                <span className="mr-0.5 text-muted-foreground">#</span>
                {tag.label}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-2xl border bg-muted/30 p-5 text-muted-foreground text-sm leading-relaxed md:p-7">
        <h2 className="mb-2 font-bold text-base text-foreground">
          {tl`タグについて`}
        </h2>
        <p>
          {tl`Aipictors では投稿者が作品にタグを付けています。タグのページでは、そのタグが付いた作品を人気順・新着順で見られるほか、関連するタグやよく投稿しているユーザーもわかります。気になるタグはフォローすると、新しい作品をホームで確認できます。`}
        </p>
      </section>
    </div>
  )
}

/** 作品ごとのカード: 作品名（いちばん多いタグを開く）と件数、その下に別表記・キャラ名のタグ */
function FanWorkGroupList(props: {
  groups: FanWorkTagGroup[]
  tagPath: (name: string) => string
}) {
  const { t: tl } = useLingui()
  return (
    <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {props.groups.map((group) => (
        <li
          key={group.title}
          className="flex flex-col gap-2 rounded-xl border bg-card p-3"
        >
          <Link
            to={props.tagPath(group.mainTag)}
            className="flex min-h-6 items-baseline justify-between gap-2 hover:underline"
          >
            <span className="min-w-0 truncate font-bold text-[15px]">
              {group.title}
            </span>
            <span className="shrink-0 text-muted-foreground text-xs tabular-nums">
              {tl`${group.worksCount.toLocaleString()}件`}
            </span>
          </Link>
          {group.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {group.tags.map((tag) => (
                <Link
                  key={tag.name}
                  to={props.tagPath(tag.name)}
                  className={
                    tag.kind === "char"
                      ? "inline-flex h-7 max-w-full items-center truncate rounded-full bg-violet-500/10 px-2.5 text-violet-700 text-xs hover:bg-violet-500/20 dark:text-violet-300"
                      : "inline-flex h-7 max-w-full items-center truncate rounded-full border px-2.5 text-xs hover:bg-muted"
                  }
                >
                  <span className="mr-0.5 opacity-60">#</span>
                  {tag.name}
                </Link>
              ))}
            </div>
          )}
        </li>
      ))}
    </ul>
  )
}
