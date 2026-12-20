import bytes from "bytes"

export const MAX_IMAGE_FILE_SIZE_BYTES: number = 32 * 1024 * 1024
/** 動画は Cloudflare Stream に直接送る（1 回の POST の上限が 200MB）。長い動画でも画質を落とさずに上げられるように */
export const MAX_VIDEO_FILE_SIZE_BYTES: number = 200 * 1024 * 1024

export const formatFileSize = (sizeInBytes: number): string => {
  return bytes.format(sizeInBytes, { unitSeparator: "", decimalPlaces: 0 })
}
