import { describe, expect, test } from "bun:test"
import {
  createStandingPose,
  type Pose,
} from "~/routes/($lang).generation._index/utils/scene-3d"
import sample from "~/routes/($lang).generation_.studio/utils/__fixtures__/studio-motion-library-sample.json"
import {
  createHistory,
  pushHistory,
  undoHistory,
} from "~/routes/($lang).generation_.studio/utils/studio-history"
import {
  applyStudioMotionFrame,
  restoreStudioMotionOriginal,
} from "~/routes/($lang).generation_.studio/utils/studio-motion-library-apply"
import {
  clampStudioMotionFrame,
  decodeStudioMotionClip,
  decodeStudioMotionFrame,
  encodeStudioMotionClip,
  filterStudioMotionClips,
  findStudioMotionFrameAt,
  listCachedStudioMotionClipIds,
  rememberStudioMotionClip,
  type StudioMotionFrame,
  type StudioMotionManifest,
  stepStudioMotionFrame,
  studioMotionClipCacheMax,
  studioMotionFrameBytes,
} from "~/routes/($lang).generation_.studio/utils/studio-motion-library-data"
import {
  createPersonLayer,
  type StudioPersonLayer,
} from "~/routes/($lang).generation_.studio/utils/studio-state"

const manifest = sample as StudioMotionManifest

/** 合成クリップ: 右腕を 0° → 90° まで上げる（最後の 2 コマはジャンプで浮く・こぶし） */
const makeWave = (count = 10): StudioMotionFrame[] =>
  Array.from({ length: count }, (_, index) => {
    const pose: Pose = createStandingPose()
    pose.rightUpperArm = { pitch: 0, roll: (index * 90) / (count - 1), yaw: 0 }
    pose.head = { pitch: -10, roll: 0, yaw: index * 3 }
    const isJump = index >= count - 2
    return {
      pose,
      liftY: isJump ? 0.25 : 0,
      isSeated: false,
      isLying: false,
      isFloor: false,
      isFist: isJump,
    }
  })

describe("モーションのクリップの復号", () => {
  test("エンコード → デコードで角度（1.5° 以内）・浮き・フラグが戻る", () => {
    const frames = makeWave()
    const buffer = encodeStudioMotionClip(frames, 15)
    expect(buffer.byteLength).toBe(8 + frames.length * studioMotionFrameBytes)
    const clip = decodeStudioMotionClip(buffer, "test/0")
    expect(clip.frameCount).toBe(10)
    expect(clip.fps).toBe(15)
    frames.forEach((frame, index) => {
      const decoded = decodeStudioMotionFrame(clip, index)
      expect(
        Math.abs(
          decoded.pose.rightUpperArm.roll - frame.pose.rightUpperArm.roll,
        ),
      ).toBeLessThanOrEqual(1.5)
      expect(
        Math.abs(decoded.pose.head.yaw - frame.pose.head.yaw),
      ).toBeLessThanOrEqual(1.5)
      expect(decoded.liftY).toBe(frame.liftY)
      expect(decoded.isFist).toBe(frame.isFist)
      expect(decoded.isSeated).toBe(false)
    })
  })

  test("形が違う・短いファイルは読まない", () => {
    const buffer = encodeStudioMotionClip(makeWave())
    new Uint8Array(buffer)[0] = 0x58
    expect(() => decodeStudioMotionClip(buffer, "x")).toThrow()
    const short = encodeStudioMotionClip(makeWave()).slice(0, 40)
    expect(() => decodeStudioMotionClip(short, "x")).toThrow()
  })
})

describe("コマ選択", () => {
  test("コマ送りは端で止まり、範囲の外は端のコマ", () => {
    expect(stepStudioMotionFrame(0, -1, 10)).toBe(0)
    expect(stepStudioMotionFrame(9, 1, 10)).toBe(9)
    expect(stepStudioMotionFrame(4, 1, 10)).toBe(5)
    expect(clampStudioMotionFrame(99, 10)).toBe(9)
    const clip = decodeStudioMotionClip(encodeStudioMotionClip(makeWave()), "t")
    expect(decodeStudioMotionFrame(clip, 50).liftY).toBe(0.25)
  })

  test("15fps の再生: 1 秒で 15 コマ進み、最後まで行ったら最初に戻る", () => {
    expect(
      findStudioMotionFrameAt({
        startFrame: 2,
        elapsedMs: 1000,
        fps: 15,
        frameCount: 40,
      }),
    ).toBe(17)
    expect(
      findStudioMotionFrameAt({
        startFrame: 8,
        elapsedMs: 200,
        fps: 15,
        frameCount: 10,
      }),
    ).toBe(1)
  })
})

