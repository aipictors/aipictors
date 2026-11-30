// scripts/gacha/build-gacha-prizes.mjs で書き出したファイル。手で直さず、枠の定義を直して書き出し直す
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"

/** 景品の名前・説明の訳の元（キーは GachaPrize の id。表示は gacha-prize-text.ts） */
export const GACHA_PRIZE_MESSAGES: Record<
  string,
  { name: MessageDescriptor; description: MessageDescriptor }
> = {
  "icon:gacha-uur-aurora": {
    name: msg({ message: "極光の帳", context: "gacha-prize" }),
    description: msg({
      message: "ゆらめく極光のカーテンと星をめぐらせた七彩の輪、光の結晶",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-uur-crimson-rose": {
    name: msg({ message: "紅薔薇の金冠", context: "gacha-prize" }),
    description: msg({
      message: "深紅の輪に咲く薔薇と金の月桂樹、舞い散る花びらと百合の紋章",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-uur-glacier": {
    name: msg({ message: "蒼氷の結晶陣", context: "gacha-prize" }),
    description: msg({
      message: "輪から突きだす氷の結晶と、回る雪の結晶、蒼玉を敷いた氷の輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-uur-obsidian": {
    name: msg({ message: "黒曜の金環", context: "gacha-prize" }),
    description: msg({
      message: "金の唐草を刻んだ黒曜の輪と、燃えあがる金の炎、黒いダイヤの日輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-uur-stellar": {
    name: msg({ message: "天穹の白金星", context: "gacha-prize" }),
    description: msg({
      message: "ダイヤを敷きつめた白金の二重の輪と、てっぺんで回る白金の八芒星",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ur-kyubi": {
    name: msg({ message: "九尾の白狐", context: "gacha-prize" }),
    description: msg({
      message: "角にのぞく九本の尾と狐の面、ふちを流れる狐火",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ur-pictor-rainbow": {
    name: msg({ message: "きらめくぴくたーちゃん", context: "gacha-prize" }),
    description: msg({
      message: "虹色のふちと紙吹雪、右下にふたりのぴくたーちゃん",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ur-star-crown": {
    name: msg({ message: "星海の王冠", context: "gacha-prize" }),
    description: msg({
      message: "星雲の流れるふちに、角の惑星と小さな白金の王冠",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ur-kyubi": {
    name: msg({ message: "九尾の白狐", context: "gacha-prize" }),
    description: msg({
      message: "虹に染まる九本の尾と狐耳、めぐる狐火",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ur-lotus": {
    name: msg({ message: "七彩の蓮華", context: "gacha-prize" }),
    description: msg({
      message: "七色に移ろう蓮の花びらと回る曼荼羅",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ur-pictor-rainbow": {
    name: msg({ message: "きらめくぴくたーちゃん", context: "gacha-prize" }),
    description: msg({
      message: "虹色の輪と星、ふたりのぴくたーちゃん",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ur-prism-seraph": {
    name: msg({ message: "虹翼の熾天使", context: "gacha-prize" }),
    description: msg({
      message: "虹色に移ろう翼と光の輪、七色の宝石",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ur-star-crown": {
    name: msg({ message: "星海の王冠", context: "gacha-prize" }),
    description: msg({
      message: "めぐる惑星と星雲の輪、白金の王冠",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ssr-armillary": {
    name: msg({ message: "金の天球儀", context: "gacha-prize" }),
    description: msg({
      message: "角の小さな金の天球儀と太陽、目盛りのふち",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ssr-makie": {
    name: msg({ message: "金蒔絵の夜桜", context: "gacha-prize" }),
    description: msg({
      message: "漆黒と金のふちに、角の小さな夜桜の枝と満月",
      context: "gacha-prize",
    }),
  },
  "header:gacha-ssr-pictor-love": {
    name: msg({ message: "ぴくたーちゃんのだいすき", context: "gacha-prize" }),
    description: msg({
      message: "ローズゴールドのハートのふちと、右下のぴくたーちゃん",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-armillary": {
    name: msg({ message: "金の天球儀", context: "gacha-prize" }),
    description: msg({
      message: "回る金の円環と星座の目盛り、てっぺんの太陽",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-clockwork": {
    name: msg({ message: "時計仕掛けの金環", context: "gacha-prize" }),
    description: msg({
      message: "回る歯車と時計の文字盤、四色の宝石",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-glass-butterfly": {
    name: msg({ message: "硝子の蝶", context: "gacha-prize" }),
    description: msg({
      message: "透きとおる蝶が舞う、白金と虹色の輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-ice-queen": {
    name: msg({ message: "氷晶の女王冠", context: "gacha-prize" }),
    description: msg({
      message: "氷の結晶と白金の王冠、雪とオーロラ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-makie": {
    name: msg({ message: "金蒔絵の夜桜", context: "gacha-prize" }),
    description: msg({
      message: "漆黒の輪に金の桜、満月と舞う花びら",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-necklace": {
    name: msg({ message: "宝石の首飾り", context: "gacha-prize" }),
    description: msg({
      message: "金の鎖に四色の宝石、ルビーと真珠のペンダント",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-pearl-sea": {
    name: msg({ message: "深海の真珠", context: "gacha-prize" }),
    description: msg({
      message: "真珠と貝殻、ゆれる海藻と立ちのぼる泡",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-pictor-love": {
    name: msg({ message: "ぴくたーちゃんのだいすき", context: "gacha-prize" }),
    description: msg({
      message: "ハートを抱くぴくたーちゃんと、ローズゴールドのハートの輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-ssr-sun-moon": {
    name: msg({ message: "日輪と月輪", context: "gacha-prize" }),
    description: msg({
      message: "金の太陽と銀の月、半分ずつの金銀の輪",
      context: "gacha-prize",
    }),
  },
  "header:gacha-sr-aurora": {
    name: msg({ message: "オーロラ", context: "gacha-prize" }),
    description: msg({
      message: "夜色のふちを流れるオーロラの光と小さな星",
      context: "gacha-prize",
    }),
  },
  "header:gacha-sr-fireworks": {
    name: msg({ message: "夜空の花火", context: "gacha-prize" }),
    description: msg({
      message: "夜色のふちの上で次々ひらく小さな花火",
      context: "gacha-prize",
    }),
  },
  "header:gacha-sr-pictor-paint": {
    name: msg({ message: "ぴくたーちゃんのお絵かき", context: "gacha-prize" }),
    description: msg({
      message: "絵の具で描いたふちとパレット、右下で手をふるぴくたーちゃん",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-amethyst": {
    name: msg({ message: "紫水晶の結晶", context: "gacha-prize" }),
    description: msg({
      message: "銀の輪から伸びるアメジストの結晶",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-aurora": {
    name: msg({ message: "オーロラ", context: "gacha-prize" }),
    description: msg({
      message: "夜色の輪のまわりに揺れるオーロラ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-circuit": {
    name: msg({ message: "電脳回路", context: "gacha-prize" }),
    description: msg({
      message: "回路を走る水色と桃色の光",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-constellation": {
    name: msg({ message: "星座の輪", context: "gacha-prize" }),
    description: msg({
      message: "夜空の輪をめぐる金の星座",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-crystal-drops": {
    name: msg({ message: "クリスタルの雫", context: "gacha-prize" }),
    description: msg({
      message: "銀の輪から下がる、光るクリスタルの雫",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-fireworks": {
    name: msg({ message: "夜空の花火", context: "gacha-prize" }),
    description: msg({
      message: "夜色の輪のまわりに次々ひらく花火",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-jellyfish": {
    name: msg({ message: "夜光くらげ", context: "gacha-prize" }),
    description: msg({
      message: "深い海の輪をただよう光るくらげ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-lanterns": {
    name: msg({ message: "夏祭りの提灯", context: "gacha-prize" }),
    description: msg({
      message: "夜空の輪に灯る提灯と蛍",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-mizuhiki": {
    name: msg({ message: "紅白の水引", context: "gacha-prize" }),
    description: msg({
      message: "紅・金・白の水引を編んだ輪と、てっぺんの結び",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-pictor-paint": {
    name: msg({ message: "ぴくたーちゃんのお絵かき", context: "gacha-prize" }),
    description: msg({
      message: "絵の具で描いた輪と筆、手をふるぴくたーちゃん",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-sr-stained-glass": {
    name: msg({ message: "ステンドグラス", context: "gacha-prize" }),
    description: msg({
      message: "光が移ろう七色のステンドグラス",
      context: "gacha-prize",
    }),
  },
  "header:gacha-r-bows": {
    name: msg({ message: "リボン結び", context: "gacha-prize" }),
    description: msg({
      message: "四隅に四色のリボンを結んだ細いふち",
      context: "gacha-prize",
    }),
  },
  "header:gacha-r-hydrangea": {
    name: msg({ message: "雨上がりのあじさい", context: "gacha-prize" }),
    description: msg({
      message: "角に咲く青と桃色のあじさいと、落ちる雨つぶ",
      context: "gacha-prize",
    }),
  },
  "header:gacha-r-silver-moon": {
    name: msg({ message: "銀の三日月", context: "gacha-prize" }),
    description: msg({
      message: "細い銀のふちに、右上の小さな三日月と星",
      context: "gacha-prize",
    }),
  },
  "header:gacha-r-strawberry": {
    name: msg({ message: "いちごミルク", context: "gacha-prize" }),
    description: msg({
      message: "ミルク色のふちに、角と上下のいちごと白い花",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-bows": {
    name: msg({ message: "リボン結び", context: "gacha-prize" }),
    description: msg({
      message: "四色のリボンを結んだ細い輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-cherry": {
    name: msg({ message: "さくらんぼ", context: "gacha-prize" }),
    description: msg({
      message: "葉の輪にゆれる、ふたつ並びのさくらんぼ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-clover": {
    name: msg({ message: "四つ葉のクローバー", context: "gacha-prize" }),
    description: msg({
      message: "三つ葉の輪のてっぺんに、四つ葉がひとつ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-ghosts": {
    name: msg({ message: "おばけのパレード", context: "gacha-prize" }),
    description: msg({
      message: "かぼちゃのランタンと、輪をめぐる小さなおばけ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-gold-thread": {
    name: msg({ message: "金の細糸と真珠", context: "gacha-prize" }),
    description: msg({
      message: "二本の細い金の糸と、真珠がひと粒",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-hydrangea": {
    name: msg({ message: "雨上がりのあじさい", context: "gacha-prize" }),
    description: msg({
      message: "青と紫のあじさいと、きらめく雨つぶ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-ladybug": {
    name: msg({ message: "てんとう虫のお散歩", context: "gacha-prize" }),
    description: msg({
      message: "葉と花の輪を歩くてんとう虫",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-paper-plane": {
    name: msg({ message: "紙飛行機", context: "gacha-prize" }),
    description: msg({
      message: "空色の輪を飛ぶ紙飛行機と雲",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-rainbow-drops": {
    name: msg({ message: "虹のしずく", context: "gacha-prize" }),
    description: msg({
      message: "輪をめぐる七色のしずく",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-shooting-star": {
    name: msg({ message: "流れ星", context: "gacha-prize" }),
    description: msg({
      message: "尾を引いて輪をめぐる三つの流れ星",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-silver-moon": {
    name: msg({ message: "銀の三日月", context: "gacha-prize" }),
    description: msg({
      message: "細い銀の輪に、三日月と小さな星",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-strawberry": {
    name: msg({ message: "いちごミルク", context: "gacha-prize" }),
    description: msg({
      message: "ミルク色の輪にゆれるいちごと白い花",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-r-sunflower": {
    name: msg({ message: "ひまわり", context: "gacha-prize" }),
    description: msg({
      message: "葉の輪に咲くひまわり",
      context: "gacha-prize",
    }),
  },
  "header:gacha-n-cloud": {
    name: msg({ message: "ふわふわ雲", context: "gacha-prize" }),
    description: msg({
      message: "もこもこの白い雲でできたふち",
      context: "gacha-prize",
    }),
  },
  "header:gacha-n-hairline": {
    name: msg({ message: "ほそ線リング", context: "gacha-prize" }),
    description: msg({
      message: "白い細い二重線と、ふちをゆっくりめぐる小さな粒",
      context: "gacha-prize",
    }),
  },
  "header:gacha-n-heart-dots": {
    name: msg({ message: "ハートの点線", context: "gacha-prize" }),
    description: msg({
      message: "白いふちにピンクの点線と、角と上下のハート",
      context: "gacha-prize",
    }),
  },
  "header:gacha-n-one-star": {
    name: msg({ message: "ひとつ星", context: "gacha-prize" }),
    description: msg({
      message: "細い金のふちに、小さな星がひとつ",
      context: "gacha-prize",
    }),
  },
  "header:gacha-n-stitch": {
    name: msg({ message: "星のステッチ", context: "gacha-prize" }),
    description: msg({
      message: "ステッチの入った布のふちと、上の真ん中の星",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-candy": {
    name: msg({ message: "キャンディストライプ", context: "gacha-prize" }),
    description: msg({
      message: "赤と水色のしましまが回る輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-cloud": {
    name: msg({ message: "ふわふわ雲", context: "gacha-prize" }),
    description: msg({
      message: "もこもこの白い雲でできた輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-crayon": {
    name: msg({ message: "クレヨンの輪", context: "gacha-prize" }),
    description: msg({
      message: "六色のクレヨンでぐるぐる描いた輪",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-dots": {
    name: msg({ message: "水玉リング", context: "gacha-prize" }),
    description: msg({
      message: "パステルの輪にめぐる白い水玉",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-gingham": {
    name: msg({ message: "ギンガムチェック", context: "gacha-prize" }),
    description: msg({
      message: "ピンクのチェックの輪と、てっぺんのリボン",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-hairline": {
    name: msg({ message: "ほそ線リング", context: "gacha-prize" }),
    description: msg({
      message: "白い細い二重線と、ゆっくりめぐる小さな粒",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-heart-dots": {
    name: msg({ message: "ハートの点線", context: "gacha-prize" }),
    description: msg({
      message: "白い輪にピンクの点線と、四つのハート",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-lemon": {
    name: msg({ message: "レモンソーダ", context: "gacha-prize" }),
    description: msg({
      message: "ソーダ色の輪をめぐる輪切りのレモンと泡",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-mint-choco": {
    name: msg({ message: "チョコミント", context: "gacha-prize" }),
    description: msg({
      message: "ミント色の輪にチョコチップと、とろけるチョコ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-one-star": {
    name: msg({ message: "ひとつ星", context: "gacha-prize" }),
    description: msg({
      message: "細い金の輪に、小さな星がひとつ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-pencil": {
    name: msg({ message: "えんぴつの線", context: "gacha-prize" }),
    description: msg({
      message: "えんぴつで描いた手描きの輪と、小さなえんぴつ",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-soap-bubbles": {
    name: msg({ message: "シャボン玉", context: "gacha-prize" }),
    description: msg({
      message: "パステルの輪をめぐるシャボン玉",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-sprig": {
    name: msg({ message: "若葉の小枝", context: "gacha-prize" }),
    description: msg({
      message: "生成りの細い輪に、ゆれる若葉の小枝",
      context: "gacha-prize",
    }),
  },
  "icon:gacha-n-stardust": {
    name: msg({ message: "星くずリング", context: "gacha-prize" }),
    description: msg({ message: "夜色の輪に小さな星", context: "gacha-prize" }),
  },
  "icon:gacha-n-stitch": {
    name: msg({ message: "星のステッチ", context: "gacha-prize" }),
    description: msg({
      message: "ステッチの入った布の輪と、てっぺんの星",
      context: "gacha-prize",
    }),
  },
}
