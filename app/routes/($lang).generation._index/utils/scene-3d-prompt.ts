/**
 * 3D のカメラのアングルを生成のプロンプトにする（three.js を使わないので生成画面から直接読める）
 */

export type CameraAngle = {
  /** 主役の人形の正面から見て、カメラが回り込んだ角度（度、-180〜180） */
  relativeAzimuth: number
  /** カメラの高さの角度（度、上から見下ろすと +） */
  elevation: number
  /** カメラの傾き（度） */
  roll: number
  /** 画面の高さに対する主役の人形の高さ（はみ出すと 1 より大きい） */
  framing: number
  /** 縦の画角（度） */
  fov: number
}

/** アングルのプロンプト（入れ替えるときに前のものを消すので、ここに全部並べる） */
export const cameraAngleTagList = [
  "from above",
  "from below",
  "from side",
  "from behind",
  "facing viewer",
  "high angle",
  "low angle",
  "close-up",
  "portrait",
  "upper body",
  "cowboy shot",
  "full body",
  "wide shot",
  "dutch angle",
  "fisheye",
  "wide-angle lens",
  "telephoto lens",
  // 浮かせた人形（findFloatingTags）。アングルと一緒に入れ替える
  "floating",
  "midair",
] as const

/**
 * カメラのアングルを、生成のプロンプト（英語のタグ）にする
 */
export const findCameraAngleTags = (angle: CameraAngle): string[] => {
  const tags: string[] = []
  const azimuth = Math.abs(angle.relativeAzimuth)
  if (angle.elevation >= 55) tags.push("from above", "high angle")
  else if (angle.elevation >= 18) tags.push("from above")
  else if (angle.elevation <= -45) tags.push("from below", "low angle")
  else if (angle.elevation <= -12) tags.push("from below")

  // 顔の無い人形なので、正面向きでも後ろ姿に描かれることがある。正面のときは向きも伝える
  if (azimuth > 125) tags.push("from behind")
  else if (azimuth > 60) tags.push("from side")
  else if (azimuth <= 45) tags.push("facing viewer")

  if (angle.framing >= 3) tags.push("close-up", "portrait")
  else if (angle.framing >= 1.7) tags.push("upper body")
  else if (angle.framing >= 1.2) tags.push("cowboy shot")
  else if (angle.framing >= 0.28) tags.push("full body")
  else tags.push("wide shot")

  if (Math.abs(angle.roll) >= 8) tags.push("dutch angle")
  if (angle.fov >= 95) tags.push("fisheye")
  else if (angle.fov >= 70) tags.push("wide-angle lens")
  else if (angle.fov <= 20) tags.push("telephoto lens")
  return tags
}

/**
 * プロンプトのアングルのタグを入れ替える（前に足したアングルのタグは消す）
 */
export const replaceCameraAngleTags = (
  prompt: string,
  tags: string[],
): string => {
  const known = new Set<string>(cameraAngleTagList)
  const parts = prompt.split(",")
  const kept = parts.filter((part) => !known.has(part.trim().toLowerCase()))
  const base =
    kept.length === parts.length
      ? prompt.trim()
      : kept
          .map((part) => part.trim())
          .filter((part) => part !== "")
          .join(", ")
  if (tags.length === 0) return base
  if (base === "") return tags.join(", ")
  return `${base.replace(/,\s*$/, "")}, ${tags.join(", ")}`
}