describe("一覧の絞り込み", () => {
  test("カテゴリ・日本語・英語・タグで絞れる", () => {
    const all = filterStudioMotionClips(manifest, {
      categoryId: null,
      query: "",
    })
    expect(all.length).toBe(manifest.clips.length)
    const dance = filterStudioMotionClips(manifest, {
      categoryId: "dance",
      query: "",
    })
    expect(dance.every((clip) => clip.cat === "dance")).toBe(true)
    expect(
      filterStudioMotionClips(manifest, {
        categoryId: null,
        query: "ジャンプ",
      }).map((clip) => clip.id),
    ).toContain("jump/0")
    expect(
      filterStudioMotionClips(manifest, {
        categoryId: null,
        query: "WAVE hand",
      }).map((clip) => clip.id),
    ).toEqual(["gesture/0"])
    // タグの「_」は空白と同じ
    expect(
      filterStudioMotionClips(manifest, { categoryId: null, query: "arms up" })
        .length,
    ).toBeGreaterThan(0)
    // カタカナとひらがなは同じ
    expect(
      filterStudioMotionClips(manifest, { categoryId: null, query: "だんす" })
        .length,
    ).toBe(dance.length)
  })
})

describe("読んだクリップのキャッシュ", () => {
  test("新しく使った順に数本だけ持つ", () => {
    const buffer = encodeStudioMotionClip(makeWave(2))
    for (let i = 0; i < studioMotionClipCacheMax + 2; i++) {
      rememberStudioMotionClip(decodeStudioMotionClip(buffer, `c/${i}`))
    }
    const ids = listCachedStudioMotionClipIds()
    expect(ids.length).toBe(studioMotionClipCacheMax)
    expect(ids).not.toContain("c/0")
    expect(ids.at(-1)).toBe(`c/${studioMotionClipCacheMax + 1}`)
  })
})

describe("プレビューと確定", () => {
  const original = (): StudioPersonLayer => {
    const person = createPersonLayer({ name: "A" })
    return {
      ...person,
      transform: { ...person.transform, position: { x: 1, y: 0.4, z: 0 } },
    }
  }

  test("プレビューは元の人物から作る（浮きがたまらない、地面の高さは元のまま）", () => {
    const base = original()
    const frames = makeWave()
    const jump = applyStudioMotionFrame(base, base, frames[9])
    expect(jump.transform.position.y).toBe(0.25)
    const back = applyStudioMotionFrame(base, jump, frames[0])
    expect(back.transform.position.y).toBe(0.4)
    expect(back.transform.position.x).toBe(1)
    expect(back.pose.rightUpperArm.roll).toBe(0)
  })

  test("再生中は履歴を増やさず、確定は 1 回分。元に戻すとプレビュー前のポーズ", () => {
    const base = original()
    const clip = decodeStudioMotionClip(encodeStudioMotionClip(makeWave()), "t")
    let history = pushHistory(createHistory({ person: { ...base } }), {
      person: base,
    })
    const pastLength = history.past.length
    // 再生（一時的な表示）
    for (let index = 0; index < clip.frameCount; index++) {
      history = pushHistory(
        history,
        {
          person: applyStudioMotionFrame(
            base,
            history.present.person,
            decodeStudioMotionFrame(clip, index),
          ),
        },
        { isTransient: true },
      )
    }
    expect(history.past.length).toBe(pastLength)
    // 「このコマで決める」= 元に戻してから 1 回だけ記録
    const chosen = decodeStudioMotionFrame(clip, 5)
    history = pushHistory(
      history,
      { person: restoreStudioMotionOriginal(base, history.present.person) },
      { isTransient: true },
    )
    history = pushHistory(history, {
      person: applyStudioMotionFrame(base, history.present.person, chosen),
    })
    expect(history.past.length).toBe(pastLength + 1)
    // 数値がシーンに保存される
    expect(history.present.person.pose.rightUpperArm.roll).toBe(
      chosen.pose.rightUpperArm.roll,
    )
    expect(history.present.person.pose).not.toBe(chosen.pose)
    const undone = undoHistory(history)
    expect(undone.present.person.pose).toEqual(base.pose)
  })
})
