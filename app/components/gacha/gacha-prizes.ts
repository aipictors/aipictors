// scripts/gacha/build-gacha-prizes.mjs で書き出したファイル。手で直さず、枠の定義を直して書き出し直す
import type { GachaRarity } from "~/components/gacha/gacha-direction"

export type GachaPrizeKind = "ICON_FRAME" | "HEADER_FRAME"

export type GachaPrize = {
  id: string
  kind: GachaPrizeKind
  slug: string
  rarity: GachaRarity
  name: string
  description: string
  imageUrl: string
  /** false: 作ってあるが、いまのガチャには入れない */
  inPool: boolean
}

export const GACHA_PRIZES: readonly GachaPrize[] = [
  {
    "id": "icon:gacha-uur-aurora",
    "kind": "ICON_FRAME",
    "slug": "gacha-uur-aurora",
    "rarity": "UUR",
    "name": "極光の帳",
    "description": "ゆらめく極光のカーテンと星をめぐらせた七彩の輪、光の結晶",
    "imageUrl": "/avatar-frames/deco/gacha-uur-aurora.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-uur-crimson-rose",
    "kind": "ICON_FRAME",
    "slug": "gacha-uur-crimson-rose",
    "rarity": "UUR",
    "name": "紅薔薇の金冠",
    "description": "深紅の輪に咲く薔薇と金の月桂樹、舞い散る花びらと百合の紋章",
    "imageUrl": "/avatar-frames/deco/gacha-uur-crimson-rose.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-uur-glacier",
    "kind": "ICON_FRAME",
    "slug": "gacha-uur-glacier",
    "rarity": "UUR",
    "name": "蒼氷の結晶陣",
    "description": "輪から突きだす氷の結晶と、回る雪の結晶、蒼玉を敷いた氷の輪",
    "imageUrl": "/avatar-frames/deco/gacha-uur-glacier.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-uur-obsidian",
    "kind": "ICON_FRAME",
    "slug": "gacha-uur-obsidian",
    "rarity": "UUR",
    "name": "黒曜の金環",
    "description": "金の唐草を刻んだ黒曜の輪と、燃えあがる金の炎、黒いダイヤの日輪",
    "imageUrl": "/avatar-frames/deco/gacha-uur-obsidian.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-uur-stellar",
    "kind": "ICON_FRAME",
    "slug": "gacha-uur-stellar",
    "rarity": "UUR",
    "name": "天穹の白金星",
    "description": "ダイヤを敷きつめた白金の二重の輪と、てっぺんで回る白金の八芒星",
    "imageUrl": "/avatar-frames/deco/gacha-uur-stellar.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ur-kyubi",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ur-kyubi",
    "rarity": "UR",
    "name": "九尾の白狐",
    "description": "角にのぞく九本の尾と狐の面、ふちを流れる狐火",
    "imageUrl": "/header-frames/gacha-ur-kyubi.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ur-pictor-rainbow",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ur-pictor-rainbow",
    "rarity": "UR",
    "name": "きらめくぴくたーちゃん",
    "description": "虹色のふちと紙吹雪、右下にふたりのぴくたーちゃん",
    "imageUrl": "/header-frames/gacha-ur-pictor-rainbow.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ur-star-crown",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ur-star-crown",
    "rarity": "UR",
    "name": "星海の王冠",
    "description": "星雲の流れるふちに、角の惑星と小さな白金の王冠",
    "imageUrl": "/header-frames/gacha-ur-star-crown.pc.webp",
    "inPool": true
  },
  {
    "id": "header:loyalty-crown",
    "kind": "HEADER_FRAME",
    "slug": "loyalty-crown",
    "rarity": "UR",
    "name": "継続の金冠",
    "description": "継続 12 か月の記念。宝石の金のふちに、月桂冠と金の王冠",
    "imageUrl": "/header-frames/loyalty-crown.pc.webp",
    "inPool": false
  },
  {
    "id": "header:loyalty-rainbow",
    "kind": "HEADER_FRAME",
    "slug": "loyalty-rainbow",
    "rarity": "UR",
    "name": "継続の虹冠",
    "description": "継続 36 か月の記念。虹色の宝石のふちに、金の月桂冠と王冠",
    "imageUrl": "/header-frames/loyalty-rainbow.pc.webp",
    "inPool": false
  },
  {
    "id": "header:loyalty-star",
    "kind": "HEADER_FRAME",
    "slug": "loyalty-star",
    "rarity": "UR",
    "name": "継続の星冠",
    "description": "継続 24 か月の記念。白金と蒼玉のふちに、白金の月桂冠と王冠",
    "imageUrl": "/header-frames/loyalty-star.pc.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ur-kyubi",
    "kind": "ICON_FRAME",
    "slug": "gacha-ur-kyubi",
    "rarity": "UR",
    "name": "九尾の白狐",
    "description": "虹に染まる九本の尾と狐耳、めぐる狐火",
    "imageUrl": "/avatar-frames/deco/gacha-ur-kyubi.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ur-lotus",
    "kind": "ICON_FRAME",
    "slug": "gacha-ur-lotus",
    "rarity": "UR",
    "name": "七彩の蓮華",
    "description": "七色に移ろう蓮の花びらと回る曼荼羅",
    "imageUrl": "/avatar-frames/deco/gacha-ur-lotus.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ur-pictor-rainbow",
    "kind": "ICON_FRAME",
    "slug": "gacha-ur-pictor-rainbow",
    "rarity": "UR",
    "name": "きらめくぴくたーちゃん",
    "description": "虹色の輪と星、ふたりのぴくたーちゃん",
    "imageUrl": "/avatar-frames/deco/gacha-ur-pictor-rainbow.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ur-prism-seraph",
    "kind": "ICON_FRAME",
    "slug": "gacha-ur-prism-seraph",
    "rarity": "UR",
    "name": "虹翼の熾天使",
    "description": "虹色に移ろう翼と光の輪、七色の宝石",
    "imageUrl": "/avatar-frames/deco/gacha-ur-prism-seraph.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ur-star-crown",
    "kind": "ICON_FRAME",
    "slug": "gacha-ur-star-crown",
    "rarity": "UR",
    "name": "星海の王冠",
    "description": "めぐる惑星と星雲の輪、白金の王冠",
    "imageUrl": "/avatar-frames/deco/gacha-ur-star-crown.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ssr-armillary",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ssr-armillary",
    "rarity": "SSR",
    "name": "金の天球儀",
    "description": "角の小さな金の天球儀と太陽、目盛りのふち",
    "imageUrl": "/header-frames/gacha-ssr-armillary.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ssr-makie",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ssr-makie",
    "rarity": "SSR",
    "name": "金蒔絵の夜桜",
    "description": "漆黒と金のふちに、角の小さな夜桜の枝と満月",
    "imageUrl": "/header-frames/gacha-ssr-makie.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-ssr-pictor-love",
    "kind": "HEADER_FRAME",
    "slug": "gacha-ssr-pictor-love",
    "rarity": "SSR",
    "name": "ぴくたーちゃんのだいすき",
    "description": "ローズゴールドのハートのふちと、右下のぴくたーちゃん",
    "imageUrl": "/header-frames/gacha-ssr-pictor-love.pc.webp",
    "inPool": true
  },
  {
    "id": "header:loyalty-laurel",
    "kind": "HEADER_FRAME",
    "slug": "loyalty-laurel",
    "rarity": "SSR",
    "name": "継続の月桂樹",
    "description": "継続 2 か月の記念。金のふちに月桂樹の枝と赤いリボン",
    "imageUrl": "/header-frames/loyalty-laurel.pc.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ssr-armillary",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-armillary",
    "rarity": "SSR",
    "name": "金の天球儀",
    "description": "回る金の円環と星座の目盛り、てっぺんの太陽",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-armillary.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ssr-clockwork",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-clockwork",
    "rarity": "SSR",
    "name": "時計仕掛けの金環",
    "description": "回る歯車と時計の文字盤、四色の宝石",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-clockwork.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ssr-glass-butterfly",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-glass-butterfly",
    "rarity": "SSR",
    "name": "硝子の蝶",
    "description": "透きとおる蝶が舞う、白金と虹色の輪",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-glass-butterfly.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ssr-ice-queen",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-ice-queen",
    "rarity": "SSR",
    "name": "氷晶の女王冠",
    "description": "氷の結晶と白金の王冠、雪とオーロラ",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-ice-queen.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ssr-makie",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-makie",
    "rarity": "SSR",
    "name": "金蒔絵の夜桜",
    "description": "漆黒の輪に金の桜、満月と舞う花びら",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-makie.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ssr-necklace",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-necklace",
    "rarity": "SSR",
    "name": "宝石の首飾り",
    "description": "金の鎖に四色の宝石、ルビーと真珠のペンダント",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-necklace.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ssr-pearl-sea",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-pearl-sea",
    "rarity": "SSR",
    "name": "深海の真珠",
    "description": "真珠と貝殻、ゆれる海藻と立ちのぼる泡",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-pearl-sea.webp",
    "inPool": false
  },
  {
    "id": "icon:gacha-ssr-pictor-love",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-pictor-love",
    "rarity": "SSR",
    "name": "ぴくたーちゃんのだいすき",
    "description": "ハートを抱くぴくたーちゃんと、ローズゴールドのハートの輪",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-pictor-love.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-ssr-sun-moon",
    "kind": "ICON_FRAME",
    "slug": "gacha-ssr-sun-moon",
    "rarity": "SSR",
    "name": "日輪と月輪",
    "description": "金の太陽と銀の月、半分ずつの金銀の輪",
    "imageUrl": "/avatar-frames/deco/gacha-ssr-sun-moon.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-sr-aurora",
    "kind": "HEADER_FRAME",
    "slug": "gacha-sr-aurora",
    "rarity": "SR",
    "name": "オーロラ",
    "description": "夜色のふちを流れるオーロラの光と小さな星",
    "imageUrl": "/header-frames/gacha-sr-aurora.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-sr-fireworks",
    "kind": "HEADER_FRAME",
    "slug": "gacha-sr-fireworks",
    "rarity": "SR",
    "name": "夜空の花火",
    "description": "夜色のふちの上で次々ひらく小さな花火",
    "imageUrl": "/header-frames/gacha-sr-fireworks.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-sr-pictor-paint",
    "kind": "HEADER_FRAME",
    "slug": "gacha-sr-pictor-paint",
    "rarity": "SR",
    "name": "ぴくたーちゃんのお絵かき",
    "description": "絵の具で描いたふちとパレット、右下で手をふるぴくたーちゃん",
    "imageUrl": "/header-frames/gacha-sr-pictor-paint.pc.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-amethyst",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-amethyst",
    "rarity": "SR",
    "name": "紫水晶の結晶",
    "description": "銀の輪から伸びるアメジストの結晶",
    "imageUrl": "/avatar-frames/deco/gacha-sr-amethyst.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-aurora",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-aurora",
    "rarity": "SR",
    "name": "オーロラ",
    "description": "夜色の輪のまわりに揺れるオーロラ",
    "imageUrl": "/avatar-frames/deco/gacha-sr-aurora.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-circuit",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-circuit",
    "rarity": "SR",
    "name": "電脳回路",
    "description": "回路を走る水色と桃色の光",
    "imageUrl": "/avatar-frames/deco/gacha-sr-circuit.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-constellation",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-constellation",
    "rarity": "SR",
    "name": "星座の輪",
    "description": "夜空の輪をめぐる金の星座",
    "imageUrl": "/avatar-frames/deco/gacha-sr-constellation.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-crystal-drops",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-crystal-drops",
    "rarity": "SR",
    "name": "クリスタルの雫",
    "description": "銀の輪から下がる、光るクリスタルの雫",
    "imageUrl": "/avatar-frames/deco/gacha-sr-crystal-drops.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-fireworks",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-fireworks",
    "rarity": "SR",
    "name": "夜空の花火",
    "description": "夜色の輪のまわりに次々ひらく花火",
    "imageUrl": "/avatar-frames/deco/gacha-sr-fireworks.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-jellyfish",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-jellyfish",
    "rarity": "SR",
    "name": "夜光くらげ",
    "description": "深い海の輪をただよう光るくらげ",
    "imageUrl": "/avatar-frames/deco/gacha-sr-jellyfish.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-lanterns",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-lanterns",
    "rarity": "SR",
    "name": "夏祭りの提灯",
    "description": "夜空の輪に灯る提灯と蛍",
    "imageUrl": "/avatar-frames/deco/gacha-sr-lanterns.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-mizuhiki",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-mizuhiki",
    "rarity": "SR",
    "name": "紅白の水引",
    "description": "紅・金・白の水引を編んだ輪と、てっぺんの結び",
    "imageUrl": "/avatar-frames/deco/gacha-sr-mizuhiki.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-pictor-paint",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-pictor-paint",
    "rarity": "SR",
    "name": "ぴくたーちゃんのお絵かき",
    "description": "絵の具で描いた輪と筆、手をふるぴくたーちゃん",
    "imageUrl": "/avatar-frames/deco/gacha-sr-pictor-paint.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-sr-stained-glass",
    "kind": "ICON_FRAME",
    "slug": "gacha-sr-stained-glass",
    "rarity": "SR",
    "name": "ステンドグラス",
    "description": "光が移ろう七色のステンドグラス",
    "imageUrl": "/avatar-frames/deco/gacha-sr-stained-glass.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-r-bows",
    "kind": "HEADER_FRAME",
    "slug": "gacha-r-bows",
    "rarity": "R",
    "name": "リボン結び",
    "description": "四隅に四色のリボンを結んだ細いふち",
    "imageUrl": "/header-frames/gacha-r-bows.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-r-hydrangea",
    "kind": "HEADER_FRAME",
    "slug": "gacha-r-hydrangea",
    "rarity": "R",
    "name": "雨上がりのあじさい",
    "description": "角に咲く青と桃色のあじさいと、落ちる雨つぶ",
    "imageUrl": "/header-frames/gacha-r-hydrangea.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-r-silver-moon",
    "kind": "HEADER_FRAME",
    "slug": "gacha-r-silver-moon",
    "rarity": "R",
    "name": "銀の三日月",
    "description": "細い銀のふちに、右上の小さな三日月と星",
    "imageUrl": "/header-frames/gacha-r-silver-moon.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-r-strawberry",
    "kind": "HEADER_FRAME",
    "slug": "gacha-r-strawberry",
    "rarity": "R",
    "name": "いちごミルク",
    "description": "ミルク色のふちに、角と上下のいちごと白い花",
    "imageUrl": "/header-frames/gacha-r-strawberry.pc.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-bows",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-bows",
    "rarity": "R",
    "name": "リボン結び",
    "description": "四色のリボンを結んだ細い輪",
    "imageUrl": "/avatar-frames/deco/gacha-r-bows.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-cherry",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-cherry",
    "rarity": "R",
    "name": "さくらんぼ",
    "description": "葉の輪にゆれる、ふたつ並びのさくらんぼ",
    "imageUrl": "/avatar-frames/deco/gacha-r-cherry.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-clover",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-clover",
    "rarity": "R",
    "name": "四つ葉のクローバー",
    "description": "三つ葉の輪のてっぺんに、四つ葉がひとつ",
    "imageUrl": "/avatar-frames/deco/gacha-r-clover.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-ghosts",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-ghosts",
    "rarity": "R",
    "name": "おばけのパレード",
    "description": "かぼちゃのランタンと、輪をめぐる小さなおばけ",
    "imageUrl": "/avatar-frames/deco/gacha-r-ghosts.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-gold-thread",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-gold-thread",
    "rarity": "R",
    "name": "金の細糸と真珠",
    "description": "二本の細い金の糸と、真珠がひと粒",
    "imageUrl": "/avatar-frames/deco/gacha-r-gold-thread.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-hydrangea",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-hydrangea",
    "rarity": "R",
    "name": "雨上がりのあじさい",
    "description": "青と紫のあじさいと、きらめく雨つぶ",
    "imageUrl": "/avatar-frames/deco/gacha-r-hydrangea.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-ladybug",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-ladybug",
    "rarity": "R",
    "name": "てんとう虫のお散歩",
    "description": "葉と花の輪を歩くてんとう虫",
    "imageUrl": "/avatar-frames/deco/gacha-r-ladybug.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-paper-plane",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-paper-plane",
    "rarity": "R",
    "name": "紙飛行機",
    "description": "空色の輪を飛ぶ紙飛行機と雲",
    "imageUrl": "/avatar-frames/deco/gacha-r-paper-plane.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-rainbow-drops",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-rainbow-drops",
    "rarity": "R",
    "name": "虹のしずく",
    "description": "輪をめぐる七色のしずく",
    "imageUrl": "/avatar-frames/deco/gacha-r-rainbow-drops.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-shooting-star",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-shooting-star",
    "rarity": "R",
    "name": "流れ星",
    "description": "尾を引いて輪をめぐる三つの流れ星",
    "imageUrl": "/avatar-frames/deco/gacha-r-shooting-star.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-silver-moon",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-silver-moon",
    "rarity": "R",
    "name": "銀の三日月",
    "description": "細い銀の輪に、三日月と小さな星",
    "imageUrl": "/avatar-frames/deco/gacha-r-silver-moon.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-strawberry",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-strawberry",
    "rarity": "R",
    "name": "いちごミルク",
    "description": "ミルク色の輪にゆれるいちごと白い花",
    "imageUrl": "/avatar-frames/deco/gacha-r-strawberry.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-r-sunflower",
    "kind": "ICON_FRAME",
    "slug": "gacha-r-sunflower",
    "rarity": "R",
    "name": "ひまわり",
    "description": "葉の輪に咲くひまわり",
    "imageUrl": "/avatar-frames/deco/gacha-r-sunflower.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-n-cloud",
    "kind": "HEADER_FRAME",
    "slug": "gacha-n-cloud",
    "rarity": "N",
    "name": "ふわふわ雲",
    "description": "もこもこの白い雲でできたふち",
    "imageUrl": "/header-frames/gacha-n-cloud.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-n-hairline",
    "kind": "HEADER_FRAME",
    "slug": "gacha-n-hairline",
    "rarity": "N",
    "name": "ほそ線リング",
    "description": "白い細い二重線と、ふちをゆっくりめぐる小さな粒",
    "imageUrl": "/header-frames/gacha-n-hairline.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-n-heart-dots",
    "kind": "HEADER_FRAME",
    "slug": "gacha-n-heart-dots",
    "rarity": "N",
    "name": "ハートの点線",
    "description": "白いふちにピンクの点線と、角と上下のハート",
    "imageUrl": "/header-frames/gacha-n-heart-dots.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-n-one-star",
    "kind": "HEADER_FRAME",
    "slug": "gacha-n-one-star",
    "rarity": "N",
    "name": "ひとつ星",
    "description": "細い金のふちに、小さな星がひとつ",
    "imageUrl": "/header-frames/gacha-n-one-star.pc.webp",
    "inPool": true
  },
  {
    "id": "header:gacha-n-stitch",
    "kind": "HEADER_FRAME",
    "slug": "gacha-n-stitch",
    "rarity": "N",
    "name": "星のステッチ",
    "description": "ステッチの入った布のふちと、上の真ん中の星",
    "imageUrl": "/header-frames/gacha-n-stitch.pc.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-candy",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-candy",
    "rarity": "N",
    "name": "キャンディストライプ",
    "description": "赤と水色のしましまが回る輪",
    "imageUrl": "/avatar-frames/deco/gacha-n-candy.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-cloud",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-cloud",
    "rarity": "N",
    "name": "ふわふわ雲",
    "description": "もこもこの白い雲でできた輪",
    "imageUrl": "/avatar-frames/deco/gacha-n-cloud.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-crayon",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-crayon",
    "rarity": "N",
    "name": "クレヨンの輪",
    "description": "六色のクレヨンでぐるぐる描いた輪",
    "imageUrl": "/avatar-frames/deco/gacha-n-crayon.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-dots",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-dots",
    "rarity": "N",
    "name": "水玉リング",
    "description": "パステルの輪にめぐる白い水玉",
    "imageUrl": "/avatar-frames/deco/gacha-n-dots.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-gingham",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-gingham",
    "rarity": "N",
    "name": "ギンガムチェック",
    "description": "ピンクのチェックの輪と、てっぺんのリボン",
    "imageUrl": "/avatar-frames/deco/gacha-n-gingham.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-hairline",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-hairline",
    "rarity": "N",
    "name": "ほそ線リング",
    "description": "白い細い二重線と、ゆっくりめぐる小さな粒",
    "imageUrl": "/avatar-frames/deco/gacha-n-hairline.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-heart-dots",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-heart-dots",
    "rarity": "N",
    "name": "ハートの点線",
    "description": "白い輪にピンクの点線と、四つのハート",
    "imageUrl": "/avatar-frames/deco/gacha-n-heart-dots.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-lemon",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-lemon",
    "rarity": "N",
    "name": "レモンソーダ",
    "description": "ソーダ色の輪をめぐる輪切りのレモンと泡",
    "imageUrl": "/avatar-frames/deco/gacha-n-lemon.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-mint-choco",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-mint-choco",
    "rarity": "N",
    "name": "チョコミント",
    "description": "ミント色の輪にチョコチップと、とろけるチョコ",
    "imageUrl": "/avatar-frames/deco/gacha-n-mint-choco.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-one-star",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-one-star",
    "rarity": "N",
    "name": "ひとつ星",
    "description": "細い金の輪に、小さな星がひとつ",
    "imageUrl": "/avatar-frames/deco/gacha-n-one-star.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-pencil",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-pencil",
    "rarity": "N",
    "name": "えんぴつの線",
    "description": "えんぴつで描いた手描きの輪と、小さなえんぴつ",
    "imageUrl": "/avatar-frames/deco/gacha-n-pencil.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-soap-bubbles",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-soap-bubbles",
    "rarity": "N",
    "name": "シャボン玉",
    "description": "パステルの輪をめぐるシャボン玉",
    "imageUrl": "/avatar-frames/deco/gacha-n-soap-bubbles.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-sprig",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-sprig",
    "rarity": "N",
    "name": "若葉の小枝",
    "description": "生成りの細い輪に、ゆれる若葉の小枝",
    "imageUrl": "/avatar-frames/deco/gacha-n-sprig.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-stardust",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-stardust",
    "rarity": "N",
    "name": "星くずリング",
    "description": "夜色の輪に小さな星",
    "imageUrl": "/avatar-frames/deco/gacha-n-stardust.webp",
    "inPool": true
  },
  {
    "id": "icon:gacha-n-stitch",
    "kind": "ICON_FRAME",
    "slug": "gacha-n-stitch",
    "rarity": "N",
    "name": "星のステッチ",
    "description": "ステッチの入った布の輪と、てっぺんの星",
    "imageUrl": "/avatar-frames/deco/gacha-n-stitch.webp",
    "inPool": true
  }
]
