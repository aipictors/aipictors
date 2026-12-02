/**
 * 動的 import の失敗（デプロイで古くなったチャンク・通信の失敗）を呼び出し側で扱う。
 * 実行中は CHUNK_RELOAD_SCRIPT がページを読み込み直さず、import がそのまま失敗する
 * （3D の編集画面などを開いたときに、入力ごとページが再読み込みされないように）
 */
export const importWithoutReload = async <T>(
  load: () => Promise<T>,
): Promise<T> => {
  window.__aipictorsSoftChunk = (window.__aipictorsSoftChunk ?? 0) + 1
  try {
    return await load()
  } finally {
    window.__aipictorsSoftChunk = Math.max(
      0,
      (window.__aipictorsSoftChunk ?? 1) - 1,
    )
  }
}
