# Cloudflare の配信ルール

- `image-variants.js`: Snippet。`www` の `/_w/*` を R2 の縮小版（variants.aipictors.com）から返す。
- Transform Rules（http_request_late_transform）: `www` のリクエストに `x-aip-locale`・`x-aip-layout`・`x-aip-grid`・`x-aip-fresh` を付ける。
  Workers のキャッシュはこの 4 つの `Vary` でページを分ける（app/lib/edge-page-cache.ts）。Worker 側の判定と一致したときだけ保存する。

## x-aip-locale（見ている人の言語）

`app/utils/locale-path.ts` の `toLocaleFromAcceptLanguage` に近い決め方にする（違うとキャッシュに保存しないだけで、表示は壊れない）。
後のルールが前のルールを上書きする。言語を足したら、ここと Transform Rules の両方に足す（このフェーズはルール数に上限があるので、言語ごとに 1 本ずつ足さず、下の 2 文字のルールと cookie のルールの一覧に足す）。

1. 既定値 `ja`
2. Accept-Language の先頭が `ja` を含まない → `en`
3. 先頭が `en` で始まる → `en`
4. 先頭が `ko` → `ko`
5. 先頭が `zh-tw` `zh-hk` `zh-mo` `zh-hant` → `zh-Hant`
6. 先頭が `zh` で、5 以外 → `zh-Hans`
7. 先頭 2 文字が `ru` `es` `pt` `de` `fr` `it` `sv` `hi` `vi` `th` → その 2 文字（値は `substring(…, 0, 2)` の式）
8. 先頭が `id` か `in` → `id`
9. cookie `locale` がサイトの言語（16 言語の一覧）→ その値（値は `http.request.cookies["locale"][0]` の式）
