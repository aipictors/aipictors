import type { MessageDescriptor } from "@lingui/core"
import { msg } from "@lingui/core/macro"
import { env } from "~/env"

type CacheControlConfig = {
  home: string
  short: string
  tenSeconds: string
  oneMinute: string
  oneHour: string
  oneDay: string
  oneWeek: string
  oneMonth: string
}

type AppConfig = {
  cacheControl: CacheControlConfig
  fcm: {
    vapidKey: string
  }
  passFeature: {
    badge: Record<"free" | "lite" | "standard" | "premium", boolean>
    noAdvertisement: Record<"free" | "lite" | "standard" | "premium", boolean>
    imageGenerationsCount: Record<
      "free" | "lite" | "standard" | "premium",
      number
    >
    imageGenerationTasksCount: Record<
      "free" | "lite" | "standard" | "premium",
      number
    >
    imageGenerationLoraModelsCount: Record<
      "free" | "lite" | "standard" | "premium",
      number
    >
    imageGenerationHistoriesCount: Record<
      "free" | "lite" | "standard" | "premium",
      number
    >
  }
  post: {
    maxImageCount: number
  }
  internalApiEndpoint: {
    promptsCheck: string
  }
  logEvent: {
    page_view: string
    share: string
    select_item: string
    login: string
  }
  generationFeature: {
    defaultImageModelIds: string[]
    imageGenerationMaxSteps: number
    imageGenerationMinSteps: number
    defaultImageModelId: string
    defaultImageModelType: string
    defaultFavoritedModelIds: string[]
    defaultImageLoraModelNames: string[]
    defaultPromptValue: string
    defaultNegativePromptValue: string
    defaultSizeType: string
    defaultScaleValue: number
    defaultStepsValue: number
    defaultSamplerValue: string
    defaultClipSkipValue: number
    samplerValues: string[]
    defaultVaeValue: string
    vaeValues: string[]
    clipSkipValues: number
    sizeValues: string[]
    defaultIsUseRecommendedPrompt: boolean
    defaultI2iImageBase64: string
    defaultI2iDenoisingStrengthSize: number
    defaultThumbnailSizeInPromptView: number
    defaultThumbnailSizeInHistoryListFull: number
    defaultThumbnailType: string
    randomPrompts: string[]
  }
  firebaseConfig: {
    apiKey: string
    authDomain: string
    projectId: string
    storageBucket: string
    messagingSenderId: string
    appId: string
    measurementId: string
  }
  cms: {
    microCms: {
      apiKey: string
    }
  }
  googleAdsense: {
    enabled: boolean
    client: string
    slots: {
      workSide: string
      workInline: string
      list: string
    }
  }
  graphql: {
    endpoint: string
  }
  query: {
    maxLimit: number
    generationTasksMaxLimit: number
    homeWorkCount: Record<string, number>
    defaultOffsetMax: number
    offsetMax: number
  }
  uploader: {
    uploadImage: string
    uploadText: string
    uploadVideo: string
  }
  downloader: {
    corsDownload: string
  }
  wordpressLink: {
    top: string
  }
  siteURL: string
  isDevelopmentMode: boolean
  defaultOgpImageUrl: string
  defaultSensitiveOgpImageUrl: string
  isReleaseMode: boolean
}

/**
 * 設定
 */
