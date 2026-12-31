/** おみくじの効果音。ファイルは読まず Web Audio で鳴らす。音を消す設定は端末に覚えておく */
const MUTE_KEY = "omikuji-sound-muted"

let context: AudioContext | null = null

const audio = () => {
  if (omikujiSound.isMuted()) return null
  context ??= new AudioContext()
  if (context.state === "suspended") void context.resume()
  return context
}

/** 木の棒が箱に当たる「カラッ」 */
const knock = (ctx: AudioContext, delay: number) => {
  const start = ctx.currentTime + delay
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = "triangle"
  osc.frequency.setValueAtTime(700 + Math.random() * 900, start)
  osc.frequency.exponentialRampToValueAtTime(260, start + 0.05)
  gain.gain.setValueAtTime(0.16, start)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.07)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + 0.08)
}

/** 琴のような音 */
const pluck = (ctx: AudioContext, frequency: number, delay: number) => {
  const start = ctx.currentTime + delay
  for (const [ratio, volume] of [
    [1, 0.18],
    [2, 0.07],
    [3, 0.03],
  ]) {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = "triangle"
    osc.frequency.value = frequency * ratio
    gain.gain.setValueAtTime(0.0001, start)
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.008)
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 1.4 / ratio)
    osc.connect(gain).connect(ctx.destination)
    osc.start(start)
    osc.stop(start + 1.5)
  }
}

export const omikujiSound = {
  isMuted: () => {
    try {
      return window.localStorage.getItem(MUTE_KEY) === "1"
    } catch {
      return false
    }
  },
  setMuted: (isMuted: boolean) => {
    try {
      window.localStorage.setItem(MUTE_KEY, isMuted ? "1" : "0")
    } catch {
      // 保存できなければ、この画面を開いている間も元のまま
    }
  },
  /** 箱を振る */
  shake: (seconds: number) => {
    const ctx = audio()
    if (ctx === null) return
    for (let at = 0; at < seconds; at += 0.06 + Math.random() * 0.05) {
      knock(ctx, at)
    }
  },
  /** 結果が出る（都節音階） */
  reveal: (isBest: boolean) => {
    const ctx = audio()
    if (ctx === null) return
    const notes = isBest
      ? [293.7, 311.1, 392, 440, 466.2, 587.3, 622.3, 784, 880]
      : [293.7, 392, 440, 587.3]
    notes.forEach((note, index) => pluck(ctx, note, index * 0.09))
  },
}
