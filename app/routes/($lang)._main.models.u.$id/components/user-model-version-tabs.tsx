import { useLingui } from "@lingui/react/macro"
import { Layers3Icon } from "lucide-react"
import { Link } from "~/lib/app/locale-router"
import type { UserModel } from "~/lib/user-models/types"
import { sortVersionsNewestFirst } from "~/lib/user-models/versions"
import { cn } from "~/lib/utils"

/**
 * 詳細のバージョン切り替え（新しい順）。URL は表示中のバージョンの id（/models/u/<id>）になる。
 * バージョンが 1 つしか見えないモデルには何も出さない
 */
export function UserModelVersionTabs(props: { model: UserModel }) {
  const { t } = useLingui()
  const versions = sortVersionsNewestFirst(props.model.versions ?? [])
  if (versions.length < 2) return null

  return (
    <nav
      aria-label={t`バージョンを切り替える`}
      data-testid="user-model-version-tabs"
      className="space-y-1.5"
    >
      <p className="flex items-center gap-1.5 font-medium text-muted-foreground text-xs">
        <Layers3Icon className="size-3.5" />
        {t`バージョン（${versions.length}）`}
      </p>
      <ul className="flex gap-1.5 overflow-x-auto pb-1">
        {versions.map((version) => {
          const isCurrent = version.id === props.model.id
          const label = version.versionName || version.name
          return (
            <li key={version.id} className="shrink-0">
              <Link
                to={`/models/u/${version.id}`}
                replace
                preventScrollReset
                aria-current={isCurrent ? "page" : undefined}
                data-testid={`user-model-version-${version.id}`}
                className={cn(
                  "inline-flex h-8 max-w-[12rem] items-center gap-1 rounded-full border px-3 font-medium text-xs transition-colors",
                  isCurrent
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-background hover:bg-muted",
                  version.status !== "READY" && "opacity-60",
                )}
              >
                <span className="truncate">{label}</span>
                {version.isPrimary && (
                  <span
                    className={cn(
                      "shrink-0 rounded px-1 text-[10px]",
                      isCurrent ? "bg-white/20" : "bg-muted",
                    )}
                  >
                    {t`代表`}
                  </span>
                )}
                {version.isPrivate && (
                  <span className="shrink-0 text-[10px]">{t`非公開`}</span>
                )}
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
