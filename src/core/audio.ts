import { settings } from './settings.ts'

/** Nothing leaves the speakers louder than this, whatever is played at once. */
export const PEAK = 0.32

/** Soft-clipping curve whose output can never pass PEAK. WaveShaper also clamps inputs beyond ±1. */
export function capCurve(points = 1025): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(points)
  for (let i = 0; i < points; i++) {
    const x = (i / (points - 1)) * 2 - 1
    curve[i] = PEAK * Math.tanh(2 * x)
  }
  return curve
}

export const midiToHz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

/**
 * Joins nodes in a row. Never chain `a.connect(b).connect(c)`: on Safari 14.0's prefixed context, `connect` may
 * return nothing, and one thrown error would silence everything.
 */
function wire(...nodes: AudioNode[]): void {
  nodes.slice(1).forEach((node, i) => nodes[i]?.connect(node))
}

type Player = (ctx: BaseAudioContext, out: AudioNode, at: number) => void

/** A struck music-box note: a few pure tones, the higher ones fading first. */
function bellNote(midi: number, level = 0.3, seconds = 1.6): Player {
  return (ctx, out, at) => {
    const hz = midiToHz(midi)
    const partials: [ratio: number, gain: number, length: number][] = [
      [1, 1, 1],
      [2, 0.32, 0.6],
      [3.01, 0.12, 0.35],
      [5.4, 0.05, 0.15],
    ]
    for (const [ratio, gain, length] of partials) {
      const osc = ctx.createOscillator()
      const env = ctx.createGain()
      osc.frequency.value = hz * ratio
      env.gain.setValueAtTime(0.0001, at)
      env.gain.linearRampToValueAtTime(level * gain, at + 0.008)
      env.gain.exponentialRampToValueAtTime(0.0001, at + seconds * length)
      wire(osc, env, out)
      osc.start(at)
      osc.stop(at + seconds * length + 0.05)
    }
  }
}

/** A sliding pure tone: chirps, wooden taps, plucks. */
function slide(from: number, to: number, level: number, seconds: number, type: OscillatorType = 'sine'): Player {
  return (ctx, out, at) => {
    const osc = ctx.createOscillator()
    const env = ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(to, at + seconds)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(level, at + Math.min(0.012, seconds / 4))
    env.gain.exponentialRampToValueAtTime(0.0001, at + seconds)
    wire(osc, env, out)
    osc.start(at)
    osc.stop(at + seconds + 0.05)
  }
}

/** Filtered noise: paper, snow, breath. */
function rustle(from: number, to: number, level: number, seconds: number): Player {
  return (ctx, out, at) => {
    const length = Math.ceil(ctx.sampleRate * seconds)
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
    const data = buffer.getChannelData(0)
    let seed = 7
    for (let i = 0; i < length; i++) {
      seed = (seed * 16807) % 2147483647
      data[i] = (seed / 2147483647) * 2 - 1
    }
    const noise = ctx.createBufferSource()
    const filter = ctx.createBiquadFilter()
    const env = ctx.createGain()
    noise.buffer = buffer
    filter.type = 'bandpass'
    filter.Q.value = 0.9
    filter.frequency.setValueAtTime(from, at)
    filter.frequency.exponentialRampToValueAtTime(to, at + seconds)
    env.gain.setValueAtTime(0.0001, at)
    env.gain.linearRampToValueAtTime(level, at + seconds * 0.25)
    env.gain.linearRampToValueAtTime(0.0001, at + seconds)
    wire(noise, filter, env, out)
    noise.start(at)
  }
}

const together =
  (...parts: [delay: number, player: Player][]): Player =>
  (ctx, out, at) =>
    parts.forEach(([delay, player]) => player(ctx, out, at + delay))

