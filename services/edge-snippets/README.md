# Cloudflare の配信ルール

- `image-variants.js`: Snippet。`www` の `/_w/*` を R2 の縮小版（variants.aipictors.com）から返す。
- Transform Rules（http_request_late_transform）: `www` のリクエストに `x-aip-locale`・`x-aip-layout`・`x-aip-grid`・`x-aip-fresh` を付ける。
  Workers のキャッシュはこの 4 つの `Vary` でページを分ける（app/lib/edge-page-cache.ts）。Worker 側の判定と一致したときだけ保存する。

## x-aip-locale（見ている人の言語）

`app/utils/locale-path.ts` の `toLocaleFromAcceptLanguage` と同じ決め方にする（違うとキャッシュに保存しないだけで、表示は壊れない）。後のルールが前のルールを上書きする。

1. 既定値 `ja`
2. Accept-Language があり `ja` を含まない → `en`
3. Accept-Language が `en` で始まる → `en`
4. 先頭 2 文字が `ko` `ru` `es` `pt` `de` `fr` `it` `id` `sv` `hi` → その 2 文字
5. `zh` で始まる → `zh-hans`、`zh-tw` `zh-hk` `zh-mo` `zh-hant` で始まる → `zh-hant`
6. cookie `locale` がサイトの言語 → その値
