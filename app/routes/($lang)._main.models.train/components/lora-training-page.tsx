import { Trans, useLingui } from "@lingui/react/macro"
import {
  ClockIcon,
  ImagePlusIcon,
  Loader2Icon,
  ShieldCheckIcon,
  XIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { Badge } from "~/components/ui/badge"
import { Button } from "~/components/ui/button"
import { Checkbox } from "~/components/ui/checkbox"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { RadioGroup, RadioGroupItem } from "~/components/ui/radio-group"
import { Textarea } from "~/components/ui/textarea"
import { useModelImageUploader } from "~/components/user-models/use-image-uploader"
import { AuthContext } from "~/contexts/auth-context"
import { useLocale } from "~/hooks/use-locale"
import { Link } from "~/lib/app/locale-router"
import { getLocaleConfig } from "~/lib/i18n/locales"
import {
  cancelLoraTrainingJob,
  createLoraTrainingJob,
  fetchLoraTrainingInfo,
  isValidTriggerWord,
  type LoraTrainingInfo,
  type LoraTrainingJob,
  type LoraTrainingKind,
} from "~/lib/lora-training/client"

/** 学習の画像は大きめ（学習は 1024px 前後）に縮めて送る */
const TRAINING_IMAGE_MAX_SIZE = 1536

export function LoraTrainingPage() {
  const { t } = useLingui()
  const authContext = useContext(AuthContext)
  const [info, setInfo] = useState<LoraTrainingInfo | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const reload = async () => {
    try {
      setInfo(await fetchLoraTrainingInfo())
      setLoadError(null)
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error))
    }
  }

  useEffect(() => {
    if (!authContext.isLoggedIn) return
    void reload()
    // 学習の状況は 1 分ごとに取り直す
    const timer = setInterval(() => void reload(), 60_000)
    return () => clearInterval(timer)
  }, [authContext.isLoggedIn])

  if (authContext.isLoading) return <div className="min-h-[40vh]" />
  if (!authContext.isLoggedIn) {
    return (
      <p className="rounded-xl border p-6 text-center text-sm">
        {t`LoRA の学習を使うにはログインしてください`}
      </p>
    )
  }
  if (loadError && !info) {
    return <p className="text-destructive text-sm">{loadError}</p>
  }
  if (!info) {
    return (
      <div className="flex min-h-[30vh] items-center justify-center">
        <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
      </div>
    )
  }
  if (!info.enabled || !info.allowed) {
    return (
      <p className="rounded-xl border p-6 text-center text-sm">
        {t`LoRA の学習は準備中です。公開までお待ちください。`}
      </p>
    )
  }

  return (
    <div className="space-y-6">
      <LoraTrainingSchedule info={info} />
      {info.eligible ? (
        <LoraTrainingForm info={info} onCreated={reload} />
      ) : (
        <div className="rounded-xl border p-6 text-center text-sm">
          <p className="mb-1">{t`LoRA の学習は有料プランの方だけ使えます`}</p>
          <p className="mb-3 text-muted-foreground text-xs">
            {t`ライトプランは毎月 1 回、スタンダード・プレミアムプランは毎月 2 回まで無料で学習できます`}
          </p>
          <Button asChild>
            <Link to="/plus">{t`プランを見る`}</Link>
          </Button>
        </div>
      )}
      <LoraTrainingJobs jobs={info.jobs} onChanged={reload} />
    </div>
  )
}