export const SOUNDS = {
  /** A light touch on something. */
  tap: together([0, slide(420, 300, 0.3, 0.09, 'triangle')], [0, rustle(1800, 900, 0.09, 0.06)]),
  /** Lifting a piece. */
  pick: together([0, slide(330, 440, 0.26, 0.13)], [0, rustle(2400, 3200, 0.09, 0.12)]),
  /** A piece settles where she put it. */
  place: together([0, slide(300, 210, 0.3, 0.12, 'triangle')], [0.02, bellNote(76, 0.14, 0.9)]),
  /** A piece drifts back. Soft as a breath, never a buzzer. */
  drift: rustle(1100, 420, 0.2, 0.45),
  /** Success. The same small size every time. */
  chime: together([0, bellNote(72, 0.13)], [0.17, bellNote(76, 0.13)], [0.34, bellNote(79, 0.14, 2.2)]),
  /** Lights coming on, warm and slow. */
  lights: together(
    [0, slide(180, 130, 0.2, 0.1, 'triangle')],
    [0.25, bellNote(60, 0.14, 2.6)],
    [0.55, bellNote(67, 0.13, 2.4)],
    [0.85, bellNote(72, 0.12, 2.4)],
    [1.15, bellNote(76, 0.11, 2.6)],
  ),
  /** Pip. */
  chirp: together([0, slide(2100, 2700, 0.09, 0.08)], [0.12, slide(2400, 2050, 0.09, 0.1)]),
  /** Moving between places. */
  page: rustle(700, 1500, 0.16, 0.35),
  /** The baby laughs. */
  giggle: together(...[0, 0.13, 0.26, 0.4, 0.55].map((delay, i): [number, Player] => [delay, slide(560 + (i % 2) * 90 + i * 22, 760 + (i % 2) * 60, 0.15, 0.1, 'triangle')])),
  /** A happy little noise. */
  coo: together([0, slide(420, 560, 0.17, 0.22)], [0.2, slide(560, 470, 0.15, 0.26)]),
  /** A small complaint, never crying. */
  grumble: together([0, slide(330, 270, 0.13, 0.24, 'triangle')], [0.28, slide(310, 245, 0.12, 0.32, 'triangle')]),
  yawn: together([0, slide(330, 560, 0.1, 0.45)], [0.42, slide(550, 230, 0.12, 0.8)]),
  raspberry: together(...Array.from({ length: 9 }, (_, i): [number, Player] => [i * 0.05, slide(150 - (i % 2) * 34, 96, 0.17, 0.055, 'triangle')])),
  burp: together(...Array.from({ length: 6 }, (_, i): [number, Player] => [i * 0.055, slide(128 - i * 5, 84, 0.24, 0.07, 'triangle')])),
  sneeze: together([0, slide(500, 720, 0.1, 0.2)], [0.3, rustle(3600, 1200, 0.26, 0.24)]),
  pop: slide(360, 980, 0.2, 0.07),
  splash: together([0, rustle(900, 2600, 0.2, 0.28)], [0.06, slide(300, 700, 0.1, 0.1)], [0.15, slide(420, 900, 0.08, 0.09)]),
  pour: together([0, rustle(700, 1300, 0.16, 0.9)], [0.2, slide(300, 460, 0.06, 0.12)], [0.5, slide(340, 560, 0.06, 0.12)]),
  squeak: together([0, slide(900, 1350, 0.12, 0.09, 'triangle')], [0.11, slide(1300, 850, 0.12, 0.12, 'triangle')]),
  rattle: together(...[0, 0.09, 0.18, 0.3].map((delay): [number, Player] => [delay, rustle(4200, 3000, 0.16, 0.06)])),
  squish: together([0, rustle(500, 1100, 0.2, 0.14)], [0.05, slide(210, 150, 0.16, 0.12)]),
  scrub: rustle(1500, 2700, 0.13, 0.18),
  shutter: together([0, rustle(3000, 1800, 0.16, 0.04)], [0.1, rustle(1800, 2600, 0.14, 0.05)]),
  tumble: together([0, slide(260, 180, 0.24, 0.1, 'triangle')], [0.09, slide(330, 210, 0.2, 0.1, 'triangle')], [0.2, slide(230, 150, 0.22, 0.12, 'triangle')]),
} satisfies Record<string, Player>

export type SoundName = keyof typeof SOUNDS

/** Everything goes through here: gentle compression, then the hard cap. */
export function buildMaster(ctx: BaseAudioContext): AudioNode {
  const bus = ctx.createGain()
  const squeeze = ctx.createDynamicsCompressor()
  const cap = ctx.createWaveShaper()
  squeeze.threshold.value = -20
  squeeze.ratio.value = 6
  cap.curve = capCurve()
  wire(bus, squeeze, cap, ctx.destination)
  return bus
}

let context: AudioContext | null = null
let master: AudioNode | null = null

