import { useLingui } from "@lingui/react/macro"
import {
  BoxIcon,
  CheckIcon,
  ImageIcon,
  PencilIcon,
  UserIcon,
  WandSparklesIcon,
  XIcon,
} from "lucide-react"
import { useState } from "react"
import { Textarea } from "~/components/ui/textarea"
import { useGenerationContext } from "~/routes/($lang).generation._index/hooks/use-generation-context"
import {
  findAutoTagLayers,
  studioAddedAngleKey,
  studioAddedLightingKey,
  studioAddedPromptKey,
  toStudioUserPrompt,
} from "~/routes/($lang).generation_.studio/utils/studio-generation"
import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  scene: StudioScene
  /** 人物の見た目を書き換えるため、その人を選んで詳細を開く */
  onEditLayer: (id: string) => void
  /** 物・背景の言葉をその場で書き換える（空にすると足さない） */
  onChangeLayerTags: (id: string, tags: string) => void
}

const readTagList = (key: string): string[] => {
  try {
    const raw = JSON.parse(localStorage.getItem(key) ?? "[]")
    return Array.isArray(raw) ? raw.map(String) : []
  } catch {
    return []
  }
}

/**
 * スタジオのプロンプト欄: ポジティブ・ネガティブを生成画面と同じように書け、
 * 生成のとき自動で足す言葉（人物・物・背景）を見える形で並べて、押すと書き換え・× で外せる
 */
