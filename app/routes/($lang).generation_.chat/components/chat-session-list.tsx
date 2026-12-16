import { useLingui } from "@lingui/react/macro"
import {
  Clapperboard,
  ImagesIcon,
  Loader2Icon,
  MessageSquareIcon,
  MoreHorizontalIcon,
  PencilIcon,
  PersonStanding,
  PlusIcon,
  SlidersHorizontalIcon,
  Trash2Icon,
} from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "~/components/ui/dropdown-menu"
import { useVideoGenerationEnabled } from "~/hooks/use-video-generation-enabled"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import type { GenerationChatSessionSummary } from "~/routes/($lang).generation_.chat/types/generation-chat"

type Props = {
  sessions: GenerationChatSessionSummary[]
  currentId: string | null
  isLoading: boolean
  hasMore: boolean
  onNew: () => void
  onOpen: (id: string) => void
  onMore: () => void
  /** 生成履歴（作った絵の一覧）を開く */
  onOpenResults: () => void
  onDelete: (id: string) => Promise<boolean>
  onRename: (id: string, title: string) => Promise<boolean>
}

const dayKey = (seconds: number) => {
  const date = new Date(seconds * 1000)
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
}

/**
 * 左の列（スマホは横から出るシート）: 新しい会話・過去の会話・ほかの作り方への入口
 */
export function ChatSessionList(props: Props) {
  const { t } = useLingui()
  const videoEnabled = useVideoGenerationEnabled()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [title, setTitle] = useState("")

  const today = dayKey(Date.now() / 1000)
  const yesterday = dayKey(Date.now() / 1000 - 86400)
  const groupLabel = (seconds: number) => {
    const key = dayKey(seconds)
    if (key === today) return t`今日`
    if (key === yesterday) return t`昨日`
    return t`それより前`
  }

  let lastLabel = ""

  return (
    <div className="flex h-full min-h-0 flex-col gap-3 p-3">
      {/* 横から出るシートでは右上に×が重なるので、そのぶん右を空ける（PC の左の列は×がないので空けない） */}
      <Button
        onClick={props.onNew}
        className="w-full gap-1.5 rounded-full bg-gradient-to-r from-fuchsia-500 to-violet-500 text-white hover:opacity-90 [[role=dialog]_&]:w-[calc(100%-2.5rem)]"
        data-testid="chat-new-session"
      >
        <PlusIcon className="size-4" />
        {t`新しい会話`}
      </Button>

      <div className="min-h-0 flex-1 overflow-y-auto">
        <p className="px-1 pb-1 font-semibold text-muted-foreground text-xs">
          {t`会話の履歴`}
        </p>
        {props.sessions.length === 0 && !props.isLoading && (
          <p className="px-1 py-2 text-muted-foreground text-xs">
            {t`まだありません。話しかけると、ここに残ります`}
          </p>
        )}
        <ul className="space-y-0.5">
          {props.sessions.map((session) => {
            const label = groupLabel(session.updatedAt)
            const header = label !== lastLabel ? label : null
            lastLabel = label
            const isCurrent = session.id === props.currentId
            return (
              <li key={session.id}>
                {header && (
                  <p className="px-1 pt-2 pb-0.5 text-[11px] text-muted-foreground">
                    {header}
                  </p>
                )}
                {editingId === session.id ? (
                  <form
                    className="flex gap-1"
                    onSubmit={async (event) => {
                      event.preventDefault()
                      const ok = await props.onRename(session.id, title)
                      if (!ok) toast(t`名前を変えられませんでした`)
                      setEditingId(null)
                    }}
                  >
                    <input
                      ref={(element) => element?.focus()}
                      value={title}
                      maxLength={40}
                      onChange={(event) => setTitle(event.target.value)}
                      onBlur={() => setEditingId(null)}
                      className="h-8 min-w-0 flex-1 rounded-md border bg-background px-2 text-sm"
                    />
                  </form>
                ) : (
                  <div
                    className={cn(
                      "group flex items-center rounded-lg pr-1 text-sm",
                      isCurrent
                        ? "bg-violet-100 font-semibold text-violet-900 dark:bg-violet-950 dark:text-violet-100"
                        : "hover:bg-muted",
                    )}
                  >
                    <button
                      type="button"
                      onClick={() => props.onOpen(session.id)}
                      className="flex min-w-0 flex-1 items-center gap-2 px-2 py-2 text-left"
                    >
                      <MessageSquareIcon className="size-3.5 shrink-0 opacity-60" />
                      <span className="truncate">
                        {session.title || t`無題の会話`}
                      </span>
                    </button>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <button
                          type="button"
                          aria-label={t`会話のメニュー`}
                          className="rounded p-1.5 opacity-60 hover:bg-background hover:opacity-100"
                        >
                          <MoreHorizontalIcon className="size-4" />
                        </button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuItem
                          onClick={() => {
                            setTitle(session.title)
                            setEditingId(session.id)
                          }}
                        >
                          <PencilIcon className="mr-2 size-4" />
                          {t`名前を変える`}
                        </DropdownMenuItem>
                        <DropdownMenuItem
                          className="text-destructive"
                          onClick={async () => {
                            if (
                              !window.confirm(
                                t`この会話を消しますか？（作った画像は生成履歴に残ります）`,
                              )
                            ) {
                              return
                            }
                            const ok = await props.onDelete(session.id)
                            toast(
                              ok
                                ? t`会話を消しました`
                                : t`消せませんでした`,
                            )
                          }}
                        >
                          <Trash2Icon className="mr-2 size-4" />
                          {t`会話を消す`}
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </div>
                )}
              </li>
            )
          })}
        </ul>
        {props.isLoading && (
          <Loader2Icon className="mx-auto my-2 size-4 animate-spin text-muted-foreground" />
        )}
        {props.hasMore && !props.isLoading && (
          <button
            type="button"
            onClick={props.onMore}
            className="w-full py-2 text-center text-muted-foreground text-xs underline"
          >
            {t`もっと見る`}
          </button>
        )}
      </div>

      <nav className="space-y-0.5 border-t pt-2 text-sm" aria-label={t`ほかの作り方`}>
        <button
          type="button"
          onClick={props.onOpenResults}
          className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-muted"
          data-testid="chat-open-results"
        >
          <ImagesIcon className="size-4 text-muted-foreground" />
          {t`生成履歴（作った絵の一覧）`}
        </button>
        <Link
          to="/generation?mode=advanced"
          className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted"
          data-testid="chat-to-classic"
        >
          <SlidersHorizontalIcon className="size-4 text-muted-foreground" />
          <span className="min-w-0">
            <span className="block">{t`設定して作る（従来）`}</span>
            <span className="block text-[11px] text-muted-foreground">
              {t`モデル・LoRA・細かい設定を自分で選ぶ`}
            </span>
          </span>
        </Link>
        <Link
          to="/generation/studio"
          className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted"
        >
          <PersonStanding className="size-4 text-muted-foreground" />
          {t`構図から生成（3D）`}
        </Link>
        {videoEnabled && (
          <Link
            to="/video-generation"
            className="flex items-center gap-2 rounded-lg px-2 py-2 hover:bg-muted"
          >
            <Clapperboard className="size-4 text-muted-foreground" />
            {t`動画生成`}
          </Link>
        )}
      </nav>
    </div>
  )
}
