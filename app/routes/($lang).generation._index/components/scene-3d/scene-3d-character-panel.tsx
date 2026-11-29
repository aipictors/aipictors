import {
  HistoryIcon,
  ImageIcon,
  ImagePlusIcon,
  Loader2Icon,
  UserRoundIcon,
  XIcon,
} from "lucide-react"
import { useContext, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { Scene3dHistoryDialog } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-history-dialog"
import {
  readPromptFromImage,
  readTagsFromImage,
  scene3dImageAccept,
  toJpegDataUrl,
  useImageDrop,
} from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-image-reader"
import {
  findCharacterGender,
  type SceneCharacter,
  toSceneCharacter,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"

type Props = {
  character: SceneCharacter | null
  /** 人形の色（3D の画面と同じ） */
  color: string
  onChange: (character: SceneCharacter | null) => void
}

/** 画像ファイルからキャラを作る（キャラの特徴が読めなければ null） */
export async function readCharacterFromImage(
  file: Blob,
): Promise<SceneCharacter | null> {
  const thumbnail = await toJpegDataUrl(file, 160, 0.8)
  // 生成情報の入った PNG は、そのプロンプトを使う（サーバーに送らない）
  const prompt = await readPromptFromImage(file)
  const fromPrompt = prompt ? toSceneCharacter(prompt, thumbnail) : null
  if (fromPrompt !== null) return fromPrompt
  // 生成情報が無い画像は、絵からタグを読む
  return toSceneCharacter(await readTagsFromImage(file), thumbnail)
}

/**
 * 人形のキャラ（生成履歴・画像・言葉から）。プロンプトだけで伝えるので、生成機の負担は増えない
 */
export function Scene3dCharacterPanel(props: Props) {
  const t = useTranslation()
  const authContext = useContext(AuthContext)
  const fileRef = useRef<HTMLInputElement>(null)

  const [isHistoryOpen, setIsHistoryOpen] = useState(false)
  const [isReading, setIsReading] = useState(false)

  const character = props.character

  const selectHistory = (result: {
    prompt: string
    imageUrl: string | null
  }) => {
    const next = toSceneCharacter(result.prompt, result.imageUrl)
    if (next === null) {
      toast(
        t(
          "この画像のプロンプトからキャラの特徴を読めませんでした",
          "Could not find character tags in this prompt",
        ),
      )
      return
    }
    props.onChange(next)
  }

  const readImage = async (file: Blob) => {
    setIsReading(true)
    try {
      const next = await readCharacterFromImage(file)
      if (next === null) throw new Error("empty")
      props.onChange(next)
    } catch {
      toast(
        t(
          "画像からキャラの特徴を読めませんでした。言葉で入力してください",
          "Could not read the image. Please describe the character in words",
        ),
      )
    } finally {
      setIsReading(false)
    }
  }

  // 画像をこの欄にドロップしてもキャラにできる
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

  const updateTags = (tags: string) => {
    if (character === null || (character.imageUrl === null && tags === "")) {
      props.onChange(
        tags === ""
          ? null
          : { tags, gender: findCharacterGender(tags), imageUrl: null },
      )
      return
    }
    props.onChange({ ...character, tags })
  }

  return (
    <div
      {...dropProps}
      className={cn(
        "relative flex flex-col gap-2 rounded-md border px-2 py-2",
        isDragging && "border-primary border-dashed bg-primary/5",
      )}
    >
      {isDragging && (
        <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center gap-1.5 rounded-md bg-background/80 text-primary text-xs">
          <ImagePlusIcon className="size-4" />
          {t(
            "ドロップしてこの人形のキャラに",
            "Drop to set this figure's character",
          )}
        </div>
      )}
      <div className="flex items-center gap-2">
        <span
          className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-md border-2 bg-muted"
          style={{ borderColor: props.color }}
        >
          {character?.imageUrl ? (
            <img
              src={character.imageUrl}
              alt=""
              className="size-full object-cover"
            />
          ) : (
            <UserRoundIcon className="size-5 text-muted-foreground" />
          )}
        </span>
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-xs">{t("キャラ", "Character")}</span>
          <span className="text-[11px] text-muted-foreground leading-snug">
            {character === null
              ? t(
                  "この人形を誰にするか、画像（ドロップも可）や言葉で決められます",
                  "Pick who this figure is from an image (or drop one) or words",
                )
              : t(
                  "人形の並び（左から）の順にプロンプトへ入ります",
                  "Added to the prompt in left-to-right order",
                )}
          </span>
        </span>
        {character !== null && (
          <Button
            size="sm"
            variant="ghost"
            className="h-8 px-2 text-muted-foreground"
            onClick={() => props.onChange(null)}
            aria-label={t("キャラを外す", "Remove character")}
          >
            <XIcon className="size-4" />
          </Button>
        )}
      </div>
      <div className="grid grid-cols-2 gap-1">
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
          {isReading ? (
            <Loader2Icon className="size-3.5 animate-spin" />
          ) : (
            <ImageIcon className="size-3.5" />
          )}
          {isReading ? t("読み取り中", "Reading") : t("画像から", "From image")}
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
        value={character?.tags ?? ""}
        onChange={(event) => updateTags(event.target.value)}
        placeholder={t(
          "キャラ名や特徴（例: hatsune miku, twintails）",
          "Name or features (e.g. hatsune miku, twintails)",
        )}
        className="min-h-14 resize-none text-base md:text-xs"
        rows={2}
      />
      {character !== null && (
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              ["girl", t("女の子", "Girl")],
              ["boy", t("男の子", "Boy")],
              [null, t("指定なし", "Any")],
            ] as const
          ).map(([gender, label]) => (
            <button
              key={label}
              type="button"
              onClick={() => props.onChange({ ...character, gender })}
              className={configChipClass({
                isSelected: character.gender === gender,
                className: "min-h-8 px-1 text-[11px]",
              })}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <Scene3dHistoryDialog
        isOpen={isHistoryOpen}
        onOpenChange={setIsHistoryOpen}
        title={t("生成履歴からキャラを選ぶ", "Pick a character from history")}
        description={t(
          "選んだ画像のプロンプトから、キャラの名前・見た目のタグを使います（ポーズ・背景・画質のタグは除きます）",
          "Uses the name and look from the image's prompt (pose, background and quality tags are left out)",
        )}
        onSelect={selectHistory}
      />
    </div>
  )
}
