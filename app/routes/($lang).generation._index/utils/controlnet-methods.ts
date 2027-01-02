import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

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
  label: MessageDescriptor
  /** 一言で何をするか */
  description: MessageDescriptor
  /** 向いている使い方 */
  hint: MessageDescriptor
  sampleImageUrl: string
  /** サムネに使う見本の位置（0: 参考画像、1: 抽出、2: 生成） */
  thumbnailPanel: 0 | 1 | 2
  /** 見本の 3 枚それぞれの説明 */
  panelLabels: [MessageDescriptor, MessageDescriptor, MessageDescriptor]
  /** SD1.5 のモデル名（null は SD1.5 では使えない、"" はモデル不要） */
  sd1Model: string | null
  /** SDXL のモデル名（null は SDXL では使えない、"" はモデル不要） */
  sdxlModel: string | null
  /** 強さを変えられるか */
  isWeightAdjustable: boolean
}

const defaultPanelLabels: [
  MessageDescriptor,
  MessageDescriptor,
  MessageDescriptor,
] = [msg`参考画像`, msg`抽出`, msg`生成結果`]

const sd1OpenposeModel = "control_openpose-fp16 [9ca67cc5]"
const sdxlOpenposeModel = "diffusion_pytorch_model_twins [590eff90]"
const sd1DepthModel = "control_v11f1p_sd15_depth [cfd03158]"
const sdxlDepthModel = "diffusers_xl_depth_mid [39c49e13]"

