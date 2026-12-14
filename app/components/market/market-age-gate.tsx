import { useLingui } from "@lingui/react/macro"
import { useEffect, useId, useState, useSyncExternalStore } from "react"
import { Button } from "~/components/ui/button"
import {
  AGE_CONFIRMED_KEY,
  AGE_CONFIRMED_SESSION_KEY,
  notifyAgeConfirmed,
  writeMarketRatingMode,
} from "~/components/market/market-mode"

/** 「いいえ」と答えた（全年齢だけで見る）ことの記憶 */
const DECLINED_KEY = "aipictors.marketAgeDeclined"
const GATE_ID = "market-age-gate"

const readAnswered = () => {
  try {
    return (
      localStorage.getItem(AGE_CONFIRMED_KEY) === "true" ||
      sessionStorage.getItem(AGE_CONFIRMED_SESSION_KEY) === "true" ||
      localStorage.getItem(DECLINED_KEY) === "true"
    )
  } catch {
    return false
  }
}

const subscribe = (onChange: () => void) => {
  window.addEventListener("storage", onChange)
  window.addEventListener("aipictors:market-rating", onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener("aipictors:market-rating", onChange)
  }
}

/**
 * 確認済みの人に一瞬も画面を見せないよう、描画の前に隠す。JavaScript の読み込みが終わる前に押しても通れるようにする
 */
const gateScript = `(function(){var g=document.getElementById("${GATE_ID}");if(!g)return;var h=function(){g.style.display="none";document.documentElement.style.overflow=""};try{if(localStorage.getItem("${AGE_CONFIRMED_KEY}")==="true"||sessionStorage.getItem("${AGE_CONFIRMED_SESSION_KEY}")==="true"||localStorage.getItem("${DECLINED_KEY}")==="true"){h();return}}catch(_){}document.documentElement.style.overflow="hidden";var y=g.querySelector("[data-age-yes]");if(y)y.addEventListener("click",function(){try{var r=g.querySelector("[data-age-remember]");if(!r||r.checked)localStorage.setItem("${AGE_CONFIRMED_KEY}","true");else sessionStorage.setItem("${AGE_CONFIRMED_SESSION_KEY}","true");localStorage.setItem("aipictors.marketRating","all")}catch(_){}h()});g.querySelectorAll("[data-age-no],[data-age-safe]").forEach(function(n){n.addEventListener("click",function(){try{localStorage.setItem("${DECLINED_KEY}","true");localStorage.setItem("aipictors.marketRating","safe")}catch(_){}h()})})})()`

/**
 * マーケットの年齢確認。最初に開いたときに出し、「はい」なら R-18 の商品も最初から出す。「いいえ」なら全年齢だけにする
 */
export function MarketAgeGate() {
  const { t } = useLingui()
  const rememberId = useId()
  const [remember, setRemember] = useState(true)
  const answered = useSyncExternalStore(subscribe, readAnswered, () => false)

  useEffect(() => {
    if (answered) document.documentElement.style.overflow = ""
  }, [answered])

  if (answered) return null

  const onYes = () => {
    try {
      if (remember) localStorage.setItem(AGE_CONFIRMED_KEY, "true")
      else sessionStorage.setItem(AGE_CONFIRMED_SESSION_KEY, "true")
    } catch {
      // 保存できない環境では、次のページでもう一度確認する
    }
    writeMarketRatingMode("all")
    notifyAgeConfirmed()
  }

  const onNo = () => {
    try {
      localStorage.setItem(DECLINED_KEY, "true")
    } catch {
      // 同上
    }
    writeMarketRatingMode("safe")
    notifyAgeConfirmed()
  }

  return (
    <>
      <div
        id={GATE_ID}
        role="dialog"
        aria-modal="true"
        aria-labelledby={`${GATE_ID}-title`}
        className="fixed inset-0 z-[100] flex items-center justify-center bg-background/95 p-4 backdrop-blur"
        suppressHydrationWarning
      >
        <div className="w-full max-w-sm space-y-4 rounded-xl border bg-card p-6 text-card-foreground shadow-lg">
          <p className="font-bold text-muted-foreground text-sm">
            Aipictors {t`マーケット`}
          </p>
          <p id={`${GATE_ID}-title`} className="font-bold text-lg">
            {t`年齢の確認`}
          </p>
          <div className="space-y-2 text-sm">
            <p className="text-muted-foreground">
              {t`AIで作ったイラスト・マンガなどを、プレミアムコインで売り買いできるマーケットです。`}
            </p>
            <p>{t`18歳以上向けの商品を含みます。あなたは18歳以上ですか？`}</p>
          </div>
          <label
            htmlFor={rememberId}
            className="flex items-center gap-2 text-muted-foreground text-xs"
          >
            <input
              id={rememberId}
              type="checkbox"
              data-age-remember=""
              checked={remember}
              onChange={(event) => setRemember(event.target.checked)}
              className="size-4 rounded border-input"
            />
            {t`次回から確認しない`}
          </label>
          <div className="flex flex-col items-center gap-3">
            <Button
              type="button"
              data-age-yes=""
              className="h-12 w-full font-bold text-base"
              onClick={onYes}
            >
              {t`はい（18歳以上）`}
            </Button>
            <button
              type="button"
              data-age-no=""
              onClick={onNo}
              className="inline-flex min-h-11 items-center px-3 text-muted-foreground text-sm underline-offset-4 hover:underline"
            >
              {t`いいえ（全年齢の商品だけ見る）`}
            </button>
          </div>
          {/* 18 歳以上でも、R-18 を出さずに見たい人向け（控えめに） */}
          <div className="border-t pt-3 text-center">
            <button
              type="button"
              data-age-safe=""
              onClick={onNo}
              className="inline-flex min-h-6 items-center text-muted-foreground text-xs underline underline-offset-2 hover:text-foreground"
            >
              {t`全年齢の商品のみ表示する`}
            </button>
            <p className="mt-1 text-[11px] text-muted-foreground">
              {t`あとから右上の「すべて / 全年齢」で切り替えられます`}
            </p>
          </div>
        </div>
      </div>
      <script
        // biome-ignore lint/security/noDangerouslySetInnerHtml: 固定の短いスクリプト
        dangerouslySetInnerHTML={{ __html: gateScript }}
      />
    </>
  )
}