const useTimeFormat = () => {
  const locale = useLocale()
  const intl = getLocaleConfig(locale).intlLocale
  return (sec: number) =>
    new Date(sec * 1000).toLocaleString(intl, {
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
}

function LoraTrainingSchedule(props: { info: LoraTrainingInfo }) {
  const { t } = useLingui()
  const format = useTimeFormat()
  const { info } = props
  const nextRun = format(info.nextRunAt)
  const queue = info.queueLength
  const userLeft = Math.max(0, info.userDailyLimit - info.userUsedToday)
  const siteLeft = Math.max(0, info.siteDailyLimit - info.siteUsedToday)
  const freeSlots = info.freeSlotsPerMonth ?? 0
  const freeLeft = info.freeSlotsLeft ?? 0
  return (
    <section className="grid gap-3 rounded-xl border bg-muted/40 p-4 text-sm md:grid-cols-3">
      <div>
        <p className="text-muted-foreground text-xs">{t`次の学習`}</p>
        <p className="flex items-center gap-1 font-semibold">
          <ClockIcon className="size-4" />
          {info.batchRunning ? t`学習中（次は ${nextRun}）` : nextRun}
        </p>
        <p className="text-muted-foreground text-xs">
          {t`1 日 4 回（日本時間 3 時・9 時・15 時・21 時）にまとめて学習します`}
        </p>
      </div>
      <div>
        <p className="text-muted-foreground text-xs">{t`待ち`}</p>
        <p className="font-semibold">{t`${queue} 件`}</p>
        <p className="text-muted-foreground text-xs">
          {t`1 件 20〜30 分ほどかかります`}
        </p>
      </div>
      <div>
        <p className="text-muted-foreground text-xs">{t`今日の残り`}</p>
        <p className="font-semibold">{t`あと ${userLeft} 回`}</p>
        <p className="text-muted-foreground text-xs">
          {t`サイト全体の受付: あと ${siteLeft} 件`}
        </p>
        {freeSlots > 0 && (
          <p className="font-semibold text-primary text-xs">
            {t`今月の無料枠: あと ${freeLeft} 回（毎月 ${freeSlots} 回）`}
          </p>
        )}
      </div>
    </section>
  )
}

function LoraTrainingForm(props: {
  info: LoraTrainingInfo
  onCreated: () => Promise<void>
}) {
  const { t } = useLingui()
  const { info } = props
  const uploader = useModelImageUploader()
  const inputRef = useRef<HTMLInputElement>(null)
  const [kind, setKind] = useState<LoraTrainingKind>("CHARACTER")
  const [modelName, setModelName] = useState("")
  const [triggerWord, setTriggerWord] = useState("")
  const [description, setDescription] = useState("")
  const [imageUrls, setImageUrls] = useState<string[]>([])
  const [uploading, setUploading] = useState(0)
  const [consent, setConsent] = useState(false)
  // 公開範囲。既定は公開（非公開にすると自分だけが生成に使える。公開にしたあとは非公開に戻せない）
  const [isPrivate, setIsPrivate] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  const addFiles = async (files: File[]) => {
    const limit = info.maxImages
    const selected = files.slice(0, Math.max(0, limit - imageUrls.length))
    if (files.length > selected.length) {
      toast(t`画像は ${limit} 枚までです`)
    }
    setUploading((n) => n + selected.length)
    for (const file of selected) {
      try {
        const url = await uploader.upload(file, TRAINING_IMAGE_MAX_SIZE)
        setImageUrls((urls) => (urls.includes(url) ? urls : [...urls, url]))
      } catch (error) {
        toast(error instanceof Error ? error.message : String(error))
      } finally {
        setUploading((n) => n - 1)
      }
    }
  }

  const triggerOk = isValidTriggerWord(triggerWord)
  const countOk =
    imageUrls.length >= info.minImages && imageUrls.length <= info.maxImages
  const limitOk =
    info.userUsedToday < info.userDailyLimit &&
    info.siteUsedToday < info.siteDailyLimit
  const canSubmit =
    modelName.trim().length > 0 &&
    triggerOk &&
    countOk &&
    consent &&
    limitOk &&
    uploading === 0 &&
    !submitting

  const submit = async () => {
    setSubmitting(true)
    try {
      await createLoraTrainingJob({
        kind,
        modelName: modelName.trim(),
        triggerWord,
        description: description.trim(),
        imageUrls,
        consent,
        isPrivate,
      })
      toast(t`申し込みました。画像の確認のあと、次の学習の時刻に順番に学習します`)
      setModelName("")
      setTriggerWord("")
      setDescription("")
      setImageUrls([])
      setConsent(false)
      setIsPrivate(false)
      await props.onCreated()
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error))
    } finally {
      setSubmitting(false)
    }
  }

  const minImages = info.minImages
  const maxImages = info.maxImages
  const count = imageUrls.length
  const cost = info.coinCost
  const freeLeft = info.freeSlotsLeft ?? 0

  return (
    <section className="space-y-5 rounded-xl border p-4 md:p-6">
      <div className="space-y-2">
        <Label>{t`種類`}</Label>
        <RadioGroup
          value={kind}
          onValueChange={(value) => setKind(value as LoraTrainingKind)}
          className="flex flex-wrap gap-4"
        >
          {(
            [
              ["CHARACTER", t`キャラクター`],
              ["OUTFIT", t`服装`],
              ["STYLE", t`画風`],
            ] as const
          ).map(([value, label]) => (
            <Label
              key={value}
              className="flex cursor-pointer items-center gap-2 font-normal"
            >
              <RadioGroupItem value={value} />
              {label}
            </Label>
          ))}
        </RadioGroup>
        <p className="text-muted-foreground text-xs">
          {kind === "STYLE"
            ? t`自分の絵柄を覚えさせます。いろいろな題材の自作の絵をそろえてください`
            : kind === "OUTFIT"
              ? t`服装を覚えさせます。同じ服をいろいろな角度・ポーズで描いた画像をそろえてください`
              : t`キャラクターを覚えさせます。同じキャラをいろいろな表情・ポーズ・背景で描いた画像をそろえてください`}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="lora-model-name">{t`モデル名`}</Label>
        <Input
          id="lora-model-name"
          value={modelName}
          maxLength={100}
          onChange={(event) => setModelName(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="lora-trigger">{t`トリガーワード`}</Label>
        <Input
          id="lora-trigger"
          value={triggerWord}
          maxLength={40}
          placeholder="my_chara"
          onChange={(event) =>
            setTriggerWord(event.target.value.toLowerCase().trim())
          }
        />
        <p
          className={
            triggerWord && !triggerOk
              ? "text-destructive text-xs"
              : "text-muted-foreground text-xs"
          }
        >
          {t`プロンプトに書いて呼び出す言葉です。英小文字・数字・_・- の 3〜40 文字（ほかの言葉と重ならない名前にしてください）`}
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="lora-description">{t`説明（任意）`}</Label>
        <Textarea
          id="lora-description"
          value={description}
          maxLength={2000}
          rows={3}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label>{t`学習する画像（${minImages}〜${maxImages} 枚、いま ${count} 枚）`}</Label>
        <div className="grid grid-cols-4 gap-2 md:grid-cols-8">
          {imageUrls.map((url) => (
            <div key={url} className="relative aspect-square">
              <img
                src={url}
                alt=""
                className="size-full rounded-md object-cover"
              />
              <button
                type="button"
                aria-label={t`画像を外す`}
                className="absolute top-1 right-1 rounded-full bg-black/60 p-0.5 text-white"
                onClick={() =>
                  setImageUrls((urls) => urls.filter((u) => u !== url))
                }
              >
                <XIcon className="size-3" />
              </button>
            </div>
          ))}
          {count < maxImages && (
            <button
              type="button"
              disabled={!uploader.isReady}
              className="flex aspect-square flex-col items-center justify-center gap-1 rounded-md border border-dashed text-muted-foreground text-xs"
              onClick={() => inputRef.current?.click()}
            >
              {uploading > 0 ? (
                <Loader2Icon className="size-5 animate-spin" />
              ) : (
                <ImagePlusIcon className="size-5" />
              )}
              {t`追加`}
            </button>
          )}
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          multiple
          hidden
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])
            event.target.value = ""
            void addFiles(files)
          }}
        />
      </div>

      <div className="space-y-2">
        <Label>{t`公開範囲`}</Label>
        <RadioGroup
          value={isPrivate ? "private" : "public"}
          onValueChange={(value) => setIsPrivate(value === "private")}
          className="flex flex-wrap gap-4"
        >
          <Label className="flex cursor-pointer items-center gap-2 font-normal">
            <RadioGroupItem value="public" />
            {t`公開`}
          </Label>
          <Label className="flex cursor-pointer items-center gap-2 font-normal">
            <RadioGroupItem value="private" />
            {t`非公開`}
          </Label>
        </RadioGroup>
        <p className="text-muted-foreground text-xs">
          {isPrivate
            ? t`非公開にすると自分だけが生成に使えます。あとから公開にできますが、公開したら非公開には戻せません`
            : t`公開すると「みんなのモデル」に表示され、全員が生成に使えます。あとから非公開には戻せません`}
        </p>
      </div>

      <section className="rounded-xl border bg-muted/40 p-4 text-sm">
        <h2 className="mb-2 flex items-center gap-1.5 font-semibold">
          <ShieldCheckIcon className="size-4" />
          {t`学習のルール`}
        </h2>
        <ul className="list-disc space-y-1 pl-5 text-muted-foreground leading-relaxed">
          <li>
            {t`自分で描いた・作った画像など、学習に使う権利のある画像だけを使ってください`}
          </li>
          <li>
            {t`実在の人物の写真・似顔絵や、他の人の作品・絵柄をそのまま学習させることはできません`}
          </li>
          <li>
            {t`画像は自動で確認します。子どもに見える人物の性的な画像・実写の画像などは受け付けず、コインを返却します`}
          </li>
          <li>
            {t`公開を選んだ LoRA は「みんなのモデル」にあなたのモデルとして公開されます。非公開を選んだ LoRA は自分だけが使えます。一度公開した LoRA は非公開に戻せません。ルールに違反したモデルは非公開・削除することがあります`}
          </li>
          <li>
            {t`学習に失敗したとき・始まる前に取り消したときは、コインを返却します（無料枠で申し込んだ分は枠に戻ります）`}
          </li>
        </ul>
        <p className="mt-2 text-muted-foreground text-xs">
          <Trans>
            詳しくは
            <Link to="/terms" className="mx-0.5 text-primary underline">
              利用規約
            </Link>
            をご確認ください。
          </Trans>
        </p>
        <Label className="mt-3 flex cursor-pointer items-start gap-2 font-normal">
          <Checkbox
            checked={consent}
            onCheckedChange={(value) => setConsent(value === true)}
          />
          <span>{t`上のルールと利用規約に同意します`}</span>
        </Label>
      </section>

      <Button
        className="w-full md:w-auto"
        disabled={!canSubmit}
        onClick={() => void submit()}
      >
        {submitting && <Loader2Icon className="mr-1 size-4 animate-spin" />}
        {freeLeft > 0
          ? t`無料枠で学習を申し込む（今月あと ${freeLeft} 回）`
          : t`${cost} コインで学習を申し込む`}
      </Button>
      {!limitOk && (
        <p className="text-muted-foreground text-xs">
          {t`今日の受付は上限に達しました。明日またお試しください`}
        </p>
      )}
    </section>
  )
}