export const controlNetMethods: ControlNetMethod[] = [
  {
    module: "dw_openpose_full",
    label: msg`ポーズ`,
    description: msg`人の骨格（体・手・顔の向き）だけをまねる`,
    hint: msg`服や背景は変えて、同じポーズで描きたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/dw_openpose_full.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: sd1OpenposeModel,
    sdxlModel: null,
    isWeightAdjustable: true,
  },
  {
    module: "canny",
    label: msg`線画（くっきり）`,
    description: msg`細かい輪郭線をそのまま写す`,
    hint: msg`形をほぼ変えずに塗りや画風だけ変えたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/canny.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: "control_v11p_sd15_canny [d14c016b]",
    sdxlModel: "diffusers_xl_canny_mid [112a778d]",
    isWeightAdjustable: true,
  },
  {
    module: "softedge_pidinet",
    label: msg`輪郭（やわらか）`,
    description: msg`大まかな輪郭だけをなぞる`,
    hint: msg`線画より自由に、構図は保ちたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/softedge_pidinet.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    // SD1.5 の softedge のモデルは生成サーバーに無い（モデル名が空だと何も掛からずに生成される）
    sd1Model: null,
    sdxlModel: "sargezt_xl_softedge [b6f7415b]",
    isWeightAdjustable: true,
  },
  {
    module: "scribble_pidinet",
    label: msg`ラフ絵`,
    description: msg`落書きやラフの線から仕上げる`,
    hint: msg`手描きのラフを清書したいとき`,
    sampleImageUrl: `${sampleBaseUrl}/scribble_pidinet.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: "control_v11p_sd15_scribble [d4ba51ff]",
    sdxlModel: "kohya_controllllite_xl_scribble_anime [d39b679a]",
    isWeightAdjustable: true,
  },
  {
    module: "depth_midas",
    label: msg`奥行き`,
    description: msg`手前・奥の立体感と配置をまねる`,
    hint: msg`人や物の前後の位置関係を保ちたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/depth_midas.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: sd1DepthModel,
    sdxlModel: sdxlDepthModel,
    isWeightAdjustable: true,
  },
  {
    module: "mlsd",
    label: msg`直線`,
    description: msg`まっすぐな線（建物・部屋）だけを拾う`,
    hint: msg`部屋や街並みのパースを保ちたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/mlsd.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: "control_v11p_sd15_mlsd [aca30ff0]",
    sdxlModel: "bdsqlsz_controlllite_xl_mlsd_V2 [9fb65e46]",
    isWeightAdjustable: true,
  },
  {
    module: "seg_ofade20k",
    label: msg`領域分け`,
    description: msg`人・床・壁などの場所の塗り分けをまねる`,
    hint: msg`大まかな配置だけ同じにしたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/segmentation.webp`,
    thumbnailPanel: 1,
    panelLabels: defaultPanelLabels,
    sd1Model: "control_v11p_sd15_seg [e1f51eb9]",
    sdxlModel: "bdsqlsz_controlllite_xl_segment_animeface_V2 [bb3b9e5e]",
    isWeightAdjustable: false,
  },
  {
    module: "reference_only",
    label: msg`絵柄を引き継ぐ`,
    description: msg`形ではなく、色づかいや雰囲気をまねる`,
    hint: msg`同じキャラ・同じ画風で別の絵を描きたいとき`,
    sampleImageUrl: `${sampleBaseUrl}/reference_only.webp`,
    thumbnailPanel: 2,
    panelLabels: [msg`参考画像`, msg`強さ 0.5`, msg`強さ 1.0`],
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

/**
 * 「画像から生成」を使えない無料の人が、選んだ画像の構図だけを引き継ぐときの手法
 * （SD1.5 は輪郭のモデルが生成サーバーに無いので奥行き）
 */
export const findFreeCompositionControlNet = (
  modelType: string | null | undefined,
) => {
  const module = isSdxl(modelType) ? "softedge_pidinet" : "depth_midas"
  return {
    module,
    model: findControlNetModelName(module, modelType),
    weight: 0.8,
  }
}

/** 参照画像の欄を ControlNet に切り替えてもらうイベント */
export const SHOW_CONTROL_NET_EVENT = "generation:show-control-net"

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
 * 奥行きを長く効かせると、人形の丸い手足・つるっとした体がそのまま描かれる（人形の絵になる）ので、
 * 配置と体の向きが決まる最初だけにして、残りは髪・服・指を描かせる。骨格は最後まで効かせる。
 * SDXL は 0.6 でも 0.4 でも人形がロボット・マネキン・着ぐるみの頭になった（本番の依頼の奥行き画像で確認）。
 * 0.3 なら位置・ポーズはそのままで人の絵になる。SD1.5 は 0.6 で人の絵になる
 */
export const findControlNet3dGuidanceEnd = (
  kind: ControlNet3dKind,
  modelType?: string | null,
): number | null => {
  if (kind !== "depth") return null
  return isSdxl(modelType) ? 0.3 : 0.6
}

/**
 * 3D の ControlNet に送る強さ。SDXL の奥行きだけで作るときは、画面の強さの 0.6 倍にする
 * （強さ 1 のままだと、床を消しても絵が白っぽく霞んだ。0.6 で霞みが取れ、ポーズ・配置は残った）
 */
export const findControlNet3dWeight = (
  kind: ControlNet3dKind,
  modelType: string | null | undefined,
  weight: number,
): number => {
  if (kind === "depth" && isSdxl(modelType)) {
    return Math.round(weight * 0.6 * 100) / 100
  }
  return weight
}

/**
 * 3D の奥行きの画像の描き方（farMargin: 人形の奥の余白 m、floorScale: 床の明るさ）。
 * SDXL は床を描かず（黒）、近い・遠いの幅を人形に合わせる。床を描くと手前の床がいちばん白く（近く）なって
 * 人形が灰色に沈み、生成した絵が全体に白っぽく霞んだ（寝そべりでは人形が床と見分けにくい）。
 * SD1.5 は床を消すと背景が無地の壁になったので、床を描く今までの形のまま
 */
export const findScene3dDepthStyle = (
  modelType: string | null | undefined,
): { farMargin: number; floorScale: number } =>
  isSdxl(modelType)
    ? { farMargin: 0.6, floorScale: 0 }
    : { farMargin: 2.5, floorScale: 1 }

/**
 * 骨格で作るときに一緒に送る奥行き（2 つ目の ControlNet）。骨格だけだと人の前後・体の向きが伝わらず、
 * 3 人以上の並びや寝そべりで崩れた。奥行きを弱く・最初だけ添えると、ポーズどおりにくっきり描けた
 */
export const findControlNet3dDepthGuide = (
  modelType: string | null | undefined,
): { model: string; weight: number; guidanceEnd: number } => {
  return isSdxl(modelType)
    ? { model: sdxlDepthModel, weight: 0.5, guidanceEnd: 0.3 }
    : { model: sd1DepthModel, weight: 0.5, guidanceEnd: 0.5 }
}

export type ControlNetDisplay = {
  /** 知らない module は module の名前のまま */
  label: MessageDescriptor | string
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
      label: isPose ? msg`3D のポーズ` : msg`3D の奥行き`,
      method: kindMethod ?? null,
      is3d: true,
    }
  }
  const method = controlNetMethods.find((item) => item.module === module)
  if (method === undefined) {
    return { label: module, method: null, is3d: false }
  }
  return {
    label: method.label,
    method,
    is3d: false,
  }
}
