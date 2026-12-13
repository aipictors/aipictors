import { useLingui } from "@lingui/react/macro"
import { useSearchParams } from "@remix-run/react"
import {
  CheckCircle2Icon,
  CircleIcon,
  FileArchiveIcon,
  FileIcon,
  FileImageIcon,
  FileTextIcon,
  FileVideoIcon,
  ImagesIcon,
  Loader2Icon,
  Trash2Icon,
  UploadCloudIcon,
} from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import {
  MARKET_WORKS_MAX,
  MarketLinkedWorksEditor,
} from "~/components/market/market-linked-works"
import { MarketProductCard } from "~/components/market/market-product-card"
import { MarketSellableGuide } from "~/components/market/market-sell-guide"
import { MarketSellerOnboarding } from "~/components/market/market-seller-onboarding"
import { useMyWorkSamples } from "~/components/market/market-shop-preview"
import {
  MarketWorkPicker,
  type MarketWorkPrefill,
} from "~/components/market/market-work-picker"
import { RequestImagePicker } from "~/components/requests/request-image-picker"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import { Link, toLocalePathname, useNavigate } from "~/lib/app/locale-router"
import {
  formatBytes,
  isAdultRating,
  MARKET_CATEGORY_LABELS,
  type MarketCategory,
  type MarketFile,
  type MarketProduct,
  type MarketProductDetail,
  type MarketRating,
  type MarketSeller,
  marketErrorMessage,
  marketGet,
  marketPost,
  toMarketFileType,
  uploadMarketFile,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"
import { FILE_DROP_ZONE_ATTRIBUTE } from "~/utils/file-drop-zone"
import { getPathLocale } from "~/utils/locale-path"

type Draft = {
  title: string
  description: string
  category: MarketCategory
  rating: MarketRating
  priceCoins: string
  tags: string[]
  coverUrl: string[]
  sampleUrls: string[]
  /** 紐づける Aipictors の作品（購入者だけが見られる） */
  workIds: string[]
}

const EMPTY: Draft = {
  title: "",
  description: "",
  category: "ILLUSTRATION",
  rating: "G",
  priceCoins: "300",
  tags: [],
  coverUrl: [],
  sampleUrls: [],
  workIds: [],
}

const toDraft = (p: MarketProduct, workIds: string[] = []): Draft => ({
  title: p.title,
  description: p.description,
  category: p.category,
  rating: p.rating,
  priceCoins: String(p.priceCoins),
  tags: p.tags,
  coverUrl: p.coverUrl ? [p.coverUrl] : [],
  sampleUrls: p.sampleUrls,
  workIds,
})

const TITLE_MAX = 80
const DESCRIPTION_MAX = 5000
const TAGS_MAX = 10
const PRICE_MIN = 10
const PRICE_MAX = 50000
const PRICE_PRESETS = [100, 300, 500, 1000, 3000]
/** 運営の手数料（aipictors-api の MARKET_FEE_PPM の既定と同じ 10%） */
const FEE_RATE = 0.1
/** クリエイター報酬の換算（プレミアムコイン 1,000 枚 = 500 円） */
const YEN_PER_COIN = 0.5

const ACCEPT =
  "image/png,image/jpeg,image/webp,image/gif,application/zip,application/x-zip-compressed,.zip,application/pdf,video/mp4,video/webm"

const fileIcon = (file: { name: string; contentType?: string }) => {
  const type = file.contentType ?? ""
  if (type.startsWith("image/")) return FileImageIcon
  if (type.startsWith("video/")) return FileVideoIcon
  if (type === "application/pdf") return FileTextIcon
  if (type.includes("zip") || file.name.toLowerCase().endsWith(".zip")) {
    return FileArchiveIcon
  }
  return FileIcon
}

const splitTags = (value: string) =>
  value
    .split(/[\s,、#＃]+/)
    .map((tag) => tag.trim())
    .filter(Boolean)

const DESCRIPTION_TEMPLATE = `【内容】
・枚数：
・画像サイズ：
・ファイル形式：

【使ったモデル・ツール】

【ご注意】
・個人で楽しむ範囲でご利用ください（再配布・転載はできません）`

/** 出品・編集の画面（/sell と /sell/:id） */
export function MarketProductEditor(props: { productId: string | null }) {
  const { t, i18n } = useLingui()
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [seller, setSeller] = useState<MarketSeller | null | undefined>(
    undefined,
  )
  const [product, setProduct] = useState<MarketProduct | null>(null)
  const [files, setFiles] = useState<MarketFile[]>([])
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [tagInput, setTagInput] = useState("")
  const [dirty, setDirty] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<{
    index: number
    total: number
    name: string
    ratio: number
  } | null>(null)
  const [dragging, setDragging] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const fromWork = searchParams.get("fromWork")

  useEffect(() => {
    if (!auth.isLoggedIn) return
    marketGet<{ seller: MarketSeller | null }>({ op: "me" })
      .then((data) => setSeller(data.seller))
      .catch(() => setSeller(null))
    if (props.productId) {
      marketGet<MarketProductDetail>({ op: "product", id: props.productId })
        .then((detail) => {
          if (!detail.isOwner) {
            toast.error(t`自分の商品だけ編集できます`)
            navigate("/dashboard")
            return
          }
          setProduct(detail.product)
          setFiles(detail.files ?? [])
          setDraft(toDraft(detail.product, detail.workIds ?? []))
        })
        .catch(() => toast.error(t`商品が見つかりませんでした`))
    }
  }, [auth.isLoggedIn, props.productId])

  // 保存していない入力があるまま閉じようとしたら確かめる
  useEffect(() => {
    if (!dirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault()
    }
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [dirty])

  if (auth.isNotLoggedIn) {
    const back = props.productId
      ? `/sell/${props.productId}`
      : `/sell${fromWork ? `?fromWork=${encodeURIComponent(fromWork)}` : ""}`
    return (
      <MarketLayout>
        <div className="mx-auto max-w-md space-y-3 py-16 text-center">
          <p className="font-bold text-lg">{t`出品するにはログインしてください`}</p>
          <p className="text-muted-foreground text-sm">
            {t`Aipictors のアカウントでそのまま出品できます。`}
          </p>
          <Button asChild className="mt-2">
            <a href={toMarketLoginUrl(back)}>{t`Aipictors でログイン`}</a>
          </Button>
        </div>
      </MarketLayout>
    )
  }

  if (auth.isLoading || seller === undefined) {
    return (
      <MarketLayout>
        <div className="flex justify-center py-20">
          <Loader2Icon className="size-6 animate-spin text-muted-foreground" />
        </div>
      </MarketLayout>
    )
  }

  if (seller === null || seller.needsReagree) {
    return (
      <MarketLayout>
        <MarketSellerOnboarding seller={seller} onSaved={setSeller} />
      </MarketLayout>
    )
  }

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }))
    setDirty(true)
  }

  const addTags = (value: string) => {
    const next = [...draft.tags]
    for (const tag of splitTags(value)) {
      if (next.length >= TAGS_MAX) break
      if (!next.includes(tag)) next.push(tag.slice(0, 30))
    }
    update("tags", next)
    setTagInput("")
  }

  const applyWork = (work: MarketWorkPrefill) => {
    setDraft((prev) => ({
      ...prev,
      title: prev.title || work.title.slice(0, TITLE_MAX),
      description: prev.description || work.description,
      rating: work.rating,
      tags: Array.from(new Set([...prev.tags, ...work.tags])).slice(
        0,
        TAGS_MAX,
      ),
      coverUrl: [work.coverUrl],
      sampleUrls: Array.from(
        new Set([...prev.sampleUrls, ...work.sampleUrls]),
      ).slice(0, 20),
      // 選んだ作品そのものも、購入者が見られる中身として紐づける
      workIds:
        work.workId && !prev.workIds.includes(work.workId)
          ? [...prev.workIds, work.workId].slice(0, MARKET_WORKS_MAX)
          : prev.workIds,
    }))
    setDirty(true)
    toast.success(
      t`作品の画像とタイトル・タグを入れ、作品を中身として紐づけました（「販売する中身」で外せます）`,
    )
  }

  // 入力を保存する（新しい商品はここで作る）。作った・更新した商品を返す
  const save = async (options?: { silent?: boolean }) => {
    setSaving(true)
    try {
      const pendingTags = splitTags(tagInput)
      const tags = Array.from(new Set([...draft.tags, ...pendingTags])).slice(
        0,
        TAGS_MAX,
      )
      const result = await marketPost<{
        product: MarketProduct
        workIds?: string[]
      }>({
        op: "save",
        id: product?.id ?? null,
        title: draft.title,
        description: draft.description,
        category: draft.category,
        rating: draft.rating,
        priceCoins: Number(draft.priceCoins),
        tags,
        coverUrl: draft.coverUrl[0] ?? null,
        sampleUrls: draft.sampleUrls,
        workIds: draft.workIds,
      })
      setProduct(result.product)
      setDirty(false)
      if (pendingTags.length > 0) {
        setDraft((prev) => ({ ...prev, tags }))
        setTagInput("")
      }
      if (!options?.silent) toast.success(t`保存しました`)
      // URL だけ /sell/:id にする（navigate すると別のルートに替わって画面が作り直され、送信中のファイルが失われる）
      if (!product) {
        window.history.replaceState(
          window.history.state,
          "",
          toLocalePathname(
            getPathLocale(window.location.pathname),
            `/sell/${result.product.id}`,
          ),
        )
      }
      return result.product
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
      return null
    } finally {
      setSaving(false)
    }
  }

  const onFiles = async (list: FileList | File[] | null) => {
    if (!list || list.length === 0) return
    const all = Array.from(list)
    const rejected = all.filter((file) => !toMarketFileType(file))
    for (const file of rejected) {
      toast.error(
        t`${file.name}: この形式は販売できません（画像・ZIP・PDF・MP4・WebM）`,
      )
    }
    const accepted = all.filter((file) => toMarketFileType(file))
    if (accepted.length === 0) return
    // ファイルを置く先の商品が要るので、まだなら下書きとして作る
    const target = product ?? (await save({ silent: true }))
    if (!target) return
    for (const [index, file] of accepted.entries()) {
      setUploading({
        index,
        total: accepted.length,
        name: file.name,
        ratio: 0,
      })
      try {
        const result = await uploadMarketFile(target.id, file, (ratio) =>
          setUploading((prev) => (prev ? { ...prev, ratio } : prev)),
        )
        setFiles(result.files)
      } catch (error) {
        toast.error(`${file.name}: ${marketErrorMessage(error, i18n)}`)
      }
    }
    setUploading(null)
    if (fileInputRef.current) fileInputRef.current.value = ""
  }

  const removeFile = async (file: MarketFile) => {
    if (!product) return
    try {
      const result = await marketPost<{ files: MarketFile[] }>({
        op: "remove-file",
        id: product.id,
        fileId: file.id,
      })
      setFiles(result.files)
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  const changeStatus = async (action: "publish" | "hide" | "delete") => {
    if (
      action === "delete" &&
      !window.confirm(
        t`この商品を削除しますか？（購入した人は引き続きダウンロードできます）`,
      )
    ) {
      return
    }
    // 公開の前に今の入力を保存する（新しい商品はここで作られるので、返ってきた商品を使う）
    const target = action === "publish" ? await save({ silent: true }) : product
    if (!target) return
    try {
      const result = await marketPost<{ product: MarketProduct }>({
        op: "status",
        id: target.id,
        action,
      })
      setProduct(result.product)
      setDirty(false)
      if (action === "publish") {
        toast.success(t`販売を始めました`)
        navigate(`/products/${target.id}?published=1`)
      } else if (action === "delete") {
        navigate("/dashboard")
      } else {
        toast.success(t`販売を止めました`)
      }
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  const ratings: Array<[MarketRating, string, string]> = [
    ["G", t`全年齢`, t`だれでも見られる`],
    ["R15", "R-15", t`軽い露出・流血`],
    ["R18", "R-18", t`18歳以上向け`],
    ["R18G", "R-18G", t`18歳以上・過激な表現`],
  ]
  const sold = (product?.salesCount ?? 0) > 0
  const price = Math.floor(Number(draft.priceCoins))
  const priceValid =
    Number.isFinite(price) && price >= PRICE_MIN && price <= PRICE_MAX
  const net = priceValid ? price - Math.ceil(price * FEE_RATE) : 0
  const isAdult = isAdultRating(draft.rating)
  const totalBytes = files.reduce((sum, file) => sum + file.bytes, 0)
  const busy = saving || uploading !== null
  const isActive = product?.status === "ACTIVE"

  const checklist = [
    { done: draft.coverUrl.length > 0, label: t`表紙の画像` },
    { done: draft.title.trim().length > 0, label: t`タイトル` },
    {
      done: priceValid,
      label: t`価格（${PRICE_MIN}〜${PRICE_MAX.toLocaleString()} コイン）`,
    },
    {
      done: files.length > 0 || draft.workIds.length > 0,
      label: t`販売する中身（ファイルか作品）`,
    },
  ]
  const ready = checklist.every((item) => item.done)
  const remaining = checklist.filter((item) => !item.done).length

  const statusLabel = !product
    ? t`新規`
    : product.status === "ACTIVE"
      ? t`販売中`
      : product.status === "DRAFT"
        ? t`下書き`
        : product.status === "BANNED"
          ? t`運営が停止中`
          : t`販売停止中`

  const actions = (
    <div className="flex flex-col gap-2">
      {!isActive && product?.status !== "BANNED" && (
        <Button
          size="lg"
          className="w-full font-bold"
          onClick={() => changeStatus("publish")}
          disabled={busy || !ready}
        >
          {saving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
          {ready ? t`販売を始める` : t`あと${remaining}項目で販売できます`}
        </Button>
      )}
      {isActive && (
        <Button
          size="lg"
          className="w-full font-bold"
          onClick={() => save()}
          disabled={busy}
        >
          {saving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
          {t`変更を保存`}
        </Button>
      )}
      {!isActive && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => save()}
          disabled={busy}
        >
          {t`下書きを保存`}
        </Button>
      )}
      {isActive && (
        <Button
          variant="outline"
          className="w-full"
          onClick={() => changeStatus("hide")}
          disabled={busy}
        >
          {t`販売を止める`}
        </Button>
      )}
      {product && (
        <Button
          variant="ghost"
          className="w-full text-destructive hover:text-destructive"
          onClick={() => changeStatus("delete")}
          disabled={busy}
        >
          {t`この商品を削除`}
        </Button>
      )}
    </div>
  )

  return (
    <MarketLayout>
      <div className="mx-auto max-w-5xl pb-24 lg:pb-0">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <h1 className="font-bold text-xl md:text-2xl">
              {product ? t`商品を編集` : t`商品を出品`}
            </h1>
            <span
              className={cn(
                "rounded-full px-2.5 py-0.5 font-bold text-xs",
                isActive
                  ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
                  : "bg-muted text-muted-foreground",
              )}
            >
              {statusLabel}
            </span>
          </div>
          <Button
            variant="secondary"
            className="gap-1.5 rounded-full"
            onClick={() => setPickerOpen(true)}
          >
            <ImagesIcon className="size-4" />
            {t`投稿した作品から作る`}
          </Button>
        </div>

        <MarketSellableGuide collapsible className="mb-6" />

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="min-w-0 space-y-6">
            <EditorStep
              step={1}
              title={t`表紙とサンプル`}
              note={t`一覧に出る表紙は必須。サンプルは購入前に誰でも見られます（20枚まで）`}
            >
              <div className="space-y-2">
                <Label>{t`表紙の画像`}</Label>
                <RequestImagePicker
                  value={draft.coverUrl}
                  onChange={(urls) => update("coverUrl", urls.slice(0, 1))}
                  max={1}
                  maxSide={1600}
                />
              </div>
              <div className="space-y-2">
                <Label>{t`サンプル画像`}</Label>
                <RequestImagePicker
                  value={draft.sampleUrls}
                  onChange={(urls) => update("sampleUrls", urls)}
                  max={20}
                  maxSide={1600}
                />
                <p className="text-muted-foreground text-xs">
                  {t`中身が伝わる数枚を。全部を見せたくないときは、縮小・一部だけ・透かし入りの画像がおすすめです`}
                </p>
              </div>
            </EditorStep>

            <EditorStep step={2} title={t`商品の情報`}>
              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <Label htmlFor="market-title">{t`タイトル`}</Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {draft.title.length}/{TITLE_MAX}
                  </span>
                </div>
                <Input
                  id="market-title"
                  value={draft.title}
                  maxLength={TITLE_MAX}
                  placeholder={t`例：夏のオリジナル壁紙集 30枚`}
                  onChange={(event) => update("title", event.target.value)}
                />
              </div>

              <div className="space-y-2">
                <Label>{t`カテゴリ`}</Label>
                <div className="flex flex-wrap gap-2">
                  {(
                    Object.keys(MARKET_CATEGORY_LABELS) as MarketCategory[]
                  ).map((value) => (
                    <ChoiceChip
                      key={value}
                      selected={draft.category === value}
                      onClick={() => update("category", value)}
                    >
                      {i18n._(MARKET_CATEGORY_LABELS[value])}
                    </ChoiceChip>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <Label htmlFor="market-tags">{t`タグ`}</Label>
                  <span className="text-muted-foreground text-xs tabular-nums">
                    {draft.tags.length}/{TAGS_MAX}
                  </span>
                </div>
                <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 focus-within:ring-2 focus-within:ring-ring">
                  {draft.tags.map((tag) => (
                    <span
                      key={tag}
                      className="inline-flex items-center gap-1 rounded-full bg-muted py-0.5 pr-1 pl-2.5 text-sm"
                    >
                      #{tag}
                      <button
                        type="button"
                        aria-label={t`${tag} を外す`}
                        className="inline-flex size-6 items-center justify-center rounded-full text-muted-foreground hover:bg-background hover:text-foreground"
                        onClick={() =>
                          update(
                            "tags",
                            draft.tags.filter((value) => value !== tag),
                          )
                        }
                      >
                        ×
                      </button>
                    </span>
                  ))}
                  {draft.tags.length < TAGS_MAX && (
                    <input
                      id="market-tags"
                      value={tagInput}
                      onChange={(event) => {
                        const value = event.target.value
                        if (/[\s,、]$/.test(value)) addTags(value)
                        else setTagInput(value)
                      }}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault()
                          addTags(tagInput)
                        } else if (
                          event.key === "Backspace" &&
                          tagInput === "" &&
                          draft.tags.length > 0
                        ) {
                          update("tags", draft.tags.slice(0, -1))
                        }
                      }}
                      onBlur={() => tagInput && addTags(tagInput)}
                      placeholder={
                        draft.tags.length === 0
                          ? t`オリジナル 壁紙 ファンタジー`
                          : ""
                      }
                      className="h-7 min-w-24 flex-1 bg-transparent text-sm outline-none"
                    />
                  )}
                </div>
                <p className="text-muted-foreground text-xs">
                  {t`スペースか Enter で区切ります。探されやすい言葉を入れましょう`}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-baseline justify-between gap-2">
                  <Label htmlFor="market-description">{t`説明`}</Label>
                  <span className="flex items-center gap-3 text-muted-foreground text-xs">
                    {draft.description.trim() === "" && (
                      <button
                        type="button"
                        className="inline-flex min-h-6 items-center font-bold text-primary hover:underline"
                        onClick={() =>
                          update("description", DESCRIPTION_TEMPLATE)
                        }
                      >
                        {t`ひな形を入れる`}
                      </button>
                    )}
                    <span className="tabular-nums">
                      {draft.description.length}/{DESCRIPTION_MAX}
                    </span>
                  </span>
                </div>
                <Textarea
                  id="market-description"
                  value={draft.description}
                  maxLength={DESCRIPTION_MAX}
                  rows={8}
                  onChange={(event) =>
                    update("description", event.target.value)
                  }
                  placeholder={t`内容・枚数・画像サイズ・使ったモデルなど`}
                />
              </div>
            </EditorStep>

            <EditorStep step={3} title={t`価格と年齢区分`}>
              <div className="space-y-2">
                <Label htmlFor="market-price">{t`価格`}</Label>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative w-40">
                    <Input
                      id="market-price"
                      type="number"
                      inputMode="numeric"
                      min={PRICE_MIN}
                      max={PRICE_MAX}
                      value={draft.priceCoins}
                      onChange={(event) =>
                        update("priceCoins", event.target.value)
                      }
                      className={cn(
                        "pr-14 font-bold text-base",
                        !priceValid && "border-destructive",
                      )}
                    />
                    <span className="-translate-y-1/2 pointer-events-none absolute top-1/2 right-3 text-muted-foreground text-sm">
                      {t`コイン`}
                    </span>
                  </div>
                  {PRICE_PRESETS.map((value) => (
                    <ChoiceChip
                      key={value}
                      selected={price === value}
                      onClick={() => update("priceCoins", String(value))}
                    >
                      {value.toLocaleString()}
                    </ChoiceChip>
                  ))}
                </div>
                {priceValid ? (
                  <div className="grid grid-cols-2 gap-2 rounded-lg bg-muted/60 p-3 text-sm sm:grid-cols-3">
                    <div>
                      <p className="text-muted-foreground text-xs">{t`手数料（10%）`}</p>
                      <p className="font-bold tabular-nums">
                        −{(price - net).toLocaleString()}
                      </p>
                    </div>
                    <div>
                      <p className="text-muted-foreground text-xs">{t`1件売れると`}</p>
                      <p className="font-bold text-emerald-600 tabular-nums dark:text-emerald-400">
                        {t`${net.toLocaleString()} コイン`}
                      </p>
                    </div>
                    <div className="col-span-2 sm:col-span-1">
                      <p className="text-muted-foreground text-xs">{t`換金するとおよそ`}</p>
                      <p className="font-bold tabular-nums">
                        {t`${Math.floor(net * YEN_PER_COIN).toLocaleString()} 円`}
                      </p>
                    </div>
                  </div>
                ) : (
                  <p className="text-destructive text-xs">
                    {t`価格は ${PRICE_MIN}〜${PRICE_MAX.toLocaleString()} コインで入れてください`}
                  </p>
                )}
                <p className="text-muted-foreground text-xs">
                  {t`換金できるのは、購入者が買ったプレミアムコインで払った分です（無料でもらったコインの分はプレミアムコインで受け取ります）。`}
                </p>
              </div>

              <div className="space-y-2">
                <Label>{t`年齢区分`}</Label>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {ratings.map(([value, label, note]) => {
                    const disabled =
                      (isAdultRating(value) && !seller.adultDeclared) ||
                      (sold && value !== draft.rating)
                    const selected = draft.rating === value
                    return (
                      <button
                        key={value}
                        type="button"
                        disabled={disabled}
                        aria-pressed={selected}
                        onClick={() => update("rating", value)}
                        className={cn(
                          "flex flex-col items-start rounded-lg border px-3 py-2 text-left transition-colors disabled:opacity-40",
                          selected
                            ? isAdultRating(value)
                              ? "border-rose-600 bg-rose-600 text-white"
                              : "border-foreground bg-foreground text-background"
                            : "hover:bg-muted",
                        )}
                      >
                        <span className="font-bold text-sm">{label}</span>
                        <span
                          className={cn(
                            "text-[11px]",
                            selected ? "opacity-80" : "text-muted-foreground",
                          )}
                        >
                          {note}
                        </span>
                      </button>
                    )
                  })}
                </div>
                {!seller.adultDeclared && (
                  <p className="text-muted-foreground text-xs">
                    {t`R-18 を出品するには、出品者の設定で18歳以上であることを確認してください。`}{" "}
                    <Link
                      to="/dashboard?tab=seller"
                      className="text-primary underline"
                    >
                      {t`出品者の設定`}
                    </Link>
                  </p>
                )}
                {sold && (
                  <p className="text-muted-foreground text-xs">
                    {t`売れたあとの商品は年齢区分を変えられません`}
                  </p>
                )}
                <p className="rounded-lg border border-dashed p-3 text-muted-foreground text-xs leading-relaxed">
                  {isAdult ? (
                    t`R-18 の売上は、運営からの銀行振込で換金できます（出品の管理 > 振込）。`
                  ) : (
                    <>
                      {t`全年齢・R-15 の売上は、クリエイター報酬に参加していれば換金できます。`}{" "}
                      <a
                        href={toWwwUrl("/settings/creator-rewards")}
                        className="text-primary underline"
                      >
                        {t`クリエイター報酬の設定`}
                      </a>
                    </>
                  )}
                </p>
              </div>
            </EditorStep>

            <EditorStep
              step={4}
              title={t`販売する中身`}
              note={t`購入した人だけが受け取れます。Aipictors の作品を紐づける・ファイルを入れる、のどちらか（両方でも）で販売できます`}
            >
              <MarketLinkedWorksEditor
                workIds={draft.workIds}
                rating={draft.rating}
                onChange={(ids) => update("workIds", ids)}
              />
              <div className="space-y-1">
                <p className="font-bold text-sm">{t`ファイルを入れる`}</p>
                <p className="text-muted-foreground text-xs leading-relaxed">
                  {t`購入した人だけが保存できます。画像・ZIP・PDF・MP4・WebM、1ファイル 95MB まで（合計 4GB）。画像の ZIP とスマホで読みやすい PDF の両方を入れると親切です`}
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept={ACCEPT}
                className="hidden"
                onChange={(event) => onFiles(event.target.files)}
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                {...{ [FILE_DROP_ZONE_ATTRIBUTE]: "" }}
                onDragOver={(event) => {
                  event.preventDefault()
                  setDragging(true)
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(event) => {
                  event.preventDefault()
                  setDragging(false)
                  onFiles(event.dataTransfer.files)
                }}
                className={cn(
                  "flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
                  dragging
                    ? "border-primary bg-primary/5"
                    : "hover:border-primary/60 hover:bg-muted/50",
                  busy && "cursor-wait opacity-70",
                )}
              >
                {uploading ? (
                  <>
                    <Loader2Icon className="size-7 animate-spin text-primary" />
                    <p className="font-bold text-sm">
                      {t`アップロード中 ${uploading.index + 1}/${uploading.total}`}
                    </p>
                    <p className="max-w-full truncate text-muted-foreground text-xs">
                      {uploading.name}
                    </p>
                    <div className="h-1.5 w-full max-w-xs overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-primary transition-[width]"
                        style={{
                          width: `${Math.round(uploading.ratio * 100)}%`,
                        }}
                      />
                    </div>
                  </>
                ) : (
                  <>
                    <UploadCloudIcon className="size-8 text-muted-foreground" />
                    <p className="font-bold text-sm">
                      {t`ここにファイルをドロップ`}
                    </p>
                    <p className="text-muted-foreground text-xs">
                      {t`またはクリックして選ぶ（まとめて選べます）`}
                    </p>
                  </>
                )}
              </button>
              {files.length > 0 && (
                <div className="space-y-1">
                  <p className="flex justify-between text-muted-foreground text-xs">
                    <span>{t`${files.length} ファイル`}</span>
                    <span>{t`合計 ${formatBytes(totalBytes)}`}</span>
                  </p>
                  <ul className="max-h-80 divide-y overflow-y-auto rounded-lg border text-sm">
                    {files.map((file) => {
                      const Icon = fileIcon(file)
                      return (
                        <li
                          key={file.id}
                          className="flex items-center gap-2 px-3 py-2"
                        >
                          <Icon className="size-4 shrink-0 text-muted-foreground" />
                          <span className="min-w-0 flex-1 truncate">
                            {file.name}
                          </span>
                          <span className="shrink-0 text-muted-foreground text-xs">
                            {formatBytes(file.bytes)}
                          </span>
                          {!sold && (
                            <button
                              type="button"
                              aria-label={t`${file.name} を削除`}
                              onClick={() => removeFile(file)}
                              className="-m-1 box-content p-1.5 text-muted-foreground hover:text-destructive"
                            >
                              <Trash2Icon className="size-4" />
                            </button>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                  {sold && (
                    <p className="text-muted-foreground text-xs">
                      {t`売れたあとはファイルを削除できません（追加はできます）`}
                    </p>
                  )}
                </div>
              )}
            </EditorStep>

            <p className="text-muted-foreground text-xs leading-relaxed">
              {t`他人の作品・実在の人物・版権キャラクターの権利を侵害するもの、児童を性的に描いたものなどは出品できません。`}{" "}
              <a
                href={toWwwUrl("/market/terms")}
                target="_blank"
                rel="noreferrer"
                className="underline"
              >
                {t`マーケット利用規約`}
              </a>
            </p>
          </div>

          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="space-y-3 rounded-xl border p-4">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-bold text-sm">{t`一覧での見え方`}</p>
                <span className="text-muted-foreground text-[11px]">
                  {t`まわりは見本`}
                </span>
              </div>
              <ProductPreview
                draft={draft}
                userId={auth.userId ?? ""}
                userName={auth.displayName ?? ""}
                userIconUrl={auth.avatarPhotoURL ?? null}
              />
            </div>
            <div className="space-y-3 rounded-xl border p-4">
              <p className="font-bold text-sm">
                {isActive ? t`販売中です` : t`販売までのチェック`}
              </p>
              <ul className="space-y-1.5 text-sm">
                {checklist.map((item) => (
                  <li key={item.label} className="flex items-center gap-2">
                    {item.done ? (
                      <CheckCircle2Icon className="size-4 shrink-0 text-emerald-600" />
                    ) : (
                      <CircleIcon className="size-4 shrink-0 text-muted-foreground" />
                    )}
                    <span className={cn(!item.done && "text-muted-foreground")}>
                      {item.label}
                    </span>
                  </li>
                ))}
              </ul>
              <div className="hidden lg:block">{actions}</div>
              {dirty && (
                <p className="text-amber-600 text-xs dark:text-amber-400">
                  {t`保存していない変更があります`}
                </p>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* スマホ: 下に固定した公開ボタン */}
      <div className="fixed inset-x-0 bottom-0 z-30 border-t bg-background/95 p-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-5xl gap-2">
          {!isActive && (
            <Button
              variant="outline"
              className="shrink-0"
              onClick={() => save()}
              disabled={busy}
            >
              {t`下書き保存`}
            </Button>
          )}
          {isActive ? (
            <Button
              className="flex-1 font-bold"
              onClick={() => save()}
              disabled={busy}
            >
              {t`変更を保存`}
            </Button>
          ) : (
            product?.status !== "BANNED" && (
              <Button
                className="flex-1 font-bold"
                onClick={() => changeStatus("publish")}
                disabled={busy || !ready}
              >
                {ready
                  ? t`販売を始める`
                  : t`あと${remaining}項目で販売できます`}
              </Button>
            )
          )}
        </div>
      </div>
      <div className="lg:hidden">
        {product && (
          <div className="mx-auto mt-2 flex max-w-5xl flex-wrap gap-2 pb-20">
            {isActive && (
              <Button
                variant="outline"
                onClick={() => changeStatus("hide")}
                disabled={busy}
              >
                {t`販売を止める`}
              </Button>
            )}
            <Button
              variant="ghost"
              className="text-destructive hover:text-destructive"
              onClick={() => changeStatus("delete")}
              disabled={busy}
            >
              {t`この商品を削除`}
            </Button>
          </div>
        )}
      </div>

      <MarketWorkPicker
        open={pickerOpen}
        onOpenChange={setPickerOpen}
        initialWorkId={fromWork}
        onPick={applyWork}
      />
    </MarketLayout>
  )
}

function EditorStep(props: {
  step: number
  title: string
  note?: string
  children: React.ReactNode
}) {
  return (
    <section className="space-y-4 rounded-xl border p-4 md:p-5">
      <div className="flex items-start gap-3">
        <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-foreground font-bold text-background text-sm">
          {props.step}
        </span>
        <div className="min-w-0">
          <h2 className="font-bold">{props.title}</h2>
          {props.note && (
            <p className="text-muted-foreground text-xs leading-relaxed">
              {props.note}
            </p>
          )}
        </div>
      </div>
      {props.children}
    </section>
  )
}

function ChoiceChip(props: {
  selected: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-pressed={props.selected}
      onClick={props.onClick}
      className={cn(
        "inline-flex h-9 items-center rounded-full border px-3.5 font-bold text-sm transition-colors",
        props.selected
          ? "border-foreground bg-foreground text-background"
          : "hover:bg-muted",
      )}
    >
      {props.children}
    </button>
  )
}

/**
 * 一覧のカードと同じ見た目のプレビュー。いま作っている商品を、投稿作品の画像で作った見本 3 つと並べて
 * 一覧に並んだときの感じを見せる
 */
function ProductPreview(props: {
  draft: Draft
  userId: string
  userName: string
  userIconUrl: string | null
}) {
  const { t } = useLingui()
  const { products: samples } = useMyWorkSamples(3)
  const price = Math.floor(Number(props.draft.priceCoins))
  const users = {
    [props.userId]: {
      id: props.userId,
      login: "",
      name: props.userName,
      iconUrl: props.userIconUrl,
    },
  }
  const mine: MarketProduct = {
    id: "draft",
    userId: props.userId,
    title: props.draft.title || t`タイトル`,
    description: "",
    category: props.draft.category,
    rating: props.draft.rating,
    priceCoins: Number.isFinite(price) ? price : 0,
    tags: props.draft.tags,
    coverUrl: props.draft.coverUrl[0] ?? null,
    sampleUrls: props.draft.sampleUrls,
    fileCount: 0,
    fileBytes: 0,
    status: "DRAFT",
    salesCount: 0,
    favoriteCount: 0,
    publishedAt: null,
    createdAt: 0,
    updatedAt: 0,
  }
  return (
    <div className="grid grid-cols-2 gap-x-2.5 gap-y-3">
      <div className="relative rounded-xl ring-2 ring-primary ring-offset-2 ring-offset-background">
        {!mine.coverUrl && mine.sampleUrls.length === 0 && (
          <span className="pointer-events-none absolute inset-x-0 top-[38%] z-10 text-center text-muted-foreground text-xs">
            {t`表紙の画像`}
          </span>
        )}
        <MarketProductCard product={mine} users={users} preview />
      </div>
      {samples.map((sample) => (
        <div key={sample.id} className="opacity-60">
          <MarketProductCard
            product={sample}
            users={users}
            preview
            previewPriceLabel="—"
          />
        </div>
      ))}
    </div>
  )
}
