import { type LoaderFunctionArgs, redirect } from "@remix-run/cloudflare"
import { getServerEnvValue } from "~/lib/server/env.server"
import { isGenerationRecipeId } from "~/routes/($lang).generation._index/utils/generation-recipe"

/**
 * 生成の構成の短い URL。3D スタジオで作った構成はスタジオ、それ以外は生成画面を ?recipe= 付きで開く
 */
export async function loader({ params, context, request }: LoaderFunctionArgs) {
  const id = params.id ?? null
  // 作品ページから開いたとき（?seed=random）は Seed をランダムにして開く
  const seedParam =
    new URL(request.url).searchParams.get("seed") === "random"
      ? "&seed=random"
      : ""
  const prefix = params.lang ? `/${params.lang}` : ""
  if (!isGenerationRecipeId(id)) return redirect(`${prefix}/generation`)
  const base =
    getServerEnvValue(context, "AIPICTORS_API_BASE_URL") ??
    "https://backend.aipictors.com"
  try {
    const response = await fetch(`${base}/api/generation-recipes/${id}`)
    if (response.ok) {
      const json = (await response.json()) as { data?: { kind?: string } }
      if (json.data?.kind === "studio") {
        return redirect(`${prefix}/generation/studio?recipe=${id}${seedParam}`)
      }
    }
  } catch {
    // 読めなくても生成画面で読み直す
  }
  return redirect(`${prefix}/generation?mode=advanced&recipe=${id}${seedParam}`)
}
