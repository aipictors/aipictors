/**
 * スタイル見本ギャラリーのデータ（スタイル・系統・見本モデル）
 * スタイル名には作家名・作品名・会社名を使わない。技法・時代・ジャンル・画材で作る。
 * 見本画像は同じ被写体・同じ seed で、スタイルだけ変えて生成した（assets.aipictors.com/style-gallery/<model>/<slug>.webp）
 */

export type StyleCategory =
  | "anime"
  | "painting"
  | "retro"
  | "fantasy"
  | "real"
  | "design"

export const STYLE_CATEGORIES: {
  id: StyleCategory
  ja: string
  en: string
}[] = [
  { id: "anime", ja: "アニメ・漫画", en: "Anime & Manga" },
  { id: "painting", ja: "絵画・画材", en: "Painting & Media" },
  { id: "retro", ja: "レトロ・時代", en: "Retro & Eras" },
  { id: "fantasy", ja: "ファンタジー・SF", en: "Fantasy & Sci-Fi" },
  { id: "real", ja: "リアル・写真", en: "Real & Photo" },
  { id: "design", ja: "デザイン・立体", en: "Design & 3D" },
]

export type StylePreset = {
  slug: string
  ja: string
  en: string
  descJa: string
  descEn: string
  category: StyleCategory
  /** スタイルのタグ（英語・カンマ区切り） */
  tags: string
  /** このスタイルだけのネガティブ（基本のネガティブに足す） */
  negative?: string
}

const s = (
  slug: string,
  category: StyleCategory,
  ja: string,
  en: string,
  descJa: string,
  descEn: string,
  tags: string,
  negative?: string,
): StylePreset => ({ slug, category, ja, en, descJa, descEn, tags, negative })

