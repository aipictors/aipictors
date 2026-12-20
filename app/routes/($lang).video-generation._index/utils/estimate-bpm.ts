/**
 * 曲の BPM をざっくり求める（音楽ダンス動画の振り付けを拍に合わせるため）。
 * 音量の立ち上がり（オンセット）の並びの自己相関がいちばん大きい間隔を拍とする。
 * 80〜160 BPM に収める（倍・半分の取り違えはダンス曲ではこの範囲に寄せると合いやすい）
 * @param samples モノラルの波形（-1〜1）
 * @param sampleRate サンプリング周波数
 */
export const estimateBpm = (samples: Float32Array, sampleRate: number) => {
  // 100Hz の音量の並び
  const hop = Math.max(1, Math.round(sampleRate / 100))
  const frames = Math.floor(samples.length / hop)
  if (frames < 400) return null
  const energy = new Float32Array(frames)
  for (let i = 0; i < frames; i++) {
    let sum = 0
    for (let j = i * hop; j < (i + 1) * hop; j++) sum += samples[j] * samples[j]
    energy[i] = Math.sqrt(sum / hop)
  }
  // 立ち上がりだけ（増えた分）
  const onset = new Float32Array(frames)
  for (let i = 1; i < frames; i++)
    onset[i] = Math.max(0, energy[i] - energy[i - 1])
  const mean = onset.reduce((a, b) => a + b, 0) / frames
  for (let i = 0; i < frames; i++) onset[i] -= mean
  const minLag = Math.round((60 / 180) * 100)
  const maxLag = Math.round((60 / 60) * 100)
  let bestLag = 0
  let best = Number.NEGATIVE_INFINITY
  for (let lag = minLag; lag <= maxLag; lag++) {
    let sum = 0
    for (let i = lag; i < frames; i++) sum += onset[i] * onset[i - lag]
    if (sum > best) {
      best = sum
      bestLag = lag
    }
  }
  if (bestLag === 0) return null
  let bpm = 6000 / bestLag
  while (bpm < 80) bpm *= 2
  while (bpm > 160) bpm /= 2
  return Math.round(bpm)
}

/** 曲のファイルを読んで長さ（秒）と BPM を返す（ブラウザの Web Audio） */
export const analyzeMusicFile = async (file: File) => {
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext
  const context = new AudioContextClass()
  try {
    const buffer = await context.decodeAudioData(await file.arrayBuffer())
    const left = buffer.getChannelData(0)
    // 長い曲は最初の 60 秒で十分
    const length = Math.min(left.length, buffer.sampleRate * 60)
    const mono = new Float32Array(length)
    const right = buffer.numberOfChannels > 1 ? buffer.getChannelData(1) : left
    for (let i = 0; i < length; i++) mono[i] = (left[i] + right[i]) / 2
    return {
      durationSec: buffer.duration,
      bpm: estimateBpm(mono, buffer.sampleRate),
    }
  } finally {
    void context.close()
  }
}
