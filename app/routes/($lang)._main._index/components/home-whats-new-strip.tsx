import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  ClapperboardIcon,
  Gamepad2Icon,
  GiftIcon,
  HeartHandshakeIcon,
  ScrollTextIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"

/**
 * 新しくできた機能を 1 行で紹介する帯（トップの「おすすめ作品」の下）。
 * トップは作品を見る場所なので（見る人 8：作る人 2）、作品より上には置かず、細い 1 行にして閉じられるようにする
 */

type Item = {
  key: string
  to: string
  label: string
  note: string
  icon: typeof BoxIcon
  tone: string
}

/** 中身を変えたら版を上げる（閉じた人にもまた出す） */
const dismissKey = "home-whats-new-dismissed"
const version = "2027-01-01"

export function HomeWhatsNewStrip() {
  const { t } = useLingui()
  const [isHidden, setIsHidden] = useState(false)

  useEffect(() => {
    if (localStorage.getItem(dismissKey) === version) setIsHidden(true)
  }, [])

  if (isHidden) return null

  const items: Item[] = [
    {
      key: "omikuji",
      to: "/omikuji",
      label: t`毎日おみくじ`,
      note: t`1日1回コインがもらえる`,
      icon: ScrollTextIcon,
      tone: "from-red-500 to-rose-600",
    },
    {
      key: "video",
      to: "/video-generation",
      label: t`動画生成`,
      note: t`イラストが動く`,
      icon: ClapperboardIcon,
      tone: "from-sky-500 to-indigo-500",
    },
    {
      key: "studio",
      to: "/generation/studio",
      label: t`3Dスタジオ`,
      note: t`人形で構図づくり`,
      icon: BoxIcon,
      tone: "from-fuchsia-500 to-violet-500",
    },
    {
      key: "run",
      to: "/pictor-chan/run",
      label: t`ぴくたーちゃんラン`,
      note: t`3Dランゲーム`,
      icon: Gamepad2Icon,
      tone: "from-amber-400 to-orange-500",
    },
    {
      key: "gacha",
      to: "/gacha",
      label: t`スペシャル枠ガチャ`,
      note: t`限定の枠が当たる`,
      icon: GiftIcon,
      tone: "from-rose-400 to-pink-500",
    },
  ]

  return (
    <section
      aria-label={t`新しくできたこと`}
      data-testid="home-whats-new-strip"
      className="flex items-center gap-2"
    >
      <h2 className="hidden shrink-0 font-semibold text-muted-foreground text-xs 2xl:block">
        {t`新しくできたこと`}
      </h2>
      <div className="-mx-4 flex min-w-0 flex-1 snap-x gap-2 overflow-x-auto px-4 py-0.5 md:mx-0 md:px-0">
        {items.map((item) => (
          <Link
            key={item.key}
            to={item.to}
            className="flex shrink-0 snap-start items-center gap-2 rounded-full border bg-card py-1 pr-3 pl-1 shadow-sm transition-colors hover:bg-muted/60"
          >
            <span
              className={cn(
                "flex size-7 items-center justify-center rounded-full bg-gradient-to-br text-white",
                item.tone,
              )}
            >
              <item.icon className="size-4" />
            </span>
            <span className="font-semibold text-xs">{item.label}</span>
            <span className="hidden text-[11px] text-muted-foreground 2xl:inline">
              {item.note}
            </span>
          </Link>
        ))}
        {/* マナーの話は「禁止事項」の雰囲気にせず、最後にやわらかく置く */}
        <Link
          to="/guides/enjoy-together"
          className="flex shrink-0 snap-start items-center gap-1.5 rounded-full border border-emerald-300/70 border-dashed bg-emerald-50/70 py-1 pr-3 pl-2 text-emerald-800 transition-colors hover:bg-emerald-50 dark:border-emerald-800 dark:bg-emerald-950/30 dark:text-emerald-200"
        >
          <HeartHandshakeIcon className="size-4" />
          <span className="text-xs">{t`みんなが楽しく使うために`}</span>
        </Link>
      </div>
      <button
        type="button"
        onClick={() => {
          localStorage.setItem(dismissKey, version)
          setIsHidden(true)
        }}
        aria-label={t`新しくできたことの紹介を閉じる`}
        title={t`閉じる（新しい機能が増えたらまた出ます）`}
        className="flex size-7 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
      >
        <XIcon className="size-3.5" />
      </button>
    </section>
  )
}
