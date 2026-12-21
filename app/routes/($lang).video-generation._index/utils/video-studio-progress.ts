import type {
  StudioProgress,
  StudioProject,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"

/** 進み具合の段階（脚本 → 絵 → 動画 → つなぎ）。つなぎは「1 本につなぐ」と「結合」をまとめた段 */
export const STUDIO_PROGRESS_STEPS = [
  "script",
  "frames",
  "videos",
  "joining",
] as const
export type StudioProgressStep = (typeof STUDIO_PROGRESS_STEPS)[number]

/** 画面に出す進み具合（API の progress + 脚本を作っている間の画面側の分） */
export type StudioProgressView = {
  stage: "script" | "frames" | "videos" | "decoding" | "joining"
  done: number
  total: number
  percent: number
  /** 完成までの目安（秒）。0 = 分からない */
  etaSec: number
  mode: "seamless" | "normal"
  /** シーンをつなげる作品で、いま作っているシーン（0 から） */
  currentIndex: number | null
}

/** 段階を 4 つの手順のどれに当てるか（decoding は「つなぎ」） */
export const stepOf = (
  stage: StudioProgressView["stage"],
): StudioProgressStep => (stage === "decoding" ? "joining" : stage)

/** 脚本を作っている間（作成の応答を待っている）。etaSec は新しい作品の目安 */
export const scriptProgress = (
  etaSec: number,
  seamless: boolean,
): StudioProgressView => ({
  stage: "script",
  done: 0,
  total: 1,
  percent: 3,
  etaSec,
  mode: seamless ? "seamless" : "normal",
  currentIndex: null,
})

/**
 * 作品の進み具合。動画・つなぎを作っている間は必ず出す。絵を描いている間（isDrawing）も出す。
 * 何もしていないときは null
 */
export const progressFromProject = (
  project: Pick<StudioProject, "progress">,
  options: { isDrawing: boolean },
): StudioProgressView | null => {
  const progress: StudioProgress | undefined = project.progress
  if (!progress) return null
  const isFrames = progress.stage === "frames" && options.isDrawing
  if (!progress.active && !isFrames) return null
  if (progress.stage === "idle" || progress.stage === "done") return null
  return {
    stage: progress.stage,
    done: progress.done,
    total: progress.total,
    percent: Math.max(0, Math.min(100, Math.round(progress.percent))),
    etaSec: Math.max(0, Math.round(progress.etaSec)),
    mode: progress.mode,
    currentIndex: progress.currentIndex,
  }
}