export function StudioPromptBox(props: Props) {
  const { t } = useLingui()
  const context = useGenerationContext()
  // 生成のあとはプロンプトに自動の言葉が入っているので、自分で書いた部分だけを出す
  const userPrompt =
    typeof window === "undefined"
      ? context.config.promptText
      : toStudioUserPrompt({
          prompt: context.config.promptText,
          addedPrompt: localStorage.getItem(studioAddedPromptKey),
          addedLighting: readTagList(studioAddedLightingKey),
          addedAngle: readTagList(studioAddedAngleKey),
        })
  const autoLayers = findAutoTagLayers(props.scene)
  const [editing, setEditing] = useState<{ id: string; text: string } | null>(
    null,
  )
  const commitEditing = () => {
    if (editing === null) return
    props.onChangeLayerTags(editing.id, editing.text.trim())
    setEditing(null)
  }

  const changePositive = (text: string) => {
    // 自動の言葉は生成のときに足し直すので、書いた本文だけにしておく
    localStorage.removeItem(studioAddedPromptKey)
    localStorage.removeItem(studioAddedLightingKey)
    localStorage.removeItem(studioAddedAngleKey)
    context.updatePrompt(text)
  }

  const kindIcon = (kind: string) =>
    kind === "person" ? (
      <UserIcon className="size-3.5 shrink-0" />
    ) : kind === "background" ? (
      <ImageIcon className="size-3.5 shrink-0" />
    ) : (
      <BoxIcon className="size-3.5 shrink-0" />
    )

  return (
    <section className="space-y-2.5" data-testid="studio-prompt-box">
      <div className="space-y-1">
        <label
          htmlFor="studio-positive-prompt"
          className="flex items-center gap-1.5 font-semibold text-xs"
        >
          <span className="size-2 rounded-full bg-emerald-500" />
          {t`ポジティブ（描きたいもの）`}
        </label>
        <Textarea
          id="studio-positive-prompt"
          value={userPrompt}
          onChange={(event) => changePositive(event.target.value)}
          placeholder={t`例: masterpiece, best quality, 夕焼けの街、ジオラマ風`}
          rows={3}
          className="min-h-16 text-sm"
          data-testid="studio-prompt-input"
        />
      </div>
      <div className="space-y-1">
        <label
          htmlFor="studio-negative-prompt"
          className="flex items-center gap-1.5 font-semibold text-xs"
        >
          <span className="size-2 rounded-full bg-rose-500" />
          {t`ネガティブ（描きたくないもの）`}
        </label>
        <Textarea
          id="studio-negative-prompt"
          value={context.config.negativePromptText}
          onChange={(event) => context.updateNegativePrompt(event.target.value)}
          placeholder={t`例: worst quality, low quality, text, watermark`}
          rows={2}
          className="min-h-12 text-sm"
          data-testid="studio-negative-prompt-input"
        />
      </div>
      <div
        className="space-y-1.5 rounded-xl border border-dashed bg-muted/40 p-2.5"
        data-testid="studio-auto-tags"
      >
        <p className="flex items-center gap-1.5 font-semibold text-xs">
          <WandSparklesIcon className="size-3.5 text-violet-500" />
          {t`生成のとき自動で足す言葉`}
        </p>
        {autoLayers.length === 0 ? (
          <p className="text-muted-foreground text-xs">
            {t`置いた人物・物・背景の言葉がここに並びます`}
          </p>
        ) : (
          <ul className="flex flex-wrap gap-1.5">
            {autoLayers.map((item) =>
              editing?.id === item.id ? (
                <li
                  key={item.id}
                  className="flex w-full items-center gap-1 rounded-full border border-violet-400 bg-background py-0.5 pr-0.5 pl-2 text-xs"
                >
                  {kindIcon(item.kind)}
                  <span className="shrink-0 font-medium">{item.name}</span>
                  <input
                    // 押した直後にそのまま書き換えられるように
                    ref={(element) => {
                      if (element && document.activeElement !== element) {
                        element.focus()
                      }
                    }}
                    value={editing.text}
                    onChange={(event) =>
                      setEditing({ id: item.id, text: event.target.value })
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter") commitEditing()
                      if (event.key === "Escape") setEditing(null)
                    }}
                    onBlur={commitEditing}
                    maxLength={400}
                    aria-label={t`${item.name}の代わりに足す言葉`}
                    placeholder={t`例: building, skyscraper`}
                    className="h-7 min-w-0 flex-1 bg-transparent outline-none"
                  />
                  <button
                    type="button"
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={commitEditing}
                    aria-label={t`決定`}
                    className="flex size-6 shrink-0 items-center justify-center rounded-full bg-violet-500 text-white"
                  >
                    <CheckIcon className="size-3.5" />
                  </button>
                </li>
              ) : (
                <li
                  key={item.id}
                  className="flex max-w-full items-center rounded-full border bg-background text-xs"
                >
                  <button
                    type="button"
                    onClick={() =>
                      item.kind === "person"
                        ? props.onEditLayer(item.id)
                        : setEditing({ id: item.id, text: item.tags })
                    }
                    title={t`押すと言葉を書き換えられます`}
                    className="group flex min-w-0 items-center gap-1 rounded-full py-1 pr-1 pl-2 hover:bg-muted"
                  >
                    {kindIcon(item.kind)}
                    <span className="shrink-0 font-medium">{item.name}</span>
                    <span className="truncate text-muted-foreground">
                      {item.tags}
                    </span>
                    <PencilIcon className="size-3 shrink-0 text-muted-foreground opacity-60 group-hover:opacity-100" />
                  </button>
                  {item.kind !== "person" && (
                    <button
                      type="button"
                      onClick={() => props.onChangeLayerTags(item.id, "")}
                      aria-label={t`${item.name}の言葉を足さない`}
                      title={t`この言葉を足さない`}
                      className="mr-0.5 flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
                    >
                      <XIcon className="size-3.5" />
                    </button>
                  )}
                </li>
              ),
            )}
          </ul>
        )}
        <p className="text-[11px] text-muted-foreground leading-relaxed">
          {t`物を別の物に見立てるとき（冷蔵庫をビルに、など）は、押して言葉を書き換えるか × で外してください。人数・カメラの向き・光の言葉も自動で足します。`}
        </p>
      </div>
    </section>
  )
}
