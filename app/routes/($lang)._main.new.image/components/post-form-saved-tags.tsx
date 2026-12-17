import { useLingui } from "@lingui/react/macro"
import { CheckIcon, PlusIcon, StarIcon, XIcon } from "lucide-react"
import { useState } from "react"
import { useLocalStorage } from "usehooks-ts"
import type { Tag } from "~/components/tag/tag-input"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { cn } from "~/lib/utils"
import {
  addSavedPostTags,
  MAX_SAVED_POST_TAGS,
  normalizeSavedPostTags,
  removeSavedPostTag,
  SAVED_POST_TAGS_STORAGE_KEY,
} from "~/routes/($lang)._main.new.image/utils/saved-post-tags"

type Props = {
  /** 今付けているタグ */
  tags: Tag[]
  /** タグをこれ以上付けられないとき */
  isFull: boolean
  onAddTag(text: string): void
}

/**
 * よく使うタグ。登録しておいたタグを押すと 1 つずつ付けられる（マイキャラの名前など）
 * - 付けたタグはチェックを出して押せなくする
 * - 「編集」で登録・削除。今付けているタグをまとめて登録できる
 * - この端末のブラウザに保存する
 */
export function PostFormSavedTags(props: Props) {
  const { t } = useLingui()
  const [stored, setStored] = useLocalStorage<unknown>(
    SAVED_POST_TAGS_STORAGE_KEY,
    [],
    { initializeWithValue: false },
  )
  const savedTags = normalizeSavedPostTags(stored)
  const [isEditing, setIsEditing] = useState(false)
  const [draft, setDraft] = useState("")

  const attachedTexts = new Set(props.tags.map((tag) => tag.text))
  const unsavedAttachedTexts = props.tags
    .map((tag) => tag.text)
    .filter((text) => !savedTags.includes(text))
  const isSavedFull = savedTags.length >= MAX_SAVED_POST_TAGS

  const saveTags = (texts: string[]) => {
    setStored(addSavedPostTags(savedTags, texts))
  }

  const submitDraft = () => {
    const text = draft.trim()
    if (text === "") {
      return
    }
    saveTags([text])
    setDraft("")
  }

  const saveAttachedButton = unsavedAttachedTexts.length !== 0 && (
    <Button
      type="button"
      size="sm"
      variant="outline"
      disabled={isSavedFull}
      onClick={() => saveTags(unsavedAttachedTexts)}
      className="h-8 gap-1.5"
    >
      <StarIcon className="size-3.5" />
      {t`今付けているタグを登録（${unsavedAttachedTexts.length}）`}
    </Button>
  )

  return (
    <div className="space-y-2 pt-2">
      <div className="flex items-center justify-between gap-2">
        <p className="flex items-center gap-1 font-bold text-muted-foreground text-xs">
          <StarIcon className="size-3.5 fill-amber-400 text-amber-400" />
          {t`よく使うタグ`}
          {savedTags.length !== 0 && (
            <span className="font-normal">
              {`${savedTags.length}/${MAX_SAVED_POST_TAGS}`}
            </span>
          )}
        </p>
        {(savedTags.length !== 0 || isEditing) && (
          <Button
            type="button"
            size="sm"
            variant={isEditing ? "secondary" : "ghost"}
            className="h-7 px-2 text-xs"
            onClick={() => setIsEditing((value) => !value)}
          >
            {isEditing ? t`完了` : t`編集`}
          </Button>
        )}
      </div>

      {savedTags.length === 0 && !isEditing ? (
        <div className="space-y-2 rounded-md border border-dashed p-3">
          <p className="text-muted-foreground text-xs">
            {t`マイキャラの名前など、よく使うタグを登録しておくと、次からここを押すだけで追加できます`}
          </p>
          <div className="flex flex-wrap gap-2">
            {saveAttachedButton}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="h-8 gap-1.5"
              onClick={() => setIsEditing(true)}
            >
              <PlusIcon className="size-3.5" />
              {t`タグを入力して登録`}
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          {savedTags.map((text) => {
            if (isEditing) {
              return (
                <span
                  key={text}
                  className="inline-flex h-8 items-center rounded-md border bg-secondary pl-3 text-secondary-foreground text-sm"
                >
                  {text}
                  <button
                    type="button"
                    aria-label={t`${text}をよく使うタグから外す`}
                    className="flex h-full items-center px-2 text-muted-foreground hover:text-destructive"
                    onClick={() => setStored(removeSavedPostTag(savedTags, text))}
                  >
                    <XIcon className="size-3.5" />
                  </button>
                </span>
              )
            }
            const isAttached = attachedTexts.has(text)
            return (
              <Button
                key={text}
                type="button"
                size="sm"
                variant={isAttached ? "secondary" : "outline"}
                disabled={isAttached || props.isFull}
                aria-pressed={isAttached}
                onClick={() => props.onAddTag(text)}
                className={cn("h-8 gap-1 px-2.5", {
                  "disabled:opacity-60": isAttached,
                })}
              >
                {isAttached ? (
                  <CheckIcon className="size-3.5 text-primary" />
                ) : (
                  <PlusIcon className="size-3.5 text-muted-foreground" />
                )}
                {text}
              </Button>
            )
          })}
        </div>
      )}

      {isEditing && (
        <div className="space-y-2 rounded-md bg-muted/50 p-3">
          <div className="flex gap-2">
            <Input
              value={draft}
              maxLength={160}
              disabled={isSavedFull}
              placeholder={
                isSavedFull
                  ? t`よく使うタグは${MAX_SAVED_POST_TAGS}個までです`
                  : t`登録するタグを入力`
              }
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                // 投稿フォームの送信や IME の確定と重ならないようにする
                if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                  event.preventDefault()
                  submitDraft()
                }
              }}
              className="h-8 bg-background"
            />
            <Button
              type="button"
              size="sm"
              className="h-8 shrink-0"
              disabled={isSavedFull || draft.trim() === ""}
              onClick={submitDraft}
            >
              {t`登録`}
            </Button>
          </div>
          {saveAttachedButton}
          <p className="text-muted-foreground text-xs">
            {t`よく使うタグはこの端末のブラウザに保存されます`}
          </p>
        </div>
      )}
    </div>
  )
}
