import { useLingui } from "@lingui/react/macro"
import { EyeOffIcon, ImageIcon, LockIcon, SearchIcon } from "lucide-react"
import { cn } from "~/lib/utils"

export type IllustrationRating = "G" | "R15" | "R18" | "R18G"

const RATING_LABELS: Record<IllustrationRating, string> = {
  G: "",
  R15: "R-15",
  R18: "R-18",
  R18G: "R-18G",
}

const RATING_COLORS: Record<IllustrationRating, string> = {
  G: "from-sky-200 to-emerald-200 dark:from-sky-900 dark:to-emerald-900",
  R15: "from-amber-200 to-orange-200 dark:from-amber-900 dark:to-orange-900",
  R18: "from-pink-200 to-rose-300 dark:from-pink-900 dark:to-rose-900",
  R18G: "from-slate-300 to-red-300 dark:from-slate-800 dark:to-red-950",
}

export const RATING_BADGE_COLORS: Record<IllustrationRating, string> = {
  G: "bg-sky-600",
  R15: "bg-amber-600",
  R18: "bg-pink-600",
  R18G: "bg-red-700",
}

/**
 * 一覧の作品カードの見本（中身は描かず、区分の色だけ）
 */
export function MiniWorkCard(props: {
  rating: IllustrationRating
  isShown: boolean
}) {
  const { t } = useLingui()
  const label =
    props.rating === "G"
      ? t({ message: "全年齢", context: "All Ages" })
      : RATING_LABELS[props.rating]

  if (!props.isShown) {
    return (
      <div className="flex aspect-3/4 flex-col items-center justify-center gap-1 rounded-lg border-2 border-muted-foreground/30 border-dashed text-muted-foreground">
        <EyeOffIcon aria-hidden className="size-4" />
        <span className="font-semibold text-[10px] leading-3">{label}</span>
        <span className="text-[10px] leading-3">{t`出ない`}</span>
      </div>
    )
  }

  return (
    <div
      className={cn(
        "relative flex aspect-3/4 items-center justify-center overflow-hidden rounded-lg bg-linear-to-br shadow-sm",
        RATING_COLORS[props.rating],
      )}
    >
      <ImageIcon aria-hidden className="size-5 text-foreground/25" />
      <span
        className={cn(
          "absolute top-1 left-1 rounded px-1 font-bold text-[9px] text-white leading-4",
          RATING_BADGE_COLORS[props.rating],
        )}
      >
        {label}
      </span>
    </div>
  )
}

/**
 * 「全年齢の表示」「R18の表示」で一覧に出る作品の見本。スイッチを切り替えるとその場で変わる
 */
export function RatingSettingPreview(props: {
  showR15: boolean
  showR18: boolean
  showR18G: boolean
}) {
  const { t } = useLingui()

  return (
    <figure className="space-y-2">
      <figcaption className="font-medium text-muted-foreground text-xs">
        {t`いまの設定だと、一覧にはこう出ます`}
      </figcaption>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-2 rounded-xl border bg-muted/30 p-3">
          <p className="font-semibold text-xs">{t`ふだんの表示（全年齢）`}</p>
          <div className="grid grid-cols-4 gap-1.5">
            <MiniWorkCard rating="G" isShown={true} />
            <MiniWorkCard rating="G" isShown={true} />
            <MiniWorkCard rating="R15" isShown={props.showR15} />
            <MiniWorkCard rating="G" isShown={true} />
          </div>
        </div>
        <div className="relative space-y-2 rounded-xl border bg-muted/30 p-3">
          <p className="font-semibold text-xs">
            {t`ヘッダーで「R18」に切り替えたとき`}
          </p>
          <div
            className={cn(
              "grid grid-cols-4 gap-1.5",
              !props.showR18 && "opacity-30 blur-[1px]",
            )}
          >
            <MiniWorkCard rating="R18" isShown={props.showR18} />
            <MiniWorkCard rating="R18" isShown={props.showR18} />
            <MiniWorkCard
              rating="R18G"
              isShown={props.showR18 && props.showR18G}
            />
            <MiniWorkCard rating="R18" isShown={props.showR18} />
          </div>
          {!props.showR18 && (
            <div className="absolute inset-x-3 top-1/2 flex items-center justify-center gap-1.5 rounded-lg border bg-background/95 px-2 py-1.5 text-center font-medium text-xs shadow-sm">
              <LockIcon aria-hidden className="size-3.5 shrink-0" />
              {t`R18 には切り替えられません`}
            </div>
          )}
        </div>
      </div>
    </figure>
  )
}

