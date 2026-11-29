import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/**
 * ぴくたーちゃんの 3D モデルの配布ファイル（assets.aipictors.com に置いている。作り方は scripts/pictor-chan-3d/README.md）
 */

export const PICTOR_CHAN_3D_VERSION = "1.0"

const BASE_URL = "https://assets.aipictors.com/pictor-chan/3d/v1.0"

type Text = MessageDescriptor

export const PICTOR_CHAN_3D_FILES: {
  features: readonly Text[]
  downloads: readonly { name: Text; note: Text; size: string; url: string }[]
} = {
  features: [
    msg`身長 1.2m・約 2.4 万ポリゴン・人型のボーン入り`,
    msg`モーション 5 種（待ち・走り・ジャンプ・転ぶ・ダメージ）`,
    msg`表情 9 種（まばたき・ウインク・にっこり・びっくり など）`,
    msg`VRM / glTF / FBX / Blender の 4 形式`,
  ],
  downloads: [
    {
      name: msg`ぜんぶ入り（ZIP）`,
      note: msg`VRM・GLB・FBX・Blender・テクスチャ`,
      size: "55MB",
      url: `${BASE_URL}/PictorChan_v1.0.zip`,
    },
    {
      name: msg`VRM`,
      note: msg`VRM 1.0（アバター・配信向け）`,
      size: "6.9MB",
      url: `${BASE_URL}/PictorChan_v1.0.vrm`,
    },
    {
      name: msg`glTF（GLB）`,
      note: msg`Web・Godot・Blender 向け`,
      size: "4.9MB",
      url: `${BASE_URL}/PictorChan_v1.0.glb`,
    },
    {
      name: msg`FBX（ZIP）`,
      note: msg`Unity・Unreal Engine 向け`,
      size: "21MB",
      url: `${BASE_URL}/PictorChan_v1.0_FBX.zip`,
    },
  ],
}
