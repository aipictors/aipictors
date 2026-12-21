import { describe, expect, test } from "bun:test"
import {
  etaMinutes,
  isStudioBusy,
  type StudioProgress,
  type StudioProject,
  studioCoinsPerSec,
  studioEtaSec,
} from "~/routes/($lang).video-generation._index/utils/video-studio-api"
import {
  progressFromProject,
  scriptProgress,
  stepOf,
} from "~/routes/($lang).video-generation._index/utils/video-studio-progress"

const progress = (
  patch: Partial<StudioProgress>,
): { progress: StudioProgress } => ({
  progress: {
    stage: "videos",
    active: true,
    done: 2,
    total: 6,
    percent: 40,
    etaSec: 600,
    mode: "seamless",
    currentIndex: 2,
    ...patch,
  },
})

describe("進み具合", () => {
  test("動画を作っている間は必ず出る（シーンをつなげるときは今のシーンも）", () => {
    const view = progressFromProject(progress({}), { isDrawing: false })
    expect(view).toMatchObject({
      stage: "videos",
      done: 2,
      total: 6,
      percent: 40,
      etaSec: 600,
      currentIndex: 2,
      mode: "seamless",
    })
  })

  test("1 本につなぐ・結合もつなぎの段", () => {
    expect(
      progressFromProject(progress({ stage: "decoding" }), { isDrawing: false })
        ?.stage,
    ).toBe("decoding")
    expect(stepOf("decoding")).toBe("joining")
    expect(stepOf("joining")).toBe("joining")
    expect(stepOf("videos")).toBe("videos")
  })

  test("絵を描いている間だけ絵の段を出し、何もしていないときは出さない", () => {
    const frames = progress({
      stage: "frames",
      active: false,
      done: 1,
      total: 4,
      percent: 12,
    })
    expect(progressFromProject(frames, { isDrawing: true })?.stage).toBe(
      "frames",
    )
    expect(progressFromProject(frames, { isDrawing: false })).toBeNull()
    expect(
      progressFromProject(progress({ stage: "done", active: false }), {
        isDrawing: true,
      }),
    ).toBeNull()
    expect(
      progressFromProject({ progress: undefined }, { isDrawing: true }),
    ).toBeNull()
  })

  test("百分率は 0〜100 に収める", () => {
    expect(
      progressFromProject(progress({ percent: 140 }), { isDrawing: false })
        ?.percent,
    ).toBe(100)
    expect(
      progressFromProject(progress({ percent: -3 }), { isDrawing: false })
        ?.percent,
    ).toBe(0)
  })

  test("脚本を作っている間は画面側で出す", () => {
    expect(scriptProgress(900, true)).toMatchObject({
      stage: "script",
      percent: 3,
      etaSec: 900,
      mode: "seamless",
    })
  })
})

describe("目安の時間・コイン", () => {
  const usage = {
    coinsPerSec: { normal: 12, pro: 30 },
    seamlessCoinsPerSec: 16,
    etaSec: { normal: { "5": { "6": 600 } }, seamless: { "5": { "6": 2400 } } },
  }

  test("表から引く。無ければ null", () => {
    expect(studioEtaSec(usage, true, 5, 6)).toBe(2400)
    expect(studioEtaSec(usage, false, 5, 6)).toBe(600)
    expect(studioEtaSec(usage, false, 10, 6)).toBeNull()
    expect(studioEtaSec({}, false, 5, 6)).toBeNull()
  })

  test("分に直す（30 秒未満でも 1 分）", () => {
    expect(etaMinutes(10)).toBe(1)
    expect(etaMinutes(2400)).toBe(40)
    expect(etaMinutes(2490)).toBe(42)
  })

  test("シーンをつなげるときは 1 秒のコインが高い（Studio だけ）", () => {
    expect(
      studioCoinsPerSec(usage, { isH3: true, quality: "pro", seamless: false }),
    ).toBe(12)
    expect(
      studioCoinsPerSec(usage, { isH3: true, quality: "pro", seamless: true }),
    ).toBe(16)
    expect(
      studioCoinsPerSec(usage, { isH3: false, quality: "pro", seamless: true }),
    ).toBe(30)
    expect(
      studioCoinsPerSec(
        { coinsPerSec: usage.coinsPerSec },
        { isH3: true, quality: "pro", seamless: true },
      ),
    ).toBe(12)
  })

  test("つないでいる途中も作っている扱い", () => {
    expect(isStudioBusy({ status: "decoding" } as StudioProject)).toBe(true)
    expect(isStudioBusy({ status: "draft" } as StudioProject)).toBe(false)
  })
})
