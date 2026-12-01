# 3Dスタジオの素材の出典とライセンス

## デッサン人形（GLB）
- characters/studio-doll-v5.glb（assets.aipictors.com）: Aipictors が自作。scripts/studio/doll-sdf.py（楕円体・先細りのカプセルの形の式をなめらかにつなぎ、マーチングキューブで面にする）と doll-build.py（Blender で間引き・ボーン・重み・体型のモーフ）で、数字だけから作る
- 市販の人形（DesignDoll・CLIP STUDIO の 3D デッサン人形など）のモデル・データ・テクスチャ、スキャン、MakeHuman などの素体は使っていない。第三者の素材を含まないので、出典の表示は要らない

## 人物（VRM）
| ファイル | 元のモデル | 作者 | ライセンス | 条件 |
|---|---|---|---|---|
| characters/vroid-sample-girl.vrm | VRM1_Constraint_Twist_Sample | pixiv Inc. | VRM Public License 1.0（https://vrm.dev/licenses/1.0/） | アバター利用: 誰でも / 商用: 法人可 / 再配布・改変再配布: 可 / クレジット表記: 不要 |
| characters/seed-san.vrm | Seed-san | VirtualCast, Inc. | VRM Public License 1.0（https://vrm.dev/licenses/1.0/） | アバター利用: 誰でも / 商用: 法人可 / 再配布・改変再配布: 可 / **クレジット表記: 必要**（画面の「素材のライセンス」に表示） |

- 条件はファイルに埋め込まれた VRM のメタ情報（VRMC_vrm.meta）で確認。テクスチャを縮小した版を置いている（scripts/studio/shrink-vrm.py、改変再配布は許可されている）

## 家具・小物・自然（GLB）
- objects/*.glb: Kenney「Furniture Kit 2.0」「Nature Kit」（www.kenney.nl）。CC0 1.0（https://creativecommons.org/publicdomain/zero/1.0/）。クレジットは不要
