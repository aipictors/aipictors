/**
 * 選んだシリーズの作品数の上限を確かめるか。
 * 作品がもともと入っているシリーズ（編集）は、上限に達していてもそのまま保存できるので確かめない
 */
export const shouldCheckAlbumLimit = (
  albumId: string | null,
  originalAlbumId: string | null,
) => albumId !== null && albumId !== "" && albumId !== originalAlbumId
