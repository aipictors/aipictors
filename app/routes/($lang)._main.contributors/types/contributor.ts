import type { MessageDescriptor } from "@lingui/core"

export type Contributor = {
  id: number
  name: string
  /** 紹介文（表示するときに i18n._ で引く） */
  message: MessageDescriptor | null
  aipictorsId: string | null
  xId: string | null
  iconImageURL: string
  homeUrl: string | null
}