export const config: AppConfig = {
  // ブラウザには保存させず（max-age=0）、Cloudflare の拠点でだけ s-maxage の間キャッシュする（app/lib/edge-page-cache.ts）。
  // サーバー側の描画はログイン状態に依存しないので、URL ごとに使い回せる
  cacheControl: {
    get home(): string {
      return "public, max-age=0, s-maxage=60, stale-while-revalidate=300"
    },
    get short(): string {
      return "public, max-age=0, s-maxage=30, stale-while-revalidate=300"
    },
    get tenSeconds(): string {
      return "public, max-age=0, s-maxage=10, stale-while-revalidate=60"
    },
    get oneMinute(): string {
      return "public, max-age=0, s-maxage=60, stale-while-revalidate=300"
    },
    get oneHour(): string {
      return "public, max-age=0, s-maxage=120, stale-while-revalidate=900"
    },
    get oneDay(): string {
      return "public, max-age=0, s-maxage=600, stale-while-revalidate=3600"
    },
    get oneWeek(): string {
      return "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400"
    },
    get oneMonth(): string {
      return "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400"
    },
  },
  fcm: {
    get vapidKey(): string {
      return "BOvVhnNNznMu2HYzfZVdJa5hQwnAQW5Prld1gboUgkRY3rO6d3oLMP3WP0bKazNWm9AVI0LBQ8L94FTbN_Y4rn4"
    },
  },
  /**
   * パスの仕様: 認証バッジ
   */
  passFeature: {
    /**
     * 認証バッジ
     */
    badge: {
      free: false,
      lite: true,
      standard: true,
      premium: true,
    },
    /**
     * 広告非表示
     */
    noAdvertisement: {
      free: false,
      lite: true,
      standard: true,
      premium: true,
    },
    /**
     * 1日の画像生成数
     */
    imageGenerationsCount: {
      free: 10,
      lite: 50,
      standard: 100,
      premium: 200,
    },
    /**
     * 画像生成タスク数
     */
    imageGenerationTasksCount: {
      free: 1,
      lite: 1,
      standard: 2,
      premium: 3,
    },
    /**
     * LoRAモデル数
     */
    imageGenerationLoraModelsCount: {
      free: 4,
      lite: 6,
      standard: 11,
      premium: 16,
    },
    /**
     * 保護できる生成履歴の数（aipictors-system の Pass.maxProtectedImageGenerationsCount と同じ。
     * 無料は履歴の 1 ページ分 = 56 枚、ライト 100・スタンダード 150・プレミアム 200 枚）
     */
    imageGenerationHistoriesCount: {
      free: 56,
      lite: 100,
      standard: 150,
      premium: 200,
    },
  },
  /**
   * 投稿の仕様
   */
  post: {
    maxImageCount: 200,
  },
  /**
   * 内部API（未設定の場合は空文字）
   */
  internalApiEndpoint: {
    promptsCheck: "",
  },
  /**
   * ログイベント
   */
  logEvent: {
    page_view: "page_view",
    share: "share",
    select_item: "select_item",
    login: "login",
  } as const,
  /**
   * 画像生成
   */
  generationFeature: {
    /**
     * 「最近」の初期値（保存した設定がない新規ユーザーだけ。Pie Blueberry v2 / Visionary Illustrious Mix / CyberRealistic XL）
     */
    defaultImageModelIds: ["788", "717", "789"],
    imageGenerationMaxSteps: 50,
    imageGenerationMinSteps: 4,
    /**
     * デフォルトのモデルのID
     */
    defaultImageModelId: "788",
    /**
     * デフォルトのモデルの種別
     */
    defaultImageModelType: "SDXL",
    /**
     * デフォルトの生成パラメータ
     */
    defaultFavoritedModelIds: [],
    defaultImageLoraModelNames: ["flat1", "flatBG"],
    defaultPromptValue:
      "masterpiece, best quality, extremely detailed, anime, girl, skirt",
    defaultNegativePromptValue:
      "nsfw, worst quality, low quality, bad anatomy, bad hands, watermark",
    defaultSizeType: "SD3_832_1216",
    defaultScaleValue: 5,
    defaultStepsValue: 28,
    defaultSamplerValue: "Euler a",
    defaultClipSkipValue: 2,
    samplerValues: [
      "Euler a",
      "Euler",
      "Heun",
      "DPM2",
      "DPM2 a",
      "DPM++ 2S a",
      "LMS Karras",
      "DPM2 a Karras",
      "DPM++ 2S a Karras",
      "DPM++ SDE Karras",
      "DPM++ 2M Karras",
      "DPM++ 2M SDE Karras",
      "DDIM",
    ],
    defaultVaeValue: "sdxl_vae",
    vaeValues: [
      "kl-f8-anime2",
      "clearvae_v23",
      "sdxl_vae",
      "vae-ft-mse-840000-ema-pruned",
      "None",
    ],
    clipSkipValues: 2,
    sizeValues: [
      "SD1_512_512",
      "SD1_512_768",
      "SD1_768_512",
      "SD2_768_768",
      "SD2_768_1200",
      "SD2_1200_768",
      "SD1_384_960",
      "SD1_960_384",
      "SD3_1024_1024",
      "SD3_832_1216",
      "SD3_1216_832",
      "SD3_640_1536",
      "SD3_1536_640",
    ],
    defaultIsUseRecommendedPrompt: false,
    defaultI2iImageBase64: "",
    defaultI2iDenoisingStrengthSize: 0.5,
    defaultThumbnailSizeInPromptView: 7,
    defaultThumbnailSizeInHistoryListFull: 7,
    defaultThumbnailType: "light",
    /**
     * ランダム生成プロンプト一覧
     */
    randomPrompts: [
      "masterpiece, best quality, extremely",
      "(photorealistic:1.4),(RAW photo),yellow eyes,green eyes  ,odd eyes,ikemen <lora:flat2:1> <lora:flat1:1>",
      "dream pretty magic light,radiate dream pretty magic,masterpiece, best quality, extremely detailed, anime, pretty little girl,dream pretty dress, twintail, puff sleeve, pink hair, blue eyes, fantasy, watercolor, colorful, dream pretty magical girl,dream pretty ojou-sama, dream pretty butterfly,dream pretty star,dream pretty starry sky,great joy,smile",
      "(monocle),sauvage,maid,long pink hair,masterpiece, best quality, extremely detailed, anime, smile,depth of field, dynamic angle, dutch angle ,looking at viewer,in royal palace,from below<lora:flatBG:-0.7> <lora:hairdetailer:1>",
      "dream pretty Drink,dream pretty town in the background, dream pretty dress, dream pretty ,🦄,unicorn stuffed animal,masterpiece, best quality, extremely detailed, anime, dream pretty,pretty little girl, ponytail, puff sleeve,pastel pink hair,pastel green eyes, colorful, watercolor,great joy,light smile,peaceful,sit, flower,fluttering white petals,from the side",
      "masterpiece, best quality, beautiful illustration, 1girl, solo,(best quality), (ultra-detailed:1.2),(illustration),((gothic lolita girl),((Lolita style)),{(wide angle view:1.2), (long shot, wide shot:1.3), |}(short girl:1.2) (loli:1.2) (chibi:1.2) (short stature:1.1) (child girl:1.1) (toddlercon:1.1) (toddler body:1.1) (loli face:1.2) (baby face:1.1) (4yo:1.1),(beautiful detailed eyes:1.1), (highlight in eyes:1.2),(long wavy hair:1.3), (gradient hair:1.3), (((tareme))),(pink head hair:1.1), (cat ears:1.0), (nekomimi:1.0),happy, smile,((pink frilled dress)), lolita dress, happy, surprise, blush, sitting, full body,outdoor, forest, blue sky, sakura, <lora:boldline:0.8> <lora:lightline:0.2>",
      "(extremely detail game illustration:1.2), masterpiece, (insanely detailed:1.1), detail quality best quality, (very detailed:1.1), (best shadow:1.2) highly detailed light reflection, harmonious, extremely detail background, ultra-detailed, high resolution, production official art, caustics +, very detailed, illustration, novel illustration, Lustrous skin, best shadow, adorable anime round face, vivid contrasting portrait, with healthy pretty anime style makeup, masterpiece, best quality, extremely detailed, anime, masterpiece, best quality, extremely detailed, anime, (violet theme:1.6), horror, (hell), (In western-style house:1.3), (violet light:1.2), (night:1.3), mystical, devil girl, (demon tail), (bat wings on waist:1.2), Beautiful girl alone, (kawaii), cute little, loli face, 16yr old, (Bright bronze hair:1.3), (Medium Hair:1.3), A detailed face, smile, close mouth, (Orange Eyes), (Braids:1.2), medium breasts, Lustrous skin, Skindentation, from front, from above, full body shot, (long shot:1.3), indoor, (standing:1.1), maid costume, (red gotic lolite fashion), red and black dress, puffy short sleeves, (long length), frills, win red tired layers skirt, maid headdress, Giving a slight bow, skirt hold, <lora:flat2:-0.5> <lora:saturation:0.7>",
      "Gaogaigar,giant robot,giant mecha,golden body,golden lion,golden wings,golden drill,green crystal,giant golden hammer,masterpiece, best quality, extremely detailed, anime,orange eyes,golden tornado,golden storm",
      "dynamic angle,Hatsune Miku,chibi character,singing,microphone,(((monochrome))),(((monochrome illustration))),spread both arms,((((colorful musical notes)))),(((neon colored music notes))),cute dress,Live stage,neon color lighting,(green eyes),masterpiece, best quality, extremely detailed, anime,pretty little girl, great joy,smile,:d,<lora:hairdetailer:0> <lora:brighter-eye2:0.7>",
      "(masterpiece, best quality, elaborately crafted costumes, rich in details and textures, perfect anatomy, beautiful eyes, anime:1.25),(depth of field, dynamic angle, cinematic lighting:1.24),Firefighter, fire hose, a man, the man is 27 years old, frown, bravely, messy hair, short hair, (blond hair:1.3), (brown eyes:1.3), fire suit, Fire fighting",
      "masterpiece, best quality, extremely detailed, anime <lora:hairdetailer:1> <lora:make25d_type1_v100:1> , boy, shorthair, black hair, cool, glasses",
      "girl,school uniform,long hair,beauty,black hair,blunt bangs,woman,slimbody,hiah quality,streight hair, slender",
      "girl,school uniform,bob cut,black hair,blunt bangs,beauty,woman,slim body,slender,high quality",
      "the cut up figs, a cool boy, good-looking guy, handsome man, shorthair, long sleeve, silver hair, white hair, red eyes, ikemen",
    ],
  },
  /**
   * Firebaseの設定
   */
  firebaseConfig: {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    measurementId: env.VITE_FIREBASE_MEASUREMENT_ID,
  },
  /**
   * CMS
   */
  cms: {
    /**
     * MicroCMS
     */
    microCms: {
      /**
       * APIキー
       */
      apiKey:
        import.meta.env.MODE === "development"
          ? env.VITE_MICRO_CMS_API_KEY
          : ((import.meta.env.VITE_MICRO_CMS_API_KEY ?? "") as string),
    },
  },
  /**
   * Googleアドセンス
   */
  googleAdsense: {
    /**
     * クライアントID
     */
    client: "ca-pub-2116548824296763",
    /**
     * false にすると Google 広告をすべて止める
     */
    enabled: true,
    /**
     * 広告ユニット ID（AdSense の「広告ユニットごと」で作ったもの）。
     * 場所ごとの成績を見たいときは、場所ごとにユニットを作って差し替える
     */
    slots: {
      workSide: "5201832236",
      workInline: "5201832236",
      list: "5201832236",
    },
  },
  /**
   * GraphQLのエンドポイント
   */
  graphql: {
    get endpoint(): string {
      if (typeof document === "undefined") {
        return env.VITE_GRAPHQL_ENDPOINT_REMIX
      }
      return env.VITE_GRAPHQL_ENDPOINT
    },
  },
  /**
   * クエリ
   */
  query: {
    maxLimit: 800,
    generationTasksMaxLimit: 200,
    /**
     * ホームの作品一覧数
     */
    homeWorkCount: {
      ad: 16,
      novel: 16,
      video: 16,
      column: 16,
      generation: 16,
      promotion: 16,
      newUser: 16,
      award: 16,
      tag: 13,
    },
    /**
     * 未ログインでのOFFSETの最大値
     */
    defaultOffsetMax: 64 * 24,
    /**
     * ログイン済みでのOFFSETの最大値
     */
    offsetMax: 64 * 24,
  },
  uploader: {
    uploadImage: env.VITE_WORKERS_UPLOADER,
    uploadText: env.VITE_WORKERS_TEXT_UPLOADER,
    uploadVideo: (env.VITE_WORKERS_STREAM_UPLOADER ??
      "/api/upload-stream-video") as string,
  },
  downloader: {
    corsDownload: (env.VITE_WORKERS_CORS_DOWNLOAD ??
      "https://aipictors-cors-download.aipictors.workers.dev") as string,
  },
  /**
   * ワードプレスリンク
   */
  wordpressLink: {
    top: "https://www.aipictors.com",
  },
  /**
   * サイトのURL
   */
  siteURL: env.VITE_APP_URL,
  /**
   * ローカル環境である
   */
  isDevelopmentMode: import.meta.env.MODE === "development",
  /**
   * デフォルトのOGP画像
   */
  defaultOgpImageUrl:
    "https://pub-c8b482e79e9f4e7ab4fc35d3eb5ecda8.r2.dev/aipictors-ogp.jpg",
  /**
   * デフォルトのセンシティブOGP画像
   */
  defaultSensitiveOgpImageUrl:
    "https://assets.aipictors.com/aipictors_sensitive_image.webp",
  /**
   * 本番環境である
   */
  isReleaseMode: import.meta.env.MODE !== "development",
}

