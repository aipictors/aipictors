import { toResizedImageUrl } from "~/utils/resized-image-url"
import { useContentText } from "~/hooks/use-content-text"
import { Button } from "~/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "~/components/ui/card"
import { Badge } from "~/components/ui/badge"
import type {
  HeadersFunction,
  LoaderFunctionArgs,
  MetaFunction,
} from "@remix-run/cloudflare"
import { useLoaderData, useSearchParams } from "@remix-run/react"
import { Link, useNavigate } from "~/lib/app/locale-router"
import {
  CalendarIcon,
  TrophyIcon,
  UsersIcon,
  SparklesIcon,
  HeartIcon,
  ImageIcon,
  TrendingUpIcon,
  StarIcon,
  AwardIcon,
  GiftIcon,
} from "lucide-react"
import { loaderClient } from "~/lib/loader-client"
import { graphql } from "gql.tada"
import {
  EventWorkListItemFragment,
  EventWorkList,
} from "~/routes/($lang).events.$event._index/components/event-work-list"
import {
  EventAwardWorkListItemFragment,
  EventAwardWorkList,
} from "~/routes/($lang).events.$event._index/components/event-award-work-list"
import { config } from "~/config"
import { useState, useId } from "react"
import { createMeta } from "~/utils/create-meta"
import { META } from "~/config"
import { Switch } from "~/components/ui/switch"
import { Label } from "~/components/ui/label"

export async function loader(props: LoaderFunctionArgs) {
  const urlParams = new URL(props.request.url).searchParams
  const pageParam = urlParams.get("page")
  const page = pageParam ? Number(pageParam) : 0

  // R18表示の判定
  const isSensitive = urlParams.get("sensitive") === "true"
  const ratings = isSensitive
    ? (["G", "R15", "R18", "R18G"] as const)
    : (["G", "R15"] as const)

  // 3周年記念イベント作品取得
  const anniversaryEventResp = await loaderClient.query({
    query: appEventQuery,
    variables: {
      limit: 64,
      offset: page * 64,
      slug: "aipictors-3rd-anniversary",
      where: {
        ratings: [...ratings],
        isNowCreatedAt: true,
        isSensitive: isSensitive,
      },
      isSensitive: isSensitive,
    },
  })

  // 事前開催イベント作品取得
  const before3rdEventResp = await loaderClient.query({
    query: appEventQuery,
    variables: {
      limit: 64,
      offset: 0,
      slug: "before3rd",
      where: {
        ratings: [...ratings],
        isNowCreatedAt: true,
        isSensitive: isSensitive,
      },
      isSensitive: isSensitive,
    },
  })

  // 2025年の人気作品取得（いいね順TOP20）
  const rankingWorksResp = await loaderClient.query({
    query: rankingWorksQuery,
    variables: {
      offset: 0,
      limit: 20,
      where: {
        ratings: [...ratings],
        orderBy: "LIKES_COUNT",
        sort: "DESC",
        createdAtAfter: "2025-01-01T00:00:00Z",
        beforeCreatedAt: "2025-12-31T23:59:59Z",
        isSensitive: isSensitive,
      },
    },
  })

  // 統計情報取得（全作品数のみ取得可能）
  const statsResp = await loaderClient.query({
    query: siteStatsQuery,
    variables: {
      where: {
        ratings: ["G", "R15", "R18", "R18G"],
      },
    },
  })

  return {
    anniversaryEvent: anniversaryEventResp.data.appEvent,
    before3rdEvent: before3rdEventResp.data.appEvent,
    rankingWorks: rankingWorksResp.data.works ?? [],
    stats: {
      totalWorks: statsResp.data.worksCount ?? 0,
    },
    page,
    isSensitive,
  }
}

export const headers: HeadersFunction = () => ({
  "Cache-Control": config.cacheControl.oneHour,
})

export const meta: MetaFunction = () => {
  return createMeta(META.EVENTS_INDEX, {
    title: "Aipictors 3周年記念",
    description:
      "Aipictorsが3周年を迎えました！これまでの軌跡と感謝を込めて、記念イベントを開催。皆様の素晴らしい作品とともに3年間の歩みを振り返ります。",
    url: "https://assets.aipictors.com/keito055_httpss.mj.runREr0OjkftZc_A_cheerful_anime-style_girl_9c340b92-0236-4e69-b4d7-a7ee4a0541e2_0.webp",
  })
}

