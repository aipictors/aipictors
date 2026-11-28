import { CheckIcon } from "lucide-react"
import { useTranslation } from "~/hooks/use-translation"
import { cn } from "~/lib/utils"
import type { ControlNetMethod } from "~/routes/($lang).generation._index/utils/controlnet-methods"

const panelPositions = ["0% 50%", "50% 50%", "100% 50%"] as const

/**
 * 手法の見本（3 枚並び）から 1 枚だけを正方形で切り出したサムネ
 */
export function ControlNetMethodThumbnail(props: {
  method: ControlNetMethod
  className?: string
}) {
  return (
    <img
      src={props.method.sampleImageUrl}
      alt=""
      width={1536}
      height={512}
      loading="lazy"
      decoding="async"
      className={cn("aspect-square object-cover", props.className)}
      style={{ objectPosition: panelPositions[props.method.thumbnailPanel] }}
    />
  )
}

/**
 * 手法をサムネで並べて選ぶ
 */
export function ControlNetMethodGrid(props: {
  methods: ControlNetMethod[]
  selectedModule: string
  onSelect: (method: ControlNetMethod) => void
  /** 小さく並べる（設定の欄の中の見本） */
  isCompact?: boolean
}) {
  const t = useTranslation()

  return (
    <div
      className={
        props.isCompact
          ? "grid grid-cols-[repeat(auto-fill,minmax(64px,1fr))] gap-2"
          : "grid grid-cols-4 gap-2"
      }
    >
      {props.methods.map((method) => {
        const isSelected = props.selectedModule === method.module
        return (
          <button
            key={method.module}
            type="button"
            aria-pressed={isSelected}
            onClick={() => props.onSelect(method)}
            title={t(method.description, method.descriptionEn)}
            className="group flex min-w-0 flex-col gap-1 text-left"
          >
            <span
              className={cn(
                "relative block aspect-square w-full overflow-hidden rounded-lg border-2 bg-black transition-colors",
                isSelected
                  ? "border-fuchsia-500 dark:border-fuchsia-400"
                  : "border-transparent group-hover:border-border",
              )}
            >
              <ControlNetMethodThumbnail
                method={method}
                className="size-full"
              />
              {isSelected && (
                <span className="absolute right-1 bottom-1 flex size-4 items-center justify-center rounded-full bg-fuchsia-500 text-white">
                  <CheckIcon className="size-3" strokeWidth={3} />
                </span>
              )}
            </span>
            <span
              className={cn(
                "block truncate text-[11px] leading-4",
                isSelected
                  ? "font-semibold text-foreground"
                  : "text-muted-foreground group-hover:text-foreground",
              )}
            >
              {t(method.label, method.labelEn)}
            </span>
          </button>
        )
      })}
    </div>
  )
}

/**
 * 選んだ手法の説明と「参考 → 抽出 → 生成」の見本
 */
export function ControlNetMethodDetail(props: { method: ControlNetMethod }) {
  const t = useTranslation()
  const labels = t(
    props.method.panelLabels.join("\n"),
    props.method.panelLabelsEn.join("\n"),
  ).split("\n")

  return (
    <div className="flex flex-col gap-1.5">
      <p className="text-sm">
        <span className="font-bold">
          {t(props.method.label, props.method.labelEn)}
        </span>
        <span className="text-muted-foreground">
          {"："}
          {t(props.method.description, props.method.descriptionEn)}
        </span>
      </p>
      <div className="overflow-hidden rounded-md border">
        <img
          key={props.method.sampleImageUrl}
          src={props.method.sampleImageUrl}
          alt={t(
            `${props.method.label}の見本`,
            `${props.method.labelEn} sample`,
          )}
          width={1536}
          height={512}
          decoding="async"
          className="block aspect-[3/1] w-full bg-muted"
        />
        <div className="grid grid-cols-3 bg-muted/60 text-center text-[11px] text-muted-foreground">
          {labels.map((label, index) => (
            <span key={label} className="py-0.5">
              {index > 0 && <span className="float-left pl-1">{"→"}</span>}
              {label}
            </span>
          ))}
        </div>
      </div>
      <p className="text-muted-foreground text-xs">
        {t(
          `向いている：${props.method.hint}`,
          `Good for: ${props.method.hintEn}`,
        )}
      </p>
    </div>
  )
}