export const STYLE_PRESETS: StylePreset[] = [
  // アニメ・漫画
  s("cel-shading", "anime", "セル塗り", "Cel Shading", "はっきりした影と輪郭線の、王道のアニメ塗りです。", "Classic anime coloring with crisp shadows and clean outlines.", "cel shading, flat color, clean lineart, anime coloring"),
  s("soft-anime", "anime", "やわらかアニメ塗り", "Soft Anime", "ふんわりした影とやさしい色のアニメ塗りです。", "Gentle anime coloring with soft shadows and mild colors.", "soft shading, pastel colors, soft lighting, anime style, gentle"),
  s("thick-paint-anime", "anime", "厚塗りイラスト", "Thick Paint Illustration", "筆の跡が見える、重みのある厚塗りです。", "Heavy digital painting with visible brush strokes.", "thick paint, impasto, painterly, digital painting, detailed brushwork"),
  s("chibi", "anime", "ちびキャラ", "Chibi", "2〜3頭身のデフォルメキャラです。", "Cute deformed characters with a big head and small body.", "chibi, super deformed, 2 heads tall, cute, simple background", "realistic proportions, tall"),
  s("retro-90s-anime", "anime", "90年代アニメ風", "90s Anime Style", "セル画のざらつきと少し落ち着いた色の90年代風です。", "1990s cel anime look with muted colors and film grain.", "1990s anime style, retro anime, cel animation, muted colors, film grain, lineart"),
  s("retro-80s-anime", "anime", "80年代アニメ風", "80s Anime Style", "太めの線とパキッとした色の80年代風です。", "1980s anime look with bold lines and vivid flat colors.", "1980s anime style, retro anime, cel animation, bold lines, airbrush highlights"),
  s("shojo-manga", "anime", "少女漫画風", "Shojo Manga", "きらきらの瞳と花の飾りの少女漫画風です。", "Sparkling eyes and flower decorations in shojo manga style.", "shoujo manga style, sparkling eyes, flower background, screentone, delicate lineart, monochrome sparkles"),
  s("gekiga", "anime", "劇画風", "Gekiga", "太い線と濃い陰影の大人向け劇画タッチです。", "Mature manga with heavy lines and dramatic shading.", "gekiga, manga, heavy ink lines, dramatic shadows, cross hatching, monochrome, detailed face"),
  s("monochrome-manga", "anime", "白黒マンガ", "Monochrome Manga", "ペン線とスクリーントーンの白黒マンガです。", "Black and white manga with pen lines and screentones.", "monochrome, greyscale, manga, screentone, ink, lineart"),
  s("four-panel-gag", "anime", "ゆるギャグ漫画風", "Gag Manga", "シンプルな線とゆるい表情のギャグ漫画風です。", "Loose, funny manga with simple lines and relaxed faces.", "gag manga, simple lineart, minimal shading, comical, cute, white background, flat color"),
  s("light-novel", "anime", "ライトノベル挿絵風", "Light Novel Illustration", "きらきらしたカラー口絵のような仕上がりです。", "Polished color illustrations like a light novel frontispiece.", "light novel illustration, official art, detailed, glossy, vivid colors, highly polished"),
  s("visual-novel", "anime", "ゲーム立ち絵風", "Visual Novel Sprite", "ゲームの立ち絵のような、全身がはっきり見える絵です。", "Clean full-body character art like a visual novel sprite.", "visual novel sprite, full body, game cg, clean lineart, simple background, standing"),
  s("eye-catch-anime", "anime", "きらきら美少女アニメ", "Sparkle Anime Girl", "大きな瞳と光の粒がきらめく華やかな絵です。", "Big sparkling eyes and glittering light particles.", "sparkling eyes, light particles, glitter, shiny hair, vibrant colors, glamorous, anime"),
  s("sketch-anime", "anime", "ラフスケッチ風", "Rough Sketch", "下描きのような勢いのある線画です。", "Energetic linework like a rough draft sketch.", "rough sketch, loose lines, unfinished, pencil lines, sketchbook, monochrome with light color"),
  s("american-comic", "anime", "アメコミ風", "American Comic", "太い輪郭とハーフトーンのアメリカンコミックです。", "Bold outlines and halftone dots in a US comic style.", "american comic book style, bold outlines, halftone dots, dynamic, vivid colors, comic panel"),
  s("bande-dessinee", "anime", "バンドデシネ風", "Bande Dessinée", "細かな線と落ち着いた色のヨーロッパ漫画風です。", "European comic style with fine linework and calm colors.", "bande dessinee, european comic, ligne claire, detailed linework, flat muted colors"),
  s("webtoon", "anime", "縦読みウェブトゥーン風", "Webtoon Style", "なめらかな塗りの縦読み漫画風です。", "Smooth coloring in a vertical-scroll webtoon look.", "webtoon style, smooth shading, clean lineart, korean webtoon, soft colors, detailed face"),
  s("kawaii-sticker", "anime", "ステッカー風", "Sticker Style", "白いふち取りのかわいいステッカー風です。", "Cute sticker art with a white border.", "sticker, white border, die-cut, cute, simple background, chibi, flat color, vector style"),
  // 絵画・画材
  s("watercolor", "painting", "水彩", "Watercolor", "にじみとかすれのやさしい水彩画です。", "Soft watercolor with bleeding and dry-brush texture.", "watercolor, wet on wet, soft edges, paper texture, pastel colors, traditional media"),
  s("oil-painting", "painting", "油彩", "Oil Painting", "絵の具の厚みを感じる油絵です。", "Oil painting with the texture of thick paint.", "oil painting, canvas texture, rich colors, visible brush strokes, classical painting, traditional media"),
  s("pastel-drawing", "painting", "パステル画", "Pastel Drawing", "粉っぽくやわらかいパステルの質感です。", "Soft chalky pastel texture.", "soft pastel drawing, chalk texture, paper grain, gentle colors, traditional media"),
  s("colored-pencil", "painting", "色鉛筆", "Colored Pencil", "紙目と重ね塗りが見える色鉛筆画です。", "Colored pencil art with paper grain and layered strokes.", "colored pencil drawing, hatching, paper texture, soft colors, traditional media, sketchbook"),
  s("pencil-sketch", "painting", "鉛筆デッサン", "Pencil Drawing", "濃淡で見せる鉛筆のデッサンです。", "Pencil drawing built from tones of graphite.", "pencil drawing, graphite, monochrome, shading, hatching, realistic sketch, paper texture"),
  s("pen-drawing", "painting", "ペン画", "Pen and Ink", "細い線で描き込むペン画です。", "Detailed pen-and-ink illustration.", "pen and ink, fine lines, cross hatching, monochrome, detailed illustration, white background"),
  s("sumi-e", "painting", "墨絵", "Sumi-e Ink Wash", "墨のにじみと余白が美しい水墨画です。", "Ink wash painting with soft gradients and negative space.", "sumi-e, ink wash painting, black ink, brush strokes, rice paper, minimalist, traditional chinese painting, monochrome"),
  s("woodblock-print", "painting", "版画風", "Woodblock Print", "彫りの線と色版の版画風です。", "Carved lines and layered color blocks like a print.", "woodblock print, linocut, limited color palette, bold carved lines, paper texture, flat color"),
  s("gouache", "painting", "ガッシュ", "Gouache", "マットで平らな色面のガッシュ画です。", "Matte, flat color fields in gouache.", "gouache painting, matte colors, flat color, textured brush, illustration, traditional media"),
  s("acrylic-pop", "painting", "アクリル画", "Acrylic Painting", "はっきりした色のアクリルです。", "Acrylic painting with bold colors.", "acrylic painting, bold colors, textured canvas, brush strokes, vibrant, traditional media"),
  s("crayon", "painting", "クレヨン画", "Crayon Drawing", "子どもの絵のようなあたたかいクレヨン画です。", "Warm crayon drawing like a child's picture.", "crayon drawing, wax crayon texture, rough, childlike, colorful, paper texture"),
  s("marker-illustration", "painting", "マーカーイラスト", "Marker Illustration", "コピック風のマーカーで塗ったイラストです。", "Illustration colored with alcohol markers.", "marker illustration, copic marker, smooth gradients, clean lineart, traditional media, paper"),
  s("impressionist", "painting", "印象派風", "Impressionist", "光と色のタッチで描く印象派風です。", "Light and color rendered in short brush touches.", "impressionism, impressionist painting, dappled light, short brush strokes, outdoor light, oil painting"),
  s("post-impressionist", "painting", "後期印象派風", "Post-Impressionist", "うねるタッチと強い色のうねる筆致です。", "Swirling brush strokes and strong color.", "post-impressionism, swirling brush strokes, bold colors, thick paint, expressive painting"),
  s("baroque", "painting", "バロック絵画風", "Baroque", "光と影の強いドラマチックな古典絵画です。", "Dramatic classical painting with strong light and shadow.", "baroque painting, chiaroscuro, dramatic lighting, dark background, oil painting, old master"),
  s("renaissance", "painting", "ルネサンス絵画風", "Renaissance", "落ち着いた構図の古典的な肖像画です。", "Calm, classical portrait composition.", "renaissance painting, classical portrait, oil on panel, sfumato, muted earth tones, old master"),
  s("stained-glass", "painting", "ステンドグラス", "Stained Glass", "色ガラスと黒い縁取りのステンドグラスです。", "Colored glass with dark leading lines.", "stained glass, colorful glass, black leading, ornate, glowing light, mosaic"),
  s("paper-cut", "painting", "切り絵", "Paper Cut Art", "重ねた紙の影が立体感を出す切り絵です。", "Layered paper with shadows for depth.", "paper cut art, layered paper, paper craft, depth shadows, colored paper, handmade"),
  s("felt-craft", "painting", "フェルト・手芸風", "Felt Craft", "フェルトと糸のぬくもりのある手芸風です。", "Warm handmade look in felt and thread.", "felt craft, handmade, embroidery, fabric texture, stitched, cute, plush"),
  s("ukiyo-e", "painting", "浮世絵風", "Ukiyo-e Style", "輪郭線と平らな色面の日本の木版画風です。", "Japanese woodblock style with outlines and flat colors.", "ukiyo-e, japanese woodblock print, traditional japanese art, bold outlines, flat colors, washi paper texture"),
  s("nihonga", "painting", "日本画", "Nihonga", "岩絵の具のような上品な色の日本画です。", "Elegant Japanese painting with mineral-pigment colors.", "nihonga, japanese painting, mineral pigments, gold leaf, delicate lines, elegant, traditional media"),
  s("chinese-ink", "painting", "中国画風", "Chinese Painting", "筆の線と淡い彩色の中国画風です。", "Brush lines with light coloring in Chinese painting style.", "chinese painting, gongbi, delicate brush lines, silk texture, light color wash, traditional"),
  // レトロ・時代
  s("showa-retro", "retro", "昭和レトロ", "Showa Retro", "古い印刷物のような昭和の色合いです。", "Faded colors like old Showa-era prints.", "showa retro, vintage poster, faded colors, halftone print, 1970s japan, nostalgic"),
  s("taisho-roman", "retro", "大正ロマン", "Taisho Roman", "和洋折衷の華やかな大正の雰囲気です。", "A graceful Taisho-era blend of Japanese and Western taste.", "taisho roman, 1920s japan, vintage kimono, art deco pattern, retro illustration, elegant"),
  s("vintage-poster", "retro", "ヴィンテージポスター", "Vintage Poster", "古いポスターのような紙と色の質感です。", "Paper and color like an old poster.", "vintage poster, retro illustration, limited colors, aged paper, 1950s advertisement style"),
  s("pop-art", "retro", "ポップアート", "Pop Art", "ビビッドな色と点々のポップアートです。", "Vivid colors and halftone dots.", "pop art, halftone dots, bold colors, thick outlines, 1960s, comic style"),
  s("art-deco", "retro", "アールデコ", "Art Deco", "金色と幾何学模様の優雅なデザインです。", "Elegant design with gold and geometric patterns.", "art deco, geometric patterns, gold accents, symmetrical, 1920s, luxury poster"),
  s("art-nouveau", "retro", "アールヌーヴォー", "Art Nouveau", "曲線の植物模様に囲まれた装飾画です。", "Decorative art with flowing plant curves.", "art nouveau, ornate frame, floral border, flowing curves, decorative poster, muted gold"),
  s("y2k", "retro", "Y2K", "Y2K", "2000年ごろの光沢とキラキラ感です。", "Glossy, sparkly early-2000s look.", "y2k aesthetic, glossy, chrome, bubbly, 2000s, pink and silver, sparkles, retro digital"),
  s("vaporwave", "retro", "ヴェイパーウェイブ", "Vaporwave", "ピンクと水色のレトロな電脳風景です。", "Retro cyber scenery in pink and cyan.", "vaporwave, pink and cyan, retro grid, glitch, 80s aesthetic, neon gradient, synth"),
  s("lofi-night", "retro", "ローファイ夜景風", "Lo-fi Night", "ゆるく静かな夜の空気の絵です。", "A quiet, relaxed night-time mood.", "lo-fi aesthetic, night, warm lamp light, cozy, muted colors, film grain, calm"),
  s("film-photo-retro", "retro", "フィルム写真風", "Retro Film Photo", "粒子とにじみのある古いフィルム写真です。", "Old film photo with grain and halation.", "film photography, 35mm, film grain, halation, faded colors, vintage photo, light leak"),
  s("polaroid", "retro", "ポラロイド風", "Polaroid", "白い枠と少し色あせたインスタント写真です。", "A slightly faded instant photo with a white frame.", "polaroid, instant photo, white frame, faded colors, vintage, soft focus, flash"),
  s("sepia", "retro", "セピア写真", "Sepia Photo", "茶色の古い記念写真のような色合いです。", "Brown-toned like an old commemorative photograph.", "sepia, old photograph, vintage, monochrome brown, aged paper, cracked, soft focus"),
  s("pixel-art", "retro", "ピクセルアート", "Pixel Art", "ドット絵で描く、懐かしいゲーム風です。", "Nostalgic game-style pixel art.", "pixel art, 16-bit, retro game sprite, limited palette, dithering, low resolution, sharp pixels", "smooth, blurry, realistic"),
  s("8bit-game", "retro", "8ビットゲーム風", "8-bit Game", "色数の少ない荒いドットのゲーム風です。", "Chunky low-color retro game graphics.", "8-bit, pixel art, nes style, 4 colors, chunky pixels, retro video game", "smooth, realistic"),
  // ファンタジー・SF
  s("cyberpunk", "fantasy", "サイバーパンク", "Cyberpunk", "ネオンの光と雨の都市のSFです。", "Sci-fi with neon lights and rainy cities.", "cyberpunk, neon lights, futuristic city, rain, holographic signs, high tech, night"),
  s("steampunk", "fantasy", "スチームパンク", "Steampunk", "歯車と蒸気機関の世界です。", "A world of gears and steam engines.", "steampunk, brass gears, goggles, victorian, steam, mechanical details, sepia tones"),
  s("dark-fantasy", "fantasy", "ダークファンタジー", "Dark Fantasy", "暗い色調の重厚なファンタジーです。", "Heavy fantasy in dark tones.", "dark fantasy, moody, gothic, dramatic lighting, dark atmosphere, fog, detailed"),
  s("high-fantasy", "fantasy", "王道ファンタジー", "High Fantasy", "光あふれる冒険ファンタジーの世界です。", "A luminous adventure fantasy world.", "high fantasy, magical, glowing light, epic, detailed fantasy art, vivid colors, ethereal"),
  s("fairytale-picture-book", "fantasy", "絵本風", "Picture Book", "やさしい色づかいの絵本のさし絵です。", "Gently colored picture-book illustration.", "children's book illustration, storybook, soft colors, whimsical, gentle textures, hand painted"),
  s("yumekawa", "fantasy", "ゆめかわ", "Yume-kawa", "パステルのふわふわ夢かわいい世界です。", "A fluffy, dreamy pastel world.", "yumekawa, dreamy, pastel pink and purple, fluffy clouds, stars, sparkles, kawaii, cotton candy"),
  s("pastel-goth", "fantasy", "パステルゴシック", "Pastel Goth", "かわいさと不気味さが混じるパステル色のゴシックです。", "Cute-meets-creepy gothic in pastel colors.", "pastel goth, gothic, pastel colors, black lace, moon, bats, kawaii, spooky cute"),
  s("magical-girl", "fantasy", "魔法少女風", "Magical Girl", "きらきらの変身シーンのようなかわいい魔法少女風です。", "Sparkling transformation-scene style.", "magical girl, transformation, sparkles, ribbons, star motifs, pastel colors, glowing, frilly dress"),
  s("neon-glow", "fantasy", "ネオン", "Neon Glow", "暗闇に光るネオンの色が映える絵です。", "Glowing neon colors against darkness.", "neon lights, glowing, dark background, vivid pink and blue, light trails, night, rim light"),
  s("space-fantasy", "fantasy", "宇宙・星空ファンタジー", "Cosmic Fantasy", "星と銀河に包まれる幻想的な絵です。", "Dreamlike art surrounded by stars and galaxies.", "cosmic, galaxy, starry sky, nebula, glowing particles, ethereal, celestial, fantasy"),
  s("wafuu-fantasy", "fantasy", "和風ファンタジー", "Japanese Fantasy", "神社と桜に囲まれた和の幻想世界です。", "A fantasy world with shrines and cherry blossoms.", "japanese fantasy, shrine, cherry blossoms, lanterns, traditional clothes, ethereal, spirit"),
  s("horror-gothic", "fantasy", "ゴシックホラー", "Gothic", "古い洋館のような静かな怖さの絵です。", "Quiet dread like an old mansion.", "gothic, old mansion, candlelight, dark, mysterious, victorian, moody, shadows"),
  // リアル・写真
  s("photorealistic", "real", "フォトリアル", "Photorealistic", "写真と見分けがつかない質感を目指します。", "Aiming for a texture indistinguishable from a photo.", "photorealistic, realistic skin texture, natural lighting, 8k, detailed, dslr, sharp focus", "anime, cartoon, illustration"),
  s("cinematic", "real", "シネマティック", "Cinematic", "映画のワンシーンのような光と色です。", "Light and color like a movie scene.", "cinematic still, dramatic lighting, shallow depth of field, color grading, anamorphic lens, film look"),
  s("gravure-style", "real", "雑誌グラビア風", "Magazine Photo Style", "明るくさわやかな雑誌の撮影風です（全年齢）。", "A bright, fresh magazine photo shoot (all ages).", "magazine photo shoot, bright natural light, soft smile, high key, professional photography, fashion editorial", "nsfw, revealing"),
  s("portrait-studio", "real", "スタジオポートレート", "Studio Portrait", "整った照明で撮る人物写真風です。", "A portrait with clean studio lighting.", "studio portrait, softbox lighting, professional photography, shallow depth of field, detailed skin, clean backdrop"),
  s("fashion-editorial", "real", "ファッション誌風", "Fashion Editorial", "雑誌の誌面のようなおしゃれな写真風です。", "A stylish look like a magazine spread.", "fashion editorial, high fashion, vogue style, studio lighting, elegant pose, sharp focus"),
  s("snapshot", "real", "スナップ写真風", "Snapshot Photo", "日常を切り取ったようなスナップ写真です。", "A candid everyday-life snapshot.", "candid snapshot, natural light, smartphone photo, casual, slightly imperfect, daily life"),
  s("golden-hour", "real", "夕日・ゴールデンアワー", "Golden Hour", "夕日のあたたかい光に包まれる絵です。", "Wrapped in the warm light of sunset.", "golden hour, warm sunset light, lens flare, backlight, glowing hair, soft haze"),
  s("moody-lowkey", "real", "ローキー・陰影", "Low-key Moody", "暗めの色調で陰影を強調した絵です。", "Dark tones with strong light and shadow.", "low key lighting, moody, deep shadows, rim light, dramatic contrast, dark background"),
  s("miniature-tilt", "real", "ミニチュア風", "Miniature Look", "ジオラマの中にいるような小さな世界です。", "A tiny world like a diorama.", "tilt-shift, miniature, diorama, shallow depth of field, toy-like, bright colors, high angle"),
  s("long-exposure-neon", "real", "ネオン街スナップ", "Neon Street Photo", "夜のネオンを撮った街角の写真風です。", "A night street photo with neon signs.", "night street photography, neon signs, bokeh, wet pavement, cinematic, city lights"),
  // デザイン・立体
  s("3dcg", "design", "3DCG風", "3DCG Render", "つるりとした3Dレンダリングの質感です。", "Smooth 3D-render texture.", "3d render, cgi, subsurface scattering, soft lighting, smooth shading, octane render, depth of field"),
  s("figure-style", "design", "フィギュア風", "Figure Style", "台座に立つ塗装済みフィギュアのような絵です。", "Looks like a painted figure on a stand.", "figure, scale figure, pvc, glossy paint, base stand, product photography, toy", "flat"),
  s("clay-craft", "design", "粘土細工風", "Clay Craft", "粘土のやわらかい手づくり感のある立体です。", "Soft handmade clay figures.", "claymation, clay, handmade, fingerprints, soft lighting, cute, stop motion"),
  s("plush-toy", "design", "ぬいぐるみ風", "Plush Toy", "ふわふわの布でできたぬいぐるみ風です。", "Fluffy fabric plush look.", "plush toy, stuffed doll, fabric texture, stitched, soft, cute, felt, fluffy"),
  s("low-poly", "design", "ローポリ", "Low Poly", "三角形の面でできたカクカクの立体です。", "Angular forms made of triangles.", "low poly, polygonal, faceted, 3d, flat shading, geometric, minimal"),
  s("isometric", "design", "アイソメトリック", "Isometric", "斜め上から見た、箱庭のような立体イラストです。", "A box-garden diorama seen from above.", "isometric, isometric view, cutaway room, miniature, 3d, cute, detailed room, soft colors"),
  s("flat-design", "design", "フラットデザイン", "Flat Design", "余計な影のない、シンプルなデザイン画です。", "Simple design art with no extra shading.", "flat design, vector illustration, simple shapes, solid colors, minimal, no outlines, clean"),
  s("glitch", "design", "グリッチアート", "Glitch Art", "画面がずれたようなデジタルノイズの絵です。", "Digital noise with a shifted-screen look.", "glitch art, chromatic aberration, digital noise, rgb split, datamosh, scanlines, distorted"),
  s("holographic", "design", "ホログラム・メタリック", "Holographic", "虹色に光る未来的な質感です。", "A futuristic rainbow-sheen texture.", "holographic, iridescent, metallic, chrome, rainbow reflections, futuristic, glossy"),
  s("poster-typography", "design", "ポスター風", "Poster Layout", "大胆な配置でデザインしたポスター風です。", "A boldly laid-out poster look.", "poster design, bold composition, graphic design, limited palette, dynamic layout, cover art", "text, watermark, letters"),
]

