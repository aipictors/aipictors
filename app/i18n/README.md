# 多言語（i18n）

画面の言語は 14 個（`locales.ts`）。日本語と英語の文はコードに、ほかの言語は翻訳ファイルにある。

| 言語 | 文の置き場所 |
| --- | --- |
| 日本語・英語 | コードの `t("日本語", "English")`（今までどおり） |
| 中国語（簡体・繁体）・韓国語・ロシア語・スペイン語・ポルトガル語・ドイツ語・フランス語・イタリア語・インドネシア語・スウェーデン語・ヒンディー語 | `catalogs/<code>.json`（文の ID → 訳） |

## 文を書くとき

- 今までどおり `t("日本語", "English")` で書く。変数入りの文も `t(\`${name} のほかの作品\`, \`More by ${name}\`)` のままでよい。
- React の外（meta・構造化データ・ユーティリティ）は `translate(locale, "日本語", "English")`（`runtime.ts`）。
- 日英の組のデータ（`{ ja: "…", en: "…" }`・`{ title, enTitle }`・`["日本語", "English"]`）も翻訳の対象。`t(x.ja, x.en)` で出せば訳される。
- 訳がまだない文は英語で出る。画面が壊れることはない。
- 投稿者が書いた内容（作品タイトル・タグなど）は、日本語以外の画面では英語の欄（`enTitle` など）を出す（`t.workTitle` / `t.tag` / `t.text`）。
- `t.isEnglish` は「日本語以外の画面」の意味（英語・韓国語なども true）。URL の先頭は `localePrefix(locale)`、内容の言語（ja / en）は `toContentLang(locale)`（`~/utils/locale-path`）。`=== "en"` で言語を決め打ちしない。

## 翻訳ファイルの手入れ

```bash
bun run i18n:extract                 # コードの文を集め（.i18n/messages.json）、使わなくなった訳を消し、未訳の数を出す
bun run i18n missing ko --out /tmp/ko.json   # 未訳の文を JSON で出す（{ id: { ja, en, placeholders?, file } }）
bun run i18n merge ko /tmp/ko-out.json       # 訳（{ id: "訳" }）を確かめて入れる。{0} などの変数・{{name}}・前後の空白をそろえる
bun run i18n status                  # 言語ごとの訳の数
```

- 翻訳は Claude（サブエージェント）で行う。指示と用語集は `scripts/i18n/TRANSLATION_GUIDE.md`。
- 新しい文は毎日の自動の見回り（OpenClaw の automation「Aipictors 翻訳の補充」）が訳して main に入れる。急ぐときは上のコマンドで手で入れる。

## 仕組み

- 文の ID は日本語と英語の組から作る（`message-id.ts`）。同じ日本語に別の英語を当てた文は別の文になる。
- 固定の文は実行時に ID を作る。変数入りの英語の文は、ビルド（`scripts/i18n/vite-plugin.ts`）で `__i18nTpl("ID")` のタグを付け、実行時に ID と変数の値を `t` に渡す。
- 翻訳ファイルは静的ファイル（`/assets/<code>-<ハッシュ>.json`、長くキャッシュ）。Worker に同梱しない（起動の CPU を増やさない）。
  - サーバー: 描画の前に `entry.server.tsx` が読む（`env.ASSETS`。同じ isolate では 1 回だけ）。
  - ブラウザ: `<head>` の preload で HTML と同時に取りに行き、`entry.client.tsx` が読み終えてから hydration する。
  - 日本語・英語の画面は何も読まない。
- 言語の判定（`~/utils/locale-path` の `toLocaleFromAcceptLanguage`）は Cloudflare の Transform Rules（`services/edge-snippets/README.md`）と同じにする。言語の cookie（`locale`）が最優先。

## SEO

- URL は言語ごと（`/ko/…`）。hreflang は全言語＋x-default（英語）。`og:locale` も言語ごと。
- 作品の詳細ページは日本語だけを検索に載せる（日本語以外は noindex。内容が投稿者の書いた日本語・英語のままのため）。
- タグのページの題名・説明は言語ごとの訳。英語名のないタグは日本語以外の版を案内しない。
- サイトマップ: 固定ページ（`pages.xml`）は全言語、ほか（タグ・ユーザーなど）は日本語と英語だけ（ファイルの大きさと作る CPU を抑えるため。ほかの言語の URL は各ページの hreflang からたどられる）。

## 言語を足すとき

1. `locales.ts` に 1 行足す（コード・hreflang・Intl・og:locale・その言語での名前）。
2. `bun run i18n:extract` → `catalogs/<code>.json` ができる → 翻訳して `bun run i18n merge`。
3. Cloudflare の Transform Rules（x-aip-locale）に言語を足す（`services/edge-snippets/README.md`）。
