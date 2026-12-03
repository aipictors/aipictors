import { useLingui } from "@lingui/react/macro"
import { useMutation, useQuery } from "@apollo/client/index"
import { graphql } from "gql.tada"
import { ArrowLeftIcon, ArrowRightIcon, SettingsIcon, XIcon } from "lucide-react"
import { toast } from "sonner"
import { AchievementBadge } from "~/components/achievements/achievement-badge"
import { Switch } from "~/components/ui/switch"
import { useContentText } from "~/hooks/use-content-text"
import { DEFAULT_LOCALE } from "~/lib/i18n/locales"
import { cn } from "~/lib/utils"

type CommentBadgeMode = "LEVEL" | "BADGE" | "OFF"

type Settings = {
  isHiddenOnProfile: boolean
  isUnlockNoticeOff: boolean
  commentBadgeMode: CommentBadgeMode
  commentBadgeKey: string | null
  /** プロフィールのショーケースに出す実績（並べた順。空はおまかせ） */
  showcaseKeys: string[]
}

/** ショーケースに並べられる最大数（API と同じ） */
const SHOWCASE_LIMIT = 6

type Props = {
  /** コメントに出すバッジとして選べる実績（達成済みで、隠し実績でないもの） */
  badges: {
    key: string
    name: string
    enName: string
    tier: number
    isHidden: boolean
  }[]
}

/**
 * 実績の表示設定（他の人に見せない・達成のお知らせを出さない）
 */
