import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import { UserRoundIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"
import {
  getPlanSpec,
  type PlanKey,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"

type Frame = {
  /** public/avatar-frames/deco の画像の名前 */
  file: string
  label: MessageDescriptor
}

const groups: { plan: Exclude<PlanKey, "FREE">; frames: Frame[] }[] = [
  {
    plan: "LITE",
    frames: [
      { file: "plan-lite-silver", label: msg`銀細工の輪` },
      {
        file: "plan-lite-rose",
        label: msg`ローズゴールドの小枝`,
      },
    ],
  },
  {
    plan: "STANDARD",
    frames: [
      { file: "plan-standard-laurel", label: msg`黄金の月桂冠` },
      {
        file: "plan-standard-sapphire",
        label: msg`蒼玉の金環`,
      },
    ],
  },
  {
    plan: "PREMIUM",
    frames: [
      {
        file: "plan-premium-crown",
        label: msg`白金とダイヤの王冠`,
      },
      {
        file: "plan-premium-aurora",
        label: msg`極光の星冠`,
      },
      {
        file: "plan-premium-noir",
        label: msg`漆黒と黄金の王冠`,
      },
    ],
  },
]

/** 動かすのはプレミアムの 1 つだけ（動く絵は 600KB ほどあるので、画面に入ってから読む） */
const ANIMATED_FILE = "plan-premium-crown"

/**
 * プラン限定のアイコン枠の見本
 */
export function PlusFrameShowcase() {
  const { t: tl, i18n } = useLingui()
  const isDefaultLocale = i18n.locale === DEFAULT_LOCALE
  const authContext = useContext(AuthContext)
  const ref = useRef<HTMLElement>(null)
  const [isInView, setIsInView] = useState(false)

  useEffect(() => {
    const element = ref.current
    if (element === null || typeof IntersectionObserver === "undefined") return
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setIsInView(true)
        observer.disconnect()
      }
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  return (
    <section ref={ref} className="space-y-4">
      <div className="space-y-1">
        <h2 className="font-bold text-xl md:text-2xl">
          {tl`プラン限定のアイコン枠`}
        </h2>
        <p className="text-muted-foreground text-sm">
          {tl`プロフィールやコメントのアイコンを飾れます。上のプランほど豪華な枠が増え、下のプランの枠もすべて使えます。`}
        </p>
      </div>
      <div className="grid gap-3 md:grid-cols-[2fr_2fr_3fr]">
        {groups.map((group) => {
          const spec = getPlanSpec(group.plan)
          const isPremium = group.plan === "PREMIUM"
          return (
            <div
              key={group.plan}
              className={cn(
                "rounded-2xl border bg-card p-4",
                isPremium &&
                  "border-amber-400/60 bg-gradient-to-br from-amber-500/10 via-card to-violet-500/10",
              )}
            >
              <p className="flex items-baseline justify-between gap-2">
                <span className="font-bold text-sm">
                  {isDefaultLocale ? spec.name : spec.enName}
                </span>
                <span className="text-muted-foreground text-xs tabular-nums">
                  {tl`限定 ${group.frames.length}種・合わせて ${spec.avatarFrames}種`}
                </span>
              </p>
              <ul className="mt-2 flex justify-around gap-1">
                {group.frames.map((frame) => (
                  <li
                    key={frame.file}
                    className="flex min-w-0 flex-1 flex-col items-center gap-1 text-center"
                  >
                    {/* 装飾がアイコンの外にはみ出すぶんの余白 */}
                    <span className="flex size-24 items-center justify-center">
                      <span className="relative inline-flex size-16 shrink-0 rounded-full">
                        <span className="flex h-full w-full items-center justify-center overflow-hidden rounded-full bg-gradient-to-br from-violet-200 to-sky-200 dark:from-violet-900 dark:to-sky-900">
                          {authContext.avatarPhotoURL ? (
                            <img
                              alt=""
                              className="h-full w-full object-cover"
                              decoding="async"
                              loading="lazy"
                              src={authContext.avatarPhotoURL}
                            />
                          ) : (
                            <UserRoundIcon className="size-9 text-white/90" />
                          )}
                        </span>
                        <picture>
                          {isInView && frame.file === ANIMATED_FILE && (
                            <source
                              media="(prefers-reduced-motion: no-preference)"
                              srcSet={`/avatar-frames/deco/${frame.file}.anim.webp?v=1`}
                            />
                          )}
                          <img
                            alt=""
                            aria-hidden
                            className="pointer-events-none absolute top-1/2 left-1/2 h-[148.4%] w-[148.4%] max-w-none -translate-x-1/2 -translate-y-1/2"
                            decoding="async"
                            height={95}
                            loading="lazy"
                            src={`/avatar-frames/deco/${frame.file}.webp?v=1`}
                            width={95}
                          />
                        </picture>
                      </span>
                    </span>
                    <span className="line-clamp-2 text-xs leading-4">
                      {i18n._(frame.label)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
      <p className="text-muted-foreground text-xs">
        {tl`加入後は `}
        <Link className="underline underline-offset-2" to="/settings/profile">
          {tl`プロフィールの設定`}
        </Link>
        {tl` の「枠を選ぶ」から選べます。解約すると枠は表示されなくなります。`}
      </p>
    </section>
  )
}
