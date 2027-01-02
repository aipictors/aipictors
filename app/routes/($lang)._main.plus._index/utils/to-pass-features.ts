import type { I18n } from "@lingui/core"
import { msg, plural } from "@lingui/core/macro"
import type { IntrospectionEnum } from "~/lib/introspection-enum"
import {
  getPlanSpec,
  type PlanSpec,
  IMAGE_EDIT_DAILY_LIMIT,
} from "~/routes/($lang)._main.plus._index/utils/plan-specs"
import { toRetentionPeriodLabel } from "~/routes/($lang).generation._index/utils/generation-retention"

/** どのプランにもある特典（1 回の枚数・毎日のコイン） */
const toBaseFeatures = (spec: PlanSpec, i18n: I18n) => {
  const { imagesPerRequest, dailyFreeCoins, dailyImages } = spec
  return [
    i18n._(
      msg`${plural(imagesPerRequest, { other: `1回の生成で${imagesPerRequest}枚` })}`,
    ),
    i18n._(msg`毎日${dailyFreeCoins}フリーコイン（1日${dailyImages}枚まで）`),
  ]
}

/** 生成画像の保存期間。どのプランなら古い画像が残るかを、選ぶ前に分かるようにする */
const toRetentionFeature = (
  passType: "LITE" | "STANDARD" | "PREMIUM",
  i18n: I18n,
) => {
  const period = toRetentionPeriodLabel(passType, i18n)
  const freePeriod = toRetentionPeriodLabel("FREE", i18n)
  return i18n._(msg`生成画像の保存期間 ${period}（無料は${freePeriod}）`)
}

/**
 * プランの画像生成の特典
 */
export function toPassFeatures(
  passType: IntrospectionEnum<"PassType"> | "FREE",
  i18n: I18n,
) {
  if (passType === "FREE") {
    const spec = getPlanSpec("FREE")
    const { loraModels, modelSlots } = spec
    return [
      ...toBaseFeatures(spec, i18n),
      i18n._(msg`みんなのモデルで生成`),
      i18n._(msg`LoRA ${loraModels}個まで`),
      i18n._(msg`モデル登録 毎月${modelSlots}GBまで`),
      i18n._(msg`動画生成（プレミアムコインで）`),
    ]
  }

  if (passType === "LITE") {
    const spec = getPlanSpec("LITE")
    const {
      geminiWeeklyImages,
      loraModels,
      favoriteHistories,
      modelSlots,
      avatarFrames,
      loraTrainingFreePerMonth,
    } = spec
    const videoFreePerMonth = spec.videoGeneration.freePerMonth
    const imageEditDailyLimit = IMAGE_EDIT_DAILY_LIMIT.LITE
    return [
      ...toBaseFeatures(spec, i18n),
      i18n._(msg`無料の方より先に生成（混んでいるとき）`),
      i18n._(msg`画像から生成・部分修正（1日${imageEditDailyLimit}回まで）`),
      i18n._(msg`AI画像修正（言葉で描き直す）`),
      i18n._(
        msg`Gemini Nano Banana（フリーコインで週${geminiWeeklyImages}枚まで）`,
      ),
      i18n._(msg`動画生成 毎月${videoFreePerMonth}本無料`),
      i18n._(msg`LoRA の学習 毎月${loraTrainingFreePerMonth}回無料`),
      i18n._(msg`LoRA ${loraModels}個まで`),
      i18n._(msg`保護できる生成画像 ${favoriteHistories}枚（無料は56枚）`),
      toRetentionFeature("LITE", i18n),
      i18n._(msg`モデル登録 毎月${modelSlots}GBまで`),
      i18n._(msg`限定アイコン枠 ${avatarFrames}種`),
      i18n._(msg`動くアイコン・ヘッダー（GIF・アニメーション WebP）`),
    ]
  }

  if (passType === "STANDARD" || passType === "PREMIUM") {
    const spec = getPlanSpec(passType)
    const {
      concurrentTasks,
      geminiWeeklyImages,
      loraModels,
      favoriteHistories,
      modelSlots,
      avatarFrames,
      loraTrainingFreePerMonth,
    } = spec
    const videoFreePerMonth = spec.videoGeneration.freePerMonth
    return [
      ...toBaseFeatures(spec, i18n),
      i18n._(msg`同時に${concurrentTasks}件まで生成`),
      i18n._(msg`最優先で生成（ライト・無料の方より先）`),
      i18n._(msg`高速生成モード⚡️`),
      i18n._(msg`予約生成機能`),
      i18n._(msg`画像から生成・部分修正（回数制限なし）・AI画像修正`),
      i18n._(
        msg`Gemini Nano Banana / Nano Banana 2（フリーコインで週${geminiWeeklyImages}枚まで）`,
      ),
      i18n._(msg`動画生成 毎月${videoFreePerMonth}本無料`),
      i18n._(msg`LoRA の学習 毎月${loraTrainingFreePerMonth}回無料`),
      i18n._(msg`LoRA ${loraModels}個まで`),
      i18n._(msg`保護できる生成画像 ${favoriteHistories}枚（無料は56枚）`),
      toRetentionFeature(passType, i18n),
      i18n._(msg`モデル登録 毎月${modelSlots}GBまで`),
      passType === "PREMIUM"
        ? i18n._(
            msg`限定アイコン枠 ${avatarFrames}種（プレミアムだけの王冠の枠 3種）`,
          )
        : i18n._(
            msg`限定アイコン枠 ${avatarFrames}種（金の枠 2種はスタンダードから）`,
          ),
      i18n._(msg`動くアイコン・ヘッダー（GIF・アニメーション WebP）`),
    ]
  }

  return []
}
