/**
 * みんなのモデルの利用条件の読み取り（運営の法的な判断ではなく、表示の整理だけ）
 * - 説明欄の商用・営利の書き方と、Civitai で作者が設定した許可の食い違いを見つける
 * - 作者が名前の記載を求めているか
 */
import type { UserModel } from "~/lib/user-models/types"

type SourceLicense = NonNullable<UserModel["sourceLicense"]>

/** 説明欄の商用・営利の書き方。禁止・許可のどちらにも読めないときは null */
export type DescriptionCommercialStance =
  | "forbidden"
  | "conditional"
  | "allowed"
  | null

const FORBIDDEN_PATTERNS: RegExp[] = [
  // 「営利目的での使用禁止」「商用利用不可」「販売はできません」
  /(営利|商用|商業|販売|転売|収益)[^。.\n]{0,14}(禁止|不可|NG|ＮＧ|ダメ|だめ|お断り|できません|できない|控えて|不許可)/,
  // 「禁止: 商用利用」「禁止事項 営利」
  /(禁止|不可|NG|ＮＧ)[^。.\n]{0,8}(営利|商用|商業|販売)/,
  /non[\s-]?commercial/i,
  /no[\s-]+commercial/i,
  /not\s+(for|allowed)[^.\n]{0,20}(commercial|sale|selling)/i,
  /commercial[^.\n]{0,20}(prohibited|forbidden|not\s+allowed|not\s+permitted)/i,
  /no\s+(sale|selling|resale)/i,
  /\bNC\b/,
  // 「You cannot use the generated images for commercial use」「Do not sell」「must not be monetized」
  /(cannot|can't|can not|must not|may not|do not|don't|shall not|not allowed to|prohibited to)\s+(use|sell|monetiz|monetis|be\s+(used|sold|monetiz))[^.\n]{0,60}(commercial|sale|sell|monetiz|monetis|profit)/i,
  /(cannot|can't|can not|must not|may not|do not|don't)\s+(sell|monetiz|monetis)/i,
]

// 条件付きの制限（「編集していなければ商用不可」「収益化しないなら自由」など）。禁止の言葉と一緒に出たら conditional
const CONDITIONAL_PATTERNS: RegExp[] = [
  /\b(if|unless|without|only if|as long as)\b[^.\n]{0,60}(edit|modif|monetiz|monetis|credit|permission)/i,
  /(編集|加工|改変|クレジット|許可|収益化)[^。\n]{0,15}(していない|しない|なしで|無しで|なければ|場合)/,
]

const ALLOWED_PATTERNS: RegExp[] = [
  // 「商用利用可」「営利目的での使用OK」「商用利用は自由」
  /(営利|商用|商業|販売)[^。.\n]{0,14}(可|OK|ＯＫ|ok|許可|自由|問題ありません|大丈夫)/,
  /commercial[^.\n]{0,20}(allowed|permitted|ok|okay|free)/i,
]

/**
 * 説明欄に商用・営利の禁止（または許可）が書かれているか。禁止の言葉があれば禁止を優先する
 */
export const readDescriptionCommercialStance = (
  description: string | null | undefined,
): DescriptionCommercialStance => {
  const text = (description ?? "").trim()
  if (text === "") return null
  const forbiddenLines = text
    .split(/\n|(?<=[。.!?])\s+/)
    .filter((line) => FORBIDDEN_PATTERNS.some((pattern) => pattern.test(line)))
  if (forbiddenLines.length > 0) {
    // 禁止の文に条件（編集していなければ、など）が付いていれば条件付き
    return forbiddenLines.every((line) =>
      CONDITIONAL_PATTERNS.some((pattern) => pattern.test(line)),
    )
      ? "conditional"
      : "forbidden"
  }
  if (ALLOWED_PATTERNS.some((pattern) => pattern.test(text))) {
    return "allowed"
  }
  return null
}

/** Civitai の許可で生成画像の販売が可か。許可が無ければ null */
export const licenseAllowsImageSale = (
  license: SourceLicense | null | undefined,
): boolean | null => {
  if (!license) return null
  return license.allowCommercialUse.includes("Image")
}

export type LicenseConflict =
  | "DESCRIPTION_FORBIDS"
  | "DESCRIPTION_RESTRICTS"
  | "DESCRIPTION_ALLOWS"
  | null

/**
 * 説明欄と利用条件（Civitai の許可）が食い違っているか
 * - DESCRIPTION_FORBIDS: 説明欄は商用・営利の禁止、許可は販売可
 * - DESCRIPTION_RESTRICTS: 説明欄は条件付きの商用の制限（編集していなければ不可など）、許可は販売可
 * - DESCRIPTION_ALLOWS: 説明欄は商用可、許可は販売不可
 */
export const detectLicenseConflict = (
  model: Pick<UserModel, "description" | "sourceLicense">,
): LicenseConflict => {
  const sale = licenseAllowsImageSale(model.sourceLicense)
  if (sale === null) return null
  // 説明欄は取り込みのときに切れることがあるので、別に取り出した作者のルールも読む
  const rules = model.sourceLicense?.descriptionRules ?? []
  const stance = readDescriptionCommercialStance(
    [model.description ?? "", ...rules].join("\n"),
  )
  if (stance === "forbidden" && sale) return "DESCRIPTION_FORBIDS"
  if (stance === "conditional" && sale) return "DESCRIPTION_RESTRICTS"
  if (stance === "allowed" && !sale) return "DESCRIPTION_ALLOWS"
  return null
}

/**
 * 作者が作品での名前の記載を求めているか（Civitai の「作者名の表記なしで使う」が不可）
 */
export const requiresCreatorCredit = (
  model: Pick<UserModel, "sourceLicense">,
): boolean => model.sourceLicense?.allowNoCredit === false

/** 元のモデルのサイト名（Civitai はそのまま、ほかはホスト名） */
export const sourceSiteName = (url: string): string => {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "")
    return /^civitai\./.test(host) ? "Civitai" : host
  } catch {
    return url
  }
}

/** Civitai の作者のページ。Civitai 以外の出典は null */
export const civitaiCreatorUrl = (
  sourceUrl: string | null | undefined,
  creator: string,
) =>
  sourceUrl && sourceSiteName(sourceUrl) === "Civitai"
    ? `https://civitai.com/user/${encodeURIComponent(creator)}`
    : null
