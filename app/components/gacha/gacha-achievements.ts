/**
 * ガチャの実績。サイトの実績（aipictors-system の achievement-catalog.ts の SPECIALS）と同じキー・ランクにする。
 * 達成の判定はここだけに置き、ガチャの API ができたらサーバーでも同じ関数で判定する
 */
import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  completedGachaSets,
  type GachaCollection,
  ownedPrizeCount,
} from "~/components/gacha/gacha-collection"
import { gachaRarityRank } from "~/components/gacha/gacha-direction"
import type { GachaPrize } from "~/components/gacha/gacha-prizes"

/** 1 ブロンズ / 2 シルバー / 3 ゴールド / 4 プラチナ / 5 ダイヤモンド / 6 レジェンド */
type Tier = 1 | 2 | 3 | 4 | 5 | 6

export type GachaAchievement = {
  key: string
  tier: Tier
  /** lucide のアイコン名（バッジの絵柄） */
  icon: string
  isHidden: boolean
  name: MessageDescriptor
  description: MessageDescriptor
  isUnlocked: (
    collection: GachaCollection,
    pool: readonly GachaPrize[],
  ) => boolean
}

export const GACHA_ACHIEVEMENTS: readonly GachaAchievement[] = [
  {
    key: "special-gacha-first",
    tier: 1,
    icon: "gift",
    isHidden: false,
    name: msg`はじめてのガチャ`,
    description: msg`ガチャを引く`,
    isUnlocked: (c) => c.stats.pulls >= 1,
  },
  {
    key: "special-gacha-ten",
    tier: 1,
    icon: "layers",
    isHidden: false,
    name: msg`10 連デビュー`,
    description: msg`10 連ガチャを引く`,
    isUnlocked: (c) => c.stats.tenPulls >= 1,
  },
  {
    key: "special-gacha-pulls-100",
    tier: 2,
    icon: "dices",
    isHidden: false,
    name: msg`ガチャ好き`,
    description: msg`ガチャを合計 100 回引く`,
    isUnlocked: (c) => c.stats.pulls >= 100,
  },
  {
    key: "special-gacha-pulls-500",
    tier: 4,
    icon: "dices",
    isHidden: false,
    name: msg`ガチャの達人`,
    description: msg`ガチャを合計 500 回引く`,
    isUnlocked: (c) => c.stats.pulls >= 500,
  },
  {
    key: "special-gacha-first-ssr",
    tier: 2,
    icon: "star",
    isHidden: false,
    name: msg`金色の輝き`,
    description: msg`SSR を引く`,
    isUnlocked: (c) => c.stats.rarityCounts.SSR >= 1,
  },
  {
    key: "special-gacha-first-ur",
    tier: 4,
    icon: "sparkles",
    isHidden: false,
    name: msg`虹の向こうへ`,
    description: msg`UR を引く`,
    isUnlocked: (c) => c.stats.rarityCounts.UR >= 1,
  },
  {
    key: "special-gacha-pity",
    tier: 3,
    icon: "shield-check",
    isHidden: false,
    name: msg`天井まで`,
    description: msg`交換 pt で好きな景品と交換する`,
    isUnlocked: (c) => c.stats.pointExchanges >= 1,
  },
  {
    key: "special-gacha-single-ur",
    tier: 5,
    icon: "zap",
    isHidden: true,
    name: msg`奇跡の一枚`,
    description: msg`1 回引きで UR を引く`,
    isUnlocked: (c) => c.stats.singleUrs >= 1,
  },
  {
    key: "special-gacha-double-high",
    tier: 4,
    icon: "flame",
    isHidden: true,
    name: msg`神引き`,
    description: msg`1 回の 10 連で SSR 以上を 2 つ引く`,
    isUnlocked: (c) => c.stats.bestTenHighCount >= 2,
  },
  {
    key: "special-gacha-set",
    tier: 2,
    icon: "link",
    isHidden: false,
    name: msg`おそろいコーデ`,
    description: msg`SR 以上で、同じ名前のアイコン枠とヘッダー枠をそろえる`,
    isUnlocked: (c, pool) =>
      completedGachaSets(c, pool).some(
        (set) => gachaRarityRank(set.icon.rarity) >= gachaRarityRank("SR"),
      ),
  },
  {
    key: "special-gacha-exchange",
    tier: 1,
    icon: "repeat",
    isHidden: false,
    name: msg`かけら職人`,
    description: msg`かぶりでたまったかけらで景品と交換する`,
    isUnlocked: (c) => c.stats.exchanges >= 1,
  },
  {
    key: "special-gacha-collect-half",
    tier: 3,
    icon: "library",
    isHidden: false,
    name: msg`コレクター`,
    description: msg`ガチャの景品を半分そろえる`,
    isUnlocked: (c, pool) =>
      pool.length > 0 && ownedPrizeCount(c, pool) * 2 >= pool.length,
  },
  {
    key: "special-gacha-complete",
    tier: 6,
    icon: "crown",
    isHidden: false,
    name: msg`コンプリート`,
    description: msg`ガチャの景品を全部そろえる`,
    isUnlocked: (c, pool) =>
      pool.length > 0 && ownedPrizeCount(c, pool) === pool.length,
  },
]

/** before のときは未達成で、after で達成したもの */
export const newlyUnlockedGachaAchievements = (
  before: GachaCollection,
  after: GachaCollection,
  pool: readonly GachaPrize[],
) =>
  GACHA_ACHIEVEMENTS.filter(
    (item) => !item.isUnlocked(before, pool) && item.isUnlocked(after, pool),
  )
