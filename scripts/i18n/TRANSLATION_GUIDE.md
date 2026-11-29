# Aipictors UI translation — instructions

Aipictors (aipictors.com) is a Japanese AI-illustration posting and image-generation site
(like a mix of pixiv and an image generator). You translate its UI strings into one target language.

## Input / output

- Input: a JSON object `{ "<id>": { "ja": "...", "en": "...", "placeholders"?: [...], "file": "..." } }`.
- Output: write a JSON object `{ "<id>": "<translation>" }` containing EVERY id from the input,
  to the output path you were given. It must be valid JSON (escape `"` and `\` properly; keep `\n` as `\n`).
  Write it with the file write tool. If the output is long, you may write it in 2–3 parts
  (`<path>.part1.json`, `<path>.part2.json`, …) — each part a valid JSON object; together they must cover every id.
- After writing, re-read the file(s) once to check it parses and no id is missing.

## How to translate

- `en` is the main source. `ja` is the original (written first) — use it to resolve ambiguity and nuance
  (e.g. whether "Like" is a noun or a button, who does what).
- `file` tells you which screen the string is on (e.g. `.../plus._index/...` = paid plan page,
  `.../generation...` = image generator, `.../settings...` = settings). Use it for context.
- Write natural, concise UI text as a native speaker would see on a modern web app. Buttons and labels
  stay short (similar length to English). Friendly, polite-neutral tone like the English.
- Placeholders `{0}`, `{1}` … must be kept exactly (you may move them). `placeholders` shows the code
  expression that fills each one. If a placeholder only adds an English plural suffix
  (e.g. `{1}` = `daysLeft === 1 ? "" : "s"`), you may drop it and write the word in your language.
  Never add a placeholder number that is not in `en`.
- `{{name}}`-style tokens (double braces) must be kept exactly, unchanged.
- Some strings are fragments of a sentence that the UI joins with links or numbers
  (e.g. "By continuing, you agree to the " + [Terms] + " and " + [Privacy Policy]).
  Translate each fragment so the joined sentence reads naturally in your language.
  If `en` is empty, return an empty string unless your language clearly needs a word there.
  Leading/trailing spaces are fixed automatically — don't worry about them.
- Keep unchanged: Aipictors, Pictor-chan (ぴくたーちゃん), Discord, X, Stripe, Civitai, Hugging Face,
  model/tech names (SDXL, Flux, LoRA, VAE, ControlNet, Stable Diffusion …), R18, R18G, R15,
  plan names Lite / Standard / Premium (as product names), hashtags like #Aipictors, URLs, emails,
  emoji, markdown, HTML tags, keyboard keys, units like px/MB, prices like ¥1,000.
- The site has an adult (R18) section. Translate those strings accurately and neutrally; don't censor or soften.
- Strings that are only numbers/symbols/code: return them as they are.
- Use the glossary below for consistency (other translators translate other chunks of the same language).

## Glossary (English → your language)

| English (ja) | zh-hans | zh-hant | ko | ru | es | pt (Brazil) | de | fr | it | id | sv | hi |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| work(s) (作品) | 作品 | 作品 | 작품 | работа / работы | obra(s) | obra(s) | Werk(e) | œuvre(s) | opera/e | karya | verk | आर्टवर्क |
| generate / generation (生成) | 生成 | 生成 | 생성 | генерация / сгенерировать | generar / generación | gerar / geração | generieren / Generierung | générer / génération | generare / generazione | buat / pembuatan | generera / generering | जनरेट करें / जनरेशन |
| free coins (フリーコイン) | 免费币 | 免費幣 | 무료 코인 | бесплатные монеты | monedas gratis | moedas grátis | Gratis-Münzen | pièces gratuites | monete gratuite | koin gratis | gratismynt | फ़्री कॉइन |
| premium coins (プレミアムコイン) | 高级币 | 進階幣 | 프리미엄 코인 | премиум-монеты | monedas premium | moedas premium | Premium-Münzen | pièces premium | monete premium | koin premium | premiummynt | प्रीमियम कॉइन |
| like / likes (いいね) | 点赞 | 按讚 | 좋아요 | лайк / лайки | me gusta | curtir / curtidas | Like / Likes | j'aime | mi piace | suka | gilla / gillningar | लाइक |
| follow (フォロー) | 关注 | 追蹤 | 팔로우 | подписаться / подписки | seguir | seguir | folgen | suivre | seguire | ikuti | följ | फ़ॉलो |
| theme / daily theme (お題) | 主题 / 每日主题 | 主題 / 每日主題 | 주제 / 오늘의 주제 | тема / тема дня | tema / tema del día | tema / tema do dia | Thema / Tagesthema | thème / thème du jour | tema / tema del giorno | tema / tema harian | tema / dagens tema | थीम / आज की थीम |
| support (推し, sending coins to a creator) | 应援 | 應援 | 응원 | поддержка / поддержать | apoyo / apoyar | apoio / apoiar | Unterstützung / unterstützen | soutien / soutenir | supporto / sostenere | dukungan / dukung | stöd / stötta | सपोर्ट |
| request(s) (リクエスト, paid commission) | 约稿 | 委託 | 의뢰 | заказ(ы) | encargo(s) | encomenda(s) | Auftrag / Aufträge | commande(s) | commissione/i | komisi | beställning(ar) | रिक्वेस्ट |
| achievements (実績) | 成就 | 成就 | 업적 | достижения | logros | conquistas | Erfolge | succès | traguardi | pencapaian | prestationer | उपलब्धियाँ |
| sticker(s) (スタンプ) | 贴纸 | 貼圖 | 스티커 | стикер(ы) | stickers | figurinhas | Sticker | stickers | sticker | stiker | klistermärken | स्टिकर |
| prompt (呪文 / プロンプト) | 提示词 | 提示詞 | 프롬프트 | промпт | prompt | prompt | Prompt | prompt | prompt | prompt | prompt | प्रॉम्प्ट |
| negative prompt | 负面提示词 | 負面提示詞 | 네거티브 프롬프트 | негативный промпт | prompt negativo | prompt negativo | Negativ-Prompt | prompt négatif | prompt negativo | prompt negatif | negativ prompt | नेगेटिव प्रॉम्प्ट |
| collection(s) (コレクション) | 收藏夹 | 收藏集 | 컬렉션 | коллекции | colecciones | coleções | Sammlungen | collections | collezioni | koleksi | samlingar | कलेक्शन |
| bookmark(s) (ブックマーク) | 书签 | 書籤 | 북마크 | закладки | marcadores | favoritos | Lesezeichen | favoris | segnalibri | bookmark | bokmärken | बुकमार्क |
| ranking(s) (ランキング) | 排行榜 | 排行榜 | 랭킹 | рейтинг | ranking | ranking | Rangliste | classement | classifica | peringkat | topplista | रैंकिंग |
| community models (みんなのモデル) | 社区模型 | 社群模型 | 커뮤니티 모델 | модели сообщества | modelos de la comunidad | modelos da comunidade | Community-Modelle | modèles de la communauté | modelli della community | model komunitas | communitymodeller | कम्युनिटी मॉडल |
| sensitive (センシティブ) | 敏感内容 | 敏感內容 | 민감한 콘텐츠 | деликатный контент | contenido sensible | conteúdo sensível | sensible Inhalte | contenu sensible | contenuti sensibili | konten sensitif | känsligt innehåll | संवेदनशील सामग्री |
| all ages (全年齢) | 全年龄 | 全年齡 | 전체 이용가 | для всех возрастов | para todas las edades | livre | für alle Altersgruppen | tous publics | per tutti | semua umur | för alla åldrar | सभी उम्र |
| draft (下書き) | 草稿 | 草稿 | 임시저장 | черновик | borrador | rascunho | Entwurf | brouillon | bozza | draf | utkast | ड्राफ़्ट |
| creator rewards (クリエイター報酬) | 创作者奖励 | 創作者獎勵 | 크리에이터 보상 | вознаграждение авторам | recompensas para creadores | recompensas para criadores | Creator-Prämien | récompenses créateurs | ricompense per i creator | imbalan kreator | kreatörsersättning | क्रिएटर रिवॉर्ड |
| gacha (ガチャ) | 扭蛋 | 轉蛋 | 가챠 | гача | gacha | gacha | Gacha | gacha | gacha | gacha | gacha | गाचा |
| notifications (通知) | 通知 | 通知 | 알림 | уведомления | notificaciones | notificações | Benachrichtigungen | notifications | notifiche | notifikasi | aviseringar | सूचनाएँ |
| post / upload a work (投稿) | 发布 | 發布 | 게시 | опубликовать | publicar | publicar | veröffentlichen | publier | pubblicare | unggah | publicera | पोस्ट करें |

## Language notes

- zh-hans: Simplified Chinese (mainland). zh-hant: Traditional Chinese, Taiwan usage (Taiwanese UI wording, e.g. 帳號, 設定, 影片, 訊息).
- ko: 해요체 for guidance/sentences, short noun forms for buttons.
- ru: use «вы» (lowercase) politely; short labels.
- es: neutral Latin American Spanish (most Spanish-speaking visitors are from Latin America); tuteo ("tú").
- pt: Brazilian Portuguese; "você".
- de: informal "du" (common for creative communities); Gender-neutral where easy.
- fr: "vous". it: informal "tu". sv: informal "du".
- id: Bahasa Indonesia, friendly and standard ("kamu").
- hi: Hindi in Devanagari, the everyday web-app style used in India — common English tech words
  written in Devanagari (जनरेट, प्रॉम्प्ट, कॉइन) rather than heavy Sanskritized terms.
