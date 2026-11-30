import type { I18n } from "@lingui/core"
import { GACHA_PRIZE_MESSAGES } from "~/components/gacha/gacha-prize-messages"

type PrizeLike = { id: string; name: string }

/** 景品の名前（画面の言語で。訳の元がない景品は元の名前） */
export const toGachaPrizeName = (i18n: I18n, prize: PrizeLike) => {
  const messages = GACHA_PRIZE_MESSAGES[prize.id]
  return messages ? i18n._(messages.name) : prize.name
}

/** 景品の説明（画面の言語で） */
export const toGachaPrizeDescription = (
  i18n: I18n,
  prize: { id: string; description: string },
) => {
  const messages = GACHA_PRIZE_MESSAGES[prize.id]
  return messages ? i18n._(messages.description) : prize.description
}
