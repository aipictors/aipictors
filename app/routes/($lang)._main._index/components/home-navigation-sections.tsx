import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import {
  AwardIcon,
  BanknoteIcon,
  BookImageIcon,
  BookOpenIcon,
  BoxesIcon,
  CirclePlayIcon,
  ClapperboardIcon,
  GemIcon,
  HandCoinsIcon,
  HeartIcon,
  HelpCircleIcon,
  HistoryIcon,
  HomeIcon,
  ImageIcon,
  ImagePlusIcon,
  InfoIcon,
  LibraryBigIcon,
  LightbulbIcon,
  type LucideIcon,
  NewspaperIcon,
  PaletteIcon,
  RocketIcon,
  SearchIcon,
  Shield,
  ShoppingBagIcon,
  SparklesIcon,
  StampIcon,
  StarIcon,
  TagIcon,
  UsersIcon,
  WandSparklesIcon,
} from "lucide-react"
import type { LiteOffer } from "~/hooks/use-lite-offer"
import type { PlusStatus } from "~/hooks/use-plus-status"
import { toR18Path } from "~/utils/content-mode"

type HomeNavigationItem = {
  key: string
  href: string
  label: MessageDescriptor
  icon: LucideIcon
  /** 外部サイト */
  isExternal?: boolean
  /** ラベルの横に出す小さな印（初月半額など） */
  badge?: MessageDescriptor
  /** 目立たせる項目（Aipictors+） */
  isAccent?: boolean
  /** 押した回数を /api/growth-event で数えるときのイベント名 */
  growthEvent?: string
}

type HomeNavigationSection = {
  key: string
  /** 見出し（なければ見出しなし） */
  title?: MessageDescriptor
  items: HomeNavigationItem[]
  /** 見出しを押して閉じられる（最初は開いている） */
  isCollapsible?: boolean
}

type Options = {
  isSensitive: boolean
  isModerator: boolean
  /** プランの案内の出し分け（確認中は項目を出さない） */
  plusStatus?: PlusStatus
  /** ライトの特典（お試し・初月半額）。確認中は印を出さない */
  liteOffer?: LiteOffer
}

/**
 * 左メニューの項目（PC のサイドバーとスマホのメニューで共通）
 * R18 のページでは /r 付きのリンクにする
 */
