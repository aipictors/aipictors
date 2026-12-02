/**
 * スタジオが生成のたびに書き換える生成設定（ControlNet・画像から生成・プロンプト）を控えて、
 * スタジオを離れるときにテキスト版の状態へ戻すための値
 */
export type StudioConfigBackup = {
  controlNetModel: string | null
  controlNetModule: string | null
  controlNetImageBase64: string | null
  controlNetMaskImageBase64: string | null
  controlNetWeight: number | null
  controlNetGuidanceEnd: number | null
  controlNetEnabled: boolean | null
  i2iImageBase64: string
  /** 画像から生成の変更度（描画を反映するとき、スタジオが書き換える） */
  i2iDenoisingStrengthSize: number
  promptText: string
  /** 生成の大きさ（スタジオが人物をくっきり描くために大きくして送るので、離れるときに戻す） */
  sizeType: string
}

export const takeStudioConfigBackup = (
  config: StudioConfigBackup,
): StudioConfigBackup => ({
  controlNetModel: config.controlNetModel,
  controlNetModule: config.controlNetModule,
  controlNetImageBase64: config.controlNetImageBase64,
  controlNetMaskImageBase64: config.controlNetMaskImageBase64,
  controlNetWeight: config.controlNetWeight,
  controlNetGuidanceEnd: config.controlNetGuidanceEnd,
  controlNetEnabled: config.controlNetEnabled,
  i2iImageBase64: config.i2iImageBase64,
  i2iDenoisingStrengthSize: config.i2iDenoisingStrengthSize,
  promptText: config.promptText,
  sizeType: config.sizeType,
})

/**
 * 控えた状態が途中のまま（画像だけ・モジュールか重みが無い）なら ControlNet を外した形にして返す
 * （ユーザーがテキスト版で完全に設定した ControlNet はそのまま残す）
 */
export const findStudioRestoreTarget = (
  backup: StudioConfigBackup,
): StudioConfigBackup => {
  const hasImage =
    backup.controlNetImageBase64 !== null && backup.controlNetImageBase64 !== ""
  if (
    hasImage &&
    backup.controlNetModule !== null &&
    backup.controlNetWeight !== null
  ) {
    return backup
  }
  return {
    ...backup,
    controlNetModel: null,
    controlNetModule: null,
    controlNetImageBase64: null,
    controlNetMaskImageBase64: null,
    controlNetWeight: null,
    controlNetGuidanceEnd: null,
    controlNetEnabled: false,
  }
}
