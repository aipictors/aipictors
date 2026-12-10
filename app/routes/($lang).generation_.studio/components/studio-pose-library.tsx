import { useQuery } from "@apollo/client/index"
import { useLingui } from "@lingui/react/macro"
import {
  lazy,
  Suspense,
  useContext,
  useState,
  useSyncExternalStore,
} from "react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "~/components/ui/alert-dialog"
import { AuthContext } from "~/contexts/auth-context"
import { cn } from "~/lib/utils"
import { userBasicSettingQuery } from "~/routes/($lang)._main._index/components/user-navigation-queries"
import { StudioPoseThumb } from "~/routes/($lang).generation_.studio/components/studio-pose-thumb"
import { studioPairPresets } from "~/routes/($lang).generation_.studio/utils/studio-pair-poses"
import {
  findStudioPoseTags,
  formatStudioPoseName,
  type StudioLibraryPose,
  type StudioPoseManifest,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-library-data"
import type { StudioMotionFrame } from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"
import {
  type StudioPosePreset,
  studioPosePresets,
  studioR18PosePresets,
} from "~/routes/($lang).generation_.studio/utils/studio-pose-presets"

/** ポーズ集（7,000 種）の一覧は開いたときに読む（JS も分ける） */
const StudioPoseLibraryBrowser = lazy(() =>
  import(
    "~/routes/($lang).generation_.studio/components/studio-pose-library-browser"
  ).then((module) => ({ default: module.StudioPoseLibraryBrowser })),
)

/** モーション集も開いたときに読む（JS も分ける） */
const StudioMotionLibraryBrowser = lazy(() =>
  import(
    "~/routes/($lang).generation_.studio/components/studio-motion-library-browser"
  ).then((module) => ({ default: module.StudioMotionLibraryBrowser })),
)

type Rating = "all" | "r18"
type Kind = "single" | "pair" | "library" | "motion"

/** サイトの年齢確認（ヘッダーの切り替え）と同じキー */
const AGE_CONFIRMED_KEY = "ageConfirmed"
const AGE_CONFIRMED_SESSION_KEY = "ageConfirmedSession"
const AGE_CONFIRMED_EVENT = "aipictors:age-confirmed"

const readIsAgeConfirmed = () => {
  try {
    return (
      localStorage.getItem(AGE_CONFIRMED_KEY) === "true" ||
      sessionStorage.getItem(AGE_CONFIRMED_SESSION_KEY) === "true"
    )
  } catch {
    return false
  }
}

const subscribeAgeConfirmed = (onChange: () => void) => {
  window.addEventListener("storage", onChange)
  window.addEventListener(AGE_CONFIRMED_EVENT, onChange)
  return () => {
    window.removeEventListener("storage", onChange)
    window.removeEventListener(AGE_CONFIRMED_EVENT, onChange)
  }
}

/**
 * R18 のポーズを出してよいか。サイトの表示設定（ログイン中は R18 を許可しているか、
 * 未ログインは年齢確認済みか）に従う。未確認なら確認を挟む
 */
const useR18Access = () => {
  const authContext = useContext(AuthContext)
  const isAgeConfirmed = useSyncExternalStore(
    subscribeAgeConfirmed,
    readIsAgeConfirmed,
    () => false,
  )
  const { data } = useQuery(userBasicSettingQuery, {
    skip: !authContext.isLoggedIn,
  })
  const rating = data?.userSetting?.preferenceRating ?? null
  const isAllowedBySetting = rating === "R18" || rating === "R18G"
  const confirm = () => {
    try {
      // このタブの間だけ有効（サイトの設定は変えない）
      sessionStorage.setItem(AGE_CONFIRMED_SESSION_KEY, "true")
      window.dispatchEvent(new Event(AGE_CONFIRMED_EVENT))
    } catch {
      // 保存できなくても、この画面では見せる
    }
  }
  return {
    isAllowed: isAllowedBySetting || isAgeConfirmed,
    confirm,
  }
}

type Props = {
  /** いま選んでいるポーズの ID（ひとり用） */
  poseId: string
  /** いま選んでいる人物が大人の体型の人形か（R18 のポーズに使える） */
  isAdult: boolean
  onSelectPose: (preset: StudioPosePreset) => void
  onSelectPair: (presetId: string, swap: boolean) => void
  /** 選んでいるペアポーズの ID */
  pairId: string | null
  /** 選んでいる人物が役 B か（false で役 A） */
  isSwapped: boolean
  onChangeSwapped: (isSwapped: boolean) => void
  /** ポーズ集（モーションキャプチャの 7,000 種）から選んだ。無ければポーズ集のタブを出さない */
  onSelectLibraryPose?: (pose: StudioLibraryPose) => void
  /** 選んだポーズのタグを、その人物のプロンプトに足す */
  onAddPoseTags?: (tags: string[]) => void
  /** モーションのコマを一時的に当てる（null で元に戻す）。無ければモーションのタブを出さない */
  onPreviewMotionFrame?: (frame: StudioMotionFrame | null) => void
  /** モーションのコマでポーズを決める */
  onCommitMotionFrame?: (frame: StudioMotionFrame) => void
}

/**
 * ポーズの一覧（「全年齢 / R18」の切り替え、「ひとり / ふたり」の切り替え）
 * 既定は全年齢。R18 は明示的に切り替えたときだけ出す（未確認なら年齢の確認を挟む）
 */
export function StudioPoseLibrary(props: Props) {
  const { t, i18n } = useLingui()
  const access = useR18Access()
  const [libraryPick, setLibraryPick] = useState<{
    pose: StudioLibraryPose
    manifest: StudioPoseManifest
  } | null>(null)
  const [rating, setRating] = useState<Rating>("all")
  const [kind, setKind] = useState<Kind>("single")
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)

  const selectRating = (next: Rating) => {
    if (next === "r18" && !access.isAllowed) {
      setIsConfirmOpen(true)
      return
    }
    // ポーズ集はモーションキャプチャ由来の全年齢だけ
    if (next === "r18" && (kind === "library" || kind === "motion"))
      setKind("single")
    setRating(next)
  }

  const tabClass = (isActive: boolean, isR18 = false) =>
    cn(
      "h-8 flex-1 rounded-md border text-xs transition-colors",
      isActive
        ? isR18
          ? "border-rose-500 bg-rose-500/10 font-semibold text-rose-600"
          : "border-fuchsia-500 bg-fuchsia-500/10 font-semibold text-fuchsia-600"
        : "bg-background text-muted-foreground hover:bg-muted",
    )

  const singles = rating === "r18" ? studioR18PosePresets : studioPosePresets
  const pairs = studioPairPresets.filter((item) => item.rating === rating)

  return (
    <div className="flex flex-col gap-2" data-testid="studio-pose-library">
      <div className="flex gap-1" role="tablist" aria-label={t`ポーズの種類`}>
        <button
          type="button"
          role="tab"
          aria-selected={rating === "all"}
          onClick={() => selectRating("all")}
          className={tabClass(rating === "all")}
          data-testid="studio-pose-rating-all"
        >
          {t`全年齢`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={rating === "r18"}
          onClick={() => selectRating("r18")}
          className={tabClass(rating === "r18", true)}
          data-testid="studio-pose-rating-r18"
        >
          R18
        </button>
      </div>
      <div className="flex gap-1" role="tablist" aria-label={t`人数`}>
        <button
          type="button"
          role="tab"
          aria-selected={kind === "single"}
          onClick={() => setKind("single")}
          className={tabClass(kind === "single")}
          data-testid="studio-pose-kind-single"
        >
          {t`ひとり`}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={kind === "pair"}
          onClick={() => setKind("pair")}
          className={tabClass(kind === "pair")}
          data-testid="studio-pose-kind-pair"
        >
          {t`ふたり`}
        </button>
        {props.onSelectLibraryPose && rating === "all" && (
          <button
            type="button"
            role="tab"
            aria-selected={kind === "library"}
            onClick={() => setKind("library")}
            className={tabClass(kind === "library")}
            data-testid="studio-pose-kind-library"
          >
            {t`ポーズ集 7,000+`}
          </button>
        )}
        {props.onPreviewMotionFrame &&
          props.onCommitMotionFrame &&
          rating === "all" && (
            <button
              type="button"
              role="tab"
              aria-selected={kind === "motion"}
              onClick={() => setKind("motion")}
              className={tabClass(kind === "motion")}
              data-testid="studio-pose-kind-motion"
            >
              {t`モーション`}
            </button>
          )}
      </div>
      {rating === "r18" && (
        <p className="rounded-md bg-rose-500/10 px-2 py-1 text-[11px] text-rose-700 leading-snug dark:text-rose-300">
          {props.isAdult
            ? t`成人体型の人形のポーズです。生成するときは R18 の設定・利用規約に従ってください`
            : t`R18 のポーズは成人体型の人形だけに使えます。選ぶと、成人体型の人形に切り替わります`}
        </p>
      )}
      {kind === "motion" &&
      props.onPreviewMotionFrame &&
      props.onCommitMotionFrame ? (
        <Suspense
          fallback={
            <p className="text-muted-foreground text-xs">{t`モーションを読み込み中…`}</p>
          }
        >
          <StudioMotionLibraryBrowser
            onPreview={props.onPreviewMotionFrame}
            onCommit={props.onCommitMotionFrame}
          />
        </Suspense>
      ) : kind === "library" && props.onSelectLibraryPose ? (
        <Suspense
          fallback={
            <p className="text-muted-foreground text-xs">{t`ポーズ集を読み込み中…`}</p>
          }
        >
          <StudioPoseLibraryBrowser
            selectedId={libraryPick?.pose.id ?? null}
            onSelect={(pose, manifest) => {
              setLibraryPick({ pose, manifest })
              props.onSelectLibraryPose?.(pose)
            }}
          />
          {libraryPick !== null && props.onAddPoseTags && (
            <LibraryPickTags
              name={formatStudioPoseName(
                libraryPick.manifest,
                libraryPick.pose,
                i18n.locale,
              )}
              tags={findStudioPoseTags(libraryPick.manifest, {
                categoryIndex: libraryPick.manifest.categories.findIndex(
                  (item) => item.id === libraryPick.pose.categoryId,
                ),
                term: libraryPick.pose.term,
                mods: libraryPick.pose.mods,
              })}
              onAdd={props.onAddPoseTags}
            />
          )}
        </Suspense>
      ) : kind === "single" ? (
        <div
          className="grid grid-cols-4 gap-1.5"
          data-testid="studio-pose-presets"
        >
          {singles.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => props.onSelectPose(preset)}
              className={cn(
                "flex w-full flex-col items-center gap-0.5 rounded-lg border bg-background p-1 text-[10px] leading-tight transition-colors hover:border-fuchsia-400",
                props.poseId === preset.id &&
                  "border-fuchsia-500 bg-fuchsia-500/10",
              )}
              data-testid={`studio-pose-${preset.id}`}
            >
              <span className="aspect-square w-full overflow-hidden rounded-md bg-muted/60">
                <StudioPoseThumb pose={preset.pose} className="size-full" />
              </span>
              {t(preset.label)}
            </button>
          ))}
        </div>
      ) : (
        <div
          className="grid grid-cols-3 gap-1.5"
          data-testid="studio-pair-presets"
        >
          {pairs.map((preset) => (
            <div key={preset.id} className="relative flex">
              <button
                type="button"
                onClick={() => props.onSelectPair(preset.id, props.isSwapped)}
                className={cn(
                  "flex flex-col items-center gap-0.5 rounded-lg border bg-background p-1 text-[10px] leading-tight transition-colors hover:border-fuchsia-400",
                  props.pairId === preset.id &&
                    "border-fuchsia-500 bg-fuchsia-500/10",
                )}
                data-testid={`studio-pair-${preset.id}`}
              >
                <span className="flex aspect-[4/3] w-full overflow-hidden rounded-md bg-muted/60">
                  <StudioPoseThumb pose={preset.a.pose} className="size-full" />
                  <StudioPoseThumb pose={preset.b.pose} className="size-full" />
                </span>
                {t(preset.label)}
                <span
                  className="text-[9px] text-muted-foreground"
                  data-testid={`studio-pair-roles-${preset.id}`}
                >
                  {props.isSwapped
                    ? `${t(preset.roles[1])} / ${t(preset.roles[0])}`
                    : `${t(preset.roles[0])} / ${t(preset.roles[1])}`}
                </span>
              </button>
              {props.pairId === preset.id && (
                <button
                  type="button"
                  onClick={() => props.onChangeSwapped(!props.isSwapped)}
                  title={t`役を入れ替え`}
                  aria-label={t`役を入れ替え`}
                  className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-fuchsia-600 text-white text-xs shadow hover:bg-fuchsia-500"
                  data-testid={`studio-pair-swap-badge-${preset.id}`}
                >
                  ⇄
                </button>
              )}
            </div>
          ))}
        </div>
      )}
      {kind === "pair" && (
        <div
          className="flex items-center gap-1.5 text-[11px]"
          data-testid="studio-pair-role-choice"
        >
          <span className="shrink-0 text-muted-foreground">{t`選んでいる人物は`}</span>
          {[false, true].map((isSwapped) => (
            <button
              key={String(isSwapped)}
              type="button"
              onClick={() => props.onChangeSwapped(isSwapped)}
              aria-pressed={props.isSwapped === isSwapped}
              className={cn(
                "h-7 flex-1 rounded-md border text-[11px] transition-colors",
                props.isSwapped === isSwapped
                  ? "border-fuchsia-500 bg-fuchsia-500/10 font-semibold text-fuchsia-600"
                  : "bg-background text-muted-foreground hover:bg-muted",
              )}
              data-testid={`studio-pair-role-${isSwapped ? "b" : "a"}`}
            >
              {isSwapped
                ? t`あとの役（右側の名前）`
                : t`はじめの役（左側の名前）`}
            </button>
          ))}
        </div>
      )}
      <p className="text-[11px] text-muted-foreground leading-snug">
        {kind === "pair"
          ? t`選ぶと 2 人の人物を置いて、姿勢・位置・向きを合わせます（足りなければ人物を足します）`
          : kind === "library"
            ? t`カテゴリを選ぶか、言葉で探してください。選んでいる人物にポーズを付けます`
            : t`選んでいる人物にポーズを付けます`}
      </p>
      <AlertDialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <AlertDialogContent data-testid="studio-r18-confirm">
          <AlertDialogHeader>
            <AlertDialogTitle>{t`R18 のポーズを表示しますか？`}</AlertDialogTitle>
            <AlertDialogDescription>
              {t`成人向けのポーズです。18 歳以上の方だけ表示できます。このタブを閉じるまで有効です。`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t`やめる`}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                access.confirm()
                setRating("r18")
              }}
            >
              {t`18 歳以上です`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

/** 選んだポーズの名前とタグ（プロンプトに足すボタン） */
function LibraryPickTags(props: {
  name: string
  tags: string[]
  onAdd: (tags: string[]) => void
}) {
  const { t } = useLingui()
  return (
    <div
      className="flex flex-col gap-1 rounded-md border bg-muted/40 p-2 text-[11px]"
      data-testid="studio-pose-library-pick"
    >
      <span className="font-semibold">{props.name}</span>
      <span className="text-muted-foreground">{props.tags.join(", ")}</span>
      <button
        type="button"
        onClick={() => props.onAdd(props.tags)}
        className="h-7 self-start rounded-md border bg-background px-2 text-[11px] hover:bg-muted"
        data-testid="studio-pose-library-add-tags"
      >
        {t`タグをプロンプトに足す`}
      </button>
    </div>
  )
}
