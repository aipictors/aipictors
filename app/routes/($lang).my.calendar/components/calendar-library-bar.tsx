import { useLingui } from "@lingui/react/macro"
import { CopyIcon, PencilIcon, PlusIcon, Trash2Icon } from "lucide-react"
import { useState } from "react"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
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
  type CalendarEntry,
  type CalendarLibrary,
  MAX_CALENDAR_NAME_LENGTH,
  MAX_CALENDARS,
  normalizeCalendarName,
} from "~/routes/($lang).my.calendar/utils/calendar-library"

type NameDialogType = "CREATE" | "COPY" | "RENAME"

type Props = Readonly<{
  library: CalendarLibrary | null
  /** 編集中のカレンダーの年（一覧に残る前でも自動の名前に使う） */
  year: number
  isSaveFailed: boolean
  isDisabled: boolean
  onSelect(id: string): void
  onCreate(name: string | null): void
  onCopy(name: string | null): void
  onRename(name: string | null): void
  onRemove(): void
}>

/**
 * 残したカレンダーの切り替え・追加・名前の変更・削除
 */
export function CalendarLibraryBar(props: Props) {
  const { t } = useLingui()
  const [dialog, setDialog] = useState<NameDialogType | null>(null)
  const [name, setName] = useState("")

  const entries = props.library?.entries ?? []
  const active = entries.find((entry) => entry.id === props.library?.activeId)
  const isFull = entries.length >= MAX_CALENDARS

  const nameOf = (entry: CalendarEntry) => {
    if (entry.name !== null) return entry.name
    const year = entry.id === active?.id ? props.year : entry.calendar.year
    return t`${year}年のカレンダー ${entry.number}`
  }

  const openDialog = (type: NameDialogType) => {
    setName(type === "RENAME" ? (active?.name ?? "") : "")
    setDialog(type)
  }

  const submit = () => {
    const value = normalizeCalendarName(name)
    if (dialog === "CREATE") props.onCreate(value)
    if (dialog === "COPY") props.onCopy(value)
    if (dialog === "RENAME") props.onRename(value)
    setDialog(null)
  }

  const remove = () => {
    if (active === undefined) return
    const activeName = nameOf(active)
    if (window.confirm(t`「${activeName}」を削除しますか？元に戻せません。`)) {
      props.onRemove()
    }
  }

  const dialogTitles: Record<NameDialogType, string> = {
    CREATE: t`新しいカレンダーを作る`,
    COPY: t`カレンダーを複製する`,
    RENAME: t`カレンダーの名前を変える`,
  }

  return (
    <div className="space-y-2 rounded-lg border p-4">
      <div className="flex flex-wrap items-end gap-2">
        <div className="w-full space-y-1 sm:w-72">
          <Label htmlFor="calendar-library">{t`保存したカレンダー`}</Label>
          <Select
            value={active?.id ?? ""}
            onValueChange={(id) => {
              if (id !== "" && id !== active?.id) props.onSelect(id)
            }}
            disabled={props.isDisabled}
          >
            <SelectTrigger id="calendar-library">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {entries.map((entry) => (
                <SelectItem key={entry.id} value={entry.id}>
                  {nameOf(entry)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <Button
          variant="secondary"
          onClick={() => openDialog("CREATE")}
          disabled={props.isDisabled || isFull}
        >
          <PlusIcon className="mr-1 size-4" />
          {t`新しく作る`}
        </Button>
        <Button
          variant="secondary"
          onClick={() => openDialog("COPY")}
          disabled={props.isDisabled || isFull}
        >
          <CopyIcon className="mr-1 size-4" />
          {t`複製`}
        </Button>
        <Button
          variant="ghost"
          onClick={() => openDialog("RENAME")}
          disabled={props.isDisabled}
        >
          <PencilIcon className="mr-1 size-4" />
          {t`名前を変える`}
        </Button>
        <Button variant="ghost" onClick={remove} disabled={props.isDisabled}>
          <Trash2Icon className="mr-1 size-4" />
          {t({ message: "削除", context: "Delete calendar" })}
        </Button>
      </div>
      {props.isSaveFailed ? (
        <p role="alert" className="text-destructive text-xs">
          {t`この端末に保存できませんでした。ブラウザの空き容量やプライベートモードを確認してください。`}
        </p>
      ) : (
        <p className="text-muted-foreground text-xs">
          {t`編集した内容は自動で保存されます。${MAX_CALENDARS}件まで残せます。`}
        </p>
      )}

      {dialog !== null && (
        <Dialog
          open
          onOpenChange={(isOpen) => {
            if (!isOpen) setDialog(null)
          }}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>{dialogTitles[dialog]}</DialogTitle>
            </DialogHeader>
            <form
              className="space-y-4"
              onSubmit={(event) => {
                event.preventDefault()
                submit()
              }}
            >
              <div className="space-y-1">
                <Label htmlFor="calendar-name">{t`名前（任意）`}</Label>
                <Input
                  id="calendar-name"
                  value={name}
                  maxLength={MAX_CALENDAR_NAME_LENGTH}
                  onChange={(event) => setName(event.target.value)}
                />
                <p className="text-muted-foreground text-xs">
                  {t`空のままにすると、自動で名前が付きます。`}
                </p>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDialog(null)}
                >
                  {t`キャンセル`}
                </Button>
                <Button type="submit">
                  {dialog === "RENAME" ? t`変更する` : t`作成する`}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
}
