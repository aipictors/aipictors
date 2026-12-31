import { useLingui } from "@lingui/react/macro"
import { Volume2Icon, VolumeXIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { ConfettiBurst } from "~/components/confetti-burst"
import { LoginDialogButton } from "~/components/login-dialog-button"
import {
  OMIKUJI_FORTUNES,
  OMIKUJI_IMAGE_ORIGIN,
  type OmikujiDraw,
  toOmikujiFortuneId,
} from "~/components/omikuji/omikuji-fortunes"
import { OmikujiResultCard } from "~/components/omikuji/omikuji-result-card"
import {
  type OmikujiShare,
  toOmikujiShareKey,
  toXIntentUrl,
} from "~/components/omikuji/omikuji-share"
import { omikujiSound } from "~/components/omikuji/omikuji-sound"
import { OmikujiTree } from "~/components/omikuji/omikuji-tree"
import { Button } from "~/components/ui/button"
import { AuthContext } from "~/contexts/auth-context"
import { useLocale } from "~/hooks/use-locale"
import { toLocalePathname } from "~/lib/app/locale-router"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import type {
  OmikujiDrawResult,
  OmikujiStatus,
} from "~/routes/api.omikuji/route"

const SHAKE_SECONDS = 1.8

const callOmikuji = async <T,>(intent: "status" | "draw"): Promise<T> => {
  const response = await fetch("/api/omikuji", {
    method: "POST",
    headers: await getViewerRequestHeaders({ includeJsonContentType: true }),
    body: JSON.stringify({ intent }),
  })
  const json = (await response.json()) as { data: T | null }
  if (!response.ok || json.data === null) throw new Error("omikuji failed")
  return json.data
}

const ctaClassName =
  "h-14 w-full max-w-sm rounded-full bg-red-700 font-black text-lg text-white shadow-lg hover:bg-red-800"

/** 毎日のおみくじ。shared はシェアされた結果のページから開いたとき */
export function OmikujiPage(props: { shared?: OmikujiShare }) {
  const { t, i18n } = useLingui()
  const auth = useContext(AuthContext)
  const locale = useLocale()
  const [status, setStatus] = useState<OmikujiStatus | null>(null)
  const [draw, setDraw] = useState<OmikujiDraw | null>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [isJustDrawn, setIsJustDrawn] = useState(false)
  const [hasError, setHasError] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const heroRef = useRef<HTMLImageElement>(null)

  useEffect(() => setIsMuted(omikujiSound.isMuted()), [])

  const load = async () => {
    setHasError(false)
    try {
      const next = await callOmikuji<OmikujiStatus>("status")
      setStatus(next)
      setDraw(next.today)
    } catch {
      setHasError(true)
    }
  }
  const loadRef = useRef(load)
  loadRef.current = load

  useEffect(() => {
    setStatus(null)
    setDraw(null)
    if (auth.isLoggedIn) void loadRef.current()
  }, [auth.isLoggedIn, auth.userId])

  const onDraw = async () => {
    if (isDrawing) return
    setIsDrawing(true)
    setHasError(false)
    omikujiSound.shake(SHAKE_SECONDS)
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      heroRef.current?.animate(
        [
          { transform: "rotate(0) scale(1.03)" },
          { transform: "rotate(-1.6deg) translateY(-6px) scale(1.03)" },
          { transform: "rotate(1.6deg) translateY(4px) scale(1.03)" },
          { transform: "rotate(0) scale(1.03)" },
        ],
        { duration: 180, iterations: (SHAKE_SECONDS * 1000) / 180 },
      )
    }
    try {
      const [result] = await Promise.all([
        callOmikuji<OmikujiDrawResult>("draw"),
        new Promise((resolve) => setTimeout(resolve, SHAKE_SECONDS * 1000)),
      ])
      setDraw(result.draw)
      setIsJustDrawn(true)
      setStatus((current) =>
        current === null || !result.isNew
          ? current
          : { ...current, recent: [result.draw, ...current.recent] },
      )
      omikujiSound.reveal(result.draw.fortune === "daikichi")
    } catch {
      setHasError(true)
    } finally {
      setIsDrawing(false)
    }
  }

  const toggleMuted = () => {
    omikujiSound.setMuted(!isMuted)
    setIsMuted(!isMuted)
  }

  const toShareUrl = (result: OmikujiDraw) => {
    const share = {
      fortune: toOmikujiFortuneId(result.fortune),
      drawNumber: result.drawNumber,
    }
    const name = i18n._(OMIKUJI_FORTUNES[share.fortune].name)
    const drawNumber = share.drawNumber
    const text = t`【${drawNumber}日目】Aipictorsのおみくじの結果は「${name}」でした！`
    return toXIntentUrl(
      `${text}\n#Aipictorsおみくじ #ぴくたーちゃん`,
      `https://www.aipictors.com${toLocalePathname(locale, `/omikuji/${toOmikujiShareKey(share)}`)}`,
    )
  }

  const SoundIcon = isMuted ? VolumeXIcon : Volume2Icon
  const guarantee = status?.guarantee ?? 5
  const ttlDays = status?.coinTtlDays ?? 7

  return (
    <div className="mx-auto w-full max-w-2xl space-y-6 pb-10">
      {isJustDrawn && draw?.fortune === "daikichi" && <ConfettiBurst />}
      <header className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-black text-2xl md:text-3xl">{t`毎日おみくじ`}</h1>
          <p className="text-muted-foreground text-sm">
            {t`1日1回、ぴくたーちゃんと運だめし。結果に応じてフリーコインがもらえます。`}
          </p>
        </div>
        <Button
          variant="outline"
          size="icon"
          aria-label={isMuted ? t`音を出す` : t`音を消す`}
          onClick={toggleMuted}
          className="shrink-0 rounded-full"
        >
          <SoundIcon aria-hidden className="size-4" />
        </Button>
      </header>

      {props.shared && draw === null && (
        <OmikujiResultCard
          fortune={props.shared.fortune}
          drawNumber={props.shared.drawNumber}
        />
      )}

      {draw === null ? (
        <section className="space-y-5 text-center">
          <div className="overflow-hidden rounded-3xl shadow-xl">
            <img
              ref={heroRef}
              src={`${OMIKUJI_IMAGE_ORIGIN}/miko-2.webp`}
              alt={t`おみくじの箱を持ったぴくたーちゃん`}
              width={1280}
              height={960}
              className="aspect-[4/3] w-full scale-[1.03] object-cover"
            />
          </div>
          {auth.isNotLoggedIn ? (
            <LoginDialogButton
              label={t`ログインしておみくじを引く`}
              className={ctaClassName}
            />
          ) : status?.enabled === false ? (
            <p>{t`おみくじはお休み中です。`}</p>
          ) : (
            <Button
              onClick={hasError && status === null ? load : onDraw}
              disabled={isDrawing || (status === null && !hasError)}
              className={ctaClassName}
            >
              {isDrawing
                ? t`ガラガラ…`
                : hasError && status === null
                  ? t`もう一度読み込む`
                  : t`おみくじを引く`}
            </Button>
          )}
          {hasError && (
            <p role="alert" className="text-destructive text-sm">
              {t`うまくいきませんでした。少し待ってからもう一度お試しください。`}
            </p>
          )}
        </section>
      ) : (
        <section aria-live="polite" className="space-y-4 text-center">
          <OmikujiResultCard
            fortune={toOmikujiFortuneId(draw.fortune)}
            drawNumber={draw.drawNumber}
            coins={draw.coins}
            className={
              isJustDrawn
                ? "zoom-in-75 fade-in animate-in duration-500 motion-reduce:animate-none"
                : undefined
            }
          />
          <Button
            asChild
            className="h-12 w-full max-w-sm rounded-full bg-black font-bold text-white hover:bg-black/85 dark:border"
          >
            <a href={toShareUrl(draw)} target="_blank" rel="noreferrer">
              {t`結果をXにポストする`}
            </a>
          </Button>
          <p className="text-muted-foreground text-sm">
            {t`次のおみくじは、日本時間の0時から引けます。`}
          </p>
        </section>
      )}

      <OmikujiTree draws={status?.recent ?? []} />

      <section className="space-y-3 rounded-2xl border p-4 text-sm">
        <h2 className="font-bold">{t`おみくじの特典`}</h2>
        {status !== null && (
          <ul className="grid grid-cols-3 gap-2">
            {status.rewards.map((reward) => (
              <li
                key={reward.fortune}
                className="flex justify-between rounded-lg bg-muted px-3 py-2"
              >
                <span>
                  {i18n._(
                    OMIKUJI_FORTUNES[toOmikujiFortuneId(reward.fortune)].name,
                  )}
                </span>
                <b>+{reward.coins}</b>
              </li>
            ))}
          </ul>
        )}
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
          <li>{t`特典はフリーコインです。もらった日から${ttlDays}日間使えます。`}</li>
          <li>{t`${guarantee}回引くうちに、必ず1回は大吉が出ます。`}</li>
          <li>{t`同じ回線から何人も引いたときは、特典が付かないことがあります。`}</li>
        </ul>
      </section>
    </div>
  )
}
