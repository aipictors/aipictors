import { toDisplayErrorMessage } from "~/utils/localized-error-message"
import { useMutation, useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import type { ResultOf } from "gql.tada"
import { BoxIcon, FlagIcon, HeartIcon, Loader2Icon, Trash2Icon, UserRoundIcon, UsersIcon } from "lucide-react"
import { useContext, useState } from "react"
import { toast } from "sonner"
import { SensitiveAgeGate } from "~/components/sensitive/sensitive-age-gate"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { Link, useNavigate } from "~/lib/app/locale-router"
import { cn } from "~/lib/utils"
import {
  studioShareKindIcons,
  useStudioShareLabels,
} from "~/routes/($lang).generation_.studio/components/studio-scene-card"
import type { StudioShareKind, StudioShareRating } from "~/routes/($lang).generation_.studio/utils/studio-share"
import {
  deleteStudioSceneMutation,
  likeStudioSceneMutation,
  reportStudioSceneMutation,
  studioSceneQuery,
  unlikeStudioSceneMutation,
} from "~/routes/($lang).generation_.studio/utils/studio-share-queries"

export type StudioSceneDetail = NonNullable<ResultOf<typeof studioSceneQuery>["studioScene"]>

type Props = {
  nanoid: string
  /** サーバーで読めたもの（読めなければ null で、ブラウザで読み直す） */
  initialScene: StudioSceneDetail | null
}

/**
 * 公開されたシーン・素材の詳細（/generation/studio/scenes/$nanoid）
 */
export function StudioSceneDetailPage(props: Props) {
  const { t } = useLingui()
  const labels = useStudioShareLabels()
  const authContext = useContext(AuthContext)
  const navigate = useNavigate()
  const result = useQuery(studioSceneQuery, {
    variables: { nanoid: props.nanoid },
    skip: props.initialScene !== null && !authContext.isLoggedIn,
  })
  const scene = result.data?.studioScene ?? props.initialScene
  const [likeDelta, setLikeDelta] = useState<{ isLiked: boolean; count: number } | null>(null)
  const [isReportOpen, setIsReportOpen] = useState(false)
  const [reason, setReason] = useState("")
  const [like] = useMutation(likeStudioSceneMutation)
  const [unlike] = useMutation(unlikeStudioSceneMutation)
  const [report, reportResult] = useMutation(reportStudioSceneMutation)
  const [remove, removeResult] = useMutation(deleteStudioSceneMutation)

  if (scene === null || scene === undefined) {
    return (
      <div className="mx-auto max-w-xl space-y-4 px-4 py-16 text-center">
        {result.loading ? (
          <Loader2Icon className="mx-auto size-6 animate-spin text-muted-foreground" />
        ) : (
          <>
            <p className="text-muted-foreground">{t`このシーンは見つかりませんでした（削除・非公開になった可能性があります）`}</p>
            <Button asChild variant="outline">
              <Link to="/generation/studio/scenes">{t`みんなの3Dシーンを見る`}</Link>
            </Button>
          </>
        )}
      </div>
    )
  }

  const kind = scene.kind as StudioShareKind
  const KindIcon = studioShareKindIcons[kind]
  const isLiked = likeDelta?.isLiked ?? scene.isLiked
  const likesCount = likeDelta?.count ?? scene.likesCount
  const isSensitive = scene.rating === "R18" || scene.rating === "R18G"

  const toggleLike = async () => {
    if (!authContext.isLoggedIn) {
      toast(t`いいねするにはログインしてください`)
      return
    }
    const next = { isLiked: !isLiked, count: likesCount + (isLiked ? -1 : 1) }
    setLikeDelta(next)
    try {
      await (isLiked ? unlike : like)({ variables: { nanoid: scene.nanoid } })
    } catch {
      setLikeDelta(null)
      toast(t`いいねできませんでした`)
    }
  }

  const submitReport = async () => {
    try {
      await report({ variables: { input: { nanoid: scene.nanoid, reason: reason.trim() } } })
      toast(t`通報しました。運営が確認します`)
      setIsReportOpen(false)
      setReason("")
    } catch (error) {
      toast(toDisplayErrorMessage(error, t`通報できませんでした`))
    }
  }

  const deleteScene = async () => {
    if (!window.confirm(t`このシーンを削除しますか？`)) return
    try {
      await remove({ variables: { nanoid: scene.nanoid } })
      toast(t`削除しました`)
      navigate("/generation/studio/scenes")
    } catch {
      toast(t`削除できませんでした`)
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-3 py-4 md:px-6">
      {isSensitive && <SensitiveAgeGate />}
      <nav className="mb-3 text-muted-foreground text-xs">
        <Link to="/generation/studio/scenes" className="hover:underline">
          {t`みんなの3Dシーン・素材`}
        </Link>
      </nav>
      <div className="grid gap-4 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] md:gap-6">
        <div className="overflow-hidden rounded-xl border bg-muted">
          {scene.thumbnailUrl ? (
            <img src={scene.thumbnailUrl} alt={scene.title} className="aspect-[4/3] w-full object-cover" />
          ) : (
            <div className="flex aspect-[4/3] items-center justify-center">
              <KindIcon className="size-16 text-muted-foreground opacity-40" />
            </div>
          )}
        </div>
        <div className="space-y-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <span className="flex items-center gap-1 rounded-full bg-muted px-2 py-0.5">
                <KindIcon className="size-3" />
                {labels.kind[kind]}
              </span>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5",
                  scene.rating === "G" ? "bg-muted" : "bg-rose-600 font-bold text-white",
                )}
              >
                {labels.rating[scene.rating as StudioShareRating]}
              </span>
              {!scene.isPublic && <span className="rounded-full bg-amber-500/20 px-2 py-0.5">{t`非公開`}</span>}
              {scene.isHidden && (
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5">{t`通報により非表示`}</span>
              )}
            </div>
            <h1 className="font-bold text-xl leading-snug md:text-2xl">{scene.title}</h1>
            {scene.user && (
              <Link to={`/users/${scene.user.login}`} className="flex items-center gap-2 text-sm hover:underline">
                {scene.user.iconUrl ? (
                  <img src={scene.user.iconUrl} alt="" className="size-6 rounded-full object-cover" />
                ) : (
                  <UserRoundIcon className="size-6" />
                )}
                {scene.user.name}
              </Link>
            )}
          </div>

          <div className="grid grid-cols-[1fr_auto] gap-2">
            <Button asChild size="lg" className="gap-1.5">
              <Link to={`/generation/studio?scene=${scene.nanoid}`}>
                <BoxIcon className="size-4" />
                {t`スタジオで開く`}
              </Link>
            </Button>
            <Button size="lg" variant="outline" className="gap-1.5" onClick={toggleLike} aria-pressed={isLiked}>
              <HeartIcon className={cn("size-4", isLiked && "fill-rose-500 text-rose-500")} />
              {likesCount}
            </Button>
          </div>
          <p className="flex items-center gap-1 text-muted-foreground text-xs">
            <UsersIcon className="size-3.5" />
            {t`${scene.usesCount} 人が使いました`}
          </p>

          {scene.description && <p className="whitespace-pre-wrap text-sm leading-relaxed">{scene.description}</p>}

          {scene.tags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {scene.tags.map((tag) => (
                <Link
                  key={tag}
                  to={`/generation/studio/scenes?tags=${encodeURIComponent(tag)}`}
                  className="rounded-full bg-muted px-2.5 py-1 text-xs hover:bg-muted/70"
                >
                  #{tag}
                </Link>
              ))}
            </div>
          )}

          <div className="rounded-lg border p-3">
            <div className="font-medium text-sm">
              {t`ライセンス`}: {labels.license[scene.license]}
            </div>
            <p className="mt-1 text-muted-foreground text-xs">{labels.licenseDescription[scene.license]}</p>
          </div>

          <div className="flex justify-end gap-2">
            {scene.isMine ? (
              <Button variant="ghost" size="sm" className="gap-1 text-destructive" disabled={removeResult.loading} onClick={deleteScene}>
                <Trash2Icon className="size-4" />
                {t`削除`}
              </Button>
            ) : (
              <Button
                variant="ghost"
                size="sm"
                className="gap-1 text-muted-foreground"
                onClick={() => {
                  if (!authContext.isLoggedIn) {
                    toast(t`通報するにはログインしてください`)
                    return
                  }
                  setIsReportOpen(true)
                }}
              >
                <FlagIcon className="size-4" />
                {t`通報`}
              </Button>
            )}
          </div>
        </div>
      </div>

      <Dialog open={isReportOpen} onOpenChange={setIsReportOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t`このシーンを通報する`}</DialogTitle>
            <DialogDescription>
              {t`年齢区分の誤り・権利の侵害・不快な内容などを運営に知らせます`}
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={reason}
            maxLength={1000}
            rows={4}
            placeholder={t`理由（例: R18 なのに全年齢になっている）`}
            onChange={(event) => setReason(event.target.value)}
          />
          <DialogFooter>
            <Button onClick={submitReport} disabled={reason.trim().length === 0 || reportResult.loading}>
              {reportResult.loading && <Loader2Icon className="mr-1.5 size-4 animate-spin" />}
              {t`通報する`}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
