/**
 * プランで使えるようになる生成の機能（決済のあとに、その機能を選んだ状態の生成画面へ移すときに使う）
 * - i2i: 画像から生成（ライト以上）
 * - count4: 1 回で 4 枚まとめて（ライト以上）
 * - size: 2048×2048 より大きいサイズ（ライト以上）
 * - repeat: 続けて生成・生成中に次の生成（スタンダード以上）
 * - model: Nano Banana（ライト以上）・Nano Banana 2（スタンダード以上）。選んでいたモデルのまま戻すだけ
 */
export type GenerationPerk = "i2i" | "count4" | "size" | "repeat" | "model"

const PERKS: GenerationPerk[] = ["i2i", "count4", "size", "repeat", "model"]

export const isGenerationPerk = (value: unknown): value is GenerationPerk =>
  typeof value === "string" && PERKS.includes(value as GenerationPerk)

/**
 * 生成画面のプランの案内（openGenerationPlanUpgrade の source）から、止められた操作の機能を返す
 */
export const toGenerationPerkFromPlanGate = (
  source: string,
): GenerationPerk | null => {
  if (source === "i2i") return "i2i"
  if (source === "images_per_request") return "count4"
  if (source === "size") return "size"
  if (
    source === "repeat" ||
    source === "repeat_setting" ||
    source === "concurrent"
  ) {
    return "repeat"
  }
  if (source === "gemini") return "model"
  return null
}

/**
 * プランで使えるようになった機能（決済のあとに試してもらう順）
 * 実際の制限は find-generation-submit-block.ts・generation-config-output.tsx・generation-config-count.tsx
 */
export const toPlanPerks = (passType: string | null): GenerationPerk[] => {
  if (passType === "STANDARD" || passType === "PREMIUM") {
    return ["count4", "i2i", "repeat"]
  }
  if (passType === "LITE") return ["count4", "i2i", "size"]
  return []
}

/** 決済の前にしようとしていた操作（決済から戻ってきたら、その画面へ戻す） */
export type CheckoutResume = {
  perk: GenerationPerk
  /** 戻す先（生成画面など） */
  path: string
  /** 覚えた時刻（ms） */
  at: number
}

const STORAGE_KEY = "aipictors-checkout-resume"

/** 決済画面で迷ったり時間がかかったりしても戻せる長さ。古いものは使わない */
export const CHECKOUT_RESUME_TTL_MS = 3 * 60 * 60 * 1000

export const parseCheckoutResume = (
  text: string | null,
  now: number,
): CheckoutResume | null => {
  if (text === null) return null
  try {
    const value = JSON.parse(text) as Partial<CheckoutResume>
    if (!isGenerationPerk(value.perk)) return null
    if (typeof value.path !== "string" || !value.path.startsWith("/")) {
      return null
    }
    if (value.path.startsWith("//")) return null
    if (
      typeof value.at !== "number" ||
      now - value.at > CHECKOUT_RESUME_TTL_MS
    ) {
      return null
    }
    return { perk: value.perk, path: value.path, at: value.at }
  } catch (_error) {
    return null
  }
}

/**
 * 決済へ進む直前に呼ぶ。止められた操作から進んだときは覚え、それ以外（プランのページなど）から進んだときは前のものを消す
 * Stripe から同じタブに戻ってくるので sessionStorage に置く（checkout-locale.ts と同じ）
 */
export function rememberCheckoutResume(
  resume: Omit<CheckoutResume, "at"> | null,
) {
  try {
    if (resume === null) {
      window.sessionStorage.removeItem(STORAGE_KEY)
      return
    }
    window.sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ ...resume, at: Date.now() }),
    )
  } catch (_error) {
    // 覚えておけなければ、ふつうの決済後の画面になるだけ
  }
}

/**
 * 決済後の画面で 1 回だけ読む
 */
export function takeCheckoutResume(): CheckoutResume | null {
  try {
    const resume = parseCheckoutResume(
      window.sessionStorage.getItem(STORAGE_KEY),
      Date.now(),
    )
    window.sessionStorage.removeItem(STORAGE_KEY)
    return resume
  } catch (_error) {
    return null
  }
}

/**
 * 機能を選んだ状態の生成画面の URL（generation-perk-from-url.tsx が読む）
 */
export const toGenerationPerkPath = (
  perk: GenerationPerk,
  from: "resume" | "success" | "hint",
  path = "/generation",
) => {
  const [pathname, search = ""] = path.split("?")
  const params = new URLSearchParams(search)
  params.set("perk", perk)
  params.set("from", from)
  return `${pathname}?${params.toString()}`
}

const DAY_SECONDS = 24 * 60 * 60

/** 契約から何日たったら案内するか */
export const MEMBER_FIRST_USE_HINT_FROM_DAYS = 3

/**
 * 契約から何日までなら案内するか（それより後の「使っていない」系の案内は解約を早めるので出さない。35 日より十分前で止める）
 */
export const MEMBER_FIRST_USE_HINT_UNTIL_DAYS = 14

/**
 * 契約してから一度も生成していない人に、生成画面の中で一度だけ案内するか
 * @param passCreatedAt 契約した時刻（UNIX 秒。Stripe の subscription.created）
 * @param latestTaskAt いちばん新しい生成の時刻（UNIX 秒。生成中は now、生成したことがなければ null）
 */
export const shouldShowMemberFirstUseHint = (props: {
  passType: string | null
  passCreatedAt: number | null
  latestTaskAt: number | null
  now: number
}) => {
  if (toPlanPerks(props.passType).length === 0) return false
  if (props.passCreatedAt === null || props.passCreatedAt <= 0) return false
  const age = props.now - props.passCreatedAt
  if (age < MEMBER_FIRST_USE_HINT_FROM_DAYS * DAY_SECONDS) return false
  if (age >= MEMBER_FIRST_USE_HINT_UNTIL_DAYS * DAY_SECONDS) return false
  if (
    props.latestTaskAt !== null &&
    props.latestTaskAt >= props.passCreatedAt
  ) {
    return false
  }
  return true
}
