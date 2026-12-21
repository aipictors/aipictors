import { useLingui } from "@lingui/react/macro"
import { useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import {
  CheckIcon,
  ImagePlusIcon,
  Loader2Icon,
  PencilIcon,
  PlusIcon,
  Trash2Icon,
  UsersIcon,
  XIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import {
  createVideoCharacter,
  deleteVideoCharacter,
  updateVideoCharacter,
  VIDEO_CHARACTERS_PER_VIDEO,
  type VideoCharacter,
} from "~/routes/($lang).video-generation._index/utils/video-characters-api"
import { isAipictorsImageUrl } from "~/routes/($lang).video-generation._index/utils/video-generation-utils"

type Props = {
  characters: VideoCharacter[]
  onCharactersChange: (characters: VideoCharacter[]) => void
  selectedIds: string[]
  onSelectedIdsChange: (ids: string[]) => void
  /** 動画の履歴・ストーリーの履歴にある画像（登録の元にできる） */
  videoImageUrls: string[]
  storyImageUrls: string[]
  /** ファイルを Aipictors に置いて URL を返す（アップロードの登録用） */
  uploadImage: (file: File) => Promise<string | null>
  disabled?: boolean
  /** 選んだ人物の使われ方の説明（画像を参照する / 説明の文章を足す） */
  note: string
}

type Tab = "saved" | "history" | "upload"
type HistoryKind = "image" | "video" | "story"

const PAGE_SIZE = 60

/**
 * 動画の登場人物を、画像で指定する（最大 4 人）。
 * 登録した人物（プリセット）から選ぶか、履歴（画像・動画・ストーリー）やアップロードの画像から名前を付けて登録する。
 * 登録した画像は履歴を消しても残る。名前・説明の編集と削除もここでできる
 */
export function VideoCharacterField(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const selected = props.selectedIds
    .map((id) => props.characters.find((character) => character.id === id))
    .filter((character): character is VideoCharacter => Boolean(character))

  const toggle = (id: string) => {
    if (props.selectedIds.includes(id)) {
      props.onSelectedIdsChange(
        props.selectedIds.filter((value) => value !== id),
      )
      return true
    }
    if (props.selectedIds.length >= VIDEO_CHARACTERS_PER_VIDEO) {
      toast(t`登場人物は${VIDEO_CHARACTERS_PER_VIDEO}人までです`)
      return false
    }
    props.onSelectedIdsChange([...props.selectedIds, id])
    return true
  }

  return (
    <div className="flex flex-col gap-2" data-testid="video-characters">
      <div className="flex items-baseline justify-between gap-2">
        <span className="font-semibold text-sm">{t`登場人物（任意）`}</span>
        <span className="text-muted-foreground text-xs">
          {t`画像で指定します・最大${VIDEO_CHARACTERS_PER_VIDEO}人`}
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {selected.map((character) => (
          <span
            key={character.id}
            className="flex items-center gap-1.5 rounded-full border bg-background py-1 pr-1.5 pl-1 text-sm"
            data-testid="video-character-chip"
          >
            <img
              src={character.imageUrl}
              alt=""
              className="size-7 rounded-full object-cover"
            />
            <span className="max-w-28 truncate">{character.name}</span>
            <button
              type="button"
              disabled={props.disabled}
              onClick={() => toggle(character.id)}
              className="flex size-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              aria-label={t`${character.name} を外す`}
            >
              <XIcon className="size-3.5" />
            </button>
          </span>
        ))}
        {selected.length < VIDEO_CHARACTERS_PER_VIDEO && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={props.disabled}
            onClick={() => setIsOpen(true)}
            className="rounded-full border-dashed"
            data-testid="video-character-add"
          >
            <PlusIcon className="mr-1 size-4" />
            {selected.length === 0 ? t`人物を追加` : t`もう1人追加`}
          </Button>
        )}
        {selected.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsOpen(true)}
          >
            <UsersIcon className="mr-1 size-4" />
            {t`管理`}
          </Button>
        )}
      </div>
      {selected.length > 0 && (
        <p className="text-muted-foreground text-xs">{props.note}</p>
      )}
      {isOpen && (
        <CharacterDialog
          {...props}
          toggle={toggle}
          onClose={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}

type DialogProps = Props & {
  toggle: (id: string) => boolean
  onClose: () => void
}

function CharacterDialog(props: DialogProps) {
  const { t } = useLingui()
  const [tab, setTab] = useState<Tab>(
    props.characters.length > 0 ? "saved" : "history",
  )
  const [kind, setKind] = useState<HistoryKind>("image")
  // 登録しようとしている画像（履歴・アップロード）
  const [draftUrl, setDraftUrl] = useState<string | null>(null)
  const [draftName, setDraftName] = useState("")
  const [isBusy, setIsBusy] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [editDescription, setEditDescription] = useState("")
  const fileRef = useRef<HTMLInputElement>(null)

  const startDraft = (url: string) => {
    setDraftUrl(url)
    setDraftName(t`人物${props.characters.length + 1}`)
  }

  const register = async () => {
    if (!draftUrl || isBusy) return
    const name = draftName.trim()
    if (!name) {
      toast(t`名前を入れてください`)
      return
    }
    setIsBusy(true)
    const result = await createVideoCharacter({ name, imageUrl: draftUrl })
    setIsBusy(false)
    if (!result.ok) {
      toast(result.message ?? t`登録できませんでした`)
      return
    }
    props.onCharactersChange([result.data, ...props.characters])
    // 登録した人物は、そのまま選ぶ
    if (props.selectedIds.length < VIDEO_CHARACTERS_PER_VIDEO) {
      props.onSelectedIdsChange([...props.selectedIds, result.data.id])
    }
    setDraftUrl(null)
    setTab("saved")
    toast(t`${name} を登録しました。履歴を消しても残ります`)
  }

  const onUploadFile = async (file: File | undefined) => {
    if (!file) return
    if (!file.type.startsWith("image/")) {
      toast(t`画像ファイルを選んでください`)
      return
    }
    setIsBusy(true)
    const url = await props.uploadImage(file)
    setIsBusy(false)
    if (!url) {
      toast(t`画像をアップロードできませんでした`)
      return
    }
    startDraft(url)
  }

  const saveEdit = async () => {
    if (!editingId || isBusy) return
    setIsBusy(true)
    const result = await updateVideoCharacter({
      id: editingId,
      name: editName.trim(),
      description: editDescription.trim(),
    })
    setIsBusy(false)
    if (!result.ok) {
      toast(result.message ?? t`保存できませんでした`)
      return
    }
    props.onCharactersChange(
      props.characters.map((character) =>
        character.id === editingId ? result.data : character,
      ),
    )
    setEditingId(null)
  }

  const remove = async (character: VideoCharacter) => {
    if (
      !window.confirm(
        t`「${character.name}」を削除しますか？作った動画や履歴には影響しません`,
      )
    ) {
      return
    }
    const result = await deleteVideoCharacter(character.id)
    if (!result.ok) {
      toast(result.message ?? t`削除できませんでした`)
      return
    }
    props.onCharactersChange(
      props.characters.filter((value) => value.id !== character.id),
    )
    props.onSelectedIdsChange(
      props.selectedIds.filter((id) => id !== character.id),
    )
    if (editingId === character.id) setEditingId(null)
  }

  const tabs: { value: Tab; label: string }[] = [
    { value: "saved", label: t`登録した人物` },
    { value: "history", label: t`履歴から` },
    { value: "upload", label: t`アップロード` },
  ]

  return (
    <Dialog open onOpenChange={(open) => !open && props.onClose()}>
      <DialogContent
        className="flex max-h-[88vh] max-w-2xl flex-col gap-3"
        data-testid="video-character-dialog"
      >
        <DialogTitle>{t`登場人物を選ぶ`}</DialogTitle>
        <DialogDescription>
          {t`人物の画像を登録すると、いつでも選べます。登録した画像は、履歴を消しても残ります（最大${VIDEO_CHARACTERS_PER_VIDEO}人まで同時に使えます）`}
        </DialogDescription>
        <div
          role="tablist"
          className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1"
        >
          {tabs.map((item) => (
            <button
              key={item.value}
              type="button"
              role="tab"
              aria-selected={tab === item.value}
              onClick={() => {
                setTab(item.value)
                setDraftUrl(null)
              }}
              className={cn(
                "rounded-lg py-1.5 font-semibold text-sm transition-colors",
                tab === item.value
                  ? "bg-background shadow"
                  : "text-muted-foreground",
              )}
              data-testid={`video-character-tab-${item.value}`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="min-h-48 overflow-y-auto">
          {tab === "saved" && (
            <div className="flex flex-col gap-3">
              {props.characters.length === 0 ? (
                <p className="py-10 text-center text-muted-foreground text-sm">
                  {t`まだ人物がいません。「履歴から」か「アップロード」で、画像を登録してください`}
                </p>
              ) : (
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                  {props.characters.map((character) => {
                    const isSelected = props.selectedIds.includes(character.id)
                    return (
                      <div
                        key={character.id}
                        className="flex flex-col gap-1"
                        data-testid="video-character-card"
                      >
                        <button
                          type="button"
                          onClick={() => props.toggle(character.id)}
                          aria-pressed={isSelected}
                          className={cn(
                            "relative aspect-square overflow-hidden rounded-xl border-2 bg-muted",
                            isSelected
                              ? "border-violet-500 ring-2 ring-violet-300"
                              : "border-transparent",
                          )}
                        >
                          <img
                            src={character.imageUrl}
                            alt={character.name}
                            className="size-full object-cover"
                            loading="lazy"
                          />
                          {isSelected && (
                            <span className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-violet-600 text-white">
                              <CheckIcon className="size-4" />
                            </span>
                          )}
                        </button>
                        <div className="flex items-center gap-1">
                          <span className="min-w-0 flex-1 truncate text-xs">
                            {character.name}
                          </span>
                          <button
                            type="button"
                            className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                            aria-label={t`${character.name} を編集`}
                            onClick={() => {
                              setEditingId(character.id)
                              setEditName(character.name)
                              setEditDescription(character.description)
                            }}
                          >
                            <PencilIcon className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted"
                            aria-label={t`${character.name} を削除`}
                            onClick={() => void remove(character)}
                          >
                            <Trash2Icon className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
              {editingId && (
                <div className="flex flex-col gap-2 rounded-xl border bg-muted/40 p-3">
                  <Input
                    value={editName}
                    maxLength={20}
                    onChange={(event) => setEditName(event.target.value)}
                    aria-label={t`名前`}
                  />
                  <Textarea
                    value={editDescription}
                    rows={2}
                    maxLength={300}
                    onChange={(event) => setEditDescription(event.target.value)}
                    aria-label={t`見た目の説明`}
                    placeholder={t`見た目の説明（ストーリーの登場人物に入ります）`}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      disabled={isBusy}
                      onClick={() => void saveEdit()}
                    >
                      {t`保存`}
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => setEditingId(null)}
                    >
                      {t`やめる`}
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "history" && !draftUrl && (
            <div className="flex flex-col gap-2">
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { value: "image", label: t`画像` },
                    { value: "video", label: t`動画` },
                    { value: "story", label: t`ストーリー` },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.value}
                    type="button"
                    aria-pressed={kind === item.value}
                    onClick={() => setKind(item.value)}
                    className={cn(
                      "rounded-full border px-3 py-1 text-sm",
                      kind === item.value
                        ? "border-transparent bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white"
                        : "bg-background",
                    )}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
              <HistoryGrid
                kind={kind}
                videoImageUrls={props.videoImageUrls}
                storyImageUrls={props.storyImageUrls}
                onPick={startDraft}
              />
            </div>
          )}

          {tab === "upload" && !draftUrl && (
            <div className="flex flex-col items-center gap-3 py-8">
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                className="hidden"
                data-testid="video-character-file"
                onChange={(event) => {
                  void onUploadFile(event.target.files?.[0])
                  event.target.value = ""
                }}
              />
              <Button
                variant="outline"
                disabled={isBusy}
                onClick={() => fileRef.current?.click()}
              >
                {isBusy ? (
                  <Loader2Icon className="mr-2 size-4 animate-spin" />
                ) : (
                  <ImagePlusIcon className="mr-2 size-4" />
                )}
                {t`人物の画像を選ぶ`}
              </Button>
              <p className="text-center text-muted-foreground text-xs">
                {t`顔や服がはっきり写った画像がおすすめです`}
              </p>
            </div>
          )}

          {tab !== "saved" && draftUrl && (
            <div className="flex flex-col items-center gap-3 py-2">
              <img
                src={draftUrl}
                alt=""
                className="max-h-56 rounded-xl border object-contain"
              />
              <Input
                value={draftName}
                maxLength={20}
                onChange={(event) => setDraftName(event.target.value)}
                aria-label={t`名前`}
                className="max-w-xs"
                data-testid="video-character-name"
              />
              <div className="flex gap-2">
                <Button
                  disabled={isBusy}
                  onClick={() => void register()}
                  data-testid="video-character-register"
                >
                  {isBusy && (
                    <Loader2Icon className="mr-2 size-4 animate-spin" />
                  )}
                  {t`登録して使う`}
                </Button>
                <Button variant="ghost" onClick={() => setDraftUrl(null)}>
                  {t`やめる`}
                </Button>
              </div>
            </div>
          )}
        </div>

        <Button onClick={props.onClose} data-testid="video-character-done">
          {props.selectedIds.length > 0
            ? t`決定（${props.selectedIds.length}人）`
            : t`閉じる`}
        </Button>
      </DialogContent>
    </Dialog>
  )
}

/** 履歴の画像（生成した画像・動画・ストーリー）の一覧 */
function HistoryGrid(props: {
  kind: HistoryKind
  videoImageUrls: string[]
  storyImageUrls: string[]
  onPick: (url: string) => void
}) {
  const { t } = useLingui()
  const [limit, setLimit] = useState(PAGE_SIZE)
  const { data, loading } = useQuery(CharacterPickerResultsQuery, {
    skip: props.kind !== "image",
    variables: { offset: 0, limit },
    fetchPolicy: "cache-and-network",
  })
  useEffect(() => {
    setLimit(PAGE_SIZE)
  }, [props.kind])

  const urls =
    props.kind === "image"
      ? (data?.viewer?.imageGenerationResults ?? [])
          .map((result) => ({
            url: result.imageUrl ?? "",
            thumb: result.thumbnailUrl || result.imageUrl || "",
          }))
          .filter((item) => item.url)
      : (props.kind === "video" ? props.videoImageUrls : props.storyImageUrls)
          .filter((url) => isAipictorsImageUrl(url))
          .map((url) => ({ url, thumb: url }))

  return (
    <div className="flex flex-col gap-2">
      <div
        className="grid grid-cols-3 gap-2 sm:grid-cols-5"
        data-testid="video-character-history"
      >
        {urls.map((item) => (
          <button
            key={item.url}
            type="button"
            onClick={() => props.onPick(item.url)}
            className="aspect-square overflow-hidden rounded-lg border bg-muted transition hover:ring-2 hover:ring-violet-500"
          >
            <img
              src={item.thumb}
              alt=""
              className="size-full object-cover"
              loading="lazy"
            />
          </button>
        ))}
        {props.kind === "image" && loading && urls.length === 0 && (
          <div className="col-span-full flex justify-center py-10">
            <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
          </div>
        )}
        {!loading && urls.length === 0 && (
          <p className="col-span-full py-10 text-center text-muted-foreground text-sm">
            {t`この履歴にはまだ画像がありません`}
          </p>
        )}
      </div>
      {props.kind === "image" && urls.length >= limit && (
        <Button
          variant="outline"
          disabled={loading}
          onClick={() => setLimit((value) => value + PAGE_SIZE)}
        >
          {t`もっと見る`}
        </Button>
      )}
    </div>
  )
}

const CharacterPickerResultsQuery = graphql(
  `query VideoCharacterPickerImageGenerationResults($offset: Int!, $limit: Int!) {
    viewer {
      id
      imageGenerationResults(offset: $offset, limit: $limit, where: {}) {
        id
        imageUrl
        thumbnailUrl
      }
    }
  }`,
)
