import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useLazyQuery, useMutation } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { Loader2Icon, RefreshCwIcon, XIcon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import { Switch } from "~/components/ui/switch"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { useStudioShareLabels } from "~/routes/($lang).generation_.studio/components/studio-scene-card"
import {
  findSceneDataImages,
  normalizeStudioShareTags,
  replaceSceneDataImages,
  type StudioShareKind,
  type StudioShareLicense,
  type StudioShareRating,
  splitStudioShareTags,
  studioShareLicenses,
  studioShareMaxJsonBytes,
  studioShareMaxTags,
  studioShareRatings,
  toJsonBytes,
  hasDrawingImages,
  toShareableScene,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import {
  createStudioSceneMutation,
  studioSceneTagsQuery,
  studioShareViewerTokenQuery,
} from "~/routes/($lang).generation_.studio/utils/studio-share-queries"
import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"
import { uploadPublicImage } from "~/utils/upload-public-image"

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  scene: StudioScene
  /** 選べる種類（シーン丸ごとなら SCENE だけ、人物のレイヤーならポーズ・人物） */
  kinds: StudioShareKind[]
  /** 素材として公開するレイヤー（シーン丸ごとなら null） */
  layerId: string | null
  /** 今の画面を撮る（サムネイル。撮れなければ null） */
  captureThumbnail: () => Promise<string | null>
}

/**
 * シーン・素材を公開する（タイトル・説明・タグ・年齢区分・ライセンス。サムネイルは今の画面を自動で撮る）
 */
export function StudioShareDialog(props: Props) {
  const { t } = useLingui()
  const labels = useStudioShareLabels()
  const authContext = useContext(AuthContext)
  const [kind, setKind] = useState<StudioShareKind>(props.kinds[0] ?? "SCENE")
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [tags, setTags] = useState<string[]>([])
  const [tagText, setTagText] = useState("")
  const [rating, setRating] = useState<StudioShareRating>("G")
  const [license, setLicense] = useState<StudioShareLicense>("FREE")
  const [isPublic, setIsPublic] = useState(true)
  const [thumbnail, setThumbnail] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [createdNanoid, setCreatedNanoid] = useState<string | null>(null)

  const [loadTags, tagResult] = useLazyQuery(studioSceneTagsQuery)
  const [loadToken] = useLazyQuery(studioShareViewerTokenQuery, {
    fetchPolicy: "network-only",
  })
  const [createScene] = useMutation(createStudioSceneMutation)

  const kindsKey = props.kinds.join(",")
  // 開くたびに種類を合わせ、今の画面を撮る
  useEffect(() => {
    if (!props.isOpen) return
    setKind(props.kinds[0] ?? "SCENE")
    setCreatedNanoid(null)
    props
      .captureThumbnail()
      .then(setThumbnail)
      .catch(() => setThumbnail(null))
  }, [props.isOpen, kindsKey, props.layerId])

  // タグの入力補完（入力が止まってから）
  useEffect(() => {
    const word = tagText.trim()
    if (word.length === 0) return
    const timer = window.setTimeout(() => {
      loadTags({ variables: { search: word, limit: 8 } }).catch(() => {})
    }, 250)
    return () => window.clearTimeout(timer)
  }, [tagText])

  const addTags = (text: string) => {
    setTags((current) =>
      normalizeStudioShareTags([...current, ...splitStudioShareTags(text)]),
    )
    setTagText("")
  }

  const suggestions = (tagResult.data?.studioSceneTags ?? [])
    .map((tag) => tag.name)
    .filter((name) => !tags.includes(name))
    .slice(0, 8)

  const submit = async () => {
    if (authContext.isNotLoggedIn) {
      toast(t`公開するにはログインしてください`)
      return
    }
    if (title.trim().length === 0) {
      toast(t`タイトルを入れてください`)
      return
    }
    const shared = toShareableScene(props.scene, kind, props.layerId)
    if (shared === null) {
      toast(t`公開できないレイヤーです`)
      return
    }
    setIsSubmitting(true)
    try {
      const tokenResult = await loadToken()
      const token = tokenResult.data?.viewer?.token
      // 背景の画像・サムネイルはアップロードして URL にする（シーンの JSON には外の URL を入れられない）
      const urls = new Map<string, string>()
      for (const dataUrl of findSceneDataImages(shared)) {
        urls.set(dataUrl, await uploadPublicImage(dataUrl, token))
      }
      const sceneToSave = replaceSceneDataImages(shared, urls)
      if (toJsonBytes(sceneToSave) > studioShareMaxJsonBytes) {
        toast(t`シーンが大きすぎます（描画の線を減らしてください）`)
        return
      }
      const thumbnailUrl = thumbnail
        ? await uploadPublicImage(thumbnail, token)
        : null
      const result = await createScene({
        variables: {
          input: {
            kind,
            title: title.trim(),
            description: description.trim(),
            sceneJson: JSON.stringify(sceneToSave),
            thumbnailUrl,
            rating,
            license,
            isPublic,
            tags: normalizeStudioShareTags([
              ...tags,
              ...splitStudioShareTags(tagText),
            ]),
          },
        },
      })
      const nanoid = result.data?.createStudioScene.nanoid ?? null
      setCreatedNanoid(nanoid)
      setTitle("")
      setDescription("")
      setTags([])
      setTagText("")
      toast(t`公開しました`)
    } catch (error) {
      toast(toDisplayErrorMessage(error, t`公開できませんでした`))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="max-h-[92dvh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {props.layerId === null
              ? t`シーンを公開する`
              : t`この素材を公開する`}
          </DialogTitle>
          <DialogDescription>
            {t`公開したものは「みんなのシーン」に並び、ほかの人がスタジオに読み込んで使えます`}
          </DialogDescription>
          {hasDrawingImages(props.scene) && (
            <p
              className="text-amber-600 text-xs dark:text-amber-400"
              data-testid="studio-share-no-photos"
            >
              {t`描画に入れた写真は共有されません`}
            </p>
          )}
        </DialogHeader>
        {createdNanoid !== null ? (
          <div className="space-y-3 py-2 text-sm">
            <p>{t`公開しました。ページを見るとタグやライセンスを確かめられます`}</p>
            <Button asChild className="w-full">
              <Link
                to={`/generation/studio/scenes/${createdNanoid}`}
              >{t`公開したページを見る`}</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="relative overflow-hidden rounded-lg border bg-muted">
              {thumbnail ? (
                <img
                  src={thumbnail}
                  alt=""
                  className="aspect-[4/3] w-full object-cover"
                />
              ) : (
                <div className="flex aspect-[4/3] items-center justify-center text-muted-foreground text-xs">
                  {t`サムネイルなし`}
                </div>
              )}
              <Button
                size="sm"
                variant="secondary"
                className="absolute right-2 bottom-2 h-8 gap-1"
                onClick={() => props.captureThumbnail().then(setThumbnail)}
              >
                <RefreshCwIcon className="size-3.5" />
                {t`撮り直す`}
              </Button>
            </div>

            {props.kinds.length > 1 && (
              <div className="space-y-1.5">
                <Label>{t`公開する内容`}</Label>
                <div className="flex gap-2">
                  {props.kinds.map((item) => (
                    <Button
                      key={item}
                      size="sm"
                      variant={kind === item ? "default" : "outline"}
                      onClick={() => setKind(item)}
                    >
                      {item === "POSE"
                        ? t`ポーズだけ`
                        : item === "PERSON"
                          ? t`体型・髪も含める`
                          : labels.kind[item]}
                    </Button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <Label htmlFor="studio-share-title">{t`タイトル`}</Label>
              <Input
                id="studio-share-title"
                value={title}
                maxLength={80}
                placeholder={t`例: 教室で向かい合う2人`}
                onChange={(event) => setTitle(event.target.value)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="studio-share-description">{t`説明`}</Label>
              <Textarea
                id="studio-share-description"
                value={description}
                maxLength={2000}
                rows={3}
                placeholder={t`使い方のヒントなど（なくてもよい）`}
                onChange={(event) => setDescription(event.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="studio-share-tags">
                {t`タグ`}
                <span className="ml-1 font-normal text-muted-foreground text-xs">
                  {tags.length}/{studioShareMaxTags}
                </span>
              </Label>
              {tags.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {tags.map((tag) => (
                    <span
                      key={tag}
                      className="flex items-center gap-0.5 rounded-full bg-muted py-0.5 pr-1 pl-2 text-xs"
                    >
                      #{tag}
                      <button
                        type="button"
                        aria-label={t`タグを外す`}
                        className="rounded-full p-0.5 hover:bg-background"
                        onClick={() =>
                          setTags((current) =>
                            current.filter((item) => item !== tag),
                          )
                        }
                      >
                        <XIcon className="size-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <Input
                id="studio-share-tags"
                value={tagText}
                disabled={tags.length >= studioShareMaxTags}
                placeholder={t`例: 教室, 座り, 2人（Enter で追加）`}
                onChange={(event) => {
                  const value = event.target.value
                  if (/[,、，]$/.test(value)) addTags(value)
                  else setTagText(value)
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                    event.preventDefault()
                    addTags(tagText)
                  }
                }}
              />
              {tagText.trim().length > 0 && suggestions.length > 0 && (
                <div className="flex flex-wrap gap-1">
                  {suggestions.map((name) => (
                    <button
                      key={name}
                      type="button"
                      className="rounded-full border px-2 py-0.5 text-xs hover:bg-muted"
                      onClick={() => addTags(name)}
                    >
                      #{name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>{t`年齢区分`}</Label>
                <Select
                  value={rating}
                  onValueChange={(value) =>
                    setRating(value as StudioShareRating)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {studioShareRatings.map((item) => (
                      <SelectItem key={item} value={item}>
                        {labels.rating[item]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>{t`ライセンス`}</Label>
                <Select
                  value={license}
                  onValueChange={(value) =>
                    setLicense(value as StudioShareLicense)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {studioShareLicenses.map((item) => (
                      <SelectItem key={item} value={item}>
                        {labels.license[item]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <p className="text-muted-foreground text-xs">
              {labels.licenseDescription[license]}
            </p>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <div className="font-medium text-sm">{t`みんなに公開する`}</div>
                <div className="text-muted-foreground text-xs">{t`オフにすると自分だけが見られます`}</div>
              </div>
              <Switch checked={isPublic} onCheckedChange={setIsPublic} />
            </div>
          </div>
        )}
        <DialogFooter>
          {createdNanoid === null && (
            <Button
              onClick={submit}
              disabled={isSubmitting}
              className="w-full gap-1.5 sm:w-auto"
            >
              {isSubmitting && <Loader2Icon className="size-4 animate-spin" />}
              {t`公開する`}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
