import { useLingui } from "@lingui/react/macro"
import { BoxIcon, InfoIcon, Link2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import { Button } from "~/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "~/components/ui/popover"
import { fetchWorkGenerationRecipe } from "~/routes/($lang).generation._index/utils/generation-recipe"

type Props = {
  workId: string
  /** 生成情報が非公開の作品は構成を見に行かず、いつもの参照生成だけ出す */
  canUseRecipe: boolean
}

/**
 * 作品ページの参照生成ボタン。
 * 作品に構成（生成履歴から投稿したときに付く）があれば「この構成で生成」に置き換え、i マークで仕様を説明する。
 * 3D スタジオで作った作品はスタジオに同じシーンで、それ以外は生成画面に同じ設定で開く
 */
export function WorkGenerationRecipeButton(props: Props) {
  const { t } = useLingui()
  const [recipe, setRecipe] = useState<{
    id: string
    kind: "studio" | "generation"
  } | null>(null)

  useEffect(() => {
    let isActive = true
    setRecipe(null)
    if (!props.canUseRecipe) return
    void fetchWorkGenerationRecipe(props.workId).then((value) => {
      if (isActive) setRecipe(value)
    })
    return () => {
      isActive = false
    }
  }, [props.workId, props.canUseRecipe])

  const referenceUrl = `/generation?work=${props.workId}`

  if (recipe === null) {
    // どの作品でも参照生成できる（Aipictors 以外で生成した作品はプロンプトかタグを読み込む）
    return (
      <Link to={referenceUrl}>
        <Button variant={"secondary"} className="w-full">
          {t`参照生成する`}
        </Button>
      </Link>
    )
  }

  return (
    <div className="flex gap-2">
      {/* 作品から開くときは Seed をランダムにする（元の Seed のままだと同じ絵が出てしまう） */}
      <Link
        to={`/generation/recipe/${recipe.id}?seed=random`}
        className="min-w-0 flex-1"
      >
        <Button variant={"secondary"} className="w-full gap-2">
          {recipe.kind === "studio" ? (
            <BoxIcon className="size-4 shrink-0" />
          ) : (
            <Link2Icon className="size-4 shrink-0" />
          )}
          <span className="truncate">
            {recipe.kind === "studio"
              ? t`この構成で生成（3Dスタジオのシーンごと）`
              : t`この構成で生成`}
          </span>
        </Button>
      </Link>
      <Popover>
        <PopoverTrigger asChild>
          <Button
            variant={"secondary"}
            size={"icon"}
            className="shrink-0"
            aria-label={t`「この構成で生成」について`}
          >
            <InfoIcon className="size-4" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 space-y-2 text-sm leading-relaxed">
          <p className="font-bold">{t`「この構成で生成」について`}</p>
          <p>
            {t`この作品は、投稿者が Aipictors の生成履歴から投稿した作品です。そのとき生成した構成（モデル・プロンプト・ネガティブプロンプト・サイズ・サンプラーなどの設定）で生成画面を開けます。Seed はランダム（-1）になるので、同じ構成でも毎回ちがう絵ができます。`}
          </p>
          {recipe.kind === "studio" && (
            <p>
              {t`3Dスタジオで作った作品は、ポーズやカメラなどのシーンごとスタジオで開きます。`}
            </p>
          )}
          <p>
            {t`画像が複数ある作品は、1枚目の画像の構成です。開いたあとは自由に変更してから生成できます。`}
          </p>
          <p className="text-muted-foreground">
            {t`構成が付いていない作品（生成情報が非公開の作品や、他のサービスで生成した作品）では、これまでどおりプロンプトやタグを読み込む「参照生成」になります。`}
          </p>
          <Link
            to={referenceUrl}
            className="inline-block text-primary underline underline-offset-2"
          >
            {t`プロンプトだけ読み込む（これまでの参照生成）`}
          </Link>
        </PopoverContent>
      </Popover>
    </div>
  )
}
