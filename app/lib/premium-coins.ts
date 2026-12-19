import { msg } from "@lingui/core/macro"

type PremiumCoinPackageId =
  | "PREMIUM_COINS_100"
  | "PREMIUM_COINS_1000"
  | "PREMIUM_COINS_10000"
  | "PREMIUM_COINS_CUSTOM"

export const PREMIUM_COIN_PACKAGES = {
  PREMIUM_COINS_100: {
    id: "PREMIUM_COINS_100" as const,
    coins: 100,
    bonusCoins: 0,
    totalCoins: 100,
    priceYen: 80,
  },
  PREMIUM_COINS_1000: {
    id: "PREMIUM_COINS_1000" as const,
    coins: 1000,
    bonusCoins: 100,
    totalCoins: 1100,
    priceYen: 800,
  },
  PREMIUM_COINS_10000: {
    id: "PREMIUM_COINS_10000" as const,
    coins: 10000,
    bonusCoins: 1000,
    totalCoins: 11000,
    priceYen: 8000,
  },
} as const

const COIN_PRICE_YEN = 0.8
export const BONUS_THRESHOLD = 1000
export const BONUS_RATE = 0.1
export const MIN_CUSTOM_COINS = 100

export const calcBonusCoins = (coins: number): number => {
  if (coins < BONUS_THRESHOLD) return 0
  return Math.floor(coins * BONUS_RATE)
}

export const calcCustomPriceYen = (coins: number): number => {
  return Math.ceil(coins * COIN_PRICE_YEN)
}

export const parsePremiumCoinPackageId = (
  value: string,
): PremiumCoinPackageId | null => {
  const valid: PremiumCoinPackageId[] = [
    "PREMIUM_COINS_100",
    "PREMIUM_COINS_1000",
    "PREMIUM_COINS_10000",
    "PREMIUM_COINS_CUSTOM",
  ]
  return valid.includes(value as PremiumCoinPackageId)
    ? (value as PremiumCoinPackageId)
    : null
}
/**
 * コイン購入の上乗せ（aipictors-api の /stripe/checkout/premium-coins/offer で判定）
 * - はじめての購入: 買った枚数と同じだけおまけ（最大 1,000 枚）。1 回買ってもらうと 2 回目以降も買われやすいため
 * - プラン加入中: 買った枚数の 20% をおまけ。会員の特典を増やして解約を減らすため
 */
export type PremiumCoinOffer = {
  isFirstPurchase: boolean
  passType: string | null
}

export const FIRST_PURCHASE_BONUS_MAX = 1000
export const MEMBER_BONUS_RATE = 0.2

export const calcOfferBonusCoins = (
  coins: number,
  offer: PremiumCoinOffer | null,
) => {
  if (!offer) return { firstPurchase: 0, member: 0 }
  return {
    firstPurchase: offer.isFirstPurchase
      ? Math.min(Math.max(0, Math.floor(coins)), FIRST_PURCHASE_BONUS_MAX)
      : 0,
    member: offer.passType ? Math.floor(coins * MEMBER_BONUS_RATE) : 0,
  }
}

/**
 * 期間限定のコイン増量（買った枚数に対する割合のおまけ。ほかのおまけに重なる）
 * 4 周年（11/21）の前夜祭: 11/15〜11/20（日本時間）は 20% 増量
 */
export const COIN_CAMPAIGN = {
  id: "4th-anniversary-eve",
  label: msg`4周年前夜祭`,
  rate: 0.2,
  // 日本時間の 11/15 0:00 〜 11/21 0:00
  startAt: Date.UTC(2026, 10, 14, 15),
  endAt: Date.UTC(2026, 10, 20, 15),
  eventPath: "/events/before4th",
} as const

export const isCoinCampaignActive = (now = Date.now()) =>
  now >= COIN_CAMPAIGN.startAt && now < COIN_CAMPAIGN.endAt

export const calcCampaignBonusCoins = (coins: number, now = Date.now()) =>
  isCoinCampaignActive(now)
    ? Math.floor(Math.max(0, Math.floor(coins)) * COIN_CAMPAIGN.rate)
    : 0

/**
 * 期間限定のコインの値引き（払う金額を下げる。おまけの枚数は今までどおり付く）
 * 年末年始コインセール: 12/19〜1/4（日本時間）は全員 10% 引き、プラン加入中はさらに 5% 引き（合わせて 15% 引き）。
 * 15% 引きでも 1 枚 0.68 円で、クリエイター報酬（1 枚 0.5 円）を下回らない
 */
export const COIN_SALE = {
  id: "new-year-2027",
  label: msg`年末年始コインセール`,
  rate: 0.1,
  memberExtraRate: 0.05,
  // 日本時間の 2026/12/19 0:00 〜 2027/1/5 0:00
  startAt: Date.UTC(2026, 11, 18, 15),
  endAt: Date.UTC(2027, 0, 4, 15),
  path: "/coin-sale",
} as const

export const isCoinSaleActive = (now = Date.now()) =>
  now >= COIN_SALE.startAt && now < COIN_SALE.endAt

/** 値引きの割合（0〜1）。期間外は 0 */
export const getCoinSaleRate = (
  passType: string | null | undefined,
  now = Date.now(),
) => {
  if (!isCoinSaleActive(now)) return 0
  return COIN_SALE.rate + (passType ? COIN_SALE.memberExtraRate : 0)
}

/** 値引き後の金額（円未満は切り捨てて、利用者に得な方へ） */
export const calcSalePriceYen = (
  priceYen: number,
  passType: string | null | undefined,
  now = Date.now(),
) => {
  const base = Math.max(0, Math.floor(priceYen))
  const rate = getCoinSaleRate(passType, now)
  if (rate <= 0) return base
  // 0.1 + 0.05 などの小数の誤差で 1 円ずれないよう、百分率の整数で計算する
  return Math.floor((base * (100 - Math.round(rate * 100))) / 100)
}