function makeContext(): void {
  const legacy = window as unknown as { webkitAudioContext?: typeof AudioContext }
  // eslint-disable-next-line compat/compat -- unprefixed from Safari 14.1; the prefixed one covers 14.0
  const Context = window.AudioContext ?? legacy.webkitAudioContext
  if (!Context) return
  context = new Context()
  master = buildMaster(context)
}

/** Old contexts may return nothing where newer ones return a promise. */
function settle(result: Promise<void> | undefined): void {
  result?.catch(() => undefined)
}

/** iOS only allows sound after a touch, and suspends or "interrupts" it when the iPad locks. So: check on every touch. */
export function wakeAudio(): void {
  if (!settings.get().sound) return
  try {
    if (!context || context.state === 'closed') makeContext()
    if (context && context.state !== 'running') settle(context.resume())
  } catch {
    forget() // No audio on this device. Play carries on.
  }
}

function play(player: Player): void {
  if (!settings.get().sound) return
  wakeAudio()
  // Not running yet: skip it, rather than let old sounds pile up and burst out later.
  if (!context || !master || context.state !== 'running') return
  try {
    player(context, master, context.currentTime + 0.005)
  } catch {
    // A sound that can't be made must never stop the touch that asked for it.
  }
}

export function playSound(name: SoundName): void {
  play(SOUNDS[name])
}

/** One music-box note. 60 is middle C, 72 the C above. Use it for tunes and for counting up. */
export function playNote(midi: number): void {
  play(bellNote(midi, 0.26, 1.8))
}

const fetched = new Map<string, ArrayBuffer>()
const decoded = new Map<string, AudioBuffer>()

async function bytesOf(url: string): Promise<ArrayBuffer> {
  const known = fetched.get(url)
  if (known) return known
  const response = await fetch(url)
  if (!response.ok) throw new Error(`No recording: ${response.status}`)
  const bytes = await response.arrayBuffer()
  fetched.set(url, bytes)
  return bytes
}

/** Only finished buffers are kept: decoding that was cut off when the iPad locked is simply tried again next time. */
async function bufferOf(url: string, ctx: AudioContext): Promise<AudioBuffer> {
  const known = decoded.get(url)
  if (known) return known
  const bytes = await bytesOf(url)
  // Safari 14.0 has only the callback form. Decoding empties what it's given, so it gets a copy.
  const buffer = await new Promise<AudioBuffer>((resolve, reject) => {
    const result = ctx.decodeAudioData(bytes.slice(0), resolve, reject) as Promise<AudioBuffer> | undefined
    result?.catch(reject)
  })
  decoded.set(url, buffer)
  return buffer
}

/** A line that takes longer than this to arrive is dropped: by then she's doing something else. */
const TOO_LATE = 2500

/** Plays a recorded line at the same capped level as everything else. Returns how to stop it, even before it starts. */
export function playRecording(url: string): () => void {
  let stopped = false
  let source: AudioBufferSourceNode | null = null
  wakeAudio()
  const ctx = context
  const asked = Date.now()
  if (ctx)
    bufferOf(url, ctx)
      .then((buffer) => {
        if (stopped || ctx !== context || ctx.state !== 'running' || Date.now() - asked > TOO_LATE) return
        // Speech goes round the shared squeeze, which would roughen it. The straight curve scales it and is still a hard cap.
        const cap = ctx.createWaveShaper()
        cap.curve = new Float32Array([-PEAK, 0, PEAK])
        source = ctx.createBufferSource()
        source.buffer = buffer
        wire(source, cap, ctx.destination)
        source.start()
      })
      .catch(() => undefined) // Offline, or a format this device can't read. The hand still shows the move.
  return () => {
    stopped = true
    try {
      source?.stop()
    } catch {
      // Already over.
    }
  }
}

/** Fetches lines she may hear soon, so they start at once. */
export function preloadRecordings(urls: readonly string[]): void {
  urls.forEach((url) => void bytesOf(url).catch(() => undefined))
}

function forget(): void {
  try {
    settle(context?.close())
  } catch {
    // Already closed.
  }
  context = null
  master = null
}

if (typeof document !== 'undefined') {
  // After the iPad locks or she switches app, an old context can claim to be running and stay silent.
  // Start clean instead: the next touch makes a new one.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) forget()
  })
}

settings.subscribe(() => {
  if (!settings.get().sound && context?.state === 'running') settle(context.suspend())
})
