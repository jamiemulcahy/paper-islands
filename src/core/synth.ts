/** What a game makes its own sounds from. They're added to the shared set, so the volume cap, the mute and waking after the iPad has been locked all come with them. */
import { playSound, SOUNDS, type SoundName } from './audio.ts'

export type Player = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

/** A sliding pure tone. */
export function tone(from: number, to: number, level: number, seconds: number, { type = 'sine', delay = 0 }: { type?: OscillatorType; delay?: number } = {}): Player {
  return (ctx, out, start) => {
    const at = start + delay
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(level, at + Math.min(0.012, seconds / 4))
    env.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    // Never chained: old Safari's connect returns nothing.
    osc.connect(env)
    env.connect(out)
    osc.start(at)
    osc.stop(at + seconds + 0.05)
  }
}

/** One second of noise, made once for each audio context: footsteps come too often to make it afresh. */
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()
function noise(ctx: BaseAudioContext): AudioBuffer {
  let buffer = noises.get(ctx)
  if (!buffer) {
    buffer = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let seed = 11
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647
      data[i] = (seed / 2147483647) * 2 - 1
    }
    noises.set(ctx, buffer)
  }
  return buffer
}

/** Filtered noise: leaves, water, wheels. */
export function brush(from: number, to: number, level: number, seconds: number, delay = 0): Player {
  return (ctx, out, start) => {
    const at = start + delay
    const source = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()
    source.buffer = noise(ctx)
    filter.type = 'bandpass'
    filter.Q.value = 0.9
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(level, at + seconds * 0.2)
    env.gain.linearRampToValueAtTime(0.0001, at + seconds)
    source.connect(filter)
    filter.connect(env)
    env.connect(out)
    source.start(at, 0, seconds + 0.05)
  }
}

export const together =
  (...players: Player[]): Player =>
  (ctx, out, at) =>
    players.forEach((player) => player(ctx, out, at))

/** Adds a game's sounds to the shared set, and returns what plays them. */
export function addSounds<Name extends string>(game: string, sounds: Record<string, Player>): (name: Name) => void {
  for (const [name, player] of Object.entries(sounds)) (SOUNDS as Record<string, Player>)[`${game}-${name}`] = player
  return (name) => playSound(`${game}-${name}` as SoundName)
}
