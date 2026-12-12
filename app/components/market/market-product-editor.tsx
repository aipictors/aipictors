import { useLingui } from "@lingui/react/macro"
import { Link, useNavigate } from "@remix-run/react"
import { FileIcon, Loader2Icon, Trash2Icon, UploadIcon } from "lucide-react"
import { useContext, useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import {
  MarketLayout,
  toMarketLoginUrl,
} from "~/components/market/market-layout"
import { MarketSellerOnboarding } from "~/components/market/market-seller-onboarding"
import { RequestImagePicker } from "~/components/requests/request-image-picker"
import { Button } from "~/components/ui/button"
import { Input } from "~/components/ui/input"
import { Label } from "~/components/ui/label"
import { Textarea } from "~/components/ui/textarea"
import { AuthContext } from "~/contexts/auth-context"
import {
  MARKET_CATEGORY_LABELS,
  type MarketCategory,
  type MarketFile,
  type MarketProduct,
  type MarketProductDetail,
  type MarketRating,
  type MarketSeller,
  formatBytes,
  isAdultRating,
  marketErrorMessage,
  marketGet,
  marketPost,
  uploadMarketFile,
} from "~/lib/market/market-api"
import { toWwwUrl } from "~/lib/market/market-host"
import { cn } from "~/lib/utils"

type Draft = {
  title: string
  description: string
  category: MarketCategory
  rating: MarketRating
  priceCoins: string
  tags: string
  coverUrl: string[]
  sampleUrls: string[]
}

const EMPTY: Draft = {
  title: "",
  description: "",
  category: "ILLUSTRATION",
  rating: "G",
  priceCoins: "300",
  tags: "",
  coverUrl: [],
  sampleUrls: [],
}

const toDraft = (p: MarketProduct): Draft => ({
  title: p.title,
  description: p.description,
  category: p.category,
  rating: p.rating,
  priceCoins: String(p.priceCoins),
  tags: p.tags.join(" "),
  coverUrl: p.coverUrl ? [p.coverUrl] : [],
  sampleUrls: p.sampleUrls,
})

const ACCEPT =
  "image/png,image/jpeg,image/webp,image/gif,application/zip,application/x-zip-compressed,.zip,application/pdf,video/mp4,video/webm"

/** 出品・編集の画面（/sell と /sell/:id） */
export function MarketProductEditor(props: { productId: string | null }) {
  const { t, i18n } = useLingui()
  const auth = useContext(AuthContext)
  const navigate = useNavigate()
  const [seller, setSeller] = useState<MarketSeller | null | undefined>(
    undefined,
  )
  const [product, setProduct] = useState<MarketProduct | null>(null)
  const [files, setFiles] = useState<MarketFile[]>([])
  const [draft, setDraft] = useState<Draft>(EMPTY)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState<{
    done: number
    total: number
    name: string
  } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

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
          setDraft(toDraft(detail.product))
        })
        .catch(() => toast.error(t`商品が見つかりませんでした`))
    }
  }, [auth.isLoggedIn, props.productId])

  if (auth.isNotLoggedIn) {
    return (
      <MarketLayout>
        <div className="mx-auto max-w-md py-16 text-center">
          <p className="font-bold">{t`出品するにはログインしてください`}</p>
          <Button asChild className="mt-4">
            <a
              href={toMarketLoginUrl(
                props.productId ? `/sell/${props.productId}` : "/sell",
              )}
            >
              {t`ログイン`}
            </a>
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

  const update = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((prev) => ({ ...prev, [key]: value }))

  const save = async () => {
    setSaving(true)
    try {
      const result = await marketPost<{ product: MarketProduct }>({
        op: "save",
        id: product?.id ?? null,
        title: draft.title,
        description: draft.description,
        category: draft.category,
        rating: draft.rating,
        priceCoins: Number(draft.priceCoins),
        tags: draft.tags.split(/[\s,、#]+/).filter(Boolean),
        coverUrl: draft.coverUrl[0] ?? null,
        sampleUrls: draft.sampleUrls,
      })
      setProduct(result.product)
      toast.success(t`保存しました`)
      if (!product) navigate(`/sell/${result.product.id}`, { replace: true })
      return result.product
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
      return null
    } finally {
      setSaving(false)
    }
  }

  const onFiles = async (list: FileList | null) => {
    if (!list || list.length === 0) return
    const target = product ?? (await save())
    if (!target) return
    const all = Array.from(list)
    for (const [index, file] of all.entries()) {
      setUploading({ done: index, total: all.length, name: file.name })
      try {
        const result = await uploadMarketFile(target.id, file)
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
    // 公開の前に今の入力を保存する
    if (action === "publish" && !(await save())) return
    if (!product) return
    try {
      const result = await marketPost<{ product: MarketProduct }>({
        op: "status",
        id: product.id,
        action,
      })
      setProduct(result.product)
      if (action === "publish") {
        toast.success(t`販売を始めました`)
        navigate(`/products/${product.id}`)
      } else if (action === "delete") {
        navigate("/dashboard")
      } else {
        toast.success(t`販売を止めました`)
      }
    } catch (error) {
      toast.error(marketErrorMessage(error, i18n))
    }
  }

  const ratings: Array<[MarketRating, string]> = [
    ["G", t`全年齢`],
    ["R15", "R-15"],
    ["R18", "R-18"],
    ["R18G", "R-18G"],
  ]
  const sold = (product?.salesCount ?? 0) > 0
  const price = Number(draft.priceCoins)
  const net = Number.isFinite(price) ? Math.floor(price * 0.9) : 0

  return (
    <MarketLayout>
      <div className="mx-auto max-w-2xl space-y-8">
        <div className="flex items-center justify-between gap-2">
          <h1 className="font-bold text-xl">
            {product ? t`商品を編集` : t`商品を出品`}
          </h1>
          {product && (
            <span className="rounded-full bg-muted px-3 py-1 text-xs">
              {product.status === "ACTIVE"
                ? t`販売中`
                : product.status === "DRAFT"
                  ? t`下書き`
                  : product.status === "BANNED"
                    ? t`運営が停止中`
                    : t`販売停止中`}
            </span>
          )}
        </div>

        <section className="space-y-2">
          <Label>{t`表紙の画像（必須）`}</Label>
          <RequestImagePicker
            value={draft.coverUrl}
            onChange={(urls) => update("coverUrl", urls.slice(0, 1))}
            max={1}
            maxSide={1600}
          />
        </section>

        <section className="space-y-2">
          <Label>{t`サンプル画像（購入前に誰でも見られます。20枚まで）`}</Label>
          <RequestImagePicker
            value={draft.sampleUrls}
            onChange={(urls) => update("sampleUrls", urls)}
            max={20}
            maxSide={1600}
          />
        </section>

        <section className="space-y-2">
          <Label htmlFor="market-title">{t`タイトル`}</Label>
          <Input
            id="market-title"
            value={draft.title}
            maxLength={80}
            onChange={(event) => update("title", event.target.value)}
          />
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="market-category">{t`カテゴリ`}</Label>
            <select
              id="market-category"
              value={draft.category}
              onChange={(event) =>
                update("category", event.target.value as MarketCategory)
              }
              className="h-10 w-full rounded-md border bg-background px-3 text-sm"
            >
              {(Object.keys(MARKET_CATEGORY_LABELS) as MarketCategory[]).map(
                (value) => (
                  <option key={value} value={value}>
                    {i18n._(MARKET_CATEGORY_LABELS[value])}
                  </option>
                ),
              )}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="market-price">{t`価格（コイン）`}</Label>
            <Input
              id="market-price"
              type="number"
              inputMode="numeric"
              min={10}
              max={50000}
              value={draft.priceCoins}
              onChange={(event) => update("priceCoins", event.target.value)}
            />
            <p className="text-muted-foreground text-xs">
              {t`10〜50,000 コイン。手数料 10% を引いた ${net.toLocaleString()} コイン分が売上になります`}
            </p>
          </div>
        </section>

        <section className="space-y-2">
          <Label>{t`年齢区分`}</Label>
          <div className="flex flex-wrap gap-2">
            {ratings.map(([value, label]) => {
              const disabled =
                (isAdultRating(value) && !seller.adultDeclared) ||
                (sold && value !== draft.rating)
              return (
                <button
                  key={value}
                  type="button"
                  disabled={disabled}
                  onClick={() => update("rating", value)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 font-bold text-sm disabled:opacity-40",
                    draft.rating === value &&
                      (isAdultRating(value)
                        ? "border-rose-600 bg-rose-600 text-white"
                        : "border-foreground bg-foreground text-background"),
                  )}
                >
                  {label}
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
          <p className="text-muted-foreground text-xs">
            {isAdultRating(draft.rating)
              ? t`R-18 の売上は、運営からの銀行振込で換金できます（出品の管理 > 振込）。`
              : t`全年齢・R-15 の売上は、クリエイター報酬に参加していれば換金できます（参加していなければプレミアムコインで受け取ります）。`}
          </p>
        </section>

        <section className="space-y-2">
          <Label htmlFor="market-tags">{t`タグ（スペース区切り・10個まで）`}</Label>
          <Input
            id="market-tags"
            value={draft.tags}
            onChange={(event) => update("tags", event.target.value)}
            placeholder={t`オリジナル 壁紙 ファンタジー`}
          />
        </section>

        <section className="space-y-2">
          <Label htmlFor="market-description">{t`説明`}</Label>
          <Textarea
            id="market-description"
            value={draft.description}
            maxLength={5000}
            rows={8}
            onChange={(event) => update("description", event.target.value)}
            placeholder={t`内容・枚数・画像サイズ・使ったモデルなど`}
          />
        </section>

        <section className="space-y-3 rounded-xl border p-4">
          <div>
            <p className="font-bold">{t`販売するファイル（購入した人だけが保存できます）`}</p>
            <p className="text-muted-foreground text-xs">
              {t`画像・ZIP・PDF・MP4。1ファイル 95MB まで、合計 4GB まで。売れたあとは削除できません（追加はできます）。`}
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
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading !== null || saving}
          >
            {uploading ? (
              <Loader2Icon className="mr-1 size-4 animate-spin" />
            ) : (
              <UploadIcon className="mr-1 size-4" />
            )}
            {uploading
              ? t`アップロード中 ${uploading.done + 1}/${uploading.total}`
              : t`ファイルを追加`}
          </Button>
          {files.length > 0 && (
            <ul className="max-h-72 divide-y overflow-y-auto text-sm">
              {files.map((file) => (
                <li key={file.id} className="flex items-center gap-2 py-1.5">
                  <FileIcon className="size-4 shrink-0 text-muted-foreground" />
                  <span className="min-w-0 flex-1 truncate">{file.name}</span>
                  <span className="shrink-0 text-muted-foreground text-xs">
                    {formatBytes(file.bytes)}
                  </span>
                  {!sold && (
                    <button
                      type="button"
                      aria-label={t`削除`}
                      onClick={() => removeFile(file)}
                      className="p-1 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2Icon className="size-4" />
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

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

        <div className="flex flex-wrap gap-2">
          {product?.status !== "ACTIVE" && (
            <Button variant="outline" onClick={save} disabled={saving}>
              {saving && <Loader2Icon className="mr-1 size-4 animate-spin" />}
              {t`下書きを保存`}
            </Button>
          )}
          {product?.status !== "ACTIVE" && product?.status !== "BANNED" && (
            <Button
              onClick={() => changeStatus("publish")}
              disabled={saving || uploading !== null}
            >
              {t`販売を始める`}
            </Button>
          )}
          {product?.status === "ACTIVE" && (
            <>
              <Button variant="outline" onClick={save} disabled={saving}>
                {t`変更を保存`}
              </Button>
              <Button variant="outline" onClick={() => changeStatus("hide")}>
                {t`販売を止める`}
              </Button>
            </>
          )}
          {product && (
            <Button
              variant="ghost"
              className="text-destructive"
              onClick={() => changeStatus("delete")}
            >
              {t`削除`}
            </Button>
          )}
        </div>
      </div>
    </MarketLayout>
  )
}
