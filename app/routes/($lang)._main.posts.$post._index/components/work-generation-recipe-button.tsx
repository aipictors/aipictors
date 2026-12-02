import { useLingui } from "@lingui/react/macro"
import { BoxIcon, Link2Icon } from "lucide-react"
import { useEffect, useState } from "react"
import { Link } from "~/lib/app/locale-router"
import { Button } from "~/components/ui/button"
import { fetchWorkGenerationRecipe } from "~/routes/($lang).generation._index/utils/generation-recipe"

type Props = {
  workId: string
}

/**
 * 作品に構成（生成履歴から投稿したときに付く）があれば「この構成で生成」を出す。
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
    void fetchWorkGenerationRecipe(props.workId).then((value) => {
      if (isActive) setRecipe(value)
    })
    return () => {
      isActive = false
    }
  }, [props.workId])

  if (recipe === null) return null

  return (
    <Link to={`/generation/recipe/${recipe.id}`}>
      <Button variant={"secondary"} className="w-full gap-2">
        {recipe.kind === "studio" ? (
          <BoxIcon className="size-4" />
        ) : (
          <Link2Icon className="size-4" />
        )}
        {recipe.kind === "studio"
          ? t`この構成で生成（3Dスタジオのシーンごと）`
          : t`この構成で生成`}
      </Button>
    </Link>
  )
}
