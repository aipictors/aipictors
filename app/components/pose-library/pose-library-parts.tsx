import { Trans, useLingui } from "@lingui/react/macro"
import { useLocation } from "@remix-run/react"
import { ChevronRight, Copy, Search, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Link } from "~/lib/app/locale-router"
import type {
  PoseCard,
  PoseCredit,
} from "~/lib/pose-library/pose-library-pages"
import {
  POSE_LIBRARY_PATH,
  POSE_THUMB_SIZE,
  toPoseAnchorId,
  toPoseLocationPath,
  toPoseThumbUrl,
} from "~/lib/pose-library/pose-library-paths"
import { getPathLocale, toLocalePathPrefix } from "~/utils/locale-path"

/** 3D スタジオで開く（?pose=lib:<カテゴリ>/<番号>） */
const toStudioHref = (categoryId: string, index: number) =>
  `/generation/studio?pose=${encodeURIComponent(`lib:${categoryId}/${index}`)}`

export function PoseBreadcrumb(props: {
  items: { label: string; to?: string }[]
}) {
  const { t } = useLingui()
  return (
    <nav
      data-breadcrumb
      aria-label={t`パンくずリスト`}
      className="flex flex-wrap items-center gap-1 text-muted-foreground text-xs"
    >
      {props.items.map((item, index) => (
        <span key={item.label} className="flex items-center gap-1">
          {index > 0 && <ChevronRight className="size-3" aria-hidden="true" />}
          {item.to ? (
            <Link
              to={item.to}
              className="hover:text-foreground hover:underline"
            >
              {item.label}
            </Link>
          ) : (
            <span aria-current="page" className="text-foreground">
              {item.label}
            </span>
          )}
        </span>
      ))}
    </nav>
  )
}

/** キーワードの検索（GET の form。JS が無くても動く） */
export function PoseSearchForm(props: { defaultValue?: string }) {
  const { t } = useLingui()
  const location = useLocation()
  const prefix = toLocalePathPrefix(getPathLocale(location.pathname))
  return (
    <form
      method="get"
      action={`${prefix}${POSE_LIBRARY_PATH}`}
      className="flex w-full max-w-xl gap-2"
    >
      <Input
        type="search"
        name="q"
        defaultValue={props.defaultValue}
        maxLength={60}
        placeholder={t`例: 座る 腕組み / jump arms up`}
        aria-label={t`ポーズを検索`}
        className="h-10 flex-1"
      />
      <Button type="submit" className="h-10 gap-1">
        <Search className="size-4" aria-hidden="true" />
        {t`検索`}
      </Button>
    </form>
  )
}

/** ポーズのサムネ（256×256 の WebP。縦横を決めて読み込み中もずれない） */
export function PoseThumb(props: {
  categoryId: string
  index: number
  alt: string
  isEager?: boolean
  className?: string
}) {
  return (
    <img
      src={toPoseThumbUrl(props.categoryId, props.index)}
      alt={props.alt}
      width={POSE_THUMB_SIZE}
      height={POSE_THUMB_SIZE}
      loading={props.isEager ? "eager" : "lazy"}
      decoding="async"
      // 読めないときに alt の文字を重ねない（読み上げには alt が残る）
      className={`aspect-square w-full bg-muted object-contain text-transparent ${props.className ?? ""}`}
    />
  )
}

/**
 * ポーズのカード（サムネ・名前・タグ・タグのコピー・スタジオで開く）。
 * 個別のページは作らず、カードに id="pose-<番号>" を付けて検索の結果からはそこに飛ぶ
 */
export function PoseCardItem(props: {
  card: PoseCard
  /** 検索の結果では、カードの載っているカテゴリのページへのリンクにする */
  isSearchResult?: boolean
  categoryName?: string
  isEager?: boolean
}) {
  const { t } = useLingui()
  const { card } = props
  const name = card.name
  const copyTags = async () => {
    try {
      await navigator.clipboard.writeText(card.tags.join(", "))
      toast(t`タグをコピーしました`)
    } catch {
      toast(t`コピーできませんでした`)
    }
  }
  return (
    <li
      id={props.isSearchResult ? undefined : toPoseAnchorId(card.index)}
      className="flex scroll-mt-20 flex-col overflow-hidden rounded-xl border bg-card target:ring-2 target:ring-primary"
    >
      {props.isSearchResult ? (
        <Link to={toPoseLocationPath(card.categoryId, card.index)}>
          <PoseThumb
            categoryId={card.categoryId}
            index={card.index}
            alt={card.name}
            isEager={props.isEager}
          />
        </Link>
      ) : (
        <PoseThumb
          categoryId={card.categoryId}
          index={card.index}
          alt={card.name}
          isEager={props.isEager}
        />
      )}
      <div className="flex flex-1 flex-col gap-1.5 p-2">
        <h3 className="line-clamp-2 font-medium text-sm leading-snug">
          {card.name}
        </h3>
        {props.categoryName && (
          <p className="text-muted-foreground text-xs">{props.categoryName}</p>
        )}
        {card.tags.length > 0 && (
          <p className="line-clamp-2 break-words text-muted-foreground text-xs">
            {card.tags.join(", ")}
          </p>
        )}
        <div className="mt-auto flex gap-1 pt-1">
          {card.tags.length > 0 && (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              className="h-8 flex-1 gap-1 px-2 text-xs"
              onClick={copyTags}
              aria-label={t`タグをコピー: ${name}`}
            >
              <Copy className="size-3.5" aria-hidden="true" />
              {t`タグ`}
            </Button>
          )}
          <Button asChild size="sm" className="h-8 flex-1 gap-1 px-2 text-xs">
            <Link
              to={toStudioHref(card.categoryId, card.index)}
              rel="nofollow"
              aria-label={t`このポーズでスタジオを開く: ${name}`}
            >
              <Sparkles className="size-3.5" aria-hidden="true" />
              {t`スタジオ`}
            </Link>
          </Button>
        </div>
      </div>
    </li>
  )
}

export function PoseCardGrid(props: { children: React.ReactNode }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:gap-3 lg:grid-cols-4 2xl:grid-cols-5">
      {props.children}
    </ul>
  )
}

/** 出典（CC BY の 100STYLE はクレジットと改変した旨を出す） */
export function PoseCredits(props: { credits: PoseCredit[] }) {
  if (props.credits.length === 0) return null
  return (
    <section className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-4 text-muted-foreground text-xs">
      <h2 className="font-semibold text-foreground text-sm">
        <Trans>出典</Trans>
      </h2>
      <p>
        <Trans>
          ポーズは下のモーションキャプチャのデータから、Aipictors
          が3D人形の関節の角度に変換・間引き・分類して作りました（元のデータから改変しています）。サムネも
          Aipictors が描いたものです。
        </Trans>
      </p>
      <ul className="flex flex-col gap-2">
        {props.credits.map((credit) => (
          <li key={credit.name}>
            <a
              href={credit.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-block py-1 font-medium text-foreground underline"
            >
              {credit.name}
            </a>
            {" — "}
            <a
              href={credit.licenseUrl}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-block py-1 underline"
            >
              {credit.license}
            </a>
            {credit.credit && <span className="block">{credit.credit}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
