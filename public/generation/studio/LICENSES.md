# 3Dスタジオの素材の出典とライセンス

## デッサン人形（GLB）
- characters/studio-doll-tripo-v1.glb（assets.aipictors.com）: Tripo（Holymolly Limited）の API で生成した 3D モデルを、Aipictors が Blender で加工したもの（scripts/studio/tripo-doll-prep.py・tripo-doll-build.py。向き・大きさ・間引き・T ポーズ・ボーン名・体型のモーフ）
  - 元: Aipictors 運営の参考画像（デッサン人形の設定資料。前面・左・背面・右の 4 方向）→ Tripo multiview-to-model（v3.1、ジオメトリ detailed、テクスチャなし）→ Tripo rig（v3.0、biped、VRM の骨）
  - Tripo の利用規約（https://www.tripo3d.ai/terms 、2026-11-13 更新版を 2026-12-01 に確認）:
    - 5.2: 生成物（User Assets）の権利は利用者のもの。Holymolly は生成物の権利を取らない
    - 5.2.2 Paid Users: 有料のサブスクか、有料の権利（購入したクレジット）で作ったもの（Paid Content）は、商用を含めて使用・複製・改変・配布・公開・ライセンスができる。サブスクが切れても Paid Content のまま
    - 5.2.1 Free Users: 無料で作ったもの（Free Outputs）は既定で公開され、誰でも商用利用できる扱い（権利の放棄・公衆へのライセンス）になる。このモデルは購入した API クレジット（aipictors@gmail.com に Tripo API の領収書 2026-11-13）で作ったので Paid Content にあたる
    - 3.2: 法令違反・第三者の権利侵害の用途、Tripo と競合する AI の学習への利用、AI 生成を示すラベル・透かし・メタデータを消すことは禁止。Tripo は見えない透かしを生成物のファイルに入れることがある（Blender で作り直した GLB に残るかは不明。消す処理はしていない）
    - 生成物の独自性・非侵害の保証はない（似た生成物が他人にも出うる）。入力画像の権利は入力した側の責任
  - 公開サイトで three.js が読み込む形の配布（GLB を誰でも取れる URL に置く）は、5.2.2 の「distribute / communicate to the public / display」に入るので可。出典の表示の義務はない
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
