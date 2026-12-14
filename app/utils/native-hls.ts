/**
 * HLS を video 要素の標準再生（src に m3u8 を渡す）で再生してよいか。
 * Chrome 系は標準の HLS 再生に対応しているが、ループで先頭へ戻るときに
 * 再生エラー（DEMUXER_ERROR_COULD_NOT_PARSE）で止まる動画があるため、hls.js で再生する。
 * Safari と iOS の各ブラウザ（CriOS / EdgiOS など）は標準再生を使う。
 */
export const canUseNativeHls = (
  userAgent: string,
  canPlayNativeHls: boolean,
): boolean => {
  if (!canPlayNativeHls) return false
  return !/\b(?:Chrome|Chromium|Edg|OPR)\//.test(userAgent)
}
