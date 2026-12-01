import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import type { ModelGenre } from "~/lib/model-genre"

export const MODEL_GENRE_LABELS: Record<ModelGenre, MessageDescriptor> = {
  illustration: msg`イラスト`,
  "semi-real": msg`セミリアル`,
  real: msg`リアル`,
  background: msg`背景`,
  other: msg`その他`,
  "r18-illustration": msg`R18 イラスト`,
  "r18-real": msg`R18 リアル`,
}
