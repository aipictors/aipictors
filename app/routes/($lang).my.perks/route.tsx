import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { useLingui } from "@lingui/react/macro"
import type { MetaFunction } from "@remix-run/cloudflare"
import { ChevronRightIcon, GiftIcon } from "lucide-react"
import { META } from "~/config"
import { Link } from "~/lib/app/locale-router"
import { createMeta } from "~/utils/create-meta"

export const meta: MetaFunction = (props) => {
  return createMeta(META.MY_PERKS, undefined, props.params.lang)
}

type Perk = {
  to: string
  title: MessageDescriptor
  description: MessageDescriptor
  /** 3:2 のサムネイル（public/images/perks/） */
  image: string
}

/**
 * 特典の一覧。増やすときはここに足し、そのページを my-contents.tsx の「特典」の paths にも足す
 */
const PERKS: Perk[] = [
  {
    to: "/my/calendar",
    title: msg`年間カレンダー`,
    description: msg`自分の作品や公式ぴくたーちゃんの絵を載せた 12 か月分のカレンダーを作って、印刷用の PDF や画像で保存できます。`,
    image: "/images/perks/calendar.webp",
  },
]

/**
 * 特典の一覧（ログインしていないときは /my のレイアウトがログイン画面を出す）
 */
export default function MyPerks() {
  const { t, i18n } = useLingui()

  return (
    <div className="flex flex-col gap-6 pb-12">
      <div className="space-y-2">
        <h1 className="flex items-center gap-2 font-bold text-xl">
          <GiftIcon className="size-6" />
          {t({ message: "特典", context: "Perks" })}
        </h1>
        <p className="text-muted-foreground text-sm">
          {t`投稿した作品で楽しめるアイテムです。使いたいものを選んでください。`}
        </p>
      </div>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PERKS.map((perk) => (
          <li key={perk.to}>
            <Link
              to={perk.to}
              prefetch="intent"
              className="group block h-full overflow-hidden rounded-xl border bg-card transition-shadow hover:shadow-lg"
            >
              <div className="aspect-[3/2] overflow-hidden bg-muted">
                <img
                  src={perk.image}
                  alt=""
                  width={960}
                  height={640}
                  className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
                />
              </div>
              <div className="space-y-1 p-4">
                <h2 className="flex items-center justify-between gap-2 font-bold">
                  {i18n._(perk.title)}
                  <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                </h2>
                <p className="text-muted-foreground text-sm">
                  {i18n._(perk.description)}
                </p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
