import {
  HistoryIcon,
  ImageIcon,
  ImagePlusIcon,
  Loader2Icon,
  XIcon,
} from "lucide-react"
import { useContext, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Slider } from "~/components/ui/slider"
import { Switch } from "~/components/ui/switch"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { Scene3dHistoryDialog } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-history-dialog"
import {
  readPromptFromImage,
  readTagsFromImage,
  scene3dImageAccept,
  toJpegDataUrl,
  useImageDrop,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-image-reader"
import {
  type SceneBackground,
  toSceneBackground,
} from "~/routes/($lang).generation._index/utils/scene-3d-background"

type Props = {
  background: SceneBackground | null
  onChange: (background: SceneBackground | null) => void
  /** 3D の画面の後ろに出す背景の濃さ（0〜1） */
  opacity: number
  onChangeOpacity: (opacity: number) => void
  /** 背景の絵をそのまま使って合成するか（人形を重ねた絵から「画像から生成」） */
  isComposite: boolean
  onChangeComposite: (isComposite: boolean) => void
  /** 合成するときの描き直す強さ（画像から生成の変化の度合い） */
  compositeStrength: number
  onChangeCompositeStrength: (strength: number) => void
  /** 合成を使えるか（画像から生成はライト以上） */
  isCompositeAvailable: boolean
}

/** 画像ファイルから背景を作る（背景のタグが無ければ null） */
export async function readBackgroundFromImage(
  file: Blob,
): Promise<SceneBackground | null> {
  // 3D の画面の後ろに出す分と、合成するときの元の絵（生成のサイズに足りるように 1536px）
  const preview = await toJpegDataUrl(file, 1536, 0.88)
  // 生成情報の入った PNG は、そのプロンプトから背景のタグを取り出す（サーバーに送らない）
  const prompt = await readPromptFromImage(file)
  const fromPrompt = prompt ? toSceneBackground(prompt, preview) : null
  if (fromPrompt !== null) return fromPrompt
  return toSceneBackground(await readTagsFromImage(file), preview)
}

/**
 * 背景の画像を選ぶ。画像はそのまま使わず、場所・時間・天気などのタグだけをプロンプトに入れる
 * （生成機の負担は増えない）。画像は 3D の画面の後ろに薄く出して、人形の置き場所・アングルを合わせるのに使う
 */
export function Scene3dBackgroundPanel(props: Props) {
  const t = useTranslation()
  const authContext = useContext(AuthContext)
  const fileRef = useRef<HTMLInputElement>(null)

  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isReading, setIsReading] = useState(false)

  const background = props.background

  const readImage = async (file: Blob) => {
    setIsReading(true)
    try {
      const next = await readBackgroundFromImage(file)
      if (next === null) throw new Error("empty")
      props.onChange(next)
    } catch {
      toast(
        t(
          "画像から背景の特徴を読めませんでした。言葉で入力してください",
          "Could not read the background. Please describe it in words",
        ),
      )
    } finally {
      setIsReading(false)
    }
  }

  const { isDragging, dropProps } = useImageDrop((file) => {
    if (authContext.isNotLoggedIn) return
    if (file === null) {
      toast(
        t(
          "この画像は読み込めませんでした。画像を保存してからドロップしてください",
          "Could not load this image. Save it first, then drop the file",
        ),
      )
      return
    }
    void readImage(file)
  })

  const selectHistory = (result: {
    prompt: string
    imageUrl: string | null
  }) => {
    const next = toSceneBackground(result.prompt, result.imageUrl)
    if (next === null) {
      toast(
        t(
          "この画像のプロンプトに背景のタグがありませんでした",
          "No background tags in this image's prompt",
        ),
      )
      return
    }
    props.onChange(next)
  }

  const updateTags = (tags: string) => {
    if (background === null || (background.imageUrl === null && tags === "")) {
      props.onChange(tags === "" ? null : { tags, imageUrl: null })
      return
    }
    props.onChange({ ...background, tags })
  }

  return (
    <div
      {...dropProps}
      className={cn(
        "relative flex flex-col gap-2 rounded-md border px-2 py-2",
        isDragging && "border-primary border-dashed bg-primary/5",
      )}
    >
      <button
        type="button"
        disabled={isReading || authContext.isNotLoggedIn}
        onClick={() => fileRef.current?.click()}
        className="relative flex h-24 w-full items-center justify-center overflow-hidden rounded-md border border-dashed bg-muted text-muted-foreground transition-opacity hover:opacity-80 disabled:opacity-60 md:aspect-video md:h-auto"
      >
        {background?.imageUrl ? (
          <img
            src={background.imageUrl}
            alt=""
            className="absolute inset-0 size-full object-cover"
          />
        ) : (
          <span className="flex flex-col items-center gap-1 px-2 text-center text-[11px] leading-snug">
            <ImagePlusIcon className="size-5" />
            {t(
              "背景にしたい画像をここにドロップ、またはタップして選ぶ",
              "Drop a background image here, or tap to choose",
            )}
          </span>
        )}
        {(isReading || isDragging) && (
          <span className="absolute inset-0 flex items-center justify-center gap-1.5 bg-background/80 text-primary text-xs">
            {isReading ? (
              <>
                <Loader2Icon className="size-4 animate-spin" />
                {t("背景を読み取り中", "Reading background")}
              </>
            ) : (
              <>
                <ImagePlusIcon className="size-4" />
                {t("ドロップして背景に", "Drop to set background")}
              </>
            )}
          </span>
        )}
      </button>
      {background?.imageUrl && (
        <div
          className={cn(
            "flex flex-col gap-2 rounded-md border px-2 py-2",
            props.isComposite && "border-primary/60 bg-primary/5",
          )}
        >
          <div className="flex items-center justify-between gap-2">
            <label htmlFor="scene-3d-composite" className="font-bold text-xs">
              {t(
                "この絵をそのまま背景にする（合成）",
                "Use this picture as is",
              )}
            </label>
            <Switch
              id="scene-3d-composite"
              checked={props.isComposite && props.isCompositeAvailable}
              disabled={!props.isCompositeAvailable}
              onCheckedChange={props.onChangeComposite}
            />
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug">
            {props.isComposite && props.isCompositeAvailable
              ? t(
                  "3D の画面の見た目どおり、背景の絵に人形を重ねた画像から生成します（画像から生成）。人物は人形の位置・ポーズ・大きさで描かれます。",
                  "Generates from the background with the figures placed on it, as shown in the 3D view (image-to-image). People are drawn at the figures' positions, poses and sizes.",
                )
              : t(
                  "オフのときは絵をそのまま使わず、場所・時間・天気などの特徴だけをプロンプトに入れて描きます。",
                  "When off, only the place, time and weather go into the prompt.",
                )}
          </p>
          {!props.isCompositeAvailable && (
            <p className="text-[11px] text-amber-600 leading-snug dark:text-amber-400">
              {t(
                "合成は「画像から生成」を使うため、ライト以上のプランで使えます。",
                "Compositing uses image-to-image, available on Lite or higher.",
              )}
            </p>
          )}
          {props.isComposite && props.isCompositeAvailable && (
            <div className="flex flex-col gap-1">
              <div className="flex justify-between text-muted-foreground text-xs">
                <span>{t("描き直す強さ", "Redraw strength")}</span>
                <span className="tabular-nums">
                  {Math.round(props.compositeStrength * 100)}%
                </span>
              </div>
              <Slider
                aria-label={t("描き直す強さ", "Redraw strength")}
                min={0.4}
                max={0.95}
                step={0.05}
                value={[props.compositeStrength]}
                onValueChange={(value) =>
                  props.onChangeCompositeStrength(value[0])
                }
              />
              <div className="flex justify-between text-[10px] text-muted-foreground">
                <span>{t("背景をそのまま", "Keep background")}</span>
                <span>{t("人物をなじませる", "Blend people in")}</span>
              </div>
            </div>
          )}
        </div>
      )}
      {!background?.imageUrl && (
        <p className="text-[11px] text-muted-foreground leading-snug">
          {t(
            "画像を選ぶと 3D の画面の後ろに出るので、人形の置き場所やアングルを合わせられます。絵をそのまま背景にして合成することもできます。",
            "A chosen picture shows behind the 3D view so you can line up figures and angle. You can also composite onto it as is.",
          )}
        </p>
      )}
      <div className="grid grid-cols-[1fr_1fr_auto] gap-1">
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-1 text-xs"
          disabled={authContext.isNotLoggedIn}
          onClick={() => setIsHistoryOpen(true)}
        >
          <HistoryIcon className="size-3.5" />
          {t("生成履歴から", "From history")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          className="h-9 px-1 text-xs"
          disabled={isReading || authContext.isNotLoggedIn}
          onClick={() => fileRef.current?.click()}
        >
          <ImageIcon className="size-3.5" />
          {t("画像から", "From image")}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          className="h-9 px-2 text-muted-foreground"
          disabled={background === null}
          onClick={() => props.onChange(null)}
          aria-label={t("背景を外す", "Remove background")}
        >
          <XIcon className="size-4" />
        </Button>
      </div>
      <input
        ref={fileRef}
        type="file"
        accept={scene3dImageAccept}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ""
          if (file) void readImage(file)
        }}
      />
      <Textarea
        value={background?.tags ?? ""}
        onChange={(event) => updateTags(event.target.value)}
        placeholder={t(
          "背景の特徴（例: classroom, window, sunset）",
          "Background (e.g. classroom, window, sunset)",
        )}
        className="min-h-14 resize-none text-base md:text-xs"
        rows={2}
      />
      {background?.imageUrl && (
        <div className="flex flex-col gap-1">
          <div className="flex justify-between text-muted-foreground text-xs">
            <span>{t("3D の画面での濃さ", "Opacity in 3D view")}</span>
            <span className="tabular-nums">
              {Math.round(props.opacity * 100)}%
            </span>
          </div>
          <Slider
            aria-label={t("3D の画面での濃さ", "Opacity in 3D view")}
            min={0}
            max={1}
            step={0.05}
            value={[props.opacity]}
            onValueChange={(value) => props.onChangeOpacity(value[0])}
          />
        </div>
      )}

      <Scene3dHistoryDialog
        isOpen={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
        title={t("生成履歴から背景を選ぶ", "Pick a background from history")}
        description={t(
          "選んだ画像のプロンプトから、場所・時間・天気などの背景のタグを使います（キャラ・ポーズ・画質のタグは除きます）",
          "Uses the place, time and weather from the image's prompt (character, pose and quality tags are left out)",
        )}
        size={1280}
        onSelect={selectHistory}
      />
    </div>
  )
}
