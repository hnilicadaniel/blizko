// Syntetizované zvuky cez WebAudio — žiadne externé súbory.
// Napínavá zvučka (štýl Milionára) hrá v slučke, kým cieľ nepotvrdí alebo neodmietne.

let ctx: AudioContext | null = null
let master: GainNode | null = null
let suspenseTimer: number | null = null
let tickTimer: number | null = null

const SOUND_KEY = 'blizko.sound.v1'

export function soundEnabled(): boolean {
  try {
    return localStorage.getItem(SOUND_KEY) !== 'off'
  } catch {
    return true
  }
}

export function setSoundEnabled(on: boolean): void {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
  if (!on) {
    stopSuspenseLoop()
    stopTicking()
  }
}

function ensureCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.85
      master.connect(ctx.destination)
    }
    if (ctx.state === 'suspended') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/** Odomkni AudioContext prvým dotykom — volať z pointerdown/keydown handlera. */
export function unlockAudio(): void {
  ensureCtx()
}

function tone(
  freq: number,
  startAt: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.3,
): void {
  if (!ctx || !master) return
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(0, startAt)
  g.gain.linearRampToValueAtTime(gain, startAt + 0.02)
  g.gain.exponentialRampToValueAtTime(0.001, startAt + duration)
  osc.connect(g)
  g.connect(master)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.05)
}

function playSuspensePhrase(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  // Drone + stúpajúce staby D–F–A, srdcové údery v strednom pásme (počuteľné na telefóne).
  tone(146.83, t, 3.8, 'triangle', 0.22)
  tone(220, t, 3.8, 'triangle', 0.12)
  const notes = [293.66, 349.23, 440, 587.33]
  notes.forEach((f, i) => tone(f, t + 0.4 + i * 0.7, 0.6, 'sawtooth', 0.1))
  // Srdcový tep: dva údery.
  ;[0, 1.9].forEach((off) => {
    tone(180, t + off, 0.18, 'sine', 0.5)
    tone(180, t + off + 0.22, 0.15, 'sine', 0.35)
  })
}

export function startSuspenseLoop(): void {
  if (!soundEnabled() || suspenseTimer !== null) return
  playSuspensePhrase()
  suspenseTimer = window.setInterval(playSuspensePhrase, 3900)
}

export function stopSuspenseLoop(): void {
  if (suspenseTimer !== null) {
    window.clearInterval(suspenseTimer)
    suspenseTimer = null
  }
}

/** Smiech „ha-ha-ha" — dve vlny, ~2,6 s, s formantmi ľudského hlasu. */
export function playLaugh(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t0 = c.currentTime + 0.05
  let t = t0
  const bursts = [0.16, 0.14, 0.18, 0.13, 0.2, 0.15, 0.12]
  bursts.forEach((dur, i) => {
    const f = 300 + Math.random() * 120 + (i % 2 === 0 ? 120 : 0)
    tone(f, t, dur, 'sawtooth', 0.16)
    tone(f * 2.2, t, dur, 'triangle', 0.08)
    t += dur + 0.07 + Math.random() * 0.06
  })
  // Druhá vlna, o niečo vyššia.
  bursts.forEach((dur, i) => {
    const f = 340 + Math.random() * 140 + (i % 2 === 0 ? 100 : 0)
    tone(f, t, dur, 'sawtooth', 0.14)
    t += dur + 0.08 + Math.random() * 0.06
  })
}

/** Výherná zvučka, keď cieľ klikne „Nie, nestalo sa" — stúpajúce arpeggio C–E–G. */
export function playWinJingle(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  ;[523.25, 659.25, 783.99].forEach((f, i) => tone(f, t + i * 0.16, 0.3, 'triangle', 0.3))
  tone(1046.5, t + 0.5, 0.9, 'triangle', 0.3)
  tone(783.99, t + 0.5, 0.9, 'sine', 0.15)
}

/** Gong — minútu pred koncom časomiery. */
export function playGong(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(196, t, 2.5, 'sine', 0.5)
  tone(294, t, 2.0, 'sine', 0.25)
  tone(392, t, 1.5, 'triangle', 0.12)
}

/** Tikanie hodín každú sekundu až do konca hry. */
export function startTicking(): void {
  if (!soundEnabled() || tickTimer !== null) return
  const tick = () => {
    const c = ensureCtx()
    if (!c || !soundEnabled()) return
    tone(1200, c.currentTime + 0.02, 0.05, 'square', 0.08)
  }
  tick()
  tickTimer = window.setInterval(tick, 1000)
}

export function stopTicking(): void {
  if (tickTimer !== null) {
    window.clearInterval(tickTimer)
    tickTimer = null
  }
}

/** Záverečné fanfáry „tadááá" s gongom, keď uplynie časomiera. */
export function playFinale(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(196, t, 2.5, 'sine', 0.4)
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + 0.2 + i * 0.18, 0.5, 'triangle', 0.28))
  tone(1046.5, t + 1.0, 1.4, 'triangle', 0.3)
  tone(1318.5, t + 1.0, 1.4, 'sine', 0.15)
}