function LoraTrainingJobs(props: {
  jobs: LoraTrainingJob[]
  onChanged: () => Promise<void>
}) {
  const { t } = useLingui()
  const format = useTimeFormat()
  const [canceling, setCanceling] = useState<string | null>(null)
  if (props.jobs.length === 0) return null

  const statusLabel = (job: LoraTrainingJob) => {
    switch (job.status) {
      case "CHECKING":
        return t`画像を確認中`
      case "QUEUED":
        return t`待ち`
      case "TRAINING":
        return job.phase === "UPLOADING" ? t`登録中` : t`学習中`
      case "DONE":
        return t`完成`
      case "FAILED":
        return t`失敗`
      case "REJECTED":
        return t`受け付けられませんでした`
      case "CANCELED":
        return t`取り消し`
    }
  }

  const cancel = async (id: string, free: boolean) => {
    setCanceling(id)
    try {
      await cancelLoraTrainingJob(id)
      toast(
        free
          ? t`取り消しました。無料枠を戻しました`
          : t`取り消しました。コインを返却しました`,
      )
      await props.onChanged()
    } catch (error) {
      toast(error instanceof Error ? error.message : String(error))
    } finally {
      setCanceling(null)
    }
  }

  return (
    <section className="space-y-2">
      <h2 className="font-semibold text-lg">{t`あなたの学習`}</h2>
      <ul className="divide-y rounded-xl border">
        {props.jobs.map((job) => {
          const position = job.queuePosition
          const start = job.estimatedStartAt ? format(job.estimatedStartAt) : ""
          const trigger = job.triggerWord
          return (
            <li key={job.id} className="flex gap-3 p-3 text-sm">
              {job.thumbnailUrl && (
                <img
                  src={job.thumbnailUrl}
                  alt=""
                  className="size-14 shrink-0 rounded-md object-cover"
                />
              )}
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{job.modelName}</span>
                  <Badge variant="secondary">{statusLabel(job)}</Badge>
                  {job.isPrivate && <Badge variant="outline">{t`非公開`}</Badge>}
                </div>
                <p className="text-muted-foreground text-xs">
                  {t`トリガーワード: ${trigger}`}
                </p>
                {position !== null && (
                  <p className="text-xs">
                    {t`${position} 番目・${start} ごろ開始の見込み`}
                  </p>
                )}
                {(job.error || job.rejectReason) && (
                  <p className="text-destructive text-xs">
                    {job.rejectReason ?? job.error}
                  </p>
                )}
                {job.refunded && (
                  <p className="text-muted-foreground text-xs">
                    {job.coinCost === 0
                      ? t`無料枠は戻しました`
                      : t`コインは返却しました`}
                  </p>
                )}
              </div>
              <div className="shrink-0">
                {job.status === "DONE" && job.modelId && (
                  <Button asChild size="sm">
                    <Link to={`/models/u/${job.modelId}`}>{t`モデルを見る`}</Link>
                  </Button>
                )}
                {(job.status === "QUEUED" || job.status === "CHECKING") && (
                  <Button
                    size="sm"
                    variant="outline"
                    disabled={canceling === job.id}
                    onClick={() => void cancel(job.id, job.coinCost === 0)}
                  >
                    {t`取り消す`}
                  </Button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
