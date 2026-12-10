# 3Dスタジオのポーズ集（モーションキャプチャ → 7,000 種以上）

スタジオの「ポーズ → ポーズ集 7,000+」のデータを作る道具。データは git にもバンドルにも入れず、
R2（`assets.aipictors.com/generation/studio/poses/v1/`）に置く。フロントは
`app/routes/($lang).generation_.studio/utils/studio-pose-library-data.ts` が読む。

## 出典（商用サービスに組み込んで配信してよいものだけ）

| 出典 | ライセンス | 条件 |
|---|---|---|
| CMU Graphics Lab Motion Capture Database（http://mocap.cs.cmu.edu/ 、`allasfamc.zip`） | 「This dataset of motions is free for all uses. … You may include this data in commercially-sold products, but you may not resell this data directly, even in converted form.」（トップページ、2026-12-10 確認） | 製品（サイト）に組み込むのは可。データそのもの・変換したデータを売るのは不可（ポーズ集だけを売らない）。謝辞の文をスタジオの「出典」に出す |
| 100STYLE（Ian Mason, Sebastian Starke, Taku Komura。https://www.ianxmason.com/100style/ 、Zenodo 8127870 `100STYLE.zip`） | CC BY 4.0（Zenodo のメタデータ `cc-by-4.0`） | 商用可・改変可。クレジットと改変した旨をスタジオの「出典」に出す |

使わないもの: Mixamo（再配布の扱いが曖昧）、AMASS・Bandai Namco Research Motion Dataset・LAFAN1 など NC/ND のもの。

## 作り方

```sh
# Python 3.12 + numpy + scipy（matplotlib は確認の絵だけ）
uv venv .venv --python 3.12 && uv pip install -p .venv numpy scipy
# 1. 動きからフレームを取る（同じ動きの近いフレームは飛ばす。CMU は 30fps 相当、100STYLE は 20fps 相当）
.venv/bin/python build.py extract --cmu allasfamc.zip --cmu-desc cmu_desc.json --out cmu.npz
.venv/bin/python build.py extract --style 100STYLE.zip --out style.npz
# 2. まとめる（破綻チェック → 分類・名前 → 間引き → ファイル）
.venv/bin/python build.py pack --candidates cmu.npz,style.npz --out out/v1 --target 7600
# 3. R2 に置いて、フロントの manifest の URL を書き換える
.venv/bin/python upload.py --dir out/v1
```

- `cmu_desc.json` は CMU の検索ページ（`search.php?subjectnumber=%&motion=%`）の動きの説明（名前・カテゴリに使う）
- `selftest.py`: リターゲットの往復テスト（人形のポーズ → 点と回転 → ポーズに戻るか）

## 中身

1. **リターゲット**（`posekit.py`）: ASF/AMC・BVH の骨の回転と関節の位置から、スタジオの 11 関節（`scene-3d.ts` の Pose。
   pitch/roll/yaw、`jointQuaternion` と同じ回し方）を出す。体・胴・頭は骨の回転、上腕・ももは骨の向き＋曲げる面（伸びているときは
   モーキャプのひねり）、前腕・すねは向きだけ。可動域（`studio-joint-limits.ts`）に収め、元の骨の向きから 25° 以上ずれたフレームは使わない。
   体全体の向き（床の上の回転）は消して正面を向かせる。
2. **破綻チェック**（`find_breakage`。フロントの `studio-pose-check.ts` と同じ決まり。テストでも見る）: 可動域の外、前腕・上腕が胴や頭を通る、
   脚どうし・脚と胴・頭と脚が埋まる、床の下。
3. **分類**: 形（骨盤の高さ・胴の傾き・ひざ・ももの向き・浮き）で 寝る／座る（椅子・体育座り・あぐら・正座・横座り…）／しゃがむ・ひざまずく／空中 を決め、
   それ以外は動きの説明（CMU の説明・100STYLE のスタイル名）で 歩く・走る／ダンス／スポーツ／格闘・アクション／日常動作／感情表現／演技・パントマイム／立つ。
   名前は「動作の言葉 + 体の形の言葉 2 つ」（例: サルサ・右手を上げる・片足立ち）。タグは Danbooru 風の英語（生成のプロンプトに足せる）。
   モーキャプ由来はすべて全年齢。
4. **間引き**: 人形の 20 点（身長 1.6m・床に着けた位置）の RMS 距離がしきい値未満のポーズは 1 つにする。少ないカテゴリから先に取り、
   しきい値は二分探索で `--target` 件以上・1.1 倍以下にする。左右反転したポーズも候補に入れる。
5. **ファイル**（ハッシュ付きの名前、Cache-Control 1 年）:
   - `manifest.<hash>.json`: カテゴリ（件数・ファイル名）、名前の部品（動作の言葉・体の形の言葉の日・英・タグ・別名）、出典
   - `<カテゴリ>.<hash>.bin`: `SPL1`・件数 u16・40・0、続いて 1 件 40 バイト（33 角度 int8 = 度 × 127/180、浮き cm u8、
     フラグ u8 = 1 椅子に座る / 2 寝る / 4 床 / 8 こぶし、動作の言葉 u16、体の形の言葉 u8×3（255 は無し））
   - `search.<hash>.bin`: `SPS1`・件数 u32、続いて 1 件 8 バイト（カテゴリ u8・番号 u16・動作の言葉 u16・体の形の言葉 u8×3）
   - `../sample.json`（ランダム 100 個。テストの見本 `utils/__fixtures__/studio-pose-library-sample.json` にコピー）、`../stats.json`

## 読み込み負荷

- 最初は何も読まない。ポーズ集のタブを開いたときに manifest（数 KB）とそのカテゴリの塊だけ、検索したときに索引だけ読む
- サムネは画像を配らず、数値から canvas に描く（見えている分だけ。仮想スクロール）
- シーンにはポーズの数値をそのまま保存するので、R2 が読めなくても保存したシーン・共有したシーンは開ける