/**
 * 年齢区分の早見表（色・名前・中身の目安）
 */
export function RatingLegend() {
  const { t } = useLingui()

  const items: Array<{
    rating: IllustrationRating
    name: string
    text: string
  }> = [
    {
      rating: "G",
      name: t({ message: "全年齢", context: "All Ages" }),
      text: t`性的・暴力的な表現がない作品`,
    },
    {
      rating: "R15",
      name: "R-15",
      text: t`水着・下着・露出の多い衣装など、軽い性的表現`,
    },
    {
      rating: "R18",
      name: "R-18",
      text: t`成人向け（18歳以上）の性的な作品`,
    },
    {
      rating: "R18G",
      name: "R-18G",
      text: t`流血・損壊など、強いグロテスク表現`,
    },
  ]

  return (
    <ul className="grid gap-1.5 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.rating} className="flex items-start gap-2 text-xs">
          <span
            className={cn(
              "mt-0.5 inline-flex w-12 shrink-0 justify-center rounded px-1 font-bold text-[10px] text-white leading-4",
              RATING_BADGE_COLORS[item.rating],
            )}
          >
            {item.name}
          </span>
          <span className="leading-5">{item.text}</span>
        </li>
      ))}
    </ul>
  )
}

/**
 * ヘッダーの「全年齢 / R18」の切り替えの見本
 */
export function HeaderToggleIllustration(props: { isVisible: boolean }) {
  const { t } = useLingui()

  return (
    <div
      aria-hidden
      className="flex max-w-md items-center gap-2 rounded-xl border bg-muted/30 px-3 py-2"
    >
      <span className="size-5 shrink-0 rounded-md bg-primary/70" />
      <span className="flex h-6 min-w-0 flex-1 items-center gap-1 rounded-full border bg-background px-2 text-muted-foreground">
        <SearchIcon className="size-3 shrink-0" />
        <span className="h-1.5 w-10 rounded-full bg-muted-foreground/20" />
      </span>
      {props.isVisible ? (
        <span className="inline-flex shrink-0 rounded-full border bg-background p-0.5 font-medium text-[10px] ring-2 ring-primary/40">
          <span className="rounded-full bg-foreground px-2 py-0.5 text-background">
            {t({ message: "全年齢", context: "All Ages" })}
          </span>
          <span className="px-2 py-0.5 text-muted-foreground">R18</span>
        </span>
      ) : (
        <span className="inline-flex h-6 shrink-0 items-center rounded-full border border-muted-foreground/30 border-dashed px-2 text-[10px] text-muted-foreground">
          {t`出さない`}
        </span>
      )}
      <span className="size-6 shrink-0 rounded-full bg-muted-foreground/25" />
    </div>
  )
}

/**
 * 作品一覧の上の「R-15」スイッチの見本
 */
export function ListToggleIllustration(props: { isVisible: boolean }) {
  const { t } = useLingui()

  return (
    <div
      aria-hidden
      className="max-w-md space-y-2 rounded-xl border bg-muted/30 p-3"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-bold text-xs">
          {t({ message: "新着", context: "New" })}
        </span>
        <span className="flex items-center gap-2">
          {props.isVisible ? (
            <>
              <span className="inline-flex h-6 items-center gap-1 rounded-md border border-amber-500/50 bg-amber-500/10 pr-1 pl-2 font-semibold text-[10px] text-amber-800 ring-2 ring-primary/40 dark:text-amber-300">
                R-15
                <span className="inline-flex h-3 w-5 items-center rounded-full bg-amber-500">
                  <span className="size-2 translate-x-2.5 rounded-full bg-white" />
                </span>
              </span>
              <span className="h-4 w-px bg-border" />
            </>
          ) : (
            <span className="inline-flex h-6 items-center rounded-md border border-muted-foreground/30 border-dashed px-2 text-[10px] text-muted-foreground">
              {t`出さない`}
            </span>
          )}
          <span className="inline-flex h-6 items-center rounded-full border bg-background px-2 text-[10px] text-muted-foreground">
            {t({ message: "表示", context: "Display" })}
          </span>
        </span>
      </div>
      <div className="grid grid-cols-4 gap-1.5">
        <MiniWorkCard rating="G" isShown={true} />
        <MiniWorkCard rating="R15" isShown={true} />
        <MiniWorkCard rating="G" isShown={true} />
        <MiniWorkCard rating="G" isShown={true} />
      </div>
    </div>
  )
}