export function getHomeNavigationSections(
  options: Options,
): HomeNavigationSection[] {
  const link = (path: string) => {
    if (!options.isSensitive) return path
    return toR18Path(path) ?? path
  }

  const sections: HomeNavigationSection[] = [
    {
      key: "main",
      items: [
        {
          key: "home",
          href: options.isSensitive ? "/r" : "/",
          label: msg`ホーム`,
          icon: HomeIcon,
        },
        {
          key: "search",
          href: link("/search"),
          label: msg`検索`,
          icon: SearchIcon,
        },
        {
          key: "rankings",
          href: link("/rankings"),
          label: msg({ message: "ランキング", context: "Ranking" }),
          icon: AwardIcon,
        },
        {
          key: "follow",
          href: link("/follow-user-works"),
          label: msg({ message: "フォロー新着", context: "Following" }),
          icon: UsersIcon,
        },
        // プランのページへの入口がユーザーメニューの中にしかなく、ほとんど開かれていなかった
        ...(options.plusStatus === "guest" || options.plusStatus === "free"
          ? [
              {
                key: "plus",
                href: "/plus",
                label: msg`Aipictors+`,
                icon: SparklesIcon,
                badge:
                  options.liteOffer === "trial"
                    ? // メニューは幅が狭いので短く書く（長いとサービス名が切れる。対象は /plus に書いてある）
                      msg`7日間無料`
                    : options.liteOffer === "half"
                      ? msg({ message: "初月半額", context: "50% off" })
                      : undefined,
                isAccent: true,
                growthEvent: "plus_nav_click",
              },
            ]
          : []),
      ],
    },
    {
      key: "discover",
      title: msg`見つける`,
      items: [
        // お題に参加しない・絵柄にこだわる作家への入口
        {
          key: "styles",
          href: link("/styles"),
          label: msg`絵柄でさがす`,
          icon: PaletteIcon,
        },
        {
          key: "archive",
          href: link("/archive"),
          label: msg`過去の名作`,
          icon: HistoryIcon,
        },
        {
          key: "themes",
          href: link("/themes"),
          label: msg({ message: "お題", context: "Themes" }),
          icon: LightbulbIcon,
        },
        {
          key: "tags",
          href: link("/tags"),
          label: msg`タグ`,
          icon: TagIcon,
        },
        {
          key: "albums",
          href: link("/albums"),
          label: msg`シリーズ`,
          icon: LibraryBigIcon,
        },
        {
          key: "events",
          href: link("/events"),
          label: msg`イベント`,
          icon: StarIcon,
        },
        {
          key: "illust",
          href: link("/posts/2d"),
          label: msg({ message: "イラスト", context: "Illust" }),
          icon: ImageIcon,
        },
        {
          key: "photo",
          href: link("/posts/3d"),
          label: msg`フォト`,
          icon: BookImageIcon,
        },
        // 動画は作品一覧の切り替えの中にしかなく、みんなの動画を探す入口がなかった
        {
          key: "videos",
          href: link("/videos"),
          label: msg({ message: "動画", context: "Videos" }),
          icon: CirclePlayIcon,
        },
        {
          key: "novels",
          href: link("/novels"),
          label: msg({ message: "小説", context: "Novels" }),
          icon: BookOpenIcon,
        },
        {
          key: "notes",
          href: link("/notes"),
          label: msg`コラム`,
          icon: NewspaperIcon,
        },
      ],
    },
    {
      key: "create",
      title: msg`つくる`,
      items: [
        {
          key: "generation",
          href: "/generation",
          label: msg({ message: "画像生成", context: "Generate" }),
          icon: WandSparklesIcon,
        },
        // 画像生成の画面の中の切り替えからしか入れず、動画生成の入口が分かりにくかった
        {
          key: "video-generation",
          href: "/video-generation",
          label: msg`動画生成`,
          icon: ClapperboardIcon,
        },
        {
          key: "post",
          href: "/new/image",
          label: msg({ message: "作品を投稿", context: "Post" }),
          icon: ImagePlusIcon,
        },
        // マーケット（market.aipictors.com）。作品を販売する・買う入口（/market がログインを引き継いで開く）
        {
          key: "market",
          href: "/market",
          label: msg`マーケット`,
          icon: ShoppingBagIcon,
          badge: msg({ message: "NEW", context: "New feature badge" }),
          growthEvent: "nav_market_click",
        },
        // リクエストの入口が右上のメニューとマイページにしかなく、プランを探す人がたどり着けなかった
        {
          key: "requests",
          href: "/requests",
          label: msg`リクエスト`,
          icon: HandCoinsIcon,
        },
        {
          key: "models",
          href: "/models",
          label: msg({ message: "モデル", context: "Models" }),
          icon: BoxesIcon,
        },
        {
          key: "stickers",
          href: link("/stickers"),
          label: msg({ message: "スタンプ広場", context: "Stickers" }),
          icon: StampIcon,
        },
        {
          key: "creator-rewards",
          href: "/settings/creator-rewards",
          label: msg`収益の受け取り`,
          icon: BanknoteIcon,
        },
      ],
    },
    {
      key: "more",
      title: msg`その他`,
      isCollapsible: true,
      items: [
        // 加入中の人には案内を出さず、管理の入口だけ置く
        ...(options.plusStatus === "member"
          ? [
              {
                key: "plus",
                href: "/plus",
                label: msg`プランの管理`,
                icon: GemIcon,
              },
            ]
          : []),
        {
          key: "releases",
          href: "/releases",
          label: msg`お知らせ`,
          icon: RocketIcon,
        },
        {
          key: "help",
          href: "/help",
          label: msg`使い方ガイド`,
          icon: HelpCircleIcon,
        },
        {
          key: "about",
          href: "/about",
          label: msg`概要`,
          icon: InfoIcon,
        },
        {
          key: "pictor-chan",
          href: "/pictor-chan",
          label: msg`ぴくたーちゃん`,
          icon: HeartIcon,
        },
      ],
    },
  ]

  if (options.isModerator && !options.isSensitive) {
    sections.push({
      key: "admin",
      title: msg({ message: "管理", context: "Admin" }),
      items: [
        {
          key: "admin",
          href: "/admin",
          label: msg`管理画面`,
          icon: Shield,
        },
      ],
    })
  }

  return sections
}