export function AchievementSettingsCard(props: Props) {
  const t = useContentText()
  const { t: tl, i18n } = useLingui()

  const { data } = useQuery(achievementSettingsQuery, {
    fetchPolicy: "cache-and-network",
  })
  const [update, { loading }] = useMutation(updateAchievementSettingsMutation)

  const settings = data?.achievementSettings
  if (!settings) return null

  const save = async (changes: Partial<Settings>) => {
    const next: Settings = { ...settings, ...changes }
    try {
      await update({
        variables: {
          input: {
            isHiddenOnProfile: next.isHiddenOnProfile,
            isUnlockNoticeOff: next.isUnlockNoticeOff,
            commentBadgeMode: next.commentBadgeMode,
            // 空文字は「おまかせ（いちばん上のランクのもの）」
            commentBadgeKey: next.commentBadgeKey ?? "",
            showcaseKeys: next.showcaseKeys,
          },
        },
        // プロフィールに出ているショーケースも、選び直した並びに入れ替える
        refetchQueries: ["UserAchievementShowcase"],
        optimisticResponse: {
          updateAchievementSettings: {
            __typename: "AchievementSettingsNode",
            ...next,
          },
        },
        update(cache, result) {
          const value = result.data?.updateAchievementSettings
          if (!value) return
          cache.writeQuery({
            query: achievementSettingsQuery,
            data: { achievementSettings: value },
          })
        },
      })
      toast.success(tl`設定を保存しました`)
    } catch {
      toast.error(
        tl({ message: `保存できませんでした`, context: "Failed to save" }),
      )
    }
  }

  const rows = [
    {
      key: "isHiddenOnProfile" as const,
      title: tl`プロフィールに実績を表示しない`,
      description: tl`オンにすると、プロフィールの実績レベル・バッジと、あなたの実績ページは他の人に見えなくなります（自分には見えます）`,
    },
    {
      key: "isUnlockNoticeOff" as const,
      title: tl`達成したときのお知らせを出さない`,
      description: tl`オンにすると、実績を達成しても画面にカードを出しません（コインは今までどおり届きます）`,
    },
  ]

  // ランクの高い順に並べる
  const badges = [...props.badges].sort((a, b) => b.tier - a.tier)
  const selectedBadge = badges.find(
    (badge) => badge.key === settings.commentBadgeKey,
  )
  // 実績の名前はサーバーから日本語・英語で届く（日本語以外は英語）
  const selectedBadgeName =
    selectedBadge === undefined
      ? ""
      : i18n.locale === DEFAULT_LOCALE
        ? selectedBadge.name
        : selectedBadge.enName

  const limit = SHOWCASE_LIMIT
  const showcaseItems = settings.showcaseKeys.flatMap((key) => {
    const badge = badges.find((item) => item.key === key)
    return badge === undefined ? [] : [badge]
  })
  const showcaseKeySet = new Set(showcaseItems.map((item) => item.key))
  const moveShowcase = (index: number, offset: -1 | 1) => {
    const keys = showcaseItems.map((item) => item.key)
    const target = index + offset
    if (target < 0 || target >= keys.length) return
    const moved = keys[index]
    const other = keys[target]
    if (moved === undefined || other === undefined) return
    keys[index] = other
    keys[target] = moved
    void save({ showcaseKeys: keys })
  }
  const toggleShowcase = (key: string) => {
    const keys = showcaseItems.map((item) => item.key)
    if (showcaseKeySet.has(key)) {
      void save({ showcaseKeys: keys.filter((item) => item !== key) })
      return
    }
    if (keys.length >= SHOWCASE_LIMIT) {
      toast.error(tl`プロフィールに出せる実績は ${limit} 個までです`)
      return
    }
    void save({ showcaseKeys: [...keys, key] })
  }

  const commentBadgeModes: { value: CommentBadgeMode; label: string }[] = [
    { value: "LEVEL", label: tl`レベル` },
    { value: "BADGE", label: tl`バッジ` },
    { value: "OFF", label: tl`出さない` },
  ]

  return (
    <section className="space-y-3 rounded-2xl border bg-card p-4">
      <h2 className="flex items-center gap-2 font-bold">
        <SettingsIcon className="size-4" />
        {tl`実績の表示設定`}
      </h2>
      {rows.map((row) => (
        <div key={row.key} className="flex items-start justify-between gap-4">
          <span className="min-w-0">
            <label
              htmlFor={`achievement-${row.key}`}
              className="block cursor-pointer font-medium text-sm"
            >
              {row.title}
            </label>
            <span className="block text-muted-foreground text-xs">
              {row.description}
            </span>
          </span>
          <Switch
            id={`achievement-${row.key}`}
            checked={settings[row.key]}
            disabled={loading}
            onCheckedChange={(checked) => void save({ [row.key]: checked })}
          />
        </div>
      ))}
      <div className="space-y-2 border-t pt-3">
        <p className="font-medium text-sm">{tl`プロフィールに出す実績`}</p>
        <p className="text-muted-foreground text-xs">
          {showcaseItems.length === 0
            ? tl`おまかせ（ランクの高いものから自動で出ます）。下から選ぶと、選んだ実績を選んだ順に出します`
            : tl`選んだ実績を、この順にプロフィールへ出します（${limit} 個まで）`}
        </p>
        {showcaseItems.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {showcaseItems.map((badge, index) => (
              <div
                key={badge.key}
                className="flex items-center gap-0.5 rounded-full border bg-background/60 py-1 pr-1 pl-2"
              >
                <AchievementBadge
                  achievementKey={badge.key}
                  name={t.value(badge.name, badge.enName)}
                  tier={badge.tier}
                  isHidden={badge.isHidden}
                  isUnlocked={true}
                  size={30}
                />
                <button
                  type="button"
                  aria-label={tl`前へ`}
                  disabled={loading || index === 0}
                  onClick={() => moveShowcase(index, -1)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowLeftIcon className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={tl`後ろへ`}
                  disabled={loading || index === showcaseItems.length - 1}
                  onClick={() => moveShowcase(index, 1)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground disabled:opacity-30"
                >
                  <ArrowRightIcon className="size-4" />
                </button>
                <button
                  type="button"
                  aria-label={tl`外す`}
                  disabled={loading}
                  onClick={() => toggleShowcase(badge.key)}
                  className="rounded-full p-1.5 text-muted-foreground hover:text-foreground"
                >
                  <XIcon className="size-4" />
                </button>
              </div>
            ))}
          </div>
        )}
        <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border bg-background/60 p-2">
          {badges.map((badge) => (
            <button
              key={badge.key}
              type="button"
              aria-pressed={showcaseKeySet.has(badge.key)}
              aria-label={t.value(badge.name, badge.enName)}
              title={t.value(badge.name, badge.enName)}
              disabled={loading}
              onClick={() => toggleShowcase(badge.key)}
              className={cn(
                "flex size-11 items-center justify-center rounded-full transition hover:scale-105",
                showcaseKeySet.has(badge.key) &&
                  "bg-primary/10 ring-2 ring-primary",
              )}
            >
              <AchievementBadge
                achievementKey={badge.key}
                name={t.value(badge.name, badge.enName)}
                tier={badge.tier}
                isHidden={badge.isHidden}
                isUnlocked={true}
                size={36}
              />
            </button>
          ))}
        </div>
        {showcaseItems.length > 0 && (
          <button
            type="button"
            disabled={loading}
            onClick={() => void save({ showcaseKeys: [] })}
            className="font-medium text-muted-foreground text-xs underline hover:text-foreground"
          >
            {tl`おまかせに戻す`}
          </button>
        )}
      </div>
      <div className="space-y-2 border-t pt-3">
        <p className="font-medium text-sm">
          {tl`コメントの名前の横に出すもの`}
        </p>
        <div className="grid grid-cols-3 gap-1 rounded-xl bg-muted p-1">
          {commentBadgeModes.map((mode) => (
            <button
              key={mode.value}
              type="button"
              aria-pressed={settings.commentBadgeMode === mode.value}
              disabled={loading}
              onClick={() => void save({ commentBadgeMode: mode.value })}
              className={cn(
                "rounded-lg px-2 py-1.5 font-medium text-sm transition",
                settings.commentBadgeMode === mode.value
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {mode.label}
            </button>
          ))}
        </div>
        {settings.commentBadgeMode === "BADGE" && badges.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-muted-foreground text-xs">
              {tl`出すバッジを選ぶ`}
            </p>
            <div className="flex max-h-44 flex-wrap gap-1.5 overflow-y-auto rounded-xl border bg-background/60 p-2">
              <button
                type="button"
                aria-pressed={selectedBadge === undefined}
                disabled={loading}
                onClick={() => void save({ commentBadgeKey: null })}
                className={cn(
                  "h-11 rounded-full border px-3 font-medium text-xs transition",
                  selectedBadge === undefined
                    ? "border-primary bg-primary/10 text-foreground ring-2 ring-primary"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {tl`おまかせ`}
              </button>
              {badges.map((badge) => (
                <button
                  key={badge.key}
                  type="button"
                  aria-pressed={selectedBadge?.key === badge.key}
                  aria-label={t.value(badge.name, badge.enName)}
                  title={t.value(badge.name, badge.enName)}
                  disabled={loading}
                  onClick={() => void save({ commentBadgeKey: badge.key })}
                  className={cn(
                    "flex size-11 items-center justify-center rounded-full transition hover:scale-105",
                    selectedBadge?.key === badge.key &&
                      "bg-primary/10 ring-2 ring-primary",
                  )}
                >
                  <AchievementBadge
                    achievementKey={badge.key}
                    name={t.value(badge.name, badge.enName)}
                    tier={badge.tier}
                    isHidden={badge.isHidden}
                    isUnlocked={true}
                    size={36}
                  />
                </button>
              ))}
            </div>
          </div>
        )}
        <p className="text-muted-foreground text-xs">
          {settings.isHiddenOnProfile
            ? tl`「プロフィールに実績を表示しない」がオンのあいだは、コメントにも出ません`
            : settings.commentBadgeMode === "BADGE"
              ? selectedBadge === undefined
                ? tl`おまかせは、達成した中でいちばん上のランクのバッジが出ます`
                : tl`「${selectedBadgeName}」のバッジが出ます`
              : tl`押すと、あなたの実績ページが開きます`}
        </p>
      </div>
    </section>
  )
}

export const achievementSettingsQuery = graphql(
  `query AchievementSettings {
    achievementSettings {
      isHiddenOnProfile
      isUnlockNoticeOff
      commentBadgeMode
      commentBadgeKey
      showcaseKeys
    }
  }`,
)

const updateAchievementSettingsMutation = graphql(
  `mutation UpdateAchievementSettings($input: UpdateAchievementSettingsInput!) {
    updateAchievementSettings(input: $input) {
      __typename
      isHiddenOnProfile
      isUnlockNoticeOff
      commentBadgeMode
      commentBadgeKey
      showcaseKeys
    }
  }`,
)
