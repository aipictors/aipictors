import type { SceneCamera } from "~/routes/($lang).generation._index/components/scene-3d/scene-3d-engine.client"
import {
  createStandingPose,
  type ScenePerson,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import type { SceneBackground } from "~/routes/($lang).generation._index/utils/scene-3d-background"
import type { SceneLight } from "~/routes/($lang).generation._index/utils/scene-light"

/** 光源（スタジオと同じ形に ID を足したもの） */
export type Scene3dLight = SceneLight & {
  id: string
  isVisible: boolean
}

/** 3D で作ったものを生成にどう使うか */
export type Scene3dOutput = "pose" | "depth" | "angle"

/** 3D で構図を作る画面の中身（閉じても次に開いたとき続きから） */
export type Scene3dState = {
  people: ScenePerson[]
  selectedId: string | null
  camera: SceneCamera
  output: Scene3dOutput
  /** ControlNet の強さ */
  weight: number
  /** ポーズ・奥行きのときもアングルの言葉をプロンプトに足すか */
  isAddAngleTags: boolean
  /** 背景（タグだけプロンプトに入れる。画像は 3D の画面の後ろに出すだけ） */
  background?: SceneBackground | null
  /** 3D の画面の後ろに出す背景の濃さ（0〜1） */
  backgroundOpacity?: number
  /** 光源（無ければ光源なし。元の照明のまま） */
  lights?: Scene3dLight[]
  selectedLightId?: string | null
  /** 背景の絵をそのまま使い、人形を重ねた絵から「画像から生成」する（合成） */
  isCompositeBackground?: boolean
  /** 合成するときの描き直す強さ（画像から生成の変化の度合い） */
  compositeStrength?: number
}

/** 合成するときの描き直す強さの既定（人形の形は残さず、背景の構図・色は残る） */
export const defaultCompositeStrength = 0.7

export const maxScenePeople = 5

let personCounter = 0

/**
 * 人形を 1 体作る（いる人形の右に並べる）
 */
export const createScenePerson = (existing: ScenePerson[]): ScenePerson => {
  personCounter += 1
  const rightmost = existing.reduce(
    (max, person) => Math.max(max, person.x),
    Number.NEGATIVE_INFINITY,
  )
  return {
    id: `person-${Date.now().toString(36)}-${personCounter}`,
    x: existing.length === 0 ? 0 : rightmost + 0.7,
    z: 0,
    yaw: 0,
    height: 1.6,
    pose: createStandingPose(),
  }
}

export const createInitialScene3dState = (): Scene3dState => {
  const person = createScenePerson([])
  return {
    people: [person],
    selectedId: person.id,
    camera: {
      azimuth: 20,
      elevation: 8,
      distance: 4.2,
      fov: 35,
      roll: 0,
      target: { x: 0, y: 0.85, z: 0 },
    },
    output: "pose",
    weight: 1,
    isAddAngleTags: true,
    background: null,
    backgroundOpacity: 0.6,
    isCompositeBackground: false,
    compositeStrength: defaultCompositeStrength,
  }
}
