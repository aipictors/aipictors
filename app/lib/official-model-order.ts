/**
 * 公式モデルの「人気順」の並び（公式モデルには利用数がないので手で決める）
 * Civitai のダウンロード数・評価と画質で、新しい世代の高画質なモデルを上にしている（2026-12 時点）。
 * 値はモデルのファイル名の先頭（generator_parameters.name の前方一致、大文字小文字は区別しない）。
 * ここにない新しいモデルは NEW_MODELS の位置（新世代と定番の間）、SD1.5 / SD2 のモデルは一番下に入る
 */
const NEW_MODELS = "__new__"

export const OFFICIAL_MODEL_ORDER: string[] = [
  // 新世代（DiT・高画質）
  "moss_image",
  "moss_jibmix",
  "z_image_turbo",
  "GeminiNanoBanana2",
  "GeminiNanoBanana",
  // Illustrious / NoobAI の人気モデル
  "hassakuV3",
  "pdav5",
  "oneObsession",
  "pieBlueberry",
  "raehoshi-illust-xl",
  "beretMixReal",
  "flanimeIllustriousXL",
  "cyberRealisticXL",
  "zukiAnimeILL",
  "PerfectRSBmix",
  "semiRealMM",
  "CelestReal",
  "cyberIllustrious",
  "unholyDesireMix",
  "beretMixManga",
  "beretMixPopAnime",
  "kiwimixXL",
  "TanemoMix",
  "HikariXXX",
  NEW_MODELS,
  // SDXL の定番
  "animagineXL40",
  "AnythingXL",
  "bluePencilXL",
  "aamXLAnimeMix",
  "animaPencilXL",
  "linenillustrious",
  "kohaku-xl",
  "visionaryIllustrious",
  "vxpILXL",
  "meltis",
  "njsmix",
  "fhxlv1",
  "fudukiMix",
  "ChromaXL",
  "cielx",
  "coamixxl",
  "mhillustrious",
  "4nimaPencilXL",
  "aStyleAdjustOf",
  "puellulaxl",
  "animagine-xl-3.0",
  "flux.1 pro",
  "flux.1 schnell",
  // SD2
  "hakoMayD",
  "hakoMayBoy",
  "SD2Scream",
  // SD1.5
  "blue_pencil",
  "bluePencil_ex",
  "realcartoon3d",
  "realcartoonRealistic",
  "pastelMix",
  "ChromaFT_v4",
  "ChromaFT_v3",
  "ChromaFT_v2",
  "milktea_v2",
  "milktea",
  "himawarimix",
  "kimix",
  "lametta",
  "asyncsMIX",
  "limeremixMOJITO",
  "nijiq",
  "coquett",
  "BracingEvoMix",
  "shmRealistic",
  "blazingDrive",
  "blazingrealdrive",
  "chilled_reversemix",
  "dream2reality",
  "sweetfruit",
  "petitcutie",
  "FlexDreamHK",
  "qteamixQ",
  "kevamixflat",
  "funifunisitai",
  "surmix",
  "nextgenmix",
  "inkPrt",
  "millefeuilles",
  "hotarubreed",
  "loliDiffusion",
  "transisterdoll",
  "ToraFurryMix",
  "cheeseDaddysLandscapes",
  "ChineseLandscapeArt",
  "ProfiteroleMix",
]

const lowerOrder = OFFICIAL_MODEL_ORDER.map((name) => name.toLowerCase())

const newModelsRank = OFFICIAL_MODEL_ORDER.indexOf(NEW_MODELS)

/**
 * 並びの順位（小さいほど上）。一覧にない SD1.5 / SD2 は一番下、それ以外は新しいモデルの位置
 */
export const officialModelRank = (model: {
  name: string
  type?: string | null
}): number => {
  const name = model.name.toLowerCase()
  // 長い名前を先に見る（milktea_v2 と milktea など）
  let best = -1
  let bestLength = 0
  for (const [index, prefix] of lowerOrder.entries()) {
    if (prefix === NEW_MODELS) continue
    if (name.startsWith(prefix) && prefix.length > bestLength) {
      best = index
      bestLength = prefix.length
    }
  }
  if (best !== -1) return best
  if (model.type === "SD1" || model.type === "SD2") {
    return OFFICIAL_MODEL_ORDER.length
  }
  return newModelsRank
}

/**
 * 公式モデルを人気順に並べる（同じ順位なら元の順＝登録の新しいものを上）
 */
export const sortOfficialModels = <
  T extends { id: string; name: string; type?: string | null },
>(
  models: readonly T[],
): T[] => {
  return models
    .map((model, index) => ({ model, index, rank: officialModelRank(model) }))
    .sort((a, b) => {
      if (a.rank !== b.rank) return a.rank - b.rank
      const byId = Number(b.model.id) - Number(a.model.id)
      return Number.isFinite(byId) && byId !== 0 ? byId : a.index - b.index
    })
    .map((entry) => entry.model)
}
