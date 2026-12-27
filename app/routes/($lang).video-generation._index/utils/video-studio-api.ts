import { getViewerRequestHeaders } from "~/lib/viewer-request-headers"

/** 長い動画（ストーリー）の型。サーバー（aipictors-api の lib/video-studio.ts）の返す形 */
export type StudioAspect =
  | "16:9"
  | "3:2"
  | "4:3"
  | "1:1"
  | "3:4"
  | "2:3"
  | "9:16"
export type StudioQuality = "normal" | "pro"
export type StudioGenre = "illustration" | "semi-real" | "real"
export type StudioTransition = "fade" | "cut"
export type StudioStatus =
  | "draft"
  | "rendering"
  | "decoding"
  | "concat_wait"
  | "concatenating"
  | "done"
  | "error"

export type StudioEngine = "h3" | "grok"

export type StudioSettings = {
  /** 動画のエンジン（"h3" = Studio（MiniMax H3）・標準 / "grok" = 従来モデル） */
  engine?: StudioEngine
  /** Studio の本体（"dasiwa" = DaSiWa / "singularity" = Singularity。無ければ公式） */
  h3Model?: "dasiwa" | "singularity"
  aspect: StudioAspect
  quality: StudioQuality
  sceneSec: number
  genre: StudioGenre
  transition: StudioTransition
  /** 音楽ダンス動画（曲に合わせて振り付けし、結合で曲を重ねる） */
  dance?: boolean
  music?: StudioMusic | null
  /** NSFW（18 歳以上の作品。Studio（H3）だけ） */
  nsfw?: boolean
  /** シーンをつなげる（前のシーンの続きから順に作って、つなぎ目のない 1 本にする。Studio（H3）だけ） */
  seamless?: boolean
}

/** ダンス動画の曲（利用者がアップロードしたもの） */
export type StudioMusic = {
  url: string
  name?: string
  bpm: number
  durationSec: number | null
  startSec?: number
}

/** 場所・持ち物（全シーンで同じ見た目にする） */
export type StudioWorldEntry = { id: string; name: string; tags: string }

export type StudioVoice = "eve" | "ara" | "leo" | "rex" | "sal"

export type StudioCharacter = {
  id: string
  name: string
  look: string
  tags: string
  /** 話す声（高品質のセリフに使う） */
  voice?: StudioVoice
}

export type StudioMotionMode = "steady" | "smooth" | "anime"

/** 中割り。t = シーンの中の時刻（0.1〜0.9） */
export type StudioMidFrame = {
  id: string
  t: number
  tags: string
  /** 登場人物の見た目のタグ + この瞬間のタグ */
  prompt: string
  image: { url: string; nanoid: string | null; picked?: boolean } | null
}

/** 1 シーンの中割りの上限（サーバーと同じ） */
export const STUDIO_MAX_MIDS = 3

export type StudioScene = {
  id: string
  summary: string
  cast: string[]
  imageTags: string
  /** 登場人物の見た目のタグ + シーンのタグ（品質タグは画面でモデルに合わせて足す） */
  imagePrompt: string
  /** 最後の絵（高品質で、最初の絵から描き直す）のタグとプロンプト */
  endImageTags: string
  endImagePrompt: string
  endImage: { url: string; nanoid: string | null } | null
  /** 動きのモード（Studio（H3）のとき）: 堅実 / ぬるぬる / 作画風 */
  motionMode: StudioMotionMode
  /** 中割り（最初と最後の間に固定する絵、時刻の順） */
  midFrames: StudioMidFrame[]
  /** 場所の id（作品の locations）と、映っている持ち物の id（作品の items） */
  location: string
  items: string[]
  /** セリフを話す登場人物の id */
  speaker: string
  motion: string
  line: string
  durationSec: number
  image: { url: string; nanoid: string | null } | null
  video: {
    nanoid: string
    status: string
    resultUrl: string | null
    error: string | null
    /** 動画を作ったあとに絵を替えた */
    stale: boolean
  } | null
  needsVideo: boolean
  /** シーンをつなげるとき: "continue" = 前の続き / "cut" = 場面転換（つなげないときは ""） */
  continuity?: "continue" | "cut" | ""
  /** 前のシーンの作り直しで、続きとして作り直しになる（シーンをつなげるとき） */
  cascade?: boolean
}

/** 進み具合。stage = frames（絵）/ videos（動画）/ decoding（1 本につなぐ）/ joining（結合）/ done / idle。脚本は作成の応答を待つ間なので画面が出す */
export type StudioProgress = {
  stage: "idle" | "frames" | "videos" | "decoding" | "joining" | "done"
  /** 作っている最中か（動画・つなぎ） */
  active: boolean
  done: number
  total: number
  percent: number
  /** 完成までの目安（秒。0 = 分からない） */
  etaSec: number
  mode: "seamless" | "normal"
  /** シーンをつなげる作品で、いま作っているシーン（0 から。終わったら null） */
  currentIndex: number | null
}

