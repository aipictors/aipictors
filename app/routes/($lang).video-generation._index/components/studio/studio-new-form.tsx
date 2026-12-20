import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, ScrollTextIcon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import type {
  StudioAspect,
  StudioEngine,
  StudioGenre,
  StudioQuality,
  StudioTransition,
  StudioUsage,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

export type StudioNewInput = {
  engine: StudioEngine
  theme: string
  characters: string
  totalSec: number
  sceneSec: number
  aspect: StudioAspect
  quality: StudioQuality
  genre: StudioGenre
  transition: StudioTransition
}

type Props = {
  usage: StudioUsage
  isSubmitting: boolean
  /** 1 枚の絵のコイン（画風・縦横で変わる。モデルが分からなければ null） */
  imageCoinsFor: (genre: StudioGenre, aspect: StudioAspect) => number | null
  onSubmit: (input: StudioNewInput) => void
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
  const [totalSec, setTotalSec] = useState(60)
  const [sceneSec, setSceneSec] = useState(5)
  const [aspect, setAspect] = useState<StudioAspect>("16:9")
  const [quality, setQuality] = useState<StudioQuality>("pro")
  const [engine, setEngine] = useState<StudioEngine>(
    props.usage.h3Available ? "h3" : "grok",
  )
  const isH3 = engine === "h3" && props.usage.h3Available === true
  const [genre, setGenre] = useState<StudioGenre>("illustration")
  const [transition, setTransition] = useState<StudioTransition>("fade")

  const totals = props.usage.totalSecs.filter(
    (sec) => sec / sceneSec <= props.usage.maxScenes,
  )
  const scenes = studioSceneCount(totalSec, sceneSec, props.usage.maxScenes)
  // Studio（H3）は最初と最後の絵を固定する作り方で、標準の値段（1 秒 20 コイン）
  const videoCoins =
    scenes *
    sceneSec *
    (props.usage.coinsPerSec[isH3 ? "normal" : quality] ?? 0)
  const imageCoins = props.imageCoinsFor(genre, aspect)
  // 高品質は 1 シーンに最初と最後の 2 枚
  const frames = isH3 || quality === "pro" ? scenes * 2 : scenes
  const llmLeft = Math.max(
    0,
    props.usage.llmPerDay - (props.usage.llmUsedToday ?? 0),
  )
  const formatSec = (sec: number) =>
    sec < 60
      ? t`${sec}秒`
      : sec % 60 === 0
        ? t`${sec / 60}分`
        : t`${Math.floor(sec / 60)}分${sec % 60}秒`

  return (
    <div className="flex flex-col gap-4" data-testid="studio-new-form">
      <div className="rounded-2xl bg-gradient-to-br from-fuchsia-500/10 to-violet-500/10 p-4">
        <p className="font-bold text-base">{t`ストーリーから長い動画を作る`}</p>
        <p className="mt-1 text-muted-foreground text-sm">
          {t`テーマを書くと AI が脚本（シーン分け）を作ります。シーンごとに絵を作って確かめてから、まとめて動画にしてつなげます。`}
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="studio-theme" className="font-semibold text-sm">
          {t`どんな動画？（テーマ・あらすじ）`}
        </label>
        <Textarea
          id="studio-theme"
          value={theme}
          rows={4}
          maxLength={1000}
          onChange={(event) => setTheme(event.target.value)}
          placeholder={t`例: 雨の日に傘を忘れた女の子が、黒猫に連れられて不思議な喫茶店にたどり着く`}
          data-testid="studio-theme"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="studio-characters" className="font-semibold text-sm">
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
          items={props.usage.sceneSecs.map((sec) => ({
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
        <span className="font-semibold text-sm">{t`全体の長さ`}</span>
        <Chips
          value={totalSec}
          items={totals.map((sec) => ({ value: sec, label: formatSec(sec) }))}
          onChange={setTotalSec}
          testId="studio-total"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="font-semibold text-sm">{t`縦横`}</span>
        <Chips
          value={aspect}
          items={ASPECTS.map((value) => ({ value, label: value }))}
          onChange={setAspect}
        />
      </div>

      <div className="flex flex-col gap-1.5">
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
      </div>

      {props.usage.h3Available && (
        <div className="flex flex-col gap-1.5">
          <span className="font-semibold text-sm">{t`モデル`}</span>
          <Chips
            value={engine}
            items={[
              { value: "h3", label: t`Studio（標準）` },
              { value: "grok", label: t`従来モデル` },
            ]}
            onChange={setEngine}
          />
          <span className="text-muted-foreground text-xs">
            {isH3
              ? t`最初と最後の絵の間を自然に動かします。Powered by MiniMax H3`
              : t`従来モデルは出来上がりが速い代わりに、動きが崩れることがあります`}
          </span>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3">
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
      </div>

      <div
        className="rounded-xl border bg-muted/40 p-3 text-sm"
        data-testid="studio-estimate"
      >
        <p className="font-semibold">{t`目安（${scenes} シーン）`}</p>
        <ul className="mt-1 space-y-0.5 text-muted-foreground">
          <li>{t`脚本: 無料（今日あと ${llmLeft} 回）`}</li>
          <li>
            {imageCoins !== null
              ? t`絵: 1枚 ${imageCoins} コイン × ${frames} 枚（いつもの画像生成と同じ）`
              : t`絵: いつもの画像生成と同じコイン`}
          </li>
          <li>{t`動画: ${videoCoins} プレミアムコイン（${scenes} シーン × ${sceneSec}秒）`}</li>
          <li>{t`つなげる: 無料`}</li>
        </ul>
        <p className="mt-1 text-muted-foreground text-xs">
          {t`コインは絵や動画を作るときにだけ使います。失敗したシーンのコインは返却されます。`}
        </p>
      </div>

      <Button
        size="lg"
        className="bg-gradient-to-r from-fuchsia-500 to-violet-500 font-bold text-white"
        disabled={props.isSubmitting || theme.trim().length < 2 || llmLeft <= 0}
        onClick={() =>
          props.onSubmit({
            theme,
            characters,
            totalSec,
            sceneSec,
            aspect,
            quality,
            genre,
            transition,
            engine: isH3 ? "h3" : "grok",
          })
        }
        data-testid="studio-create"
      >
        {props.isSubmitting ? (
          <Loader2Icon className="mr-2 size-5 animate-spin" />
        ) : (
          <ScrollTextIcon className="mr-2 size-5" />
        )}
        {props.isSubmitting ? t`脚本を作っています…` : t`脚本を作る（無料）`}
      </Button>
    </div>
  )
}
