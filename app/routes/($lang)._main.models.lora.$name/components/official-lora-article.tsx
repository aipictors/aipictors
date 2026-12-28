import { useLingui } from "@lingui/react/macro"
import {
  CheckIcon,
  CopyIcon,
  ExternalLinkIcon,
  InfoIcon,
  LightbulbIcon,
  WandSparklesIcon,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { ImagesPreview } from "~/components/images-preview"
import { Badge } from "~/components/ui/badge"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "~/components/ui/breadcrumb"
import { Button } from "~/components/ui/button"
import { useContentText } from "~/hooks/use-content-text"
import { Link } from "~/lib/app/locale-router"
import type { LoraDetail } from "~/lib/lora-details/lora-detail"
import { officialLoraFamily } from "~/lib/user-models/lora-compat"
import { cn } from "~/lib/utils"

export type OfficialLoraSummary = {
  name: string
  displayName: string
  enDisplayName: string
  imageUrl: string | null
  genre: string | null
}

type Props = {
  /** 生成機の公式 LoRA（DB の一覧にあるもの） */
  lora: {
    name: string
    description: string
    thumbnailImageURL: string | null
    genre: string | null
  } | null
  /** Civitai の情報をもとにした紹介。無い LoRA もある */
  detail: LoraDetail | null
  related: OfficialLoraSummary[]
}

const formatWeight = (value: number) =>
  Number.isInteger(value) ? value.toFixed(1) : String(value)

/**
 * 公式 LoRA のページ（作例・紹介・トリガーワード・推奨の強さ・生成ボタン）
 */
export function OfficialLoraArticle(props: Props) {
  const t = useContentText()
  const { t: tl } = useLingui()

  const name = props.detail?.name ?? props.lora?.name ?? ""
  const text = props.detail ? t.pick(props.detail.ja, props.detail.en) : null
  const title = text?.displayName ?? name
  const description = text?.description ?? props.lora?.description ?? ""
  const family = officialLoraFamily(name)
  const familyLabel =
    family === "ANIMA" ? "Anima" : family === "SDXL" ? "SDXL" : "SD1.5"

  const images =
    props.detail && props.detail.images.length > 0
      ? props.detail.images
      : props.lora?.thumbnailImageURL
        ? [props.lora.thumbnailImageURL]
        : []

  const weight = props.detail?.weight.recommended ?? 1
  const loraTag = `<lora:${name}:${formatWeight(weight)}>`
  const triggerWords = props.detail?.triggerWords ?? []
  const promptExample = [loraTag, ...triggerWords].join(", ")

  const [isCopied, setIsCopied] = useState(false)

  const [activeImageIndex, setActiveImageIndex] = useState(0)
  const currentImageIndex =
    activeImageIndex < images.length ? activeImageIndex : 0
  const mainImage = images[currentImageIndex] ?? null
  const thumbnailListRef = useRef<HTMLDivElement>(null)
  // 左右キー・ボタンで切り替えたとき、選んでいるサムネイルが列の外に隠れないよう横にだけ送る
  // （scrollIntoView はページも縦に動かすので使わない）
  useEffect(() => {
    const list = thumbnailListRef.current
    const item = list?.children[activeImageIndex]
    if (!list || !(item instanceof HTMLElement)) return
    const left = item.offsetLeft - list.offsetLeft
    if (left < list.scrollLeft) {
      list.scrollTo({ left, behavior: "smooth" })
    } else if (left + item.offsetWidth > list.scrollLeft + list.clientWidth) {
      list.scrollTo({
        left: left + item.offsetWidth - list.clientWidth,
        behavior: "smooth",
      })
    }
  }, [activeImageIndex])

  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(promptExample)
      setIsCopied(true)
      setTimeout(() => setIsCopied(false), 1500)
    } catch {
      // コピーできない環境では何もしない
    }
  }

  const rows = props.detail
    ? [
        { label: tl`作者`, value: props.detail.creator },
        {
          label: tl`ベースモデル`,
          value: props.detail.baseModel,
        },
        { label: tl`バージョン`, value: props.detail.versionName },
        { label: tl`公開日`, value: props.detail.publishedAt },
        { label: tl`利用条件`, value: text?.license },
      ].filter(
        (row): row is { label: string; value: string } =>
          typeof row.value === "string" && row.value.trim().length > 0,
      )
    : []

  const weightRange =
    props.detail &&
    props.detail.weight.min !== null &&
    props.detail.weight.max !== null
      ? `${formatWeight(props.detail.weight.min)} 〜 ${formatWeight(props.detail.weight.max)}`
      : null

  return (
    <article className="mx-auto flex w-full max-w-(--breakpoint-xl) flex-col gap-6 px-2 py-4 md:px-4">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/">{tl`ホーム`}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbLink asChild>
              <Link to="/models/library">{tl`モデルライブラリ`}</Link>
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem>
            <BreadcrumbPage className="break-all">{title}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <header
        className={cn(
          "grid grid-cols-1 gap-6",
          mainImage && "lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8",
        )}
      >
        {/* 作例: ユーザーモデルのページ・作品ページと同じ。押すと拡大表示、左右キー（A / D）・左右のボタン・スワイプで前後の画像へ */}
        {mainImage && (
          <div className="flex min-w-0 flex-col gap-3">
            <ImagesPreview
              isFixedHeight={images.length > 1}
              thumbnailUrl={mainImage}
              imageURLs={images}
              currentIndex={currentImageIndex}
              setCurrentIndex={setActiveImageIndex}
            />
            {images.length > 1 && (
              <div
                ref={thumbnailListRef}
                className="flex gap-2 overflow-x-auto pb-1"
              >
                {images.map((url, index) => (
                  <button
                    key={url}
                    type="button"
                    onClick={() => setActiveImageIndex(index)}
                    className={cn(
                      "size-20 shrink-0 overflow-hidden rounded-lg border-2 transition-opacity",
                      index === currentImageIndex
                        ? "border-primary"
                        : "border-transparent opacity-70 hover:opacity-100",
                    )}
                    aria-label={tl`サンプル画像を表示`}
                  >
                    <img
                      src={url}
                      alt={title}
                      className="size-full object-cover"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}
            {props.detail && images.length > 1 && (
              <p className="text-muted-foreground text-xs">
                {props.detail.imagesByAipictors
                  ? tl`作例は Aipictors の生成機でこの LoRA を使って生成した画像です。`
                  : tl`作例は配布元（Civitai）で公開されている画像です。`}
              </p>
            )}
          </div>
        )}
        <div className="flex min-w-0 flex-col gap-3 lg:sticky lg:top-20 lg:self-start">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant="secondary">{tl`公式 LoRA`}</Badge>
            <Badge variant="outline">{familyLabel}</Badge>
            {props.detail &&
              props.detail.baseModel !== "SDXL 1.0" &&
              props.detail.baseModel !== familyLabel && (
                <Badge variant="outline">{props.detail.baseModel}</Badge>
              )}
            {props.lora?.genre && (
              <Badge variant="outline">{props.lora.genre}</Badge>
            )}
          </div>
          <h1 className="break-all font-bold text-xl md:text-2xl">{title}</h1>
          {description.length > 0 && (
            <p className="text-muted-foreground text-sm leading-relaxed">
              {description}
            </p>
          )}
          <div className="flex flex-col gap-1.5 rounded-xl border p-3">
            <span className="text-muted-foreground text-xs">
              {tl`プロンプトに入れる例`}
            </span>
            <div className="flex items-center gap-2">
              <code className="min-w-0 flex-1 break-all text-sm">
                {promptExample}
              </code>
              <Button
                variant="ghost"
                size="icon"
                onClick={onCopy}
                aria-label={tl`コピー`}
              >
                {isCopied ? (
                  <CheckIcon className="size-4" />
                ) : (
                  <CopyIcon className="size-4" />
                )}
              </Button>
            </div>
            {weightRange && (
              <span className="text-muted-foreground text-xs">
                {tl`強さの目安: ${weightRange}（おすすめ ${formatWeight(weight)}）`}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild>
              <Link to={`/generation?lora=${encodeURIComponent(name)}`}>
                <WandSparklesIcon className="mr-2 size-4" />
                {tl`この LoRA で生成`}
              </Link>
            </Button>
            <Button asChild variant="secondary">
              <Link to="/models/library">{tl`ほかの LoRA を探す`}</Link>
            </Button>
          </div>
          {family === "ANIMA" && (
            <p className="text-muted-foreground text-xs">
              {tl`Anima・Anima Turbo のモデルで効きます。ほかのモデルでは反映されません。`}
            </p>
          )}
          {family === "SDXL" && (
            <p className="text-muted-foreground text-xs">
              {tl`SDXL 系（SDXL・Illustrious・NoobAI など）のモデルで効きます。SD1.5・SD2 や Z-Image などのモデルでは反映されません。`}
            </p>
          )}
        </div>
      </header>

      {props.detail && text && (
        <section className="flex flex-col gap-4 rounded-2xl border p-4 md:p-5">
          <h2 className="flex items-center gap-1.5 font-bold text-base md:text-lg">
            <InfoIcon className="size-5 text-muted-foreground" />
            {tl`${title}について`}
          </h2>
          {text.summary.length > 0 && (
            <p className="whitespace-pre-line text-sm leading-relaxed">
              {text.summary}
            </p>
          )}
          {text.features.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <h3 className="font-bold text-sm">{tl`特徴`}</h3>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {text.features.map((feature) => (
                  <li key={feature}>{feature}</li>
                ))}
              </ul>
            </div>
          )}
          {text.tips.length > 0 && (
            <div className="flex flex-col gap-1.5 rounded-xl bg-muted/50 p-3">
              <h3 className="flex items-center gap-1 font-bold text-sm">
                <LightbulbIcon className="size-4 text-amber-500" />
                {tl`使い方のコツ`}
              </h3>
              <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed">
                {text.tips.map((tip) => (
                  <li key={tip}>{tip}</li>
                ))}
              </ul>
            </div>
          )}
          {triggerWords.length > 0 && (
            <div className="flex flex-col gap-1.5">
              <h3 className="font-bold text-sm">{tl`トリガーワード`}</h3>
              <ul className="flex flex-wrap gap-1.5">
                {triggerWords.map((word) => (
                  <li key={word}>
                    <code className="rounded-md border bg-muted px-2 py-0.5 text-xs">
                      {word}
                    </code>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {rows.length > 0 && (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
              {rows.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-muted-foreground">{row.label}</dt>
                  <dd className="break-all">{row.value}</dd>
                </div>
              ))}
            </dl>
          )}
          <div className="flex flex-col gap-1 border-t pt-3">
            <a
              href={props.detail.source.url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="inline-flex w-fit items-center gap-1 text-sm underline underline-offset-2 hover:text-foreground"
            >
              {tl`${props.detail.source.label}で見る`}
              <ExternalLinkIcon className="size-3.5" />
            </a>
            <p className="text-muted-foreground text-xs">
              {tl`紹介文は${props.detail.source.label}で公開されている情報をもとに、Aipictors がまとめたものです。LoRA の権利は作者にあります。`}
            </p>
          </div>
        </section>
      )}

      {props.related.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-bold text-base">{tl`ほかの公式 LoRA`}</h2>
          <ul className="grid grid-cols-3 gap-2 md:grid-cols-6">
            {props.related.map((item) => (
              <li key={item.name}>
                <Link
                  to={`/models/lora/${encodeURIComponent(item.name)}`}
                  className="flex flex-col gap-1"
                >
                  {item.imageUrl ? (
                    <img
                      src={item.imageUrl}
                      alt={item.displayName}
                      className="aspect-square w-full rounded-xl object-cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="aspect-square w-full rounded-xl bg-muted" />
                  )}
                  <span className="line-clamp-2 text-xs">
                    {t.value(item.displayName, item.enDisplayName)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