export default function Aipictors3rdAnniversary() {
  const t = useContentText()
  const data = useLoaderData<typeof loader>()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [selectedTab, setSelectedTab] = useState<
    "anniversary" | "before3rd" | "ranking"
  >("anniversary")
  const r18ToggleId = useId()

  const handleR18Toggle = (checked: boolean) => {
    const params = new URLSearchParams(searchParams)
    if (checked) {
      params.set("sensitive", "true")
    } else {
      params.delete("sensitive")
    }
    navigate(`?${params.toString()}`, { replace: true })
  }

  return (
    <div className="min-h-screen">
      {/* ヒーローセクション */}
      <div className="relative overflow-hidden bg-gradient-to-br from-purple-600 via-pink-500 to-orange-400 dark:from-purple-800 dark:via-pink-700 dark:to-orange-600">
        <div
          className="absolute inset-0 bg-center bg-cover opacity-20 dark:opacity-30"
          style={{
            backgroundImage:
              "url('https://assets.aipictors.com/keito055_httpss.mj.runREr0OjkftZc_A_cheerful_anime-style_girl_9c340b92-0236-4e69-b4d7-a7ee4a0541e2_0.webp')",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent dark:from-black/80" />

        <div className="container relative mx-auto px-4 py-24 md:py-32">
          <div className="mx-auto max-w-4xl text-center text-white">
            <div className="mb-6 flex items-center justify-center gap-2">
              <SparklesIcon className="h-8 w-8 animate-pulse" />
              <Badge className="bg-white/20 px-4 py-2 font-bold text-lg backdrop-blur-sm">
                Special Anniversary
              </Badge>
              <SparklesIcon className="h-8 w-8 animate-pulse" />
            </div>

            <h1 className="mb-6 font-bold text-5xl leading-tight drop-shadow-lg md:text-7xl">
              Aipictors
              <br />
              <span className="bg-gradient-to-r from-yellow-300 to-orange-300 bg-clip-text text-transparent">
                3周年記念
              </span>
            </h1>

            <p className="mb-8 text-xl leading-relaxed drop-shadow-md md:text-2xl">
              2022年から3年、みんなで作り上げてきたこの場所。
              <br />
              作品を投稿してくれたクリエイターの皆様、
              <br />
              本当にありがとうございます。
            </p>

            <div className="mb-4 text-center text-sm opacity-80">
              ※2025年11月21日時点のデータ
            </div>

            <div className="mb-12 flex flex-wrap justify-center gap-4">
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">452,347</div>
                <div className="text-sm">投稿作品数</div>
              </div>
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">160,174</div>
                <div className="text-sm">ユーザー数</div>
              </div>
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">5,166,842</div>
                <div className="text-sm">いいね総数</div>
              </div>
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">12,543,758</div>
                <div className="text-sm">生成画像数</div>
              </div>
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">2,104,489</div>
                <div className="text-sm">コメント数</div>
              </div>
              <div className="rounded-lg border-2 border-white/30 bg-white/10 px-6 py-4 backdrop-blur-sm">
                <div className="font-bold text-3xl">22,635</div>
                <div className="text-sm">スタンプ数</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="container mx-auto space-y-16 px-4 py-12">
        {/* 3年間の軌跡 */}
        <section>
          <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
            <SparklesIcon className="mb-2 inline-block h-8 w-8" />
            3年間の軌跡
          </h2>
          <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:border-purple-700 dark:from-purple-950 dark:to-pink-950">
            <CardContent className="p-8">
              <div className="space-y-8">
                <div className="text-center">
                  <h3 className="mb-4 font-bold text-2xl text-purple-700 dark:text-purple-300">
                    Aipictorsについて
                  </h3>
                  <p className="mx-auto max-w-3xl text-lg leading-relaxed dark:text-gray-200">
                    2022年から始まった、画像生成AIを使った作品を投稿・共有できる場所です。
                    みんなの作品が集まって、刺激を受けたり交流したり。
                    そんな日常が3年間続いてきました。
                  </p>
                </div>

                <div className="grid gap-6 md:grid-cols-3">
                  <Card className="border-purple-200 bg-white/80 dark:border-purple-700 dark:bg-purple-950/50">
                    <CardHeader>
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-purple-100 dark:bg-purple-800">
                        <CalendarIcon className="h-6 w-6 text-purple-600 dark:text-purple-200" />
                      </div>
                      <CardTitle className="text-center text-lg dark:text-purple-300">
                        2022年 - 創設
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                      <p className="text-muted-foreground dark:text-gray-300">
                        画像生成AIが話題になり始めた時期。
                        作品を投稿できる場所として、Aipictorsがスタート。
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-pink-200 bg-white/80 dark:border-pink-700 dark:bg-pink-950/50">
                    <CardHeader>
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-pink-100 dark:bg-pink-800">
                        <TrendingUpIcon className="h-6 w-6 text-pink-600 dark:text-pink-200" />
                      </div>
                      <CardTitle className="text-center text-lg dark:text-pink-300">
                        2023年 - 広がり
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                      <p className="text-muted-foreground dark:text-gray-300">
                        ユーザーが増えて、色んなイベントも開催。
                        交流する場面が増えて、賑やかになってきた1年。
                      </p>
                    </CardContent>
                  </Card>

                  <Card className="border-orange-200 bg-white/80 dark:border-orange-700 dark:bg-orange-950/50">
                    <CardHeader>
                      <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-full bg-orange-100 dark:bg-orange-800">
                        <StarIcon className="h-6 w-6 text-orange-600 dark:text-orange-200" />
                      </div>
                      <CardTitle className="text-center text-lg dark:text-orange-300">
                        2024年 - 定着
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="text-center">
                      <p className="text-muted-foreground dark:text-gray-300">
                        機能を充実させながら、日常的に作品投稿や
                        画像生成を楽しむ場所として定着してきました。
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="rounded-lg border-2 border-purple-200 bg-white/60 p-6 dark:border-purple-700 dark:bg-purple-900/30">
                  <h4 className="mb-4 text-center font-bold text-purple-800 text-xl dark:text-purple-300">
                    これまでの主な実績
                  </h4>
                  <p className="mb-4 text-center text-muted-foreground text-sm dark:text-gray-400">
                    ※2025年11月21日時点
                  </p>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="flex items-start gap-3">
                      <ImageIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          作品投稿
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          累計452,347作品が投稿され、多様な創作活動が展開されています
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <UsersIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          クリエイター
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          160,174名のユーザーが登録し、日々新しい作品を生み出しています
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <HeartIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          いいね
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          累計5,166,842のいいねで、クリエイター同士が互いを称え合っています
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <SparklesIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          画像生成
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          12,543,758枚の画像が生成され、AI創作活動を支援しています
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <TrophyIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          コメント
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          2,104,489件のコメントで、活発な交流が行われています
                        </div>
                      </div>
                    </div>
                    <div className="flex items-start gap-3">
                      <GiftIcon className="mt-1 h-5 w-5 text-purple-600 dark:text-purple-400" />
                      <div>
                        <div className="font-semibold dark:text-white">
                          スタンプ
                        </div>
                        <div className="text-muted-foreground text-sm dark:text-gray-300">
                          22,635個のスタンプが作成され、表現の幅を広げています
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 事前お祝い作品ピックアップ */}
        {data.before3rdEvent?.works && data.before3rdEvent.works.length > 0 && (
          <section>
            <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
              <GiftIcon className="mb-2 inline-block h-8 w-8 text-orange-500 dark:text-orange-400" />
              みんなのお祝い作品
            </h2>
            <p className="mb-8 text-center text-muted-foreground dark:text-gray-300">
              3周年を記念して、事前に投稿いただいたお祝い作品をご紹介
            </p>
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              {[...data.before3rdEvent.works]
                .sort(() => Math.random() - 0.5)
                .slice(0, 16)
                .map((work) => (
                  <Link
                    key={work.id}
                    to={`/works/${work.id}`}
                    className="group block"
                  >
                    <Card className="overflow-hidden transition-all hover:shadow-xl dark:border-orange-700 dark:bg-gray-900/50">
                      <div className="relative aspect-square overflow-hidden">
                        <img
                          src={toResizedImageUrl(
                            work.smallThumbnailImageURL,
                            240,
                          )}
                          alt={t.workTitle(work.title, work.enTitle, work)}
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent opacity-0 transition-opacity group-hover:opacity-100" />
                      </div>
                      <CardContent className="p-4">
                        <p className="line-clamp-2 font-medium text-sm dark:text-white">
                          {t.workTitle(work.title, work.enTitle, work)}
                        </p>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
            </div>
          </section>
        )}

        {/* 3年間の成長ストーリー */}
        <section>
          <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
            <CalendarIcon className="mb-2 inline-block h-8 w-8" />
            3年間で変わったこと
          </h2>
          <div className="grid gap-8 lg:grid-cols-2">
            <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-cyan-50 dark:border-blue-700 dark:from-blue-950 dark:to-cyan-950">
              <CardContent className="p-8">
                <h3 className="mb-6 flex items-center gap-2 font-bold text-2xl text-blue-700 dark:text-blue-300">
                  <UsersIcon className="h-6 w-6" />
                  コミュニティの成長
                </h3>
                <div className="space-y-4 text-base leading-relaxed dark:text-gray-200">
                  <p>
                    2022年、画像生成AIという新しい技術に魅了された人たちが集まり、Aipictorsは始まりました。
                    最初は小さなコミュニティでしたが、クリエイターたちが互いの作品に刺激を受け、
                    技術を共有し合うことで、徐々に活気づいていきました。
                  </p>
                  <p>
                    2023年には、様々なイベントが開催されるようになり、クリエイター同士の交流も活発に。
                    コンテストや季節のイベントを通じて、新しい表現方法や技術が次々と生まれました。
                  </p>
                  <p>
                    そして2024年、Aipictorsは日常的に作品を投稿し、交流する場所として多くの方に利用いただけるようになりました。
                    毎日何百もの作品が投稿され、それぞれの作品に温かいコメントやいいねが寄せられています。
                  </p>
                </div>
              </CardContent>
            </Card>

            <Card className="border-2 border-purple-200 bg-gradient-to-br from-purple-50 to-pink-50 dark:border-purple-700 dark:from-purple-950 dark:to-pink-950">
              <CardContent className="p-8">
                <h3 className="mb-6 flex items-center gap-2 font-bold text-2xl text-purple-700 dark:text-purple-300">
                  <SparklesIcon className="h-6 w-6" />
                  技術の進化
                </h3>
                <div className="space-y-4 text-base leading-relaxed dark:text-gray-200">
                  <p>
                    この3年間で、画像生成AI技術は驚くほどの進化を遂げました。
                    より高品質な画像、多様なスタイル、細かな表現まで可能になり、
                    クリエイターの表現の幅は大きく広がりました。
                  </p>
                  <p>
                    Aipictorsでも、最新の画像生成機能を導入し、
                    プロンプトの自動翻訳、画像のアップスケール、
                    様々な生成モデルへの対応など、使いやすさを追求してきました。
                  </p>
                  <p>
                    技術の進化とともに、Aipictorsも進化し続けています。
                    これからも、クリエイターの皆様が創作活動に専念できるよう、
                    新しい機能の開発と改善を続けていきます。
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* 感謝のメッセージ */}
        <section>
          <Card className="border-2 border-pink-200 bg-gradient-to-br from-pink-50 to-purple-50 dark:border-pink-700 dark:from-pink-950 dark:to-purple-950">
            <CardContent className="p-8 text-center">
              <HeartIcon className="mx-auto mb-4 h-12 w-12 text-pink-600 dark:text-pink-400" />
              <h3 className="mb-6 font-bold text-2xl text-pink-700 dark:text-pink-300">
                みなさんへ
              </h3>
              <div className="mx-auto max-w-3xl space-y-4 text-left text-lg leading-relaxed">
                <p className="dark:text-gray-200">
                  3年続けてこられたのは、作品を投稿してくれたり、
                  いいねやコメントをしてくれたり、
                  イベントに参加してくれた皆さんのおかげです。
                </p>
                <p className="dark:text-gray-200">
                  一つ一つの作品に込められた創意工夫、
                  コメント欄での温かい交流、 イベントへの積極的な参加。
                  これら全てが、Aipictorsというコミュニティを作り上げてきました。
                </p>
                <p className="dark:text-gray-200">
                  技術は進化していますが、それを使って作品を生み出すのは、
                  やっぱり一人ひとりの工夫や想いです。
                  皆様の創造性と情熱が、このコミュニティを特別な場所にしています。
                </p>
                <p className="dark:text-gray-200">
                  これからも、作品を投稿したり見たり、
                  気軽に楽しめる場所であり続けたいと思っています。
                  4年目もよろしくお願いします。
                </p>
                <p className="pt-4 text-center font-bold text-pink-700 text-xl dark:text-pink-300">
                  本当にありがとうございます
                </p>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* コミュニティの声 */}
        <section>
          <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
            <HeartIcon className="mb-2 inline-block h-8 w-8" />
            クリエイターの声
          </h2>
          <p className="mb-8 text-center text-muted-foreground dark:text-gray-300">
            Aipictorsを利用してくださっているクリエイターの皆様の想い
          </p>
          <div className="grid gap-6 md:grid-cols-3">
            <Card className="border-2 border-orange-200 bg-gradient-to-br from-orange-50 to-yellow-50 dark:border-orange-700 dark:from-orange-950 dark:to-yellow-950">
              <CardContent className="p-6">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-200 dark:bg-orange-800">
                    <ImageIcon className="h-5 w-5 text-orange-600 dark:text-orange-300" />
                  </div>
                  <div>
                    <div className="font-bold dark:text-white">
                      創作の楽しさ
                    </div>
                  </div>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed dark:text-gray-300">
                  「毎日新しいアイデアを試せる場所。
                  他のクリエイターの作品を見て刺激を受けたり、
                  自分の作品にコメントをもらえたり。
                  創作活動がもっと楽しくなりました。」
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-700 dark:from-green-950 dark:to-emerald-950">
              <CardContent className="p-6">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-200 dark:bg-green-800">
                    <UsersIcon className="h-5 w-5 text-green-600 dark:text-green-300" />
                  </div>
                  <div>
                    <div className="font-bold dark:text-white">
                      仲間との出会い
                    </div>
                  </div>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed dark:text-gray-300">
                  「同じ趣味を持つ仲間と出会えたことが一番の収穫。
                  イベントで一緒に参加したり、 お互いの作品を見せ合ったり。
                  創作仲間ができて本当に良かった。」
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-sky-50 dark:border-blue-700 dark:from-blue-950 dark:to-sky-950">
              <CardContent className="p-6">
                <div className="mb-4 flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-200 dark:bg-blue-800">
                    <TrophyIcon className="h-5 w-5 text-blue-600 dark:text-blue-300" />
                  </div>
                  <div>
                    <div className="font-bold dark:text-white">成長の実感</div>
                  </div>
                </div>
                <p className="text-muted-foreground text-sm leading-relaxed dark:text-gray-300">
                  「最初は思うような作品が作れなかったけど、
                  他の人の作品を見たり、技術を学んだりして、
                  少しずつ上達してきました。 自分の成長を実感できる場所です。」
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* タブ切り替え */}
        <section>
          <div className="mb-6 space-y-4">
            <div className="flex flex-wrap justify-center gap-4">
              <Button
                size="lg"
                variant={selectedTab === "anniversary" ? "default" : "outline"}
                onClick={() => setSelectedTab("anniversary")}
                className="font-bold dark:border-purple-600 dark:text-white"
              >
                <AwardIcon className="mr-2 h-5 w-5" />
                3周年記念作品
              </Button>
              <Button
                size="lg"
                variant={selectedTab === "before3rd" ? "default" : "outline"}
                onClick={() => setSelectedTab("before3rd")}
                className="font-bold dark:border-purple-600 dark:text-white"
              >
                <GiftIcon className="mr-2 h-5 w-5" />
                事前開催お祝い作品
              </Button>
              <Button
                size="lg"
                variant={selectedTab === "ranking" ? "default" : "outline"}
                onClick={() => setSelectedTab("ranking")}
                className="font-bold dark:border-purple-600 dark:text-white"
              >
                <TrophyIcon className="mr-2 h-5 w-5" />
                人気作品ランキング
              </Button>
            </div>

            {/* R18切り替え */}
            <div className="flex items-center justify-center gap-2">
              <Switch
                id={r18ToggleId}
                checked={data.isSensitive}
                onCheckedChange={handleR18Toggle}
              />
              <Label
                htmlFor={r18ToggleId}
                className="cursor-pointer dark:text-gray-200"
              >
                R18作品を表示
              </Label>
            </div>
          </div>

          {/* 3周年記念作品 */}
          {selectedTab === "anniversary" && data.anniversaryEvent && (
            <div className="space-y-6">
              <Card className="dark:border-purple-700 dark:bg-gray-900/50">
                <CardHeader className="bg-gradient-to-r from-purple-50 to-pink-50 dark:from-purple-950 dark:to-pink-950">
                  <CardTitle className="text-center text-2xl dark:text-white">
                    3周年記念イベント作品
                  </CardTitle>
                  <p className="text-center text-muted-foreground dark:text-gray-300">
                    Aipictors3周年を記念して投稿された作品の数々
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  {data.anniversaryEvent.awardWorks && (
                    <div className="mb-8">
                      <h3 className="mb-4 font-bold text-xl dark:text-white">
                        <StarIcon className="mr-2 inline-block h-6 w-6 text-yellow-500 dark:text-yellow-400" />
                        受賞作品
                      </h3>
                      <EventAwardWorkList
                        eventSource="OFFICIAL"
                        works={data.anniversaryEvent.awardWorks}
                        slug={data.anniversaryEvent.slug ?? ""}
                      />
                    </div>
                  )}
                  {data.anniversaryEvent.works && (
                    <EventWorkList
                      eventSource="OFFICIAL"
                      works={data.anniversaryEvent.works}
                      maxCount={data.anniversaryEvent.worksCount as number}
                      page={data.page}
                      slug={data.anniversaryEvent.slug ?? ""}
                      sort="DESC"
                      orderBy="DATE_CREATED"
                      sumWorksCount={0}
                      workType={null}
                      rating={null}
                      onClickTitleSortButton={() => {}}
                      onClickLikeSortButton={() => {}}
                      onClickBookmarkSortButton={() => {}}
                      onClickCommentSortButton={() => {}}
                      onClickViewSortButton={() => {}}
                      onClickAccessTypeSortButton={() => {}}
                      onClickDateSortButton={() => {}}
                      onClickWorkTypeSortButton={() => {}}
                      onClickIsPromotionSortButton={() => {}}
                      setWorkType={() => {}}
                      setRating={() => {}}
                      setSort={() => {}}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* 事前開催作品 */}
          {selectedTab === "before3rd" && data.before3rdEvent && (
            <div className="space-y-6">
              <Card className="dark:border-orange-700 dark:bg-gray-900/50">
                <CardHeader className="bg-gradient-to-r from-orange-50 to-yellow-50 dark:from-orange-950 dark:to-yellow-950">
                  <CardTitle className="text-center text-2xl dark:text-white">
                    事前開催お祝い作品
                  </CardTitle>
                  <p className="text-center text-muted-foreground dark:text-gray-300">
                    3周年前に投稿されたお祝い作品の一覧
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  {data.before3rdEvent.awardWorks &&
                    data.before3rdEvent.awardWorks.length > 0 && (
                      <div className="mb-8">
                        <h3 className="mb-4 font-bold text-xl dark:text-white">
                          <StarIcon className="mr-2 inline-block h-6 w-6 text-yellow-500 dark:text-yellow-400" />
                          受賞作品
                        </h3>
                        <EventAwardWorkList
                          eventSource="OFFICIAL"
                          works={data.before3rdEvent.awardWorks}
                          slug={data.before3rdEvent.slug ?? ""}
                        />
                      </div>
                    )}
                  {data.before3rdEvent.works && (
                    <EventWorkList
                      eventSource="OFFICIAL"
                      works={data.before3rdEvent.works}
                      maxCount={data.before3rdEvent.worksCount as number}
                      page={0}
                      slug={data.before3rdEvent.slug ?? ""}
                      sort="DESC"
                      orderBy="DATE_CREATED"
                      sumWorksCount={0}
                      workType={null}
                      rating={null}
                      onClickTitleSortButton={() => {}}
                      onClickLikeSortButton={() => {}}
                      onClickBookmarkSortButton={() => {}}
                      onClickCommentSortButton={() => {}}
                      onClickViewSortButton={() => {}}
                      onClickAccessTypeSortButton={() => {}}
                      onClickDateSortButton={() => {}}
                      onClickWorkTypeSortButton={() => {}}
                      onClickIsPromotionSortButton={() => {}}
                      setWorkType={() => {}}
                      setRating={() => {}}
                      setSort={() => {}}
                    />
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {/* ランキング */}
          {selectedTab === "ranking" && (
            <div className="space-y-6">
              <Card className="dark:border-yellow-700 dark:bg-gray-900/50">
                <CardHeader className="bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-950 dark:to-orange-950">
                  <CardTitle className="text-center text-2xl dark:text-white">
                    <TrophyIcon className="mr-2 inline-block h-6 w-6 text-yellow-600 dark:text-yellow-400" />
                    人気作品ランキング TOP20
                  </CardTitle>
                  <p className="text-center text-muted-foreground dark:text-gray-300">
                    2025年に最も人気を集めた作品たち
                  </p>
                </CardHeader>
                <CardContent className="pt-6">
                  {data.rankingWorks.length > 0 ? (
                    <EventWorkList
                      eventSource="OFFICIAL"
                      works={data.rankingWorks}
                      maxCount={data.rankingWorks.length}
                      page={0}
                      slug="ranking"
                      sort="DESC"
                      orderBy="LIKES_COUNT"
                      sumWorksCount={0}
                      workType={null}
                      rating={null}
                      onClickTitleSortButton={() => {}}
                      onClickLikeSortButton={() => {}}
                      onClickBookmarkSortButton={() => {}}
                      onClickCommentSortButton={() => {}}
                      onClickViewSortButton={() => {}}
                      onClickAccessTypeSortButton={() => {}}
                      onClickDateSortButton={() => {}}
                      onClickWorkTypeSortButton={() => {}}
                      onClickIsPromotionSortButton={() => {}}
                      setWorkType={() => {}}
                      setRating={() => {}}
                      setSort={() => {}}
                    />
                  ) : (
                    <p className="py-8 text-center text-muted-foreground dark:text-gray-300">
                      ランキングデータを読み込み中...
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </section>

        {/* 数字で見る3年間 */}
        <section>
          <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
            <TrendingUpIcon className="mb-2 inline-block h-8 w-8" />
            数字で見る3年間の成長
          </h2>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            <Card className="border-2 border-indigo-200 bg-gradient-to-br from-indigo-50 to-blue-50 dark:border-indigo-700 dark:from-indigo-950 dark:to-blue-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-indigo-600 dark:text-indigo-400">
                  452,347
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  投稿作品数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  3年間で45万作品以上が投稿され、
                  多様なジャンルの創作活動が展開されています
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-rose-200 bg-gradient-to-br from-rose-50 to-pink-50 dark:border-rose-700 dark:from-rose-950 dark:to-pink-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-rose-600 dark:text-rose-400">
                  5.1M+
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  いいね総数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  516万以上のいいねが贈られ、
                  クリエイター同士が互いの作品を称え合っています
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-amber-200 bg-gradient-to-br from-amber-50 to-orange-50 dark:border-amber-700 dark:from-amber-950 dark:to-orange-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-amber-600 dark:text-amber-400">
                  160,174
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  クリエイター数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  16万人以上のクリエイターが登録し、
                  日々新しい作品を生み出しています
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-violet-200 bg-gradient-to-br from-violet-50 to-purple-50 dark:border-violet-700 dark:from-violet-950 dark:to-purple-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-violet-600 dark:text-violet-400">
                  12.5M+
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  生成画像数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  1,254万枚以上の画像が生成され、
                  クリエイターの創作活動を支援しています
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-teal-200 bg-gradient-to-br from-teal-50 to-cyan-50 dark:border-teal-700 dark:from-teal-950 dark:to-cyan-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-teal-600 dark:text-teal-400">
                  2.1M+
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  コメント数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  210万件以上のコメントで、
                  活発な交流とフィードバックが行われています
                </p>
              </CardContent>
            </Card>

            <Card className="border-2 border-fuchsia-200 bg-gradient-to-br from-fuchsia-50 to-pink-50 dark:border-fuchsia-700 dark:from-fuchsia-950 dark:to-pink-950">
              <CardContent className="p-6 text-center">
                <div className="mb-2 font-bold text-4xl text-fuchsia-600 dark:text-fuchsia-400">
                  22,635
                </div>
                <div className="mb-4 font-semibold text-lg dark:text-white">
                  スタンプ数
                </div>
                <p className="text-muted-foreground text-sm dark:text-gray-300">
                  2万個以上のスタンプが作成され、
                  コミュニケーションの幅を広げています
                </p>
              </CardContent>
            </Card>
          </div>
        </section>

        {/* これからの展望 */}
        <section>
          <h2 className="mb-8 text-center font-bold text-3xl dark:text-white">
            <SparklesIcon className="mb-2 inline-block h-8 w-8" />
            これからのAipictors
          </h2>
          <Card className="border-2 border-blue-200 bg-gradient-to-br from-blue-50 to-purple-50 dark:border-blue-700 dark:from-blue-950 dark:to-purple-950">
            <CardContent className="p-8">
              <div className="space-y-6">
                <div className="text-center">
                  <p className="mb-4 font-bold text-xl dark:text-white">
                    4年目も、使いやすく楽しい場所を目指していきます
                  </p>
                  <p className="mx-auto max-w-3xl text-base leading-relaxed dark:text-gray-200">
                    3年間で築き上げてきたコミュニティをさらに発展させ、
                    より多くのクリエイターが創作活動を楽しめる環境を整えていきます。
                    皆様からのフィードバックを大切にしながら、
                    新しい機能の追加や既存機能の改善を続けていきます。
                  </p>
                </div>
                <div className="grid gap-6 md:grid-cols-2">
                  <Card className="border-blue-200 dark:border-blue-700 dark:bg-blue-950/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 dark:text-white">
                        <SparklesIcon className="h-5 w-5 text-blue-600 dark:text-blue-400" />
                        機能の改善
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm dark:text-gray-300">
                        画像生成機能や投稿機能など、
                        使いやすくなるよう改善を続けていきます。
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-purple-200 dark:border-purple-700 dark:bg-purple-950/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 dark:text-white">
                        <UsersIcon className="h-5 w-5 text-purple-600 dark:text-purple-400" />
                        交流の場
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm dark:text-gray-300">
                        作品を見たり、コメントしたり、
                        気軽に交流できる雰囲気を大切にします。
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-pink-200 dark:border-pink-700 dark:bg-pink-950/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 dark:text-white">
                        <TrophyIcon className="h-5 w-5 text-pink-600 dark:text-pink-400" />
                        イベント
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm dark:text-gray-300">
                        季節のイベントなど、参加して楽しめる
                        企画を続けていきます。
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-orange-200 dark:border-orange-700 dark:bg-orange-950/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2 dark:text-white">
                        <HeartIcon className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                        創作のサポート
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-muted-foreground text-sm dark:text-gray-300">
                        創作を続けやすい環境づくりを これからも考えていきます。
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </section>

        {/* 参加を呼びかけ */}
        <section>
          <Card className="border-2 border-purple-500 bg-gradient-to-br from-purple-100 to-pink-100 dark:border-purple-600 dark:from-purple-900 dark:to-pink-900">
            <CardContent className="p-8 text-center">
              <GiftIcon className="mx-auto mb-4 h-12 w-12 text-purple-600 dark:text-purple-400" />
              <h3 className="mb-6 font-bold text-2xl dark:text-white">
                記念イベントに参加してみませんか
              </h3>
              <p className="mx-auto mb-8 max-w-2xl text-lg dark:text-gray-200">
                3周年記念イベントに作品を投稿してくれた方には、
                特別な称号やバッジをプレゼント予定です。
              </p>
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
                <Link to="/new/image">
                  <Button
                    size="lg"
                    className="w-full bg-gradient-to-r from-purple-600 to-pink-600 px-8 py-6 font-bold text-lg shadow-xl hover:from-purple-700 hover:to-pink-700 sm:w-auto"
                  >
                    <ImageIcon className="mr-2 h-5 w-5" />
                    作品を投稿する
                  </Button>
                </Link>
                <Link to="/">
                  <Button
                    size="lg"
                    variant="outline"
                    className="w-full border-2 border-purple-600 px-8 py-6 font-bold text-lg text-purple-600 hover:bg-purple-50 sm:w-auto dark:border-purple-400 dark:text-purple-300 dark:hover:bg-purple-950"
                  >
                    トップページへ
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </div>
  )
}

const appEventQuery = graphql(
  `query AppEvent($slug: String!, $offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    appEvent(slug: $slug) {
      id
      description
      title
      slug
      thumbnailImageUrl
      headerImageUrl
      startAt
      endAt
      tag
      worksCount
      works(offset: $offset, limit: $limit, where: $where) {
        ...EventWorkListItem
      }
      awardWorks(offset: 0, limit: 20, isSensitive: false) {
        ...EventAwardWorkListItem
      }
    }
  }`,
  [EventAwardWorkListItemFragment, EventWorkListItemFragment],
)

const rankingWorksQuery = graphql(
  `query RankingWorks($offset: Int!, $limit: Int!, $where: WorksWhereInput!) {
    works(offset: $offset, limit: $limit, where: $where) {
      ...EventWorkListItem
    }
  }`,
  [EventWorkListItemFragment],
)

const siteStatsQuery = graphql(
  `query SiteStats($where: WorksWhereInput) {
    worksCount(where: $where)
  }`,
)
