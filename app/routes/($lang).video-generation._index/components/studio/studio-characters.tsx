import { useLingui } from "@lingui/react/macro"
import { ChevronDownIcon, RefreshCwIcon, UsersIcon } from "lucide-react"
import { useEffect, useState } from "react"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Textarea } from "~/components/ui/textarea"
import { cn } from "~/lib/utils"
import type { StudioCharacter } from "~/routes/($lang).video-generation._index/utils/video-studio-api"

type Props = {
  characters: StudioCharacter[]
  disabled: boolean
  /** 描き直す絵の枚数とコイン（絵が 1 枚もなければ出さない） */
  redraw: { count: number; coins: number | null } | null
  onSave: (characters: StudioCharacter[]) => Promise<boolean>
  onRedrawAll: () => void
}

/**
 * 登場人物の見た目（全シーンの絵に入るタグ）。直したら全部の絵を描き直せる
 */
export function StudioCharacters(props: Props) {
  const { t } = useLingui()
  const [isOpen, setIsOpen] = useState(false)
  const [draft, setDraft] = useState(props.characters)
  const [changed, setChanged] = useState(false)

  useEffect(() => {
    setDraft(props.characters)
  }, [props.characters])

  if (props.characters.length === 0) return null

  const edit = (id: string, patch: Partial<StudioCharacter>) =>
    setDraft((prev) =>
      prev.map((character) =>
        character.id === id ? { ...character, ...patch } : character,
      ),
    )

  const save = async () => {
    const ok = await props.onSave(draft)
    if (ok) setChanged(true)
  }

  const isDirty = JSON.stringify(draft) !== JSON.stringify(props.characters)

  return (
    <div className="rounded-2xl border bg-card" data-testid="studio-characters">
      <button
        type="button"
        onClick={() => setIsOpen((open) => !open)}
        className="flex w-full items-center gap-2 p-3 text-left text-sm"
      >
        <UsersIcon className="size-4" />
        <span className="font-semibold">{t`登場人物の見た目`}</span>
        <span className="line-clamp-1 text-muted-foreground text-xs">
          {props.characters.map((character) => character.name).join("・")}
        </span>
        <ChevronDownIcon
          className={cn(
            "ml-auto size-4 transition-transform",
            isOpen && "rotate-180",
          )}
        />
      </button>
      {isOpen && (
        <div className="flex flex-col gap-3 border-t p-3">
          <p className="text-muted-foreground text-xs">
            {t`ここに書いた英語のタグが、その人物が出るすべてのシーンの絵に入ります。髪や服の色は先に書くと混ざりにくくなります（例: (dark blue hair:1.3)）。`}
          </p>
          {draft.map((character) => (
            <div key={character.id} className="flex flex-col gap-1.5">
              <Input
                value={character.name}
                maxLength={30}
                onChange={(event) =>
                  edit(character.id, { name: event.target.value })
                }
                aria-label={t`名前`}
                className="h-8 max-w-60 font-semibold text-sm"
              />
              <select
                value={character.voice ?? "eve"}
                onChange={(event) =>
                  edit(character.id, {
                    voice: event.target.value as StudioCharacter["voice"],
                  })
                }
                aria-label={t`声`}
                className="h-8 max-w-60 rounded-md border bg-background px-2 text-xs"
              >
                <option value="eve">{t`声: 明るい女性`}</option>
                <option value="ara">{t`声: 落ち着いた女性`}</option>
                <option value="sal">{t`声: やわらかい・子ども`}</option>
                <option value="leo">{t`声: 若い男性`}</option>
                <option value="rex">{t`声: 大人の男性`}</option>
              </select>
              <Textarea
                value={character.tags}
                rows={2}
                maxLength={300}
                onChange={(event) =>
                  edit(character.id, { tags: event.target.value })
                }
                aria-label={t`見た目のタグ`}
                className="min-h-0 resize-none font-mono text-xs"
              />
            </div>
          ))}
          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              disabled={props.disabled || !isDirty}
              onClick={() => void save()}
            >
              {t`保存`}
            </Button>
            {props.redraw && (
              <Button
                size="sm"
                variant={changed ? "default" : "outline"}
                disabled={props.disabled || isDirty}
                onClick={() => {
                  setChanged(false)
                  props.onRedrawAll()
                }}
              >
                <RefreshCwIcon className="mr-1 size-3.5" />
                {t`全部の絵を描き直す（${props.redraw.count} 枚）`}
                {props.redraw.coins !== null && (
                  <span className="ml-1 opacity-70">
                    {t`${props.redraw.coins} コイン`}
                  </span>
                )}
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
