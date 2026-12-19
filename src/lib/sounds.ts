// Tiny effects made with the Web Audio API, so there are no sound files to download. Follows the sound setting.
import { soundOn } from './speak'

const TUNES = { right: [660, 880], wrong: [300, 240], win: [523, 659, 784, 1047] }
let ctx: AudioContext | undefined

export function play(tune: keyof typeof TUNES) {
  if (typeof AudioContext === 'undefined' || !soundOn()) return
  ctx ??= new AudioContext()
  void ctx.resume()
  TUNES[tune].forEach((hz, i) => {
    const at = ctx!.currentTime + i * 0.1
    const tone = ctx!.createOscillator(), volume = ctx!.createGain()
    tone.type = tune === 'wrong' ? 'sine' : 'triangle'
    tone.frequency.value = hz
    volume.gain.setValueAtTime(0.0001, at)
    volume.gain.exponentialRampToValueAtTime(0.12, at + 0.02)
    volume.gain.exponentialRampToValueAtTime(0.0001, at + 0.22)
    tone.connect(volume).connect(ctx!.destination)
    tone.start(at)
    tone.stop(at + 0.25)
  })
}
