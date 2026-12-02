/**
 * 3D の骨格で作るときに一緒に送る奥行きの画像（最後に「決定」したもの）。
 * ControlNet の画像がそのときの骨格のままのときだけ付ける（あとで ControlNet を差し替えたら送らない）
 */
export type Scene3dDepthGuide = {
  /** 一緒に決定した骨格の画像（ControlNet の画像と同じか確かめる） */
  poseImageDataUrl: string
  depthImageDataUrl: string
  /** 奥行き以外（スタジオの描画の線など）を 2 つ目に送るときの ControlNet の指定。無ければ奥行きの既定 */
  control?: { model: string; weight: number; guidanceEnd: number }
}

let current: Scene3dDepthGuide | null = null

export const setScene3dDepthGuide = (guide: Scene3dDepthGuide | null) => {
  current = guide
}

export const findScene3dDepthGuide = (
  controlNetImage: string | null | undefined,
): Scene3dDepthGuide | null => {
  if (current === null || !controlNetImage) return null
  return current.poseImageDataUrl === controlNetImage ? current : null
}
