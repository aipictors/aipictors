/**
 * プロフィールの「Webサイト」を表示用の URL にする。
 * http / https 以外（javascript: など）と空文字は表示しない。
 * スキームが無いときは https を補う。
 */
export const toProfileWebsiteUrl = (
  value: string | null | undefined,
): string | null => {
  const text = (value ?? "").trim()
  if (text === "") return null
  const withScheme = /^[a-z][a-z0-9+.-]*:/i.test(text)
    ? text
    : `https://${text}`
  try {
    const url = new URL(withScheme)
    if (url.protocol !== "https:" && url.protocol !== "http:") return null
    return url.toString()
  } catch {
    return null
  }
}
