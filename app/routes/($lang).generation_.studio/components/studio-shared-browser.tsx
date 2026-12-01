import { useLazyQuery, useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import { ExternalLinkIcon, Loader2Icon, SearchIcon } from "lucide-react"
import { useContext, useEffect, useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Input } from "~/components/ui/input"
import { AuthContext } from "~/contexts/auth-context"
import { Link } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  StudioSceneCard,
  useStudioShareLabels,
} from "~/routes/($lang).generation_.studio/components/studio-scene-card"
import {
  parseSharedStudioScene,
  type StudioLoadMode,
  type StudioShareKind,
  studioShareKinds,
} from "~/routes/($lang).generation_.studio/utils/studio-share"
import {
  recordStudioSceneUseMutation,
  studioSceneQuery,
  studioScenesQuery,
} from "~/routes/($lang).generation_.studio/utils/studio-share-queries"
import type { StudioScene } from "~/routes/($lang).generation_.studio/utils/studio-state"

type Props = {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
  /** 検索ページの「スタジオで開く」から来たときのシーン */
  initialNanoid: string | null
  /** 人物を選んでいる（ポーズだけ当てられる） */
  isPersonSelected: boolean
  onApply: (scene: StudioScene, mode: StudioLoadMode) => void
}

const pageSize = 24

/**
 * みんなのシーン・素材から読み込む（置き換え・今のシーンに追加・選んだ人物にポーズだけ）
 */
export function StudioSharedBrowser(props: Props) {
  const { t } = useLingui()
  const labels = useStudioShareLabels()
  const authContext = useContext(AuthContext)
  const [search, setSearch] = useState("")
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState<StudioShareKind | null>(null)
  const [selected, setSelected] = useState<string | null>(props.initialNanoid)

  useEffect(() => {
    if (props.isOpen && props.initialNanoid) setSelected(props.initialNanoid)
  }, [props.isOpen, props.initialNanoid])

  const list = useQuery(studioScenesQuery, {
    skip: !props.isOpen,
    variables: {
      offset: 0,
      limit: pageSize,
      where: {
        search: query || null,
        kinds: kind ? [kind] : null,
        sort: "POPULAR",
      },
    },
  })
  const [loadDetail, detail] = useLazyQuery(studioSceneQuery)
  const [recordUse] = useMutation(recordStudioSceneUseMutation)

  useEffect(() => {
    if (selected)
      loadDetail({ variables: { nanoid: selected } }).catch(() => {})
  }, [selected])

  const item = detail.data?.studioScene ?? null
  const isPose = item?.kind === "POSE" || item?.kind === "PERSON"

  const apply = (mode: StudioLoadMode) => {
    if (item === null) return
    const scene = parseSharedStudioScene(item.sceneJson)
    if (scene === null || scene.layers.length === 0) {
      toast(
        t`このシーンは読み込めませんでした（このスタジオに無い素材だけでできています）`,
      )
      return
    }
    props.onApply(scene, mode)
    if (authContext.isLoggedIn && !item.isMine) {
      recordUse({ variables: { nanoid: item.nanoid } }).catch(() => {})
    }
    props.onOpenChange(false)
  }

  return (
    <Dialog open={props.isOpen} onOpenChange={props.onOpenChange}>
      <DialogContent className="flex max-h-[92dvh] max-w-4xl flex-col gap-3 overflow-hidden">
        <DialogHeader>
          <DialogTitle>{t`みんなのシーンから読み込む`}</DialogTitle>
          <DialogDescription>
            {t`ほかの人が公開したシーン・ポーズ・素材をスタジオに読み込めます`}{" "}
            <Link
              to="/generation/studio/scenes"
              className="inline-flex items-center gap-0.5 underline"
              target="_blank"
            >
              {t`検索ページで探す`}
              <ExternalLinkIcon className="size-3" />
            </Link>
          </DialogDescription>
        </DialogHeader>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setQuery(search.trim())
          }}
        >
          <Input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder={t`キーワード・タグで探す`}
          />
          <Button
            type="submit"
            size="icon"
            variant="outline"
            aria-label={t`検索`}
          >
            <SearchIcon className="size-4" />
          </Button>
        </form>
        <div className="flex gap-1 overflow-x-auto pb-1">
          <Button
            size="sm"
            variant={kind === null ? "default" : "outline"}
            onClick={() => setKind(null)}
          >
            {t`すべて`}
          </Button>
          {studioShareKinds.map((item) => (
            <Button
              key={item}
              size="sm"
              variant={kind === item ? "default" : "outline"}
              onClick={() => setKind(item)}
            >
              {labels.kind[item]}
            </Button>
          ))}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto">
          {list.loading ? (
            <div className="flex justify-center py-10">
              <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
            </div>
          ) : (list.data?.studioScenes ?? []).length === 0 ? (
            <p className="py-10 text-center text-muted-foreground text-sm">
              {list.error
                ? t`読み込めませんでした`
                : t`まだ公開されたものがありません`}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
              {(list.data?.studioScenes ?? []).map((scene) => (
                <button
                  key={scene.id}
                  type="button"
                  className="text-left"
                  onClick={() => setSelected(scene.nanoid)}
                >
                  <StudioSceneCard
                    scene={scene}
                    isSelected={selected === scene.nanoid}
                  />
                </button>
              ))}
            </div>
          )}
        </div>
        {selected !== null && (
          <div className="flex flex-col gap-2 border-t pt-3 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1 text-sm">
              {detail.loading ? (
                <Loader2Icon className="size-4 animate-spin" />
              ) : item ? (
                <>
                  <div className="truncate font-medium">{item.title}</div>
                  <div className="text-muted-foreground text-xs">
                    {labels.kind[item.kind as StudioShareKind]}・
                    {labels.license[item.license]}
                  </div>
                </>
              ) : (
                <span className="text-muted-foreground">{t`見つかりませんでした`}</span>
              )}
            </div>
            <div
              className={cn(
                "grid gap-2",
                isPose && props.isPersonSelected
                  ? "grid-cols-3"
                  : "grid-cols-2",
              )}
            >
              {isPose && props.isPersonSelected && (
                <Button
                  size="sm"
                  disabled={item === null}
                  onClick={() => apply("pose")}
                >
                  {t`選んだ人物にポーズだけ`}
                </Button>
              )}
              <Button
                size="sm"
                variant="outline"
                disabled={item === null}
                onClick={() => apply("append")}
              >
                {t`今のシーンに追加`}
              </Button>
              <Button
                size="sm"
                variant={isPose ? "outline" : "default"}
                disabled={item === null}
                onClick={() => apply("replace")}
              >
                {t`置き換える`}
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
