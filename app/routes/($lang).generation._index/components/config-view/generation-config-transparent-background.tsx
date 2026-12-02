import { useLingui } from "@lingui/react/macro"
import { EraserIcon } from "lucide-react"
import { useId } from "react"
import { Label } from "~/components/ui/label"
import { Switch } from "~/components/ui/switch"
import { cn } from "~/lib/utils"
import { configAccentSelected } from "~/routes/($lang).generation._index/components/config-view/generation-config-parts"
import { GenerationOptionExplanation } from "~/routes/($lang).generation._index/components/config-view/generation-option-explanation"

type Props = {
  value: boolean
  onChange(value: boolean): void
  /**
   * スマホ: ほかの項目と同じカード（角丸・余白・影）で出す
   */
  isMobileCard?: boolean
}

/**
 * 背景を透過する（BEN3）。生成した画像の前景を切り抜いて、背景が透明な PNG にする
 */
export function GenerationConfigTransparentBackground(props: Props) {
  const { t } = useLingui()

  const id = useId()

  return (
    <section
      className={cn(
        "rounded-xl border p-3 transition-colors",
        props.isMobileCard &&
          "rounded-[20px] bg-card p-3.5 shadow-[0_6px_16px_rgba(0,0,0,0.035)] dark:shadow-none",
        props.value && configAccentSelected,
      )}
    >
      <div className="flex items-center gap-3">
        <span
          className={cn(
            "flex size-8 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground",
            props.value &&
              "bg-sky-500/15 text-sky-700 dark:bg-sky-400/15 dark:text-sky-200",
          )}
        >
          <EraserIcon className="size-4.5" />
        </span>
        <div className="min-w-0 flex-1">
          <Label
            htmlFor={id}
            className="block cursor-pointer font-semibold text-foreground text-sm"
          >
            {t`背景を透過`}
          </Label>
          <p className="text-muted-foreground text-xs">
            {props.value
              ? t`オン: 背景が透明な PNG で保存します`
              : t`素材・スタンプ・立ち絵づくりに`}
          </p>
        </div>
        <Switch
          id={id}
          checked={props.value}
          onCheckedChange={props.onChange}
        />
      </div>
      <GenerationOptionExplanation
        className="mt-3"
        text={t`生成した画像から人物や物だけを切り抜いて、背景が透明な PNG にします。背景が抜けやすいよう「simple background, white background」を自動で足します。履歴では市松模様の上に表示されます。`}
        example={{
          offImageUrl:
            "https://assets.aipictors.com/generation-options/transparent-off.webp",
          onImageUrl:
            "https://assets.aipictors.com/generation-options/transparent-on.webp",
          alt: t`同じ Seed で作った背景の透過の見本`,
        }}
        coin={t`コインは変わりません`}
        time={t`少し時間がかかります`}
      />
      <a
        href="/licenses/ben3.txt"
        target="_blank"
        rel="noreferrer"
        className="mt-2 inline-block text-[11px] text-muted-foreground underline"
      >
        {t`切り抜きに BEN3（MIT）と DINOv3 を使っています`}
      </a>
    </section>
  )
}
