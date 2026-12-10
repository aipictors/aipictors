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

## 追加の素材（objects/v2、assets.aipictors.com/generation/studio/objects/v2/）
- 全 724 個。GLB は gltf-transform で軽くしたもの（向きの補正・重複の削除・頂点の結合・テクスチャ WebP 256px・meshopt 圧縮・骨とアニメーションを外す・頂点の多いものは間引き）。サムネは Blender で描いたもの。作り方: ~/Documents/aipictors-studio-assets/objects-v2/README.md
- 素材ごとの出典・URL の一覧: https://assets.aipictors.com/generation/studio/objects/v2/licenses.json

### CC0 1.0（クレジット不要、https://creativecommons.org/publicdomain/zero/1.0/）
- Kenney「food-kit」: 114 個
- Poly Pizza（Quaternius）: 91 個
- Kenney「furniture-kit」: 89 個
- Kenney「nature-kit」: 72 個
- Aipictors の自作モデル: 34 個
- Poly Pizza（CreativeTrio）: 25 個
- Kenney「cube-pets」: 24 個
- Kenney「survival-kit」: 23 個
- Kenney「holiday-kit」: 22 個
- Kenney「mini-market」: 17 個
- Kenney「car-kit」: 17 個
- Kenney「graveyard-kit」: 17 個
- Kenney「fantasy-town-kit」: 16 個
- Kenney「pirate-kit」: 12 個
- Kenney「city-kit-roads」: 12 個
- Kenney「platformer-kit」: 12 個
- Quaternius「ultimateanimatedanimals」: 12 個
- Poly Pizza（Kenney）: 12 個
- Kenney「city-kit-commercial」: 9 個
- Kenney「train-kit」: 9 個
- Kenney「city-kit-suburban」: 8 個
- Kenney「castle-kit」: 7 個
- Kenney「mini-arena」: 7 個
- Kenney「space-kit」: 7 個
- Poly Pizza（Isa Lousberg）: 7 個
- Poly Pizza（Polygonal Mind）: 4 個
- Poly Pizza（Kay Lousberg）: 4 個
- Kenney「minigolf-kit」: 3 個
- Poly Pizza（Pichuliru）: 2 個
- Poly Pizza（Armory_3D）: 2 個
- Poly Pizza（iPoly3D）: 2 個
- Poly Pizza（JMHDE）: 1 個
- Poly Pizza（MiniPoly）: 1 個
- Poly Pizza（AliceCassie）: 1 個
- Poly Pizza（MilkAndBanana）: 1 個
- Poly Pizza（smallbigsquare）: 1 個
- Poly Pizza（Geldvillager）: 1 個

### CC BY 3.0（出典の表示が必要、https://creativecommons.org/licenses/by/3.0/ 。スタジオでは素材の一覧で「＊」を付け、選んだ物の設定に出典を出す）
| 素材の id | 元のモデル | 作者 | URL |
|---|---|---|---|
| vehicle/bicycle | Bicycle | Poly by Google | https://poly.pizza/m/19VoUuA2pcN |
| animal/elephant | Elephant | Poly by Google | https://poly.pizza/m/a27MA0rXyyj |
| animal/hamster | Hamster | Poly by Google | https://poly.pizza/m/3YtzEQ5TVUP |
| japanese/kotatsu | kotatu | sugamo | https://poly.pizza/m/fK7RqTjo7Ms |
| animal/owl | Great horned owl | Poly by Google | https://poly.pizza/m/fNkq9CwSG6d |
| town/phone-booth | Phone | Zsky | https://poly.pizza/m/7DX3ew0PIA |
| music/trumpet | Trumpet | Poly by Google | https://poly.pizza/m/dKjB2Gm4-rj |
| school/blackboard | Blackboard | Poly by Google | https://poly.pizza/m/2Qv_L8pbv6W |
| animal/cat | Cat | Poly by Google | https://poly.pizza/m/6dM1J6f6pm9 |
| animal/corgi | Corgi | madtrollstudio | https://poly.pizza/m/2neHxHTY3t |
| music/drum-kit | Full Drum Kit | Batoski | https://poly.pizza/m/1HvDgRF7fX |
| animal/golden-retriever | Golden Retriever | Google Data Arts Team | https://poly.pizza/m/uagQuq53NB |
| music/harp | Harp | Poly by Google | https://poly.pizza/m/102E7hcxEPT |
| animal/kitten | Kitten | Poly by Google | https://poly.pizza/m/dBJgGEu5bHW |
| music/grand-piano | Piano | jeremy | https://poly.pizza/m/7U-93vxPOER |
| music/saxophone | Saxophone | jeremy | https://poly.pizza/m/6A2UAKdCNy7 |
| school/locker | Locker | J-Toastie | https://poly.pizza/m/aGmZ4jQD2y |
| animal/sparrow | Sparrow | Poly by Google | https://poly.pizza/m/eVTHotZ9Bc_ |
| music/contrabass | Bass Violin | Paul Spooner | https://poly.pizza/m/5w58dUJPYQc |
| animal/giraffe | Giraffe | Poly by Google | https://poly.pizza/m/80w8kwQU0QH |
| animal/lion | Lion | Poly by Google | https://poly.pizza/m/3XAJojWxSWz |
| animal/tiger | Tiger | Poly by Google | https://poly.pizza/m/5A3w06FXUup |
| animal/monkey | monkey | Poly by Google | https://poly.pizza/m/0yRz2AkLuuo |
| animal/kangaroo | Kangaroo | Poly by Google | https://poly.pizza/m/7BiPR-oOGgX |
| animal/brown-bear | Bear | Poly by Google | https://poly.pizza/m/0PXWfxfb0Hu |
| animal/flamingo | Flamingo | Хмара Сергей | https://poly.pizza/m/5hUIvLVFqet |

## ポーズ集・モーション・ポーズのサムネ（poses/v1、motions/v1、poses/v1/thumbs、assets.aipictors.com/generation/studio/）
モーションキャプチャから Aipictors がスタジオの人形の関節の角度に変換したもの（scripts/studio-pose-library。リターゲット・間引き・左右反転・破綻チェック・分類・名前付け。サムネは変換した角度から Aipictors が描いた絵）。元の動きのデータは配っていない。

| 出典 | ライセンス | 条件・表示 |
|---|---|---|
| CMU Graphics Lab Motion Capture Database（http://mocap.cs.cmu.edu/ 、BVH 版は B. Hahne / cgspeed の変換） | 「This dataset of motions is free for all uses. … You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form.」 | 製品に組み込むのは可。ポーズ集・モーションのデータだけを売らない。謝辞: The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. |
| 100STYLE（Ian Mason, Sebastian Starke, Taku Komura。https://www.ianxmason.com/100style/ ） | CC BY 4.0（https://creativecommons.org/licenses/by/4.0/ ） | クレジットと改変した旨: 100STYLE by Ian Mason, Sebastian Starke and Taku Komura (CC BY 4.0). Converted to Aipictors 3D Studio poses (retargeted, sampled, deduplicated). |

manifest の `sources` に同じ文がある（スタジオの出典表示はそこから出す）。他のポーズ集アプリ・サイト（PoseMy.Art など）の素材・画像は使っていない。
