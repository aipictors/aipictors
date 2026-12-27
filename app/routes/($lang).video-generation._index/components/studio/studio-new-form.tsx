import { useLingui } from "@lingui/react/macro"
import {
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
  ClapperboardIcon,
  ClockIcon,
  DicesIcon,
  FilmIcon,
  ImageIcon,
  LayersIcon,
  LinkIcon,
  Loader2Icon,
  NotebookPenIcon,
  RectangleHorizontalIcon,
  Settings2Icon,
  SparklesIcon,
} from "lucide-react"
import { type ReactNode, useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import { StudioProgress } from "~/routes/($lang).video-generation._index/components/studio/studio-progress"
import { VideoCharacterField } from "~/routes/($lang).video-generation._index/components/video-character-field"
import { analyzeMusicFile } from "~/routes/($lang).video-generation._index/utils/estimate-bpm"
import {
  listVideoCharacters,
  toCharacterLine,
  type VideoCharacter,
} from "~/routes/($lang).video-generation._index/utils/video-characters-api"
import {
  etaMinutes,
  type StudioAspect,
  type StudioEngine,
  type StudioGenre,
  type StudioQuality,
  type StudioTransition,
  type StudioUsage,
  studioCoinsPerSec,
  studioEtaSec,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"
import { scriptProgress } from "~/routes/($lang).video-generation._index/utils/video-studio-progress"
import type { VideoH3Model } from "~/routes/($lang).video-generation._index/components/video-settings"

export type StudioNewInput = {
  /** "h3:dasiwa" / "h3:official" = Studio の本体を DaSiWa / 公式にする（印なしは既定の Singularity。api が settings.h3Model にする） */
  engine: StudioEngine | "h3:dasiwa" | "h3:official"
  theme: string
  characters: string
  totalSec: number
  sceneSec: number
  aspect: StudioAspect
  quality: StudioQuality
  genre: StudioGenre
  transition: StudioTransition
  /** 音楽ダンス動画（曲に合わせて振り付け、結合で曲を重ねる） */
  dance: boolean
  musicFile: File | null
  bpm: number
  musicDurationSec: number | null
  /** NSFW（18 歳以上の作品） */
  nsfw: boolean
  /** シーンをつなげる（前のシーンの続きから順に作って、つなぎ目のない 1 本にする。Studio だけ） */
  seamless: boolean
}

/** 登場人物の登録の元にできる履歴の画像と、ファイルのアップロード（動画の画面から渡す） */
export type CharacterSources = {
  videoImageUrls: string[]
  storyImageUrls: string[]
  uploadImage: (file: File) => Promise<string | null>
}

type Props = {
  characterSources?: CharacterSources
  usage: StudioUsage
  isSubmitting: boolean
  /** 1 枚の絵のコイン（画風・縦横で変わる。モデルが分からなければ null） */
  imageCoinsFor: (genre: StudioGenre, aspect: StudioAspect) => number | null
  onSubmit: (input: StudioNewInput) => void
  /** 右の列の下に出すもの（これまでの作品） */
  aside?: ReactNode
}

const ASPECTS: StudioAspect[] = [
  "16:9",
  "9:16",
  "1:1",
  "4:3",
  "3:4",
  "3:2",
  "2:3",
]

/** 全体の長さからシーン数（サーバーと同じ計算） */
export const studioSceneCount = (
  totalSec: number,
  sceneSec: number,
  maxScenes: number,
) => Math.min(maxScenes, Math.max(2, Math.round(totalSec / sceneSec)))

function Chips<T extends string | number>(props: {
  value: T
  items: { value: T; label: string }[]
  onChange: (value: T) => void
  testId?: string
}) {
  return (
    <div className="flex flex-wrap gap-1.5" data-testid={props.testId}>
      {props.items.map((item) => (
        <button
          key={String(item.value)}
          type="button"
          aria-pressed={item.value === props.value}
          onClick={() => props.onChange(item.value)}
          className={cn(
            "rounded-full border px-3 py-1.5 text-sm transition-colors",
            item.value === props.value
              ? "border-transparent bg-gradient-to-r from-fuchsia-500 to-violet-500 font-semibold text-white"
              : "bg-background text-muted-foreground hover:text-foreground",
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  )
}

/**
 * 長い動画: 新しく作る（テーマ・長さ・画風など → 脚本を作る）
 */
export function StudioNewForm(props: Props) {
  const { t } = useLingui()
  const [theme, setTheme] = useState("")
  const [characters, setCharacters] = useState("")
  // 登録した人物（プリセット）。選んだ人物の見た目の説明が、登場人物に入る
  const [savedCharacters, setSavedCharacters] = useState<VideoCharacter[]>([])
  const [savedIds, setSavedIds] = useState<string[]>([])
  useEffect(() => {
    void listVideoCharacters().then((result) => {
      if (result.ok) setSavedCharacters(result.data)
    })
  }, [])
  const [totalSec, setTotalSec] = useState(60)
  const [sceneSecChoice, setSceneSec] = useState(5)
  const [aspect, setAspect] = useState<StudioAspect>("16:9")
  const [quality, setQuality] = useState<StudioQuality>("pro")
  const [engine, setEngine] = useState<StudioEngine>(
    props.usage.h3Available ? "h3" : "grok",
  )
  const isH3 = engine === "h3" && props.usage.h3Available === true
  // Studio の本体（Singularity / 公式 / DaSiWa。コインは同じ）
  const [h3Model, setH3Model] = useState<VideoH3Model>("singularity")
  const [genre, setGenre] = useState<StudioGenre>("illustration")
  const [transition, setTransition] = useState<StudioTransition>("fade")
  const [dance, setDance] = useState(false)
  const [nsfw, setNsfw] = useState(false)
  const [seamlessOn, setSeamlessOn] = useState(false)
  // シーンをつなげるは Studio（標準）を選んでいて、使える人だけ
  const canSeamless = props.usage.seamlessAvailable === true && isH3
  const seamless = canSeamless && seamlessOn
  // つなげるときは 1 シーン 5 秒に固定（続きの窓は 5 秒だけ。10 秒の窓は GPU が時間切れになる）
  const sceneSec = seamless ? 5 : sceneSecChoice
  // NSFW のトグルは全年齢の表示のときも出す（押すと 18 歳以上かを確かめる）
  const canNsfw = props.usage.nsfwAvailable === true
  const [musicFile, setMusicFile] = useState<File | null>(null)
  const [bpm, setBpm] = useState(120)
  const [musicSec, setMusicSec] = useState<number | null>(null)
  const [musicError, setMusicError] = useState<string | null>(null)
  const [isAnalyzing, setIsAnalyzing] = useState(false)

  const pickMusic = async (file: File | null) => {
    setMusicFile(null)
    setMusicError(null)
    if (!file) return
    if (file.size > 8 * 1024 * 1024) {
      setMusicError(t`曲のファイルは 8MB までです`)
      return
    }
    setIsAnalyzing(true)
    try {
      const info = await analyzeMusicFile(file)
      setMusicFile(file)
      setMusicSec(info.durationSec)
      if (info.bpm) setBpm(info.bpm)
    } catch {
      setMusicError(t`曲を読み込めませんでした（mp3 / m4a / wav / ogg）`)
    } finally {
      setIsAnalyzing(false)
    }
  }
  const [isDetailOpen, setIsDetailOpen] = useState(false)

  const totals = props.usage.totalSecs.filter(
    (sec) => sec / sceneSec <= props.usage.maxScenes,
  )
  // ダンス動画は曲の長さ（上限は全体の長さの最大）でシーン数を決める
  const danceSec =
    musicSec !== null
      ? Math.min(Math.max(...props.usage.totalSecs), musicSec)
      : null
  const scenes =
    dance && danceSec !== null
      ? Math.min(
          props.usage.maxScenes,
          Math.max(2, Math.ceil(danceSec / sceneSec)),
        )
      : studioSceneCount(totalSec, sceneSec, props.usage.maxScenes)
  // サブスクの毎月の無料（秒）で作れるシーンは、動画のコインがかからない
  const freeSecLeft = props.usage.freeSecLeftThisMonth ?? 0
  const freeScenes = Math.min(scenes, Math.floor(freeSecLeft / sceneSec))
  // Studio（H3）は最初と最後の絵を固定する作り方で、標準の値段
  const coinsPerSec = studioCoinsPerSec(props.usage, {
    isH3,
    quality,
    seamless,
  })
  const videoCoins = (scenes - freeScenes) * sceneSec * coinsPerSec
  // 完成までの目安（秒。サーバーの表から。つなげるときは直列で長い）
  const etaSec = studioEtaSec(props.usage, seamless, sceneSec, scenes)
  const etaMin = etaSec === null ? null : etaMinutes(etaSec)
  const imageCoins = props.imageCoinsFor(genre, aspect)
  // 高品質は 1 シーンに最初と最後の 2 枚
  const frames = isH3 || quality === "pro" ? scenes * 2 : scenes
  const llmLeft = Math.max(
    0,
    props.usage.llmPerDay - (props.usage.llmUsedToday ?? 0),
  )
  const mainAspects: { value: StudioAspect; label: string; hint: string }[] = [
    { value: "16:9", label: t`横長`, hint: t`YouTube向け` },
    { value: "9:16", label: t`縦長`, hint: t`Shorts向け` },
    { value: "1:1", label: t`正方形`, hint: t`SNS向け` },
  ]
  const otherAspects = ASPECTS.filter(
    (value) => !mainAspects.some((item) => item.value === value),
  )
  const themeExamples = [
    t`星が降る夜、少女と黒猫が不思議な街を旅する`,
    t`雨の日に傘を忘れた女の子が、黒猫に連れられて不思議な喫茶店にたどり着く`,
    t`夏祭りの夜、迷子の狐の子を神社まで送り届ける`,
    t`ロボットの少年がはじめて海を見に行く一日`,
    t`雪の朝、ひとりの魔法使い見習いが初めての魔法に挑戦する`,
  ]
  const isReady = theme.trim().length >= 2 && llmLeft > 0

  return (
    <div
      className="grid gap-4 lg:grid-cols-[minmax(0,400px)_minmax(0,1fr)]"
      data-testid="studio-new-form"
    >
      {/* 左: 入力 */}
      <section className="flex flex-col gap-5 rounded-3xl border bg-card p-4 shadow-sm md:p-5">
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-violet-100 via-fuchsia-50 to-violet-50 p-4 dark:from-violet-950/70 dark:via-fuchsia-950/40 dark:to-violet-950/40">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-white text-violet-600 shadow-sm dark:bg-violet-900 dark:text-violet-100">
              <ClapperboardIcon className="size-6" />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-lg leading-tight">{t`ストーリー動画`}</p>
              <p className="mt-0.5 text-muted-foreground text-xs">
                {t`アイデアから脚本・シーン・動画を作成します。`}
              </p>
            </div>
          </div>
          <FilmIcon
            aria-hidden
            className="-right-3 -bottom-4 absolute size-20 rotate-[-18deg] text-violet-300/40"
          />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="studio-theme"
              className="flex items-center gap-1.5 font-bold text-sm"
            >
              <NotebookPenIcon className="size-4 text-violet-600" />
              {t`テーマ・あらすじ`}
            </label>
            <button
              type="button"
              onClick={() => {
                const others = themeExamples.filter((item) => item !== theme)
                setTheme(
                  others[Math.floor(Math.random() * others.length)] ?? theme,
                )
              }}
              className="flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold text-violet-700 text-xs transition-colors hover:bg-violet-50 dark:text-violet-200 dark:hover:bg-violet-950"
              data-testid="studio-theme-random"
            >
              <DicesIcon className="size-3.5" />
              {t`おまかせで考える`}
            </button>
          </div>
          <div className="relative">
            <Textarea
              id="studio-theme"
              value={theme}
              rows={4}
              maxLength={1000}
              onChange={(event) => setTheme(event.target.value)}
              placeholder={t`例: 雨の日に傘を忘れた女の子が、黒猫に連れられて不思議な喫茶店にたどり着く`}
              className="resize-none rounded-xl pb-6"
              data-testid="studio-theme"
            />
            <span className="pointer-events-none absolute right-3 bottom-2 text-muted-foreground text-xs">
              {theme.length} / 1000
            </span>
          </div>
        </div>

        <div className={cn("flex flex-col gap-2", dance && "hidden")}>
          <span className="flex items-center gap-1.5 font-bold text-sm">
            <ClockIcon className="size-4 text-violet-600" />
            {t`動画の長さ`}
          </span>
          <div className="grid grid-cols-4 gap-2" data-testid="studio-total">
            {totals.map((sec) => {
              const selected = sec === totalSec
              return (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setTotalSec(sec)}
                  className={cn(
                    "flex h-10 items-center justify-center gap-1 rounded-xl border font-semibold text-sm transition-colors",
                    selected
                      ? "border-transparent bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white shadow-sm"
                      : "bg-background text-muted-foreground hover:text-foreground",
                  )}
                >
                  {selected && <CheckIcon className="size-3.5" />}
                  {t`${sec}秒`}
                </button>
              )
            })}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <span className="flex items-center gap-1.5 font-bold text-sm">
            <RectangleHorizontalIcon className="size-4 text-violet-600" />
            {t`アスペクト比`}
          </span>
          <div className="grid grid-cols-3 gap-2">
            {mainAspects.map((item) => {
              const selected = item.value === aspect
              const [w, h] = item.value.split(":").map(Number)
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setAspect(item.value)}
                  className={cn(
                    "relative flex flex-col items-center gap-1 rounded-2xl border px-1 py-3 transition-colors",
                    selected
                      ? "border-violet-500 bg-violet-50 ring-1 ring-violet-500 dark:bg-violet-950/50"
                      : "bg-background hover:border-violet-300",
                  )}
                >
                  {selected && (
                    <span className="absolute top-1.5 right-1.5 flex size-5 items-center justify-center rounded-full bg-violet-600 text-white">
                      <CheckIcon className="size-3" />
                    </span>
                  )}
                  <span className="flex h-8 items-center">
                    <span
                      aria-hidden
                      className="rounded-[4px] border-2 border-current text-muted-foreground"
                      style={{
                        width: (w / Math.max(w, h)) * 30,
                        height: (h / Math.max(w, h)) * 30,
                      }}
                    />
                  </span>
                  <span className="font-bold text-sm">{item.value}</span>
                  <span className="text-center text-[10px] text-muted-foreground leading-tight">
                    {item.label}
                    <br className="sm:hidden" />
                    <span className="max-sm:hidden">（</span>
                    {item.hint}
                    <span className="max-sm:hidden">）</span>
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* モデルは詳細設定の中に隠さず出す（Studio と従来モデルを選べることが分かるように） */}
        {props.usage.h3Available && (
          <div className="flex flex-col gap-2" data-testid="studio-engine">
            <span className="flex items-center gap-1.5 font-bold text-sm">
              <SparklesIcon className="size-4 text-violet-600" />
              {t`モデル`}
            </span>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  {
                    value: "h3",
                    label: t`Studio（標準）`,
                    hint: t`自然な動き`,
                  },
                  {
                    value: "grok",
                    label: t`従来モデル`,
                    hint: t`出来上がりが速い`,
                  },
                ] as const
              ).map((item) => {
                const selected = engine === item.value
                return (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => {
                      setEngine(item.value)
                      // NSFW は Studio だけで作れる
                      if (item.value === "grok") setNsfw(false)
                    }}
                    className={cn(
                      "flex flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors",
                      selected
                        ? "border-violet-500 bg-violet-50 ring-1 ring-violet-500 dark:bg-violet-950/50"
                        : "bg-background hover:border-violet-300",
                    )}
                  >
                    <span className="font-bold text-sm">{item.label}</span>
                    <span className="text-muted-foreground text-xs">
                      {item.hint}
                    </span>
                  </button>
                )
              })}
            </div>
            {isH3 && (
              <div
                className="flex flex-wrap gap-2"
                data-testid="studio-h3-model"
              >
                {(
                  [
                    { value: "singularity", label: t`Singularity（おすすめ）` },
                    { value: "official", label: t`公式` },
                    { value: "dasiwa", label: t`DaSiWa（アニメ・アクション）` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={h3Model === item.value}
                    onClick={() => setH3Model(item.value)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs transition-colors",
                      h3Model === item.value
                        ? "border-violet-500 bg-violet-50 font-bold ring-1 ring-violet-500 dark:bg-violet-950/50"
                        : "bg-background hover:border-violet-300",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            )}
            <span className="text-muted-foreground text-xs">
              {isH3
                ? h3Model === "dasiwa"
                  ? t`DaSiWa はアニメの表現・アクション・映像美を強めた派生モデルです（コインは同じ）`
                  : h3Model === "official"
                    ? t`公式は MiniMax H3 そのままのモデルです（コインは同じ）`
                    : t`Singularity はカット割り・動き・体の形が安定しやすい派生モデルです（おすすめ。コインは同じ）`
                : t`従来モデルは出来上がりが速い代わりに、動きが崩れることがあります`}
            </span>
          </div>
        )}

        {/* シーンをつなげる: モデルの選択のすぐ下（詳細設定には隠さない） */}
        {canSeamless && (
          <label
            className="flex items-center justify-between gap-3 rounded-xl border border-violet-300/60 bg-violet-50/60 p-3 dark:bg-violet-950/30"
            data-testid="studio-seamless"
          >
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5 font-semibold text-sm">
                <LinkIcon className="size-4 text-violet-600" />
                {t`シーンをつなげる`}
              </span>
              <span className="text-muted-foreground text-xs">
                {t`つなぎ目のない1本の動画にします。前のシーンの続きから順番に作るので時間がかかります。1シーンは5秒になります`}
              </span>
              {seamless && (
                <span
                  className="font-semibold text-violet-700 text-xs dark:text-violet-200"
                  data-testid="studio-seamless-summary"
                >
                  {t`動画 1秒 ${coinsPerSec} コイン`}
                  {etaMin !== null && ` ・ ${t`完成まで目安 約${etaMin}分`}`}
                </span>
              )}
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-checked={seamlessOn}
              checked={seamlessOn}
              onChange={(event) => setSeamlessOn(event.target.checked)}
              className="size-5 shrink-0 accent-violet-600"
              data-testid="studio-seamless-toggle"
            />
          </label>
        )}

        {canNsfw && (
          <label
            className="flex items-center justify-between gap-3 rounded-xl border border-rose-300/60 bg-rose-50/60 p-3 dark:bg-rose-950/30"
            data-testid="studio-nsfw"
          >
            <span className="flex flex-col">
              <span className="font-semibold text-sm">{t`NSFW（18歳以上）`}</span>
              <span className="text-muted-foreground text-xs">
                {t`成人向けの動画にします。登場人物は成人だけ・Studio（標準）で作ります。オンにすると、18歳以上であり、登場人物が全員成人（18歳以上）であることに同意したものとします。`}
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              aria-checked={nsfw}
              checked={nsfw}
              onChange={(event) => {
                // 確認の画面は出さない（オンにすることが、注釈への同意）
                setNsfw(event.target.checked)
                // NSFW は Studio だけで作れる
                if (event.target.checked) setEngine("h3")
              }}
              className="size-5 accent-rose-600"
              data-testid="studio-nsfw-toggle"
            />
          </label>
        )}

        <div
          className="flex flex-col gap-2 rounded-xl border p-3"
          data-testid="studio-dance"
        >
          <label className="flex items-center gap-2 font-semibold text-sm">
            <input
              type="checkbox"
              checked={dance}
              onChange={(event) => setDance(event.target.checked)}
              className="size-4 accent-violet-600"
              data-testid="studio-dance-check"
            />
            {t`音楽ダンス動画にする`}
          </label>
          <p className="text-muted-foreground text-xs">
            {t`曲のファイルを付けると BPM を調べて、拍に合わせた振り付け・カメラで脚本を作り、仕上げに曲を重ねます（セリフなし）。権利を持っている曲だけ使ってください。`}
          </p>
          {dance && (
            <div className="flex flex-col gap-2">
              <input
                type="file"
                accept="audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,audio/wav,audio/x-wav,audio/ogg,.mp3,.m4a,.wav,.ogg"
                onChange={(event) =>
                  void pickMusic(event.target.files?.[0] ?? null)
                }
                className="text-sm"
                data-testid="studio-music-file"
              />
              {isAnalyzing && (
                <span className="flex items-center gap-1 text-muted-foreground text-xs">
                  <Loader2Icon className="size-3 animate-spin" />
                  {t`曲を調べています…`}
                </span>
              )}
              {musicError && (
                <span className="text-destructive text-xs">{musicError}</span>
              )}
              {musicFile && musicSec !== null && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span>
                    {t`${Math.round(musicSec)}秒`}
                    {danceSec !== null && danceSec < musicSec
                      ? t`（頭から${danceSec}秒を使います）`
                      : ""}
                  </span>
                  <label className="flex items-center gap-1">
                    BPM
                    <input
                      type="number"
                      min={60}
                      max={200}
                      value={bpm}
                      onChange={(event) =>
                        setBpm(Number(event.target.value) || 120)
                      }
                      className="w-16 rounded border bg-background px-1.5 py-0.5"
                      data-testid="studio-bpm"
                    />
                  </label>
                  <span className="text-muted-foreground">
                    {t`（自動で調べた値。違っていたら直してください）`}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-1.5" data-testid="studio-taste">
          <span className="font-semibold text-sm">{t`テイスト`}</span>
          <Chips
            value={genre}
            items={[
              { value: "illustration", label: t`アニメ` },
              { value: "semi-real", label: t`セミリアル` },
              { value: "real", label: t`リアル` },
            ]}
            onChange={setGenre}
          />
          <p className="text-muted-foreground text-xs">
            {t`絵柄や質感を選びます。ストーリーは絵を作るので、選ばないときはアニメで作ります`}
          </p>
        </div>

        {props.characterSources && (
          <VideoCharacterField
            characters={savedCharacters}
            onCharactersChange={setSavedCharacters}
            selectedIds={savedIds}
            onSelectedIdsChange={setSavedIds}
            videoImageUrls={props.characterSources.videoImageUrls}
            storyImageUrls={props.characterSources.storyImageUrls}
            uploadImage={props.characterSources.uploadImage}
            disabled={props.isSubmitting}
            note={t`選んだ人物の見た目の説明が、登場人物に入ります（説明は「管理」から直せます）`}
          />
        )}

        <details
          className="group rounded-xl border-t pt-1"
          open={isDetailOpen}
          onToggle={(event) => setIsDetailOpen(event.currentTarget.open)}
        >
          <summary className="flex cursor-pointer list-none items-center gap-1.5 py-2 font-bold text-sm [&::-webkit-details-marker]:hidden">
            <Settings2Icon className="size-4 text-violet-600" />
            {t`詳細設定`}
            <span className="ml-1 truncate font-normal text-muted-foreground text-xs">
              {genre === "illustration"
                ? t`アニメ`
                : genre === "real"
                  ? t`リアル`
                  : t`セミリアル`}
              {" ・ "}
              {t`1シーン${sceneSec}秒`}
            </span>
            <ChevronDownIcon className="ml-auto size-4 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="flex flex-col gap-4 pt-2 pb-1">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="studio-characters"
                className="font-semibold text-sm"
              >
                {t`登場人物（任意・1人1行）`}
              </label>
              <Textarea
                id="studio-characters"
                value={characters}
                rows={2}
                maxLength={600}
                onChange={(event) => setCharacters(event.target.value)}
                placeholder={t`例: ミオ 銀髪ロングの女子高生、青い瞳、紺のブレザー`}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-sm">{t`1シーンの長さ`}</span>
              <Chips
                value={sceneSec}
                items={(seamless ? [5] : props.usage.sceneSecs).map((sec) => ({
                  value: sec,
                  label: t`${sec}秒`,
                }))}
                onChange={(value) => {
                  setSceneSec(value)
                  if (totalSec / value > props.usage.maxScenes) {
                    setTotalSec(value * props.usage.maxScenes)
                  }
                }}
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-sm">{t`ほかの縦横`}</span>
              <Chips
                value={aspect}
                items={otherAspects.map((value) => ({ value, label: value }))}
                onChange={setAspect}
              />
            </div>

            <div className={cn("flex flex-col gap-1.5", isH3 && "hidden")}>
              <span className="font-semibold text-sm">{t`動画の品質`}</span>
              <Chips
                value={quality}
                items={[
                  { value: "pro", label: t`高品質（おすすめ）` },
                  { value: "normal", label: t`お手軽` },
                ]}
                onChange={setQuality}
              />
              <span className="text-muted-foreground text-xs">
                {quality === "pro"
                  ? t`最初と最後の絵を決めて間を動かすので、崩れにくく声も自然です`
                  : t`最初の絵1枚から動かします。安いぶん動きが崩れることがあります`}
              </span>
            </div>

            <div className="flex flex-col gap-1.5">
              <span className="font-semibold text-sm">{t`シーンのつなぎ`}</span>
              <Chips
                value={transition}
                items={[
                  { value: "fade", label: t`フェード` },
                  { value: "cut", label: t`カット` },
                ]}
                onChange={setTransition}
              />
            </div>
            <div
              className="rounded-xl bg-muted/50 p-3 text-xs"
              data-testid="studio-estimate"
            >
              <p className="font-semibold text-sm">{t`目安（${scenes} シーン）`}</p>
              <ul className="mt-1 space-y-0.5 text-muted-foreground">
                <li>{t`脚本: 無料（今日あと ${llmLeft} 回）`}</li>
                <li>
                  {imageCoins !== null
                    ? t`絵: 1枚 ${imageCoins} コイン × ${frames} 枚（いつもの画像生成と同じ）`
                    : t`絵: いつもの画像生成と同じコイン`}
                </li>
                <li>{t`動画: ${videoCoins} プレミアムコイン（${scenes} シーン × ${sceneSec}秒）`}</li>
                {etaMin !== null && (
                  <li>
                    {seamless
                      ? t`完成まで目安: 約${etaMin}分（シーンをつなげるぶん長め）`
                      : t`完成まで目安: 約${etaMin}分`}
                  </li>
                )}
                {freeScenes > 0 && (
                  <li className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {t`サブスクの無料: ${freeScenes} シーン分は無料（今月あと ${freeSecLeft} 秒）`}
                  </li>
                )}
              </ul>
              <p className="mt-1 text-muted-foreground">
                {t`コインは絵や動画を作るときにだけ使います。失敗したシーンのコインは返却されます。`}
              </p>
            </div>
          </div>
        </details>

        <Button
          size="lg"
          className="h-12 rounded-xl bg-gradient-to-r from-violet-500 to-violet-700 font-bold text-base text-white shadow-md"
          disabled={
            props.isSubmitting ||
            !isReady ||
            (dance && (!musicFile || isAnalyzing))
          }
          onClick={() =>
            props.onSubmit({
              theme,
              // 書いた登場人物 + 選んだ人物（名前と見た目の説明）
              characters: [
                characters.trim(),
                ...savedIds
                  .map((id) =>
                    savedCharacters.find((character) => character.id === id),
                  )
                  .filter((character): character is VideoCharacter =>
                    Boolean(character),
                  )
                  .map(toCharacterLine),
              ]
                .filter(Boolean)
                .join("\n"),
              totalSec,
              sceneSec,
              aspect,
              quality,
              genre,
              transition,
              engine: isH3
                ? h3Model === "singularity"
                  ? "h3"
                  : (`h3:${h3Model}` as const)
                : "grok",
              dance,
              musicFile: dance ? musicFile : null,
              bpm,
              musicDurationSec: musicSec,
              nsfw: canNsfw && nsfw,
              seamless,
            })
          }
          data-testid="studio-create"
        >
          {props.isSubmitting ? (
            <Loader2Icon className="mr-2 size-5 animate-spin" />
          ) : (
            <SparklesIcon className="mr-2 size-5" />
          )}
          {props.isSubmitting ? t`脚本を作っています…` : t`脚本を作成`}
        </Button>
        {props.isSubmitting && (
          <StudioProgress
            compact
            view={scriptProgress(etaSec ?? 0, seamless)}
          />
        )}
        {etaMin !== null && (
          <p
            className="-mt-2 text-center font-semibold text-violet-700 text-xs dark:text-violet-200"
            data-testid="studio-eta"
          >
            {t`完成まで目安 約${etaMin}分`}
          </p>
        )}
        <p className="-mt-2 text-center text-muted-foreground text-xs">
          {t`脚本は無料（今日あと ${llmLeft} 回）・動画は ${videoCoins} プレミアムコインの目安`}
          {freeScenes > 0
            ? t`（サブスクの無料 ${freeScenes} シーン分を使います）`
            : ""}
        </p>
      </section>

      {/* 右: 手順・映像の場所・ストーリーボード */}
      <section className="flex min-w-0 flex-col gap-4 rounded-3xl border bg-card p-4 shadow-sm md:p-5">
        <StudioSteps current={1} />
        <div className="relative flex aspect-video max-h-[420px] w-full flex-col items-center justify-center overflow-hidden rounded-2xl bg-[radial-gradient(ellipse_at_top,#4c3a8f_0%,#2a2152_45%,#1b1535_100%)] text-white">
          <span
            aria-hidden
            className="absolute inset-0 opacity-70"
            style={{
              backgroundImage:
                "radial-gradient(1px 1px at 12% 20%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 30% 8%, #fff 50%, transparent 51%), radial-gradient(1.5px 1.5px at 55% 25%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 72% 12%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 88% 30%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 20% 45%, #fff 50%, transparent 51%), radial-gradient(1px 1px at 64% 40%, #fff 50%, transparent 51%)",
            }}
          />
          <span
            aria-hidden
            className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-[#120d26] to-transparent"
          />
          <ClapperboardIcon
            className="relative size-12 text-violet-100"
            strokeWidth={1.5}
          />
          <p className="relative mt-3 font-bold text-lg md:text-xl">{t`ここに映像が表示されます`}</p>
          <p className="relative mt-1 text-sm text-violet-100/80">{t`まずは脚本を作成しましょう`}</p>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2 border-b pb-2">
            <span className="flex items-center gap-1.5 font-bold">
              <FilmIcon className="size-4 text-violet-600" />
              {t`ストーリーボード`}
            </span>
            <span className="flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold text-xs">
              <LayersIcon className="size-3.5" />
              {t`${scenes}シーン予定`}
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {Array.from({ length: Math.min(4, scenes) }, (_, index) =>
              String(index + 1).padStart(2, "0"),
            ).map((label) => (
              <div
                key={label}
                className="flex aspect-[4/3] flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed bg-muted/30 text-muted-foreground"
              >
                <ImageIcon className="size-6" strokeWidth={1.5} />
                <span className="font-semibold text-sm">{label}</span>
              </div>
            ))}
          </div>
        </div>

        {props.aside}
      </section>
    </div>
  )
}

/**
 * 長い動画の手順（01 脚本 › 02 シーン › 03 動画）。current = いまの手順、4 = 全部できた
 */
export function StudioSteps(props: { current: number }) {
  const { t } = useLingui()
  const steps = [t`脚本`, t`シーン`, t`動画`]
  return (
    <ol
      className="flex items-center justify-center gap-1 sm:gap-3"
      data-testid="studio-steps"
    >
      {steps.map((label, index) => {
        const step = index + 1
        const isCurrent = step === props.current
        const isDone = step < props.current
        return (
          <li key={label} className="flex items-center gap-1 sm:gap-3">
            {index > 0 && (
              <ChevronRightIcon
                aria-hidden
                className="size-4 text-muted-foreground"
              />
            )}
            <span
              aria-current={isCurrent ? "step" : undefined}
              className={cn(
                "flex items-center gap-2 rounded-full py-1 pr-4 pl-1 font-semibold text-sm",
                isCurrent
                  ? "bg-gradient-to-r from-violet-500 to-violet-600 text-white shadow-sm"
                  : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex size-7 items-center justify-center rounded-full text-xs",
                  isCurrent
                    ? "bg-white/20 ring-1 ring-white/60"
                    : isDone
                      ? "bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-100"
                      : "bg-muted",
                )}
              >
                {isDone ? (
                  <CheckIcon className="size-3.5" />
                ) : (
                  String(step).padStart(2, "0")
                )}
              </span>
              {label}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
