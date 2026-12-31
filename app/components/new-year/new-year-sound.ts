/** 年越しの効果音。ファイルは読まず Web Audio で鳴らす。押した人にだけ鳴らす（突然の音で驚かせない） */
let context: AudioContext | null = null
let master: GainNode | null = null

export const newYearSound = {
  /** ボタンを押したときに呼ぶ（ブラウザは操作なしの音を止める） */
  enable() {
    context ??= new AudioContext()
    if (master === null) {
      master = context.createGain()
      master.connect(context.destination)
    }
    master.gain.value = 0.5
    void context.resume()
  },
  disable() {
    if (master !== null) master.gain.value = 0
  },
  tick(isLast: boolean) {
    if (context === null || master === null) return
    const start = context.currentTime
    const osc = context.createOscillator()
    const gain = context.createGain()
    osc.frequency.value = isLast ? 1320 : 880
    gain.gain.setValueAtTime(0.25, start)
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.15)
    osc.connect(gain).connect(master)
    osc.start(start)
    osc.stop(start + 0.16)
  },
  burst() {
    if (context === null || master === null) return
    const start = context.currentTime
    const length = Math.floor(context.sampleRate * 1.2)
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const data = buffer.getChannelData(0)
    for (let i = 0; i < length; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / length) ** 4
    }
    const source = context.createBufferSource()
    source.buffer = buffer
    const filter = context.createBiquadFilter()
    filter.type = "lowpass"
    filter.frequency.value = 500 + Math.random() * 500
    const gain = context.createGain()
    gain.gain.value = 0.6
    source.connect(filter).connect(gain).connect(master)
    source.start(start)
  },
}
