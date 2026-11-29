/**
 * ControlNet の手法の一覧（選ぶ画面の見本・生成サーバーに送るモデル名）
 *
 * 見本の画像は「左：参考画像、中：抽出した画像、右：生成した画像」の 3 枚並び（1536x512）。
 * Reference Only だけは中・右が強さ 0.5 / 1.0 で生成した画像。
 */

const sampleBaseUrl = "https://assets.aipictors.com/generation/controlnet"

export type ControlNetMethod = {
  /** 生成サーバーに送る module（A1111 の名前） */
  module: string
  label: string
  labelEn: string
  /** 一言で何をするか */
  description: string
  descriptionEn: string
  /** 向いている使い方 */
  hint: string
  hintEn: string
  sampleImageUrl: string
  /** サムネに使う見本の位置（0: 参考画像、1: 抽出、2: 生成） */
  thumbnailPanel: 0 | 1 | 2
  /** 見本の 3 枚それぞれの説明 */
  panelLabels: [string, string, string]
  panelLabelsEn: [string, string, string]
  /** SD1.5 のモデル名（null は SD1.5 では使えない、"" はモデル不要） */
  sd1Model: string | null
  /** SDXL のモデル名（null は SDXL では使えない、"" はモデル不要） */
  sdxlModel: string | null
  /** 強さを変えられるか */
  isWeightAdjustable: boolean
}

const defaultPanelLabels: [string, string, string] = [
  "参考画像",
  "抽出",
  "生成結果",
]

const defaultPanelLabelsEn: [string, string, string] = [
  "Reference",
  "Extracted",
  "Result",
]

const sd1OpenposeModel = "control_openpose-fp16 [9ca67cc5]"
const sdxlOpenposeModel = "diffusion_pytorch_model_twins [590eff90]"
const sd1DepthModel = "control_v11f1p_sd15_depth [cfd03158]"
const sdxlDepthModel = "diffusers_xl_depth_mid [39c49e13]"

