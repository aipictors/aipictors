import { config } from "~/config"
import { USER_MODEL_PLAN_LIMITS } from "~/lib/user-models/constants"
import { getAlbumWorksLimit } from "~/utils/album-work-limit"
import { getVideoUploadLimits } from "~/utils/video-upload-limit"

export type PlanKey = "FREE" | "LITE" | "STANDARD" | "PREMIUM"

export const PLAN_KEYS: PlanKey[] = ["FREE", "LITE", "STANDARD", "PREMIUM"]

/**
 * 生成1枚あたりのコイン（表示用）
 */
export const GENERATION_COIN_COST = {
  standard: 10,
  highResolution: 20,
  imageToImage: 50,
  nanoBanana: 50,
  nanoBanana2: 100,
} as const

/**
 * 毎日のフリーコインで作れる Gemini Nano Banana の週の枚数（aipictors-api の gemini-allowance と同じ）
 * Nano Banana 2 はこの半分。超えた分はプレミアムコインで作れる
 */
const GEMINI_WEEKLY_IMAGES = {
  FREE: 0,
  LITE: 5,
  STANDARD: 20,
  PREMIUM: 40,
} as const

/**
 * そのプランで選べるアイコン枠の数（サブスクの枠。core の user_avatar_frames で price_coins が null のもの）
 * ライトの枠 18（うちプラン限定 2）、スタンダード限定 2、プレミアム限定 3。上のプランは下のプランの枠も使える
 */
const AVATAR_FRAME_COUNTS = {
  FREE: 0,
  LITE: 18,
  STANDARD: 20,
  PREMIUM: 23,
} as const

/**
 * 動画生成の毎月の無料枠（本。1 本 = 標準画質・5 秒）と 1 日の本数（aipictors-api の video-generation-config.ts の VIDEO_PLAN_LIMITS と同じ）
 * 無料枠を超えた分・長い動画・高画質はプレミアムコインで作れる（無料プランも）
 */
const VIDEO_GENERATION = {
  FREE: { freePerMonth: 0, perDay: 5 },
  LITE: { freePerMonth: 3, perDay: 10 },
  STANDARD: { freePerMonth: 10, perDay: 20 },
  PREMIUM: { freePerMonth: 25, perDay: 30 },
} as const

/**
 * LoRA の学習の毎月の無料枠（回。aipictors-api の lora-training の LORA_TRAINING_FREE_SLOTS_BY_PLAN と同じ）
 * 学習できるのは有料プランだけ。無料枠を超えた分は 1 回 450 コイン（定価 500 の 1 割引き）
 */
const LORA_TRAINING_FREE_PER_MONTH = {
  FREE: 0,
  LITE: 1,
  STANDARD: 2,
  PREMIUM: 2,
} as const

export const LORA_TRAINING_PAID_PLAN_COINS = 450

/**
 * 画像から生成・部分修正（img2img・インペイント）を合わせた 1 日の回数。日本時間の 0 時に戻る
 * aipictors-system の create-image-generation-task.ts の dailyImageEditLimit と同じ。null は制限なし
 */
export const IMAGE_EDIT_DAILY_LIMIT = {
  FREE: 3,
  LITE: 5,
  STANDARD: null,
  PREMIUM: null,
} as const

const configKey = {
  FREE: "free",
  LITE: "lite",
  STANDARD: "standard",
  PREMIUM: "premium",
} as const

const planName = {
  FREE: "無料",
  LITE: "ライト",
  STANDARD: "スタンダード",
  PREMIUM: "プレミアム",
} as const

const planEnName = {
  FREE: "Free",
  LITE: "Lite",
  STANDARD: "Standard",
  PREMIUM: "Premium",
} as const

const planPrice = {
  FREE: 0,
  LITE: 480,
  STANDARD: 1980,
  PREMIUM: 3980,
} as const

/**
 * 年払いの料金（月額の 10 か月分 = 2 か月分おトク。aipictors-api の pricing.ts と同じ）
 */
const planYearlyPrice = {
  FREE: 0,
  LITE: 4800,
  STANDARD: 19800,
  PREMIUM: 39800,
} as const

export type BillingInterval = "month" | "year"

/**
 * プランごとの特典（表示用）
 * 数値は config.passFeature などから取り、サーバーの判定は変えない
 */
export function getPlanSpec(plan: PlanKey) {
  const key = configKey[plan]
  const isPaid = plan !== "FREE"
  const isStandardOrAbove = plan === "STANDARD" || plan === "PREMIUM"
  const dailyImages = config.passFeature.imageGenerationsCount[key]

  return {
    plan,
    name: planName[plan],
    enName: planEnName[plan],
    price: planPrice[plan],
    yearlyPrice: planYearlyPrice[plan],
    /**
     * 通常生成で1回に作られる枚数
     */
    imagesPerRequest: isPaid ? 4 : 1,
    /**
     * 通常生成での1日の目安
     */
    dailyImages,
    /**
     * 毎日もらえるフリーコイン
     */
    dailyFreeCoins: dailyImages * GENERATION_COIN_COST.standard,
    concurrentTasks: config.passFeature.imageGenerationTasksCount[key],
    loraModels: config.passFeature.imageGenerationLoraModelsCount[key],
    favoriteHistories: config.passFeature.imageGenerationHistoriesCount[key],
    /**
     * 毎月登録できるモデルの合計サイズ（GB、個数は無制限）
     */
    modelSlots: USER_MODEL_PLAN_LIMITS[plan],
    imageToImage: isPaid,
    /**
     * 画像から生成・部分修正を合わせた 1 日の回数（null は制限なし）
     */
    imageEditDailyLimit: IMAGE_EDIT_DAILY_LIMIT[plan],
    nanoBanana: isPaid,
    geminiWeeklyImages: GEMINI_WEEKLY_IMAGES[plan],
    nanoBanana2: isStandardOrAbove,
    fastMode: isStandardOrAbove,
    /**
     * 生成の順番（スタンダード以上 → ライト → 無料。aipictors-system の pass.priority と生成ワーカーの queue-policy）
     */
    queueOrder: isStandardOrAbove
      ? ("first" as const)
      : isPaid
        ? ("ahead" as const)
        : ("normal" as const),
    reservation: isStandardOrAbove,
    noAdvertisement: config.passFeature.noAdvertisement[key],
    badge: config.passFeature.badge[key],
    avatarFrames: AVATAR_FRAME_COUNTS[plan],
    /**
     * 動くアイコン・ヘッダー（GIF・APNG・アニメーション WebP）。サーバーの updateUserProfile で確かめる。
     * やめるとプロフィールでは 1 コマ目の静止画になる（ファイルは残る）
     */
    animatedProfileImage: isPaid,
    video: getVideoUploadLimits(isPaid ? plan : null),
    /**
     * 動画生成（毎月の無料枠と 1 日の本数）
     */
    videoGeneration: VIDEO_GENERATION[plan],
    /**
     * LoRA の学習（有料プランだけ）。毎月の無料枠（回）
     */
    loraTraining: isPaid,
    loraTrainingFreePerMonth: LORA_TRAINING_FREE_PER_MONTH[plan],
    /**
     * AI画像修正（Gemini で気になるところだけ描き直す。ライト以上）
     */
    aiImageModification: isPaid,
    /**
     * シリーズ 1 つに入れられる作品の数
     */
    albumWorksLimit: getAlbumWorksLimit(isPaid ? plan : null),
  }
}

export type PlanSpec = ReturnType<typeof getPlanSpec>