export type StudioProject = {
  nanoid: string
  title: string
  theme: string
  status: StudioStatus
  settings: StudioSettings
  characters: StudioCharacter[]
  locations: StudioWorldEntry[]
  items: StudioWorldEntry[]
  music: StudioMusic | null
  scenes: StudioScene[]
  seed: number
  /** pending = これから要るコイン（サブスクの毎月の無料の分は引いた値）。freeScenes = 無料で作れるシーンの数 */
  cost: {
    perScene: number
    pending: number
    total: number
    freeScenes?: number
    freeSecLeft?: number
    freeSecPerMonth?: number
    /** シーンをつなげる作品: 作り直すシーンの番号（0 から。これ以降を作り直す） */
    seamless?: boolean
    redrawFrom?: number | null
  }
  /** これから動画にするときの時間の目安（秒） */
  estimate?: { renderSec: number }
  progress?: StudioProgress
  /** 知らせ（シーンをつなげるのをやめて通常のやり方に切り替えたなど） */
  notice?: string | null
  resultUrl: string | null
  thumbUrl: string | null
  durationSec: number | null
  error: string | null
  createdAt: number
  updatedAt: number
}

export type StudioProjectSummary = {
  id: number
  nanoid: string
  title: string
  status: StudioStatus
  settings: StudioSettings
  sceneCount: number
  resultUrl: string | null
  thumbUrl: string | null
  durationSec: number | null
  createdAt: number
  updatedAt: number
}

export type StudioUsage = {
  enabled: boolean
  sceneSecs: number[]
  totalSecs: number[]
  maxScenes: number
  coinsPerSec: Record<StudioQuality, number>
  voices?: StudioVoice[]
  /** Studio（MiniMax H3）を使えるか */
  h3Available?: boolean
  /** NSFW（18 歳以上の作品）を作れるか */
  nsfwAvailable?: boolean
  llmPerDay: number
  llmUsedToday?: number
  /** サブスクの毎月の無料（シーンの秒数）と今月の残り */
  freeSecPerMonth?: number
  freeSecLeftThisMonth?: number
  /** シーンをつなげるを使えるか・1 秒のコイン */
  seamlessAvailable?: boolean
  seamlessCoinsPerSec?: number
  /** 完成までの目安の表（秒）: etaSec[normal | seamless][1 シーンの秒数][シーン数] */
  etaSec?: Record<"normal" | "seamless", Record<string, Record<string, number>>>
}

export type StudioResult<T> =
  | { ok: true; data: T }
  | { ok: false; code: string; message: string | null }

/** /api/video-studio/* を呼ぶ（ログインの確認はサーバー） */
export const studioRequest = async <T>(
  op: string,
  init?: { body?: Record<string, unknown>; query?: string },
): Promise<StudioResult<T>> => {
  try {
    const isPost = init?.body !== undefined
    const headers = await getViewerRequestHeaders({
      includeJsonContentType: isPost,
    })
    const response = await fetch(
      `/api/video-studio/${op}${init?.query ? `?${init.query}` : ""}`,
      {
        method: isPost ? "POST" : "GET",
        headers,
        body: isPost ? JSON.stringify(init?.body) : undefined,
      },
    )
    const json = (await response.json().catch(() => null)) as {
      error?: string | null
      code?: string
      data?: T
    } | null
    if (response.ok && json?.data !== undefined && json.data !== null) {
      return { ok: true, data: json.data }
    }
    return {
      ok: false,
      code: response.status === 401 ? "login" : (json?.code ?? "FAILED"),
      message: json?.error ?? null,
    }
  } catch {
    return { ok: false, code: "FAILED", message: null }
  }
}

/** 絵の種類: 最初・最後・中割り（mid:<中割りの id>） */
export type StudioFrameKind = "start" | "end" | `mid:${string}`

export const midIdOf = (kind: StudioFrameKind) =>
  kind.startsWith("mid:") ? kind.slice(4) : null

/** 高品質は最初と最後の絵を使う */
export const usesEndFrame = (project: { settings: StudioSettings }) =>
  project.settings.engine === "h3" || project.settings.quality === "pro"

/** 作っている途中（取り直しを続ける）状態 */
export const isStudioBusy = (project: StudioProject) =>
  project.status === "rendering" ||
  project.status === "decoding" ||
  project.status === "concat_wait" ||
  project.status === "concatenating"

/** 完成までの目安（秒）を表から引く。表が無い・ないシーン数は null */
export const studioEtaSec = (
  usage: Pick<StudioUsage, "etaSec">,
  seamless: boolean,
  sceneSec: number,
  scenes: number,
): number | null =>
  usage.etaSec?.[seamless ? "seamless" : "normal"]?.[String(sceneSec)]?.[
    String(scenes)
  ] ?? null

/** 目安の秒を「約◯分」の数に直す（30 秒未満は 1 分） */
export const etaMinutes = (sec: number) => Math.max(1, Math.round(sec / 60))

/** 1 秒のコイン（シーンをつなげるときは窓が長い分だけ高い） */
export const studioCoinsPerSec = (
  usage: Pick<StudioUsage, "coinsPerSec" | "seamlessCoinsPerSec">,
  options: { isH3: boolean; quality: StudioQuality; seamless: boolean },
) =>
  options.isH3
    ? options.seamless
      ? (usage.seamlessCoinsPerSec ?? usage.coinsPerSec.normal)
      : usage.coinsPerSec.normal
    : (usage.coinsPerSec[options.quality] ?? 0)