export const STYLE_PRESET_MAP: Record<string, StylePreset> =
  Object.fromEntries(STYLE_PRESETS.map((style) => [style.slug, style]))

/** 見本モデル（イラスト・セミリアル・リアルの代表） */
export type StyleGalleryModel = {
  /** URL・画像パスに使う短い名前 */
  id: "illust" | "semi" | "real"
  ja: string
  en: string
  /** 公式モデルのファイル名の先頭（representative-models.ts と同じ） */
  modelName: string
  qualityPrompt: string
  negativePrompt: string
}

export const STYLE_GALLERY_MODELS: StyleGalleryModel[] = [
  {
    id: "illust",
    ja: "イラスト",
    en: "Illustration",
    modelName: "pieBlueberry_v2",
    qualityPrompt: "masterpiece, best quality, amazing quality, very aesthetic",
    negativePrompt:
      "worst quality, low quality, bad anatomy, bad hands, watermark, nsfw",
  },
  {
    id: "semi",
    ja: "セミリアル",
    en: "Semi-real",
    modelName: "semiRealMM_v5",
    qualityPrompt:
      "masterpiece, best quality, amazing quality, very aesthetic, semi-realistic",
    negativePrompt:
      "worst quality, low quality, bad anatomy, bad hands, watermark, nsfw",
  },
  {
    id: "real",
    ja: "リアル",
    en: "Real",
    modelName: "beretMixReal_v120VAE",
    qualityPrompt:
      "masterpiece, best quality, amazing quality, very aesthetic",
    negativePrompt:
      "worst quality, low quality, bad anatomy, bad hands, watermark, nsfw",
  },
]

/** 全スタイル共通の被写体（見本画像と同じ） */
export const STYLE_GALLERY_SUBJECT =
  "1girl, adult woman, long brown hair, white knit sweater, long skirt, standing in a living room, sofa, window, looking at viewer, smile"

export const STYLE_GALLERY_SEED = 20261202

export const STYLE_GALLERY_IMAGE_BASE = "https://assets.aipictors.com/style-gallery"

export const styleImageUrl = (modelId: string, slug: string) =>
  `${STYLE_GALLERY_IMAGE_BASE}/${modelId}/${slug}.webp`

/** 「このスタイルで生成」で入れるプロンプト（品質タグ＋スタイルのタグ） */
export const buildStylePrompt = (style: StylePreset, model: StyleGalleryModel) =>
  `${model.qualityPrompt}, ${style.tags}`

export const buildStyleNegative = (style: StylePreset, model: StyleGalleryModel) =>
  style.negative
    ? `${model.negativePrompt}, ${style.negative}`
    : model.negativePrompt
