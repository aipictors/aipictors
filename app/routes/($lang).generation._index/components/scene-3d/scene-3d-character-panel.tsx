import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  HistoryIcon,
  ImageIcon,
  Loader2Icon,
  UserRoundIcon,
  XIcon,
} from "lucide-react"
import { useContext, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { useTranslation } from "~/hooks/use-translation"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { configChipClass } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import {
  findCharacterGender,
  type SceneCharacter,
  toSceneCharacter,
} from "~/routes/($lang).generation._index/utils/scene-3d-character"
import { getExtractInfoFromPNG } from "~/utils/get-extract-info-from-png"
import { normalizeGenerativeFileUrl } from "~/utils/normalize-generative-file-url"
import { toResizedImageUrl } from "~/utils/resized-image-url"

const pageSize = 24

const CharacterHistoryQuery = graphql(
  `query Scene3dCharacterHistory($offset: Int!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: $offset, limit: $limit) {
        id
        prompt
        imageUrl
        thumbnailUrl
      }
    }
  }`,
)

type Props = {
  character: SceneCharacter | null
  /** 人形の色（3D の画面と同じ） */
  color: string
  onChange: (character: SceneCharacter | null) => void
}

/** 画像を長辺 size px の JPEG の data URL にする */
const toJpegDataUrl = async (file: Blob, size: number, quality: number) => {
  const bitmap = await createImageBitmap(file)
  const scale = Math.min(1, size / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement("canvas")
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const context2d = canvas.getContext("2d")
  if (context2d === null) throw new Error("canvas")
  context2d.fillStyle = "#fff"
  context2d.fillRect(0, 0, canvas.width, canvas.height)
  context2d.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  bitmap.close()
  return canvas.toDataURL("image/jpeg", quality)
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
  const [limit, setLimit] = useState(pageSize)

  const { data, loading } = useQuery(CharacterHistoryQuery, {
    skip: !isHistoryOpen || authContext.isNotLoggedIn,
    variables: { offset: 0, limit },
    fetchPolicy: "cache-and-network",
  })
  const results = (data?.viewer?.imageGenerationResults ?? []).filter(
    (result) => result.imageUrl !== null && result.prompt !== "",
  )

  const character = props.character

  const selectHistory = (result: (typeof results)[number]) => {
    const thumbnail = toResizedImageUrl(
      normalizeGenerativeFileUrl(result.thumbnailUrl || result.imageUrl || ""),
      480,
    )
    const next = toSceneCharacter(result.prompt, thumbnail ?? null)
    setIsHistoryOpen(false)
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

  const readImage = async (file: File) => {
    setIsReading(true)
    try {
      const thumbnail = await toJpegDataUrl(file, 160, 0.8)
      // 生成情報の入った PNG は、そのプロンプトを使う（サーバーに送らない）
      if (file.type === "image/png") {
        const info = await getExtractInfoFromPNG(file).catch(() => null)
        const fromPrompt = info?.params.prompt
          ? toSceneCharacter(info.params.prompt, thumbnail)
          : null
        if (fromPrompt !== null) {
          props.onChange(fromPrompt)
          return
        }
      }
      // 生成情報が無い画像は、絵からタグを読む（GPU ではなく CPU の判定用サーバー。止まっていると十数秒かかる）
      const image = await toJpegDataUrl(file, 512, 0.9)
      const headers = await getViewerRequestHeaders({
        includeJsonContentType: true,
      })
      const request = () =>
        fetch("/api/generation/character-tags", {
          method: "POST",
          headers,
          body: JSON.stringify({ image }),
        })
      // 読み取りのサーバーが起動し直している途中だと 1 回目が失敗することがあるので、1 回だけやり直す
      let response = await request()
      if (response.status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, 2000))
        response = await request()
      }
      const json = (await response.json().catch(() => null)) as {
        data: { characters: string[]; tags: string[] } | null
      } | null
      if (!response.ok || !json?.data) throw new Error("tags")
      const text = [...json.data.characters, ...json.data.tags].join(", ")
      const next = toSceneCharacter(text, thumbnail)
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
    <div className="flex flex-col gap-2 rounded-md border px-2 py-2">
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
                  "この人形を誰にするか、画像や言葉で決められます",
                  "Pick who this figure is from an image or words",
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
        accept="image/png,image/jpeg,image/webp"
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

      <Dialog open={isHistoryOpen} onOpenChange={setIsHistoryOpen}>
        <DialogContent className="flex max-h-[85dvh] max-w-2xl flex-col gap-3 p-4">
          <DialogHeader className="text-left">
            <DialogTitle className="text-base">
              {t("生成履歴からキャラを選ぶ", "Pick a character from history")}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {t(
                "選んだ画像のプロンプトから、キャラの名前・見た目のタグを使います（ポーズ・背景・画質のタグは除きます）",
                "Uses the name and look from the image's prompt (pose, background and quality tags are left out)",
              )}
            </DialogDescription>
          </DialogHeader>
          <div className="grid min-h-0 flex-1 auto-rows-min grid-cols-3 gap-1 overflow-y-auto sm:grid-cols-4">
            {results.map((result) => (
              <button
                key={result.id}
                type="button"
                onClick={() => selectHistory(result)}
                className="aspect-square overflow-hidden rounded-md bg-muted transition-opacity hover:opacity-80"
              >
                <img
                  src={toResizedImageUrl(
                    normalizeGenerativeFileUrl(
                      result.thumbnailUrl || result.imageUrl || "",
                    ),
                    480,
                  )}
                  alt=""
                  loading="lazy"
                  className="size-full object-cover"
                />
              </button>
            ))}
            {loading && results.length === 0 && (
              <div className="col-span-full flex justify-center py-8">
                <Loader2Icon className="size-5 animate-spin text-muted-foreground" />
              </div>
            )}
            {!loading && results.length === 0 && (
              <p className="col-span-full py-8 text-center text-muted-foreground text-sm">
                {t("生成履歴がありません", "No generations yet")}
              </p>
            )}
          </div>
          {results.length >= limit - 2 && (
            <Button
              variant="secondary"
              size="sm"
              disabled={loading}
              onClick={() => setLimit((prev) => prev + pageSize)}
            >
              {t("もっと見る", "Load more")}
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
