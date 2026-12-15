import { useLingui } from "@lingui/react/macro"
import { useQueryClient } from "@tanstack/react-query"
import { ArrowLeftRightIcon, Layers3Icon, Loader2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "~/components/ui/select"
import {
  useMyUserModels,
  userModelsQueryKeys,
} from "~/components/user-models/use-user-models"
import {
  changeUserModelVersions,
  fetchUserModel,
} from "~/lib/user-models/client"
import type { UserModel } from "~/lib/user-models/types"
import {
  isValidVersionName,
  MAX_VERSION_NAME_LENGTH,
  mergeTargetCandidates,
  suggestMergeVersionNames,
  versionMates,
} from "~/lib/user-models/versions"
import { toLocalizedErrorMessage } from "~/utils/localized-error-message"

type Props = {
  model: UserModel
  /**
   * まとめ・外す・代表にするを行ったあと（画面の最新のモデルを渡す）
   */
  onChanged?(model: UserModel): void
  /**
   * バージョン名の入力（まとまりに入っているモデルだけ。保存は編集の「保存」で行う）
   */
  versionName: string
  onVersionNameChange(name: string): void
}

/**
 * 編集画面の「バージョン」: 別のモデルのバージョンにまとめる / まとまりから外す / 代表にする / バージョン名
 */
export function UserModelVersionFields(props: Props) {
  const { t, i18n } = useLingui()
  const queryClient = useQueryClient()
  const mine = useMyUserModels()
  const mineModels = mine.data?.models ?? []
  const { model } = props
  const isGrouped = Boolean(model.versionGroupId)
  const mates = versionMates(mineModels, model)
  const isPrimary = model.versionGroupId === model.id
  const candidates = mergeTargetCandidates(mineModels, model)
  const [targetId, setTargetId] = useState("")
  const [joinName, setJoinName] = useState("")
  const [targetName, setTargetName] = useState("")
  const [busy, setBusy] = useState<"join" | "leave" | "primary" | null>(null)
  const target = candidates.find((item) => item.id === targetId) ?? null
  const targetIsGroup = target?.versionGroupId === target?.id

  const finish = async (message: string) => {
    await queryClient.invalidateQueries({ queryKey: userModelsQueryKeys.all })
    try {
      props.onChanged?.(await fetchUserModel(model.id))
    } catch {
      // 画面は invalidate で取り直される
    }
    toast(message)
  }

  const run = async (
    kind: "join" | "leave" | "primary",
    operation: () => Promise<void>,
    message: string,
  ) => {
    setBusy(kind)
    try {
      await operation()
      await finish(message)
    } catch (error) {
      toast(toLocalizedErrorMessage(i18n, error, t`操作に失敗しました`))
    } finally {
      setBusy(null)
    }
  }

  const onSelectTarget = (id: string) => {
    setTargetId(id)
    const next = candidates.find((item) => item.id === id)
    if (!next) return
    const taken = [next, ...versionMates(mineModels, next)]
      .map((item) => item.versionName ?? "")
      .filter(Boolean)
    const names = suggestMergeVersionNames(
      model,
      next,
      next.versionGroupId === next.id,
      taken,
    )
    setJoinName(names.joinName)
    setTargetName(names.targetName)
  }

  // まとめ先が単独のモデルのときだけ、2 つのバージョン名を入れ替えられる
  const swapNames = () => {
    setJoinName(targetName)
    setTargetName(joinName)
  }

  const formatDate = (time: number) =>
    new Date(time).toLocaleDateString(i18n.locale, {
      year: "numeric",
      month: "numeric",
      day: "numeric",
    })

  return (
    <div
      data-testid="user-model-version-fields"
      className="space-y-3 rounded-xl border p-4"
    >
      <div className="space-y-1">
        <p className="flex items-center gap-1.5 font-semibold text-sm">
          <Layers3Icon className="size-4" />
          {t`バージョン`}
        </p>
        <p className="text-muted-foreground text-xs leading-relaxed">
          {isGrouped
            ? t`このモデルは、他のバージョンと 1 つのモデルにまとまっています。一覧には代表の 1 枚だけが出て、詳細ページでバージョンを切り替えられます。`
            : t`同じモデルのバージョン違いを、1 つのモデルにまとめられます。まとめても、それぞれのモデルのページ・生成履歴・お気に入りはそのまま使えます。`}
        </p>
      </div>

      {isGrouped ? (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label htmlFor="user-model-version-name" className="text-xs">
              {t`バージョン名`}
            </Label>
            <Input
              id="user-model-version-name"
              value={props.versionName}
              maxLength={MAX_VERSION_NAME_LENGTH}
              placeholder="v2.0"
              onChange={(event) =>
                props.onVersionNameChange(event.target.value)
              }
            />
            <p className="text-muted-foreground text-xs">
              {t`バージョン名は下の「保存」で反映されます（${MAX_VERSION_NAME_LENGTH}文字まで）。`}
            </p>
          </div>
          {mates.length > 0 && (
            <p className="text-muted-foreground text-xs">
              {t`同じまとまりのバージョン: ${mates.map((item) => item.versionName || item.name).join("、")}`}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            {!isPrimary && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={busy !== null}
                onClick={() =>
                  run(
                    "primary",
                    () =>
                      changeUserModelVersions(model.id, { action: "primary" }),
                    t`このバージョンを代表にしました`,
                  )
                }
              >
                {busy === "primary" && (
                  <Loader2Icon className="mr-1.5 size-4 animate-spin" />
                )}
                {t`このバージョンを代表にする`}
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={busy !== null}
              onClick={() =>
                run(
                  "leave",
                  () => changeUserModelVersions(model.id, { action: "leave" }),
                  t`まとまりから外しました`,
                )
              }
            >
              {busy === "leave" && (
                <Loader2Icon className="mr-1.5 size-4 animate-spin" />
              )}
              {t`まとまりから外す`}
            </Button>
          </div>
          {isPrimary && (
            <p className="text-muted-foreground text-xs">
              {t`このバージョンが代表です（一覧に出る顔）。`}
            </p>
          )}
        </div>
      ) : candidates.length === 0 ? (
        <p className="text-muted-foreground text-xs">
          {t`まとめられるモデルがありません（自分の、同じ種類（LoRA / チェックポイント）の別のモデルとまとめられます）。`}
        </p>
      ) : (
        <div className="space-y-3">
          <div className="space-y-1.5">
            <Label className="text-xs">{t`別のモデルのバージョンにまとめる`}</Label>
            <Select value={targetId} onValueChange={onSelectTarget}>
              <SelectTrigger
                aria-label={t`まとめ先のモデル`}
                data-testid="user-model-version-target"
              >
                <SelectValue placeholder={t`まとめ先のモデルを選ぶ`} />
              </SelectTrigger>
              <SelectContent>
                {candidates.map((item) => (
                  <SelectItem key={item.id} value={item.id}>
                    {item.name}
                    {item.versionName ? ` (${item.versionName})` : ""}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {target && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
                <div className="min-w-0 space-y-1.5">
                  <Label htmlFor="user-model-join-name" className="text-xs">
                    {t`このモデルのバージョン名`}
                  </Label>
                  <p className="truncate text-muted-foreground text-xs">
                    {t`「${model.name}」（${formatDate(model.createdAt)} 登録）`}
                  </p>
                  <Input
                    id="user-model-join-name"
                    value={joinName}
                    maxLength={MAX_VERSION_NAME_LENGTH}
                    placeholder="v2.0"
                    onChange={(event) => setJoinName(event.target.value)}
                  />
                </div>
                {!targetIsGroup && (
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    className="justify-self-center"
                    aria-label={t`バージョン名を入れ替える`}
                    title={t`バージョン名を入れ替える`}
                    onClick={swapNames}
                  >
                    <ArrowLeftRightIcon className="size-4" />
                  </Button>
                )}
                {!targetIsGroup && (
                  <div className="min-w-0 space-y-1.5">
                    <Label htmlFor="user-model-target-name" className="text-xs">
                      {t`まとめ先のバージョン名`}
                    </Label>
                    <p className="truncate text-muted-foreground text-xs">
                      {t`「${target.name}」（${formatDate(target.createdAt)} 登録）`}
                    </p>
                    <Input
                      id="user-model-target-name"
                      value={targetName}
                      maxLength={MAX_VERSION_NAME_LENGTH}
                      placeholder="v1.0"
                      onChange={(event) => setTargetName(event.target.value)}
                    />
                  </div>
                )}
              </div>
              <p className="rounded-lg bg-muted/50 px-3 py-2 text-xs leading-relaxed">
                {targetIsGroup
                  ? t`まとめると「${target.name}」のまとまりに「${joinName.trim() || "?"}」として入ります。`
                  : t`まとめると: 「${model.name}」が ${joinName.trim() || "?"}、「${target.name}」が ${targetName.trim() || "?"} になります。登録日の古い方を v1 にしています。逆のときは入れ替えてください。`}
              </p>
            </div>
          )}
          <Button
            type="button"
            size="sm"
            data-testid="user-model-version-join"
            disabled={
              busy !== null ||
              !target ||
              !isValidVersionName(joinName) ||
              (!targetIsGroup && !isValidVersionName(targetName))
            }
            onClick={() =>
              target &&
              run(
                "join",
                () =>
                  changeUserModelVersions(model.id, {
                    action: "join",
                    targetId: target.id,
                    versionName: joinName.trim(),
                    targetVersionName: targetIsGroup
                      ? undefined
                      : targetName.trim(),
                  }),
                t`「${target.name}」のバージョンにまとめました`,
              )
            }
          >
            {busy === "join" && (
              <Loader2Icon className="mr-1.5 size-4 animate-spin" />
            )}
            {t`まとめる`}
          </Button>
        </div>
      )}
    </div>
  )
}