export const controlNetMethods: ControlNetMethod[] = [
  {
    module: "dw_openpose_full",
    label: "ポーズ",
    labelEn: "Pose",
    description: "人の骨格（体・手・顔の向き）だけをまねる",
    descriptionEn: "Copies only the body, hand and face pose",
    hint: "服や背景は変えて、同じポーズで描きたいとき",
    hintEn: "Same pose, different outfit and background",
    sampleImageUrl: `${sampleBaseUrl}/dw_openpose_full.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: sd1OpenposeModel,
    sdxlModel: null,
    isWeightAdjustable: true,
  },
  {
    module: "canny",
    label: "線画（くっきり）",
    labelEn: "Canny edges",
    description: "細かい輪郭線をそのまま写す",
    descriptionEn: "Traces fine outlines as they are",
    hint: "形をほぼ変えずに塗りや画風だけ変えたいとき",
    hintEn: "Keep the shapes, change colors and style",
    sampleImageUrl: `${sampleBaseUrl}/canny.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: "control_v11p_sd15_canny [d14c016b]",
    sdxlModel: "diffusers_xl_canny_mid [112a778d]",
    isWeightAdjustable: true,
  },
  {
    module: "softedge_pidinet",
    label: "輪郭（やわらか）",
    labelEn: "Soft edges",
    description: "大まかな輪郭だけをなぞる",
    descriptionEn: "Follows only the rough outlines",
    hint: "線画より自由に、構図は保ちたいとき",
    hintEn: "Looser than Canny but keeps the layout",
    sampleImageUrl: `${sampleBaseUrl}/softedge_pidinet.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    // SD1.5 の softedge のモデルは生成サーバーに無い（モデル名が空だと何も掛からずに生成される）
    sd1Model: null,
    sdxlModel: "sargezt_xl_softedge [b6f7415b]",
    isWeightAdjustable: true,
  },
  {
    module: "scribble_pidinet",
    label: "ラフ絵",
    labelEn: "Scribble",
    description: "落書きやラフの線から仕上げる",
    descriptionEn: "Finishes a picture from a rough sketch",
    hint: "手描きのラフを清書したいとき",
    hintEn: "Turn your rough sketch into a finished piece",
    sampleImageUrl: `${sampleBaseUrl}/scribble_pidinet.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: "control_v11p_sd15_scribble [d4ba51ff]",
    sdxlModel: "kohya_controllllite_xl_scribble_anime [d39b679a]",
    isWeightAdjustable: true,
  },
  {
    module: "depth_midas",
    label: "奥行き",
    labelEn: "Depth",
    description: "手前・奥の立体感と配置をまねる",
    descriptionEn: "Copies the depth and placement",
    hint: "人や物の前後の位置関係を保ちたいとき",
    hintEn: "Keep what is in front of what",
    sampleImageUrl: `${sampleBaseUrl}/depth_midas.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: sd1DepthModel,
    sdxlModel: sdxlDepthModel,
    isWeightAdjustable: true,
  },
  {
    module: "mlsd",
    label: "直線",
    labelEn: "Straight lines",
    description: "まっすぐな線（建物・部屋）だけを拾う",
    descriptionEn: "Picks up only straight lines (buildings, rooms)",
    hint: "部屋や街並みのパースを保ちたいとき",
    hintEn: "Keep the perspective of rooms and streets",
    sampleImageUrl: `${sampleBaseUrl}/mlsd.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: "control_v11p_sd15_mlsd [aca30ff0]",
    sdxlModel: "bdsqlsz_controlllite_xl_mlsd_V2 [9fb65e46]",
    isWeightAdjustable: true,
  },
  {
    module: "seg_ofade20k",
    label: "領域分け",
    labelEn: "Segmentation",
    description: "人・床・壁などの場所の塗り分けをまねる",
    descriptionEn: "Copies where people, floor and walls are",
    hint: "大まかな配置だけ同じにしたいとき",
    hintEn: "Keep only the rough layout",
    sampleImageUrl: `${sampleBaseUrl}/segmentation.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    panelLabelsEn: defaultPanelLabelsEn,
    sd1Model: "control_v11p_sd15_seg [e1f51eb9]",
    sdxlModel: "bdsqlsz_controlllite_xl_segment_animeface_V2 [bb3b9e5e]",
    isWeightAdjustable: false,
  },
  {
    module: "reference_only",
    label: "絵柄を引き継ぐ",
    labelEn: "Reference only",
    description: "形ではなく、色づかいや雰囲気をまねる",
    descriptionEn: "Copies colors and mood rather than shapes",
    hint: "同じキャラ・同じ画風で別の絵を描きたいとき",
    hintEn: "Same character or style in a new picture",
    sampleImageUrl: `${sampleBaseUrl}/reference_only.webp`,
    thumbnailPanel: 2,
    panelLabels: ["参考画像", "強さ 0.5", "強さ 1.0"],
    panelLabelsEn: ["Reference", "Weight 0.5", "Weight 1.0"],
    sd1Model: "",
    sdxlModel: "",
    isWeightAdjustable: true,
  },
]

const isSdxl = (modelType: string | null | undefined) => modelType === "SDXL"

/**
 * そのモデルの種類で選べる手法
 */
export const listControlNetMethods = (
  modelType: string | null | undefined,
): ControlNetMethod[] => {
  return controlNetMethods.filter((method) =>
    isSdxl(modelType) ? method.sdxlModel !== null : method.sd1Model !== null,
  )
}

/**
 * 手法に合う生成サーバーのモデル名
 */
export const findControlNetModelName = (
  module: string,
  modelType: string | null | undefined,
): string => {
  const method = listControlNetMethods(modelType).find(
    (item) => item.module === module,
  )
  if (method === undefined) return ""
  return (isSdxl(modelType) ? method.sdxlModel : method.sd1Model) ?? ""
}

/** 3D で作った画像を前処理なしでそのまま使うときの module */
export const controlNetModuleWithoutPreprocess = "none"

export type ControlNet3dKind = "pose" | "depth"

/**
 * 3D で作ったポーズ・奥行きの画像に使うモデル名
 */
export const findControlNet3dModelName = (
  kind: ControlNet3dKind,
  modelType: string | null | undefined,
): string => {
  if (kind === "pose") {
    return isSdxl(modelType) ? sdxlOpenposeModel : sd1OpenposeModel
  }
  return isSdxl(modelType) ? sdxlDepthModel : sd1DepthModel
}

/**
 * 3D の骨格・奥行きを効かせる終わり（全体の段数に対する 0〜1。null は最後まで）。
 * 奥行きを最後まで効かせると、人形の丸い手足・つるっとした体がそのまま描かれる（人形の絵になる）ので、
 * 形が決まる前半だけにして、後半は髪・服・指を描かせる。骨格は最後まで効かせる
 */
export const findControlNet3dGuidanceEnd = (
  kind: ControlNet3dKind,
): number | null => {
  return kind === "depth" ? 0.6 : null
}

export type ControlNetDisplay = {
  label: string
  labelEn: string
  method: ControlNetMethod | null
  is3d: boolean
}

/**
 * 設定に入っている module・model を画面に出す名前にする
 */
export const findControlNetDisplay = (
  module: string | null,
  model: string | null,
): ControlNetDisplay | null => {
  if (module === null || module === "") return null
  if (module === controlNetModuleWithoutPreprocess) {
    const isPose = model === sd1OpenposeModel || model === sdxlOpenposeModel
    const kindMethod = controlNetMethods.find((method) =>
      isPose
        ? method.module === "dw_openpose_full"
        : method.module === "depth_midas",
    )
    return {
      label: isPose ? "3D のポーズ" : "3D の奥行き",
      labelEn: isPose ? "3D pose" : "3D depth",
      method: kindMethod ?? null,
      is3d: true,
    }
  }
  const method = controlNetMethods.find((item) => item.module === module)
  if (method === undefined) {
    return { label: module, labelEn: module, method: null, is3d: false }
  }
  return {
    label: method.label,
    labelEn: method.labelEn,
    method,
    is3d: false,
  }
}