/**
 * キーコードの型定義
 */
export enum KeyCodes {
  F = "KeyF",
  ALLOW_LEFT = "ArrowLeft",
  ALLOW_RIGHT = "ArrowRight",
  ESCAPE = 27,
}

/**
 * meta の文。固定の文は msg の記述子（context "meta"。英語などは訳のファイル）、
 * 投稿者の文など日英の 2 つで持つ値は文字列（英語は enTitle・enDescription。日本語以外は英語）
 */
export type MetaText = string | MessageDescriptor

export interface MetaData {
  title?: MetaText
  /** title が文字列のときの日本語以外の文 */
  enTitle?: string
  description?: MetaText
  /** description が文字列のときの日本語以外の文 */
  enDescription?: string
  /** 一覧の 2 ページ目以降のページ番号（1 始まり）。2 以上なら title に「（2ページ目）」を足す */
  pageNumber?: number
  image?: string | null
  isIndex?: boolean
  isTop?: boolean
  ogp?: {
    title?: string
    description?: string
    image?: string | null
  }
}

/**
 * Meta information settings
 */
export const META: { [key: string]: MetaData } = {
  ALBUMS: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  HOME: {
    // 空にするとトップのタイトル（create-meta.ts の siteMessages.topTitle）になる
    title: "",
    enTitle: "",
    description: msg({
      message:
        "Aipictors（AIピクターズ）は、AIイラスト・AIフォト・AI動画を投稿・閲覧できるAI画像投稿サイトです。70万件以上の作品とプロンプト、タグ・ランキング・お題から好きな作品を見つけられ、ブラウザで無料のAI画像生成もできます。",
      context: "meta",
    }),
    isIndex: true,
    isTop: true,
  },
  STYLES: {
    title: msg({ message: "絵柄・テイストでさがす", context: "meta" }),
    description: msg({
      message:
        "自分の絵柄やこだわりを持って投稿しているAIイラストの作家を、水彩・厚塗り・リアル・ちびキャラ・白黒・漫画・風景・ケモノ・メカなどのテイストや、二次創作・ホラーなどのタグで探せます。最近アクティブな作家から、前に投稿していた作家まで見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  STYLE_DETAIL: {
    title: msg({ message: "{style}のAIイラスト作家", context: "meta" }),
    description: msg({
      message:
        "{style}の絵柄で投稿しているAIイラストの作家の一覧です。代表作・よく付けるタグ・最後に投稿した日を見比べて、好みの作家を見つけられます。最近アクティブな作家から、前に投稿していた作家まで探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  ARCHIVE: {
    title: msg({ message: "過去の名作", context: "meta" }),
    description: msg({
      message:
        "Aipictorsに投稿された過去のAIイラスト・AIフォトから、ぴくたーちゃんが毎日選び直して紹介します。年別・春夏秋冬・殿堂から探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  STYLES_SENSITIVE: {
    title: msg({ message: "絵柄・テイストでさがす（R18）", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けに、自分の絵柄やこだわりを持って投稿しているR18のAIイラストの作家を、テイストやタグで探せます。",
      context: "meta",
    }),
    isIndex: false,
  },
  STYLE_DETAIL_SENSITIVE: {
    title: msg({ message: "{style}のAIイラスト作家（R18）", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けに、{style}の絵柄で投稿しているR18のAIイラストの作家を一覧で紹介します。",
      context: "meta",
    }),
    isIndex: false,
  },
  ARCHIVE_SENSITIVE: {
    title: msg({ message: "過去の名作（R18）", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けに、過去に人気だったR18のAIイラストを毎日選び直して紹介します。年別・春夏秋冬・殿堂から探せます。",
      context: "meta",
    }),
    isIndex: false,
  },
  HOME_2D: {
    title: msg({ message: "イラスト一覧", context: "meta" }),
    description: msg({
      message:
        "最新・人気のAIイラスト一覧です。いろいろなモデルで生成された2DのAIイラストを、プロンプトと一緒に探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  HOME_3D: {
    title: msg({ message: "フォト一覧", context: "meta" }),
    description: msg({
      message:
        "最新・人気のAIフォト・3D作品の一覧です。実写風・3DのAI画像を、使われたモデルやプロンプトと一緒に探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POSTS_INDEX: {
    title: msg({ message: "すべての作品", context: "meta" }),
    description: msg({
      message:
        "Aipictorsに投稿されたAIイラスト・AIフォト・AI動画・AI小説の新着一覧です。2D・2.5D・3Dのジャンル別の入口や、今週の人気作品からも探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  NOVELS: {
    title: msg({ message: "AI小説の一覧", context: "meta" }),
    description: msg({
      message:
        "Aipictorsに投稿されたAI小説の一覧です。AIと一緒に書かれた物語や、AIイラストの挿絵つきの小説を、新着順・人気順で読めます。",
      context: "meta",
    }),
    isIndex: true,
  },
  VIDEOS: {
    title: msg({ message: "AI動画を探す", context: "meta" }),
    description: msg({
      message:
        "Aipictorsに投稿されたAI動画を、キーワード・タグ・つくったAI（MiniMax・Seedance・Kling・Grokなど）・人気順・新着順で探せます。マウスを乗せるとその場でプレビューが流れます。",
      context: "meta",
    }),
    isIndex: true,
  },
  NOTES: {
    title: msg({ message: "AIイラストのコラム一覧", context: "meta" }),
    description: msg({
      message:
        "Aipictorsに投稿されたコラムの一覧です。AIイラストの作り方のコツ、プロンプトの工夫、制作の裏話などを、人気順・新着順で読めます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POSTS_2D: {
    title: msg({
      message: "2DのAIイラスト・アニメ調の人気作品",
      context: "meta",
    }),
    description: msg({
      message:
        "アニメ調・イラスト調の2D AIイラストを、今週の人気作品やタグから探せます。公開されているプロンプトを参考に、自分でも無料で生成・投稿できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POSTS_2_5D: {
    title: msg({ message: "2.5D・セミリアルのAIイラスト", context: "meta" }),
    description: msg({
      message:
        "アニメと実写の中間の質感を持つ2.5D（セミリアル）のAIイラストを、今週の人気作品やタグから探せます。プロンプトを参考に自分でも無料で生成できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POSTS_3D: {
    title: msg({ message: "3D・実写風のAI画像とAIフォト", context: "meta" }),
    description: msg({
      message:
        "写真のようなAIフォト、ポートレート、AIグラビア、3D調のAI画像を、今週の人気作品やタグから探せます。プロンプトを参考に自分でも無料で生成できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  HOME_SENSITIVE: {
    title: msg({
      message: "R18 AIイラスト・AIエロ画像｜新着・ランキング・人気タグ",
      context: "meta",
    }),
    description: msg({
      message:
        "18歳以上の方向けの成人向けAIイラスト・AIエロ画像の投稿コーナーです。新着作品、デイリーランキング、人気タグ、シリーズから探せて、プロンプト（呪文）を公開している作品もあります。",
      context: "meta",
    }),
    isIndex: true,
    isTop: true,
  },
  SENSITIVE_DEFAULT: {
    title: msg({ message: "R18 AIイラスト", context: "meta" }),
    description: msg({
      message: "18歳以上の方向けの成人向けAIイラストのページです。",
      context: "meta",
    }),
    isIndex: false,
  },
  SENSITIVE_VIDEOS: {
    title: msg({ message: "R18 AI動画を探す", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、成人向けのAI動画を、キーワード・タグ・つくったAI・人気順・新着順で探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_NOVELS: {
    title: msg({ message: "R18 AI小説の一覧", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、成人向けのAI小説の一覧です。新着順・人気順で読めます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_NOTES: {
    title: msg({ message: "R18 コラムの一覧", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、成人向けのコラムの一覧です。人気順・新着順で読めます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_HOME_2D: {
    title: msg({ message: "R18 AIイラスト（2D）一覧", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、2Dの成人向けAIイラスト一覧です。新着と人気の作品をプロンプトと一緒に探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_HOME_2_5D: {
    title: msg({ message: "R18 AIイラスト（2.5D）一覧", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、2.5Dの成人向けAIイラスト一覧です。新着と人気の作品をプロンプトと一緒に探せます。",
      context: "meta",
    }),
    isIndex: false,
  },
  SENSITIVE_HOME_3D: {
    title: msg({ message: "R18 AIフォト一覧", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、実写風の成人向けAI画像の一覧です。新着と人気の作品をプロンプトと一緒に探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_THEMES: {
    title: msg({ message: "R18 AIイラストのお題", context: "meta" }),
    description: msg({
      message:
        "毎日変わるお題に沿って投稿された、18歳以上の方向けのAIイラストの一覧です。今日のお題と過去のお題を見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_ALBUMS: {
    title: msg({ message: "R18 AIイラストのシリーズ", context: "meta" }),
    description: msg({
      message:
        "続きものやテーマごとにまとめられた、18歳以上の方向けのAIイラストのシリーズ一覧です。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_NEW_COMMENTS: {
    title: msg({ message: "新着コメント（R18）", context: "meta" }),
    description: msg({
      message: "R18の作品に寄せられた新着コメントの一覧です。",
      context: "meta",
    }),
    isIndex: false,
  },
  RELEASES: {
    title: msg({ message: "リリース情報", context: "meta" }),
    description: msg({
      message:
        "Aipictorsの最新のアップデート、不具合対応、メンテナンスのお知らせをまとめています。",
      context: "meta",
    }),
    isIndex: true,
  },
  ROADMAP: {
    title: msg({ message: "ロードマップ", context: "meta" }),
    description: msg({
      message: "AIpictorsの歩みと展望 - これまでの軌跡と今後の開発計画",
      context: "meta",
    }),
    isIndex: true,
  },
  MILESTONES: {
    title: msg({ message: "開発予定", context: "meta" }),
    description: msg({
      message:
        "Aipictorsでいま開発している機能と、これまでにリリースした機能の一覧です。",
      context: "meta",
    }),
    isIndex: true,
  },
  EVENTS: {
    title: msg({ message: "イベント一覧", context: "meta" }),
    description: msg({
      message:
        "Aipictors で開催中・過去のAIイラストのイベント・コンテストの一覧です。",
      context: "meta",
    }),
    isIndex: true,
  },
  EVENTS_INDEX: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  RANKINGS: {
    title: msg({ message: "ランキング", context: "meta" }),
    description: msg({
      message:
        "Aipictors のAIイラスト・AI画像のランキングです。デイリー・ウィークリー・マンスリーで人気の作品とクリエイターを見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POPULAR_WORKS: {
    title: msg({ message: "今日の人気作品", context: "meta" }),
    description: msg({
      message:
        "Aipictors で毎日お昼に選ばれる、いいねの多いAIイラストの人気作品 100 件です。過去の日の人気作品も見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  ROOKIE_RANKINGS: {
    title: msg({ message: "ルーキーランキング", context: "meta" }),
    description: msg({
      message:
        "Aipictors に来たばかりのクリエイターと、まだランキングに入ったことがないクリエイターの作品だけで競う、毎日のランキングです。",
      context: "meta",
    }),
    isIndex: true,
  },
  THEMES: {
    title: msg({ message: "お題", context: "meta" }),
    description: msg({
      message:
        "毎日 0 時に変わるお題に沿って、AIイラストを投稿して楽しめます。今日のお題と過去のお題、投稿された作品を見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  ABOUT: {
    title: msg({ message: "このサイトについて", context: "meta" }),
    description: msg({
      message:
        "Aipictors（AIピクターズ）は、AIで作ったイラスト・写真・動画・小説を投稿・閲覧できる日本のAI画像投稿サイトです。2022年11月公開、70万件以上の作品と20万人以上の登録ユーザー。機能・料金・運営会社・よくある質問をまとめています。",
      context: "meta",
    }),
    isIndex: true,
  },
  CALENDAR: {
    title: msg({
      message: "ぴくたーちゃんカレンダー 2027年版（無料PDF）",
      context: "meta",
    }),
    description: msg({
      message:
        "Aipictors公式マスコット「ぴくたーちゃん」の2027年カレンダーを無料でダウンロードできます。A4縦・12か月分・祝日入りのPDFで、ログインは不要です。",
      context: "meta",
    }),
    image: "https://assets.aipictors.com/calendar/2027/ogp.jpg",
    isIndex: true,
  },
  PRESSKIT: {
    title: msg({ message: "プレスキット", context: "meta" }),
    description: msg({
      message:
        "Aipictorsのロゴ素材をダウンロードできます。メディア掲載や紹介記事などでご活用ください。",
      context: "meta",
    }),
    isIndex: true,
  },
  HELP_WITHDRAWAL: {
    title: msg({
      message: "アカウントの削除（退会）について",
      context: "meta",
    }),
    description: msg({
      message:
        "Aipictorsのアカウントと関連データを削除する手順と、削除されるデータ、残るデータを説明します。",
      context: "meta",
    }),
    isIndex: true,
  },
  HELP_RATINGS: {
    title: msg({
      message: "年齢区分（全年齢・R-15・R-18・R-18G）ガイド",
      context: "meta",
    }),
    description: msg({
      message:
        "Aipictorsの年齢区分（全年齢・R-15・R-18・R-18G）ごとの内容の目安、作品が出る場所と見られる人、迷ったときの決め方、投稿するときに気をつけることをまとめました。",
      context: "meta",
    }),
    isIndex: true,
  },
  HELP: {
    title: msg({
      message:
        "使い方ガイド｜ぴくたーちゃんの4コマでわかる投稿・AI生成・推し・換金",
      context: "meta",
    }),
    description: msg({
      message:
        "Aipictorsの使い方をぴくたーちゃんの4コマ漫画で解説。作品の投稿・AI画像生成・いいねやコメント・コインでの推しから、クリエイター報酬（換金）・有料リクエスト・宣伝枠などの新機能まで、初めてでもわかります。",
      context: "meta",
    }),
    image: "https://www.aipictors.com/images/help-manga/og.jpg",
    isIndex: true,
  },
  CONTACT: {
    title: msg({ message: "お問い合わせ", context: "meta" }),
    description: msg({
      message: "Contact us for inquiries and feedback",
      context: "meta",
    }),
    isIndex: true,
  },
  TERNS: {
    title: msg({ message: "利用規約", context: "meta" }),
    description: msg({
      message: "Information about the Aipictors terms of use",
      context: "meta",
    }),
    isIndex: true,
  },
  TAGS: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  NEW_WORKS: {
    title: msg({ message: "新着のAIイラスト・AI画像", context: "meta" }),
    description: msg({
      message:
        "Aipictors に投稿された新着のAIイラスト・AIフォト・AI動画の一覧です。プロンプトつきの作品をいちばん新しい順に見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  RECOMMENDED_FEED: {
    title: msg({
      message: "おすすめ - ここ3日の人気・あなた向けのAIイラスト",
      context: "meta",
    }),
    description: msg({
      message:
        "ここ3日に投稿されたAIイラスト・AI画像から、反応の多い作品やフォロー・いいねに合わせた作品を選んで並べています。",
      context: "meta",
    }),
    isIndex: true,
  },
  FOLLOW_FEED: {
    title: msg({
      message: "フォロー中・お気に入りタグの新着",
      context: "meta",
    }),
    description: msg({
      message:
        "フォローしているクリエイターとお気に入りタグの新しい作品の一覧です。",
      context: "meta",
    }),
    // 人ごとに中身が違うので検索結果には載せない
    isIndex: false,
  },
  USERS: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  USERS_SEARCH: {
    title: msg({ message: "ユーザー検索", context: "meta" }),
    description: msg({
      message:
        "Aipictorsのクリエーターを名前で探せます。作品のサムネイルを見ながらお気に入りの作者を見つけましょう。",
      context: "meta",
    }),
    isIndex: true,
  },
  GUIDELINE: {
    title: msg({ message: "コミュニティガイドライン", context: "meta" }),
    description: msg({
      message:
        "Aipictorsを安全で創造的なコミュニティとして維持するための、投稿や交流のルールと禁止事項です。",
      context: "meta",
    }),
    isIndex: true,
  },
  THEME_PROPOSALS: {
    title: msg({ message: "お題の提案", context: "meta" }),
    description: msg({
      message:
        "Aipictorsのお題を誰でも提案できます。お題の日の30日前に締め切り、いいねがいちばん多い案を採用。採用されるとお題ページに名前が載ります。",
      context: "meta",
    }),
    isIndex: true,
  },
  PRIVACY: {
    title: msg({ message: "プライバシーポリシー", context: "meta" }),
    description: msg({
      message:
        "Aipictors における個人情報の利用目的、第三者開示、Cookie の使用、アクセス解析についての方針です。",
      context: "meta",
    }),
    isIndex: true,
  },
  APP: {
    title: msg({ message: "アプリ", context: "meta" }),
    description: msg({
      message:
        "AIイラスト投稿サイトAipictorsのアプリ。通知を受け取ったり、フォローしたクリエーターの作品をどこでもチェックできます。",
      context: "meta",
    }),
    isIndex: true,
  },
  POSTS: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  CONTRIBUTORS: {
    title: msg({ message: "貢献者一覧", context: "meta" }),
    description: msg({
      message: "List of contributors to Aipictors",
      context: "meta",
    }),
    image: "https://assets.aipictors.com/geometric_shapes.webp",
    isIndex: true,
  },
  RANKINGS_MONTHLY: {
    title: msg({ message: "月間ランキング", context: "meta" }),
    description: msg({
      message: "AI illustration monthly ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  RANKINGS_WEEK: {
    title: msg({ message: "週間ランキング", context: "meta" }),
    description: msg({
      message: "AI illustration weekly ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  RANKINGS_DAY: {
    title: msg({ message: "デイリーランキング", context: "meta" }),
    description: msg({
      message: "AI illustration daily ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  AI_RANKINGS_MONTHLY: {
    title: msg({ message: "AI評価月間ランキング", context: "meta" }),
    description: msg({
      message: "AI evaluation monthly ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  AI_RANKINGS_WEEK: {
    title: msg({ message: "AI評価週間ランキング", context: "meta" }),
    description: msg({
      message: "AI evaluation weekly ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  AI_RANKINGS_DAY: {
    title: msg({ message: "AI評価デイリーランキング", context: "meta" }),
    description: msg({
      message:
        "AI が評価した点数で決まる、AIイラストのデイリーランキングです。上位の作品にはぴくたーちゃんのコメントがつきます。",
      context: "meta",
    }),
    isIndex: true,
  },
  RELEASE: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  SENSITIVE_POPULAR_WORKS: {
    title: msg({ message: "今日のR18人気作品", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、毎日お昼に選ばれるいいねの多いAIイラストの人気作品です。過去の日の人気作品も見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_RANKINGS: {
    title: msg({ message: "R18 AIイラストランキング", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けのAIイラストのランキングです。毎日の人気作品を、作品とクリエイターの両方で見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_ROOKIE_RANKINGS: {
    title: msg({ message: "R18 ルーキーランキング", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けの、新しいクリエイターとまだランキングに入ったことがないクリエイターの作品だけで競う毎日のランキングです。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_RANKINGS_DAY: {
    title: msg({
      message: "R18 AIイラスト デイリーランキング",
      context: "meta",
    }),
    description: msg({
      message:
        "18歳以上の方向けのAIイラストのデイリーランキングです。その日に人気だった作品を順位で見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_RANKINGS_WEEK: {
    title: msg({ message: "R18 AIイラスト 週間ランキング", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けのAIイラストの週間ランキングです。その週に人気だった作品を順位で見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_RANKINGS_MONTHLY: {
    title: msg({ message: "R18 AIイラスト 月間ランキング", context: "meta" }),
    description: msg({
      message:
        "18歳以上の方向けのAIイラストの月間ランキングです。その月に人気だった作品を順位で見られます。",
      context: "meta",
    }),
    isIndex: true,
  },
  SENSITIVE_THEME_RANKINGS_WEEK: {
    title: msg({ message: "センシティブ週間お題ランキング", context: "meta" }),
    description: msg({
      message: "Sensitive AI illustration weekly theme ranking information",
      context: "meta",
    }),
    isIndex: true,
  },
  SEARCH: {
    title: msg({ message: "検索", context: "meta" }),
    description: msg({
      message: "You can search the latest AI illustrations",
      context: "meta",
    }),
    isIndex: true,
  },
  MODELS: {
    title: msg({
      message: "AI画像生成モデル一覧（LoRA・チェックポイント）",
      context: "meta",
    }),
    description: msg({
      message:
        "SDXL・Illustrious・NoobAI・Pony などの LoRA・チェックポイントを探して、そのままブラウザで画像生成できます。みんながアップロードしたモデルと公式モデルを、人気順・新着順やトリガーワードで探せます。",
      context: "meta",
    }),
    isIndex: true,
  },
  USER_MODEL: {
    title: "{{title}}",
    enTitle: "{{title}}",
    description: "{{description}}",
    enDescription: "{{description}}",
    image: "{{url}}",
    isIndex: true,
  },
  OFFICIAL_LORA: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  LORA_TRAINING: {
    title: msg({ message: "LoRA を学習する", context: "meta" }),
    description: msg({
      message: "自分の絵やキャラクターの画像から LoRA を作れます",
      context: "meta",
    }),
    isIndex: false,
  },
  USER_MODEL_UPLOAD: {
    title: msg({ message: "モデルをアップロード", context: "meta" }),
    description: msg({
      message:
        "LoRA やチェックポイントをアップロードして、みんなで生成に使えます",
      context: "meta",
    }),
    isIndex: false,
  },
  MODEL_LIBRARY: {
    title: msg({ message: "モデルライブラリ", context: "meta" }),
    description: msg({
      message:
        "公式モデル・みんなのモデル・自分のモデルをまとめて探して、アップロードや整理ができます",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_USER_MODELS: {
    title: msg({ message: "自分のモデル", context: "meta" }),
    description: msg({
      message: "アップロードしたモデルの管理",
      context: "meta",
    }),
    isIndex: false,
  },
  MODEL: {
    title: "{{title}}",
    enTitle: "{{enTitle}}",
    description: "{{description}}",
    enDescription: "{{enDescription}}",
    image: "{{url}}",
    isIndex: true,
  },
  LOGIN: {
    title: msg({ message: "ログイン", context: "meta" }),
    description: msg({
      message:
        "Aipictorsにログインして、作品へのいいねやフォロー、画像生成、作品の投稿を楽しみましょう。",
      context: "meta",
    }),
    isIndex: true,
  },
  GENERATION: {
    title: msg({
      message: "無料のAI画像生成・AIイラスト生成（日本語OK）",
      context: "meta",
    }),
    description: msg({
      message:
        "ブラウザだけで使える無料のAI画像生成。日本語のプロンプトからAIイラスト・アニメ絵・リアル系の画像を作れます。毎日10枚まで無料、SDXL・Illustrious・Pony などのモデルやLoRA、みんながアップロードしたモデルにも対応。できた画像はそのまま投稿できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  VIDEO_GENERATION: {
    title: msg({
      message: "AI動画生成｜画像から動画を無料で作れる（日本語OK）",
      context: "meta",
    }),
    description: msg({
      message:
        "画像や文章から、音つきのAI動画を作れます。日本語のプロンプトでOK、毎月の無料枠あり。できた動画はそのまま作品として投稿できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  STUDIO_SCENES: {
    title: msg({ message: "みんなの3Dシーン・ポーズ素材", context: "meta" }),
    description: msg({
      message:
        "Aipictorsの3Dスタジオで作られたシーン・ポーズ・人物・家具の配置を探せます。タグやキーワードで探して、そのままスタジオに読み込んでAIイラストの構図に使えます。",
      context: "meta",
    }),
    image: "{{url}}",
    // 3Dスタジオが確認中のあいだは検索に出さない（公開するときに true にする）
    isIndex: false,
  },
  STUDIO_SCENE: {
    title: "{{title}}",
    description: "{{description}}",
    image: "{{url}}",
    isIndex: false,
  },
  GENERATION_ABOUT: {
    title: msg({ message: "生成機能について", context: "meta" }),
    description: msg({
      message:
        "AipictorsのAI画像生成は毎日10枚まで無料。イラストからリアル系まで、みんなのモデルやLoRAで本格生成できます。無料は1回1枚、ライト・スタンダード・プレミアムプランなら1回のクリックで4枚、1日最大200枚まで生成できます。",
      context: "meta",
    }),
    image: "{{url}}",
    isIndex: true,
  },
  GENERATION_PLANS: {
    title: msg({ message: "生成機能のプラン", context: "meta" }),
    description: msg({
      message:
        "Aipictorsの画像生成のプラン。ライト月額480円・スタンダード月額1,980円・プレミアム月額3,980円で、1回のクリックで4枚、1日最大200枚まで生成できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  TERMS: {
    title: msg({ message: "利用規約", context: "meta" }),
    description: msg({
      message:
        "AIイラスト投稿サイトAipictorsの利用規約です。ご利用の前にご確認ください。",
      context: "meta",
    }),
    isIndex: true,
  },
  R18_TERMS: {
    title: msg({ message: "R18コンテンツ利用規約", context: "meta" }),
    description: msg({
      message: "R18およびR18Gコンテンツ投稿時の追加ルール",
      context: "meta",
    }),
    isIndex: true,
  },
  GENERATION_TERMS: {
    title: msg({ message: "生成機能の利用規約", context: "meta" }),
    description: msg({
      message: "Explanation of the terms of use for the generation feature",
      context: "meta",
    }),
    isIndex: true,
  },
  SPECIFIED_COMMERCIAL_TRANSACTION: {
    title: msg({ message: "特定商取引法に基づく表示", context: "meta" }),
    description: msg({
      message: "Information based on the Specified Commercial Transaction Law",
      context: "meta",
    }),
    isIndex: true,
  },
  FAN_WORKS_POLICY: {
    title: msg({
      message: "二次創作と収益化についての運営の考え方",
      context: "meta",
    }),
    description: msg({
      message:
        "二次創作の投稿と推し・クリエイター報酬についての Aipictors 運営の立場",
      context: "meta",
    }),
    isIndex: true,
  },
  PREMIUM_COINS_POLICY: {
    title: msg({ message: "プレミアムコイン規約・ポリシー", context: "meta" }),
    description: msg({
      message:
        "プレミアムコインの有効期限、利用条件、前払式支払手段に関する表示",
      context: "meta",
    }),
    isIndex: true,
  },
  STICKERS: {
    title: msg({ message: "AIイラストスタンプ広場", context: "meta" }),
    description: msg({
      message:
        "みんなが作ったAIイラストのスタンプを探して、作品のコメントで使えます。作成ツールや手元の画像からスタンプを作って公開することもできます。",
      context: "meta",
    }),
    isIndex: true,
  },
  STICKER: {
    title: msg({ message: "「{title}」のAIイラストスタンプ", context: "meta" }),
    description: msg({
      message:
        "{user} さんが作ったAIイラストのスタンプ「{title}」。マイスタンプに追加すると、作品のコメントで使えます。",
      context: "meta",
    }),
    image: "{{image}}",
    isIndex: true,
  },
  ACCOUNT_RECOVERY: {
    title: msg({ message: "元のアカウントに戻る", context: "meta" }),
    description: msg({
      message:
        "別のログイン方法で新しいアカウントができてしまったときに、本人確認をして元のアカウントに戻れます。",
      context: "meta",
    }),
    isIndex: false,
  },
  SUPPORT_CHAT: {
    title: msg({ message: "お問い合わせ", context: "meta support chat" }),
    description: msg({
      message: "チャットでAipictorsのサポートにお問い合わせいただけます。",
      context: "meta",
    }),
    isIndex: false,
  },
  PLUS: {
    title: msg({ message: "料金プラン（Aipictors+）", context: "meta" }),
    description: msg({
      message:
        "Aipictors+の料金プラン。ライト月額480円・スタンダード月額1,980円・プレミアム月額3,980円、初月半額キャンペーン中。1回のクリックで4枚生成、1日最大200枚、広告の非表示、画像から生成など。いつでも解約できます。",
      context: "meta",
    }),
    isIndex: true,
  },
  NEW_IMAGE: {
    title: msg({ message: "画像投稿", context: "meta" }),
    description: msg({
      message: "AIイラストや動画を投稿できます。",
      context: "meta",
    }),
    isIndex: false,
  },
  NEW_ANIMATION: {
    title: msg({ message: "動画投稿", context: "meta" }),
    description: msg({
      message: "You can post videos",
      context: "meta",
    }),
    isIndex: false,
  },
  NEW_TEXT: {
    title: msg({ message: "小説・コラム投稿", context: "meta" }),
    description: msg({
      message: "小説やコラムを投稿できます。",
      context: "meta",
    }),
    isIndex: false,
  },
  NOTIFICATIONS: {
    title: msg({ message: "通知履歴", context: "meta" }),
    description: msg({
      message: "You can check your notification history",
      context: "meta",
    }),
    isIndex: false,
  },
  NEW_PROFILE: {
    title: msg({ message: "プロフィール作成", context: "meta" }),
    description: msg({
      message: "You can create your profile",
      context: "meta",
    }),
    isIndex: false,
  },
  NEW_SETTINGS: {
    title: msg({ message: "ユーザ設定作成", context: "meta" }),
    description: msg({
      message: "You can create your user settings",
      context: "meta",
    }),
    isIndex: false,
  },
  NEW_TAGS: {
    title: msg({ message: "好きなタグを選ぶ", context: "meta" }),
    description: msg({
      message: "Choose tags you like",
      context: "meta",
    }),
    isIndex: false,
  },
  COMPLETED_SETTINGS: {
    title: msg({ message: "設定完了！", context: "meta" }),
    description: msg({
      message: "This page is displayed when the settings are completed",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_ACCOUNT: {
    title: msg({ message: "アカウント設定", context: "meta" }),
    description: msg({
      message: "You can configure your account settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_DISCORD: {
    title: msg({ message: "Discord 連携", context: "meta" }),
    description: msg({
      message: "Discord の名前の横に実績やレベルを表示できます",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_CREATOR_REWARDS: {
    title: msg({ message: "クリエイター報酬", context: "meta" }),
    description: msg({
      message: "推しで受け取った報酬の明細と、銀行口座への振込",
      context: "meta",
    }),
    isIndex: false,
  },
  REQUEST_PLANS: {
    title: msg({ message: "プラン一覧（有料リクエスト）", context: "meta" }),
    description: msg({
      message:
        "クリエイターのプラン（イラスト・アイコン・キャラクターなど）を選んで、コインでリクエスト。お断り・期限切れのときはコインを全額返却",
      context: "meta",
    }),
    isIndex: true,
  },
  REQUEST_PLAN: {
    title: msg({ message: "{title}（プラン）", context: "meta" }),
    description: "{{description}}",
    enDescription: "{{description}}",
    image: "{{image}}",
    isIndex: true,
  },
  REQUEST_SHOWCASE: {
    title: msg({ message: "リクエストの実績", context: "meta" }),
    description: msg({
      message:
        "有料リクエストのプランで作られ、依頼者が公開を許可した作品（透かし入り）",
      context: "meta",
    }),
    isIndex: true,
  },
  REQUESTS: {
    title: msg({ message: "リクエストの管理", context: "meta" }),
    description: msg({
      message: "受けたリクエスト・出したリクエストの管理",
      context: "meta",
    }),
    isIndex: false,
  },
  REQUEST_NEW: {
    title: msg({ message: "リクエストする", context: "meta" }),
    description: msg({
      message: "コインでリクエストする",
      context: "meta",
    }),
    isIndex: false,
  },
  REQUEST_DETAIL: {
    title: msg({ message: "リクエスト", context: "meta" }),
    description: msg({
      message: "リクエストの詳細",
      context: "meta",
    }),
    isIndex: false,
  },
  REQUESTS_TERMS: {
    title: msg({ message: "有料リクエスト規約", context: "meta" }),
    description: msg({
      message:
        "Aipictors の有料リクエスト（プラン）の規約・禁止事項・トラブルのときの扱い",
      context: "meta",
    }),
    isIndex: true,
  },
  ADMIN_REQUESTS: {
    title: msg({ message: "有料リクエストの管理", context: "meta" }),
    description: msg({
      message: "有料リクエストの通報・強制キャンセル・強制完了",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_REQUESTS: {
    title: msg({ message: "プランとリクエストの受付", context: "meta" }),
    description: msg({
      message: "プラン（出品メニュー）の作成とリクエストの受付",
      context: "meta",
    }),
    isIndex: false,
  },
  PROMOTION: {
    title: msg({ message: "宣伝枠のご案内", context: "meta" }),
    description: msg({
      message:
        "作品を 7 日間トップの「おすすめ作品」の先頭に PR の印付きで出せる宣伝枠の見え方・出し方（プランの特典・プレミアムコイン）・ルール",
      context: "meta",
    }),
    isIndex: true,
  },
  CREATOR_REWARDS_TERMS: {
    title: msg({ message: "クリエイター報酬規約", context: "meta" }),
    description: msg({
      message:
        "Aipictors のクリエイター報酬（推しに応じた報酬の銀行振込）の規約",
      context: "meta",
    }),
    isIndex: true,
  },
  SETTINGS_COINS: {
    title: msg({ message: "コイン", context: "meta" }),
    description: msg({
      message: "コインの残高・履歴・有効期限を確認できます",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_NOTIFICATION: {
    title: msg({ message: "通知・いいね設定", context: "meta" }),
    description: msg({
      message: "You can configure your notification and like settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_ACCOUNT_PASSWORD: {
    title: msg({ message: "パスワード設定", context: "meta" }),
    description: msg({
      message: "You can configure your password settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_ACCOUNT_WITHDRAWAL: {
    title: msg({ message: "退会", context: "meta" }),
    description: msg({
      message: "You can withdraw your account",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_MUTE_USERS: {
    title: msg({ message: "ユーザミュート設定", context: "meta" }),
    description: msg({
      message: "You can configure your user mute settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_BLOCK_USERS: {
    title: msg({ message: "ユーザブロック設定", context: "meta" }),
    description: msg({
      message: "You can configure your user block settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_COLOR: {
    title: msg({ message: "画面の表示・テーマ", context: "meta" }),
    description: msg({
      message: "作品一覧のいいね数の表示と、ライト・ダーク・テーマの色の設定",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_SUPPORT: {
    title: msg({ message: "推し設定", context: "meta" }),
    description: msg({
      message: "You can configure your support settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_OSHI_DISPLAY: {
    title: msg({ message: "推しの表示", context: "meta" }),
    description: msg({
      message: "推し・推しランキングを自分の画面に表示しない設定",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_TRANSLATION_NAMES: {
    title: msg`翻訳で使う名前`,
    description: msg`キャラ名などが、作品の自動翻訳で違う訳にならないように登録します`,
    isIndex: false,
  },
  SETTINGS_STICKERS: {
    title: msg({ message: "スタンプ設定", context: "meta" }),
    description: msg({
      message: "You can configure your sticker settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_MUTE_TAGS: {
    title: msg({ message: "タグミュート設定", context: "meta" }),
    description: msg({
      message: "You can configure your tag mute settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_FOLLOWED_TAGS: {
    title: msg({ message: "フォローしているタグ設定", context: "meta" }),
    description: msg({
      message: "You can configure your followed tag settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_LOGIN: {
    title: msg({ message: "ログイン設定", context: "meta" }),
    description: msg({
      message: "You can configure your login settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_RESTRICTION: {
    title: msg({ message: "表示コンテンツ設定", context: "meta" }),
    description: msg({
      message: "You can configure your content display settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_PROFILE: {
    title: msg({ message: "プロフィール設定", context: "meta" }),
    description: msg({
      message: "You can configure your profile settings",
      context: "meta",
    }),
    isIndex: false,
  },
  SETTINGS_ADVERTISEMENTS: {
    title: msg({ message: "広告設定", context: "meta" }),
    description: msg({
      message: "You can configure your advertisement settings",
      context: "meta",
    }),
    isIndex: false,
  },
  FOLLOWERS: {
    title: msg({ message: "フォロワー", context: "meta" }),
    description: msg({
      message: "List of followers",
      context: "meta",
    }),
    isIndex: false,
  },
  ACHIEVEMENTS: {
    title: msg({ message: "実績", context: "meta" }),
    description: msg({
      message:
        "投稿・いいね・ログインなどで達成できる実績とバッジ。達成するとフリーコインがもらえます",
      context: "meta",
    }),
    isIndex: false,
  },
  YEAR_REVIEW_2026: {
    title: msg({ message: "2026年の振り返り", context: "meta" }),
    description: msg({
      message:
        "Aipictorsでの2026年の投稿数・もらったいいね・閲覧数・よく使ったタグ・人気の作品をまとめた振り返り",
      context: "meta",
    }),
    isIndex: false,
  },
  FOLLOWINGS: {
    title: msg({ message: "フォロー中", context: "meta" }),
    description: msg({
      message: "List of followings",
      context: "meta",
    }),
    isIndex: false,
  },
  MY: {
    title: msg({ message: "ダッシュボード", context: "meta" }),
    description: msg({
      message: "You can manage your account information",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_BOOKMARKS: {
    title: msg({ message: "ブックマーク", context: "meta" }),
    description: msg({
      message: "List of your bookmarked works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_ALBUMS: {
    title: msg({ message: "シリーズ一覧", context: "meta" }),
    description: msg({
      message: "You can manage your series",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_PERKS: {
    title: msg({ message: "特典", context: "meta" }),
    description: msg({
      message: "Items you can enjoy with your own works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_CALENDAR: {
    title: msg({ message: "カレンダーを作る", context: "meta" }),
    description: msg({
      message: "Make a yearly calendar with your own works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_FOLDERS: {
    title: msg({ message: "コレクション一覧", context: "meta" }),
    description: msg({
      message: "You can manage your collections",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_LIKES: {
    title: msg({ message: "いいね", context: "meta" }),
    description: msg({
      message: "List of your liked works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_COMMENTS: {
    title: msg({ message: "コメント履歴", context: "meta" }),
    description: msg({
      message: "Comments you posted and comments on your works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_VIEWS: {
    title: msg({ message: "閲覧履歴", context: "meta" }),
    description: msg({
      message: "List of your viewed works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_REPORTS: {
    title: msg({ message: "お知らせ一覧", context: "meta" }),
    description: msg({
      message: "List of your reported works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_POSTS: {
    title: msg({ message: "作品一覧", context: "meta" }),
    description: msg({
      message: "You can manage your works",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_HISTORIES: {
    title: msg({ message: "操作履歴", context: "meta" }),
    description: msg({
      message: "You can check your posting and editing history",
      context: "meta",
    }),
    isIndex: false,
  },
  MY_RECOMMENDED: {
    title: msg({ message: "推薦作品一覧", context: "meta" }),
    description: msg({
      message: "You can manage your recommended works",
      context: "meta",
    }),
    isIndex: false,
  },
  GENERATION_DEMO: {
    title: msg({ message: "生成", context: "meta" }),
    description: msg({
      message: "Generate AI illustrations",
      context: "meta",
    }),
    isIndex: false,
  },
}
