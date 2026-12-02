import { useLingui } from "@lingui/react/macro"
import { CheckIcon, CopyIcon, Link2Icon } from "lucide-react"
import { useState } from "react"
import { toast } from "sonner"
import { Button } from "~/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "~/components/ui/dialog"
import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"
import { GenerationMenuButton } from "~/routes/($lang).generation._index/components/generation-menu-button"
import {
  type GenerationRecipe,
  toGenerationRecipeUrl,
} from "~/routes/($lang).generation._index/utils/generation-recipe"

type Props = {
  sourceNanoid: string
  /** 押したときに中身を作る（3D のシーンはこのブラウザの IndexedDB から読む） */
  buildRecipe(): Promise<GenerationRecipe>
}

/**
 * 生成履歴の「構成のURL」: この生成と同じ構成（設定・3D のシーン）で誰でも開ける URL を発行する
 */
export function GenerationRecipeButton(props: Props) {
  const { t } = useLingui()
  const [isLoading, setIsLoading] = useState(false)
  const [url, setUrl] = useState<string | null>(null)
  const [kind, setKind] = useState<GenerationRecipe["kind"]>("generation")
  const [isCopied, setIsCopied] = useState(false)

  const issue = async () => {
    if (isLoading) return
    setIsLoading(true)
    try {
      const recipe = await props.buildRecipe()
      const headers = await getViewerRequestHeaders({
        includeJsonContentType: true,
      })
      const response = await fetch("/api/generation-recipes", {
        method: "POST",
        headers,
        body: JSON.stringify({ recipe, sourceNanoid: props.sourceNanoid }),
      })
      const json = (await response.json()) as {
        error?: string | null
        data?: { id: string } | null
      }
      if (!response.ok || !json.data?.id) {
        toast(t`URLを発行できませんでした。少し待ってからお試しください`)
        return
      }
      setKind(recipe.kind)
      setUrl(toGenerationRecipeUrl(json.data.id))
      setIsCopied(false)
    } catch {
      toast(t`URLを発行できませんでした。少し待ってからお試しください`)
    } finally {
      setIsLoading(false)
    }
  }

  const copy = async () => {
    if (url === null) return
    try {
      await navigator.clipboard.writeText(url)
      setIsCopied(true)
      toast(t`URLをコピーしました`)
    } catch {
      toast(t`コピーできませんでした`)
    }
  }

  return (
    <>
      <GenerationMenuButton
        title={t`この生成と同じ構成で開けるURLを発行します`}
        onClick={() => {
          void issue()
        }}
        isLoading={isLoading}
        text={t`構成のURL`}
        icon={Link2Icon}
      />
      <Dialog open={url !== null} onOpenChange={(open) => !open && setUrl(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t`この構成のURL`}</DialogTitle>
            <DialogDescription>
              {kind === "studio"
                ? t`開くと、3Dスタジオに同じシーン（人形・ポーズ・光源・カメラ）と生成設定（モデル・サイズ・Seedなど）が入ります。ログインしていない人も開けます`
                : t`開くと、生成画面に同じ生成設定（モデル・プロンプト・サイズ・Seedなど）が入ります。ログインしていない人も開けます`}
            </DialogDescription>
          </DialogHeader>
          <div className="flex items-center gap-2">
            <input
              readOnly
              value={url ?? ""}
              onFocus={(event) => event.currentTarget.select()}
              className="h-9 min-w-0 flex-1 rounded-md border bg-muted px-2 text-sm"
              data-testid="generation-recipe-url"
            />
            <Button size="sm" onClick={() => void copy()}>
              {isCopied ? (
                <CheckIcon className="size-4" />
              ) : (
                <CopyIcon className="size-4" />
              )}
              {t`コピー`}
            </Button>
          </div>
          <p className="text-muted-foreground text-xs">
            {t`プロンプトや使ったモデル・LoRAの名前も、URLを開いた人に見えます`}
          </p>
        </DialogContent>
      </Dialog>
    </>
  )
}
