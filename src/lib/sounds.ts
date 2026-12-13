// Syntetizované zvuky cez WebAudio — žiadne externé súbory.
// Pri čakaní na potvrdenie hrá len tlkot srdca. Pri potvrdení zaznie
// buzzer ako v Česko Slovensko má talent, keď porotcovia odmietnu.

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

export function setSoundEnabled(on: boolean, opts?: { silent?: boolean }): void {
  try {
    localStorage.setItem(SOUND_KEY, on ? 'on' : 'off')
  } catch {
    /* ignore */
  }
  if (!on) {
    stopHeartbeatLoop()
    stopTicking()
    stopObrazokIntroMusic()
  } else if (!opts?.silent) {
    // Zapnutie prepínača je užívateľské gesto — odomkni audio a zahraj
    // krátke potvrdenie, nech hráč hneď počuje, že zvuky bežia.
    unlockAudio()
    playDing()
  }
}

function ensureCtx(): AudioContext | null {
  try {
    // iOS: bez tohto WebAudio stlmí prepínač tichého režimu na boku
    // telefónu. Typ 'playback' povie systému, že zvuk je zámerný
    // (ako video/hudba), takže hrá aj v tichom režime.
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } }
      if (nav.audioSession) nav.audioSession.type = 'playback'
    } catch {
      /* starší iOS audioSession nemá */
    }
    if (!ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      ctx = new AC()
      master = ctx.createGain()
      master.gain.value = 0.85
      master.connect(ctx.destination)
      // iOS po zamknutí telefónu / prepnutí appky kontext „preruší"
      // (state 'interrupted') — pri návrate ho treba znova rozbehnúť.
      ctx.onstatechange = () => {
        if (ctx && ctx.state !== 'running' && !document.hidden) void ctx.resume()
      }
      document.addEventListener('visibilitychange', () => {
        if (!document.hidden && ctx && ctx.state !== 'running') void ctx.resume()
      })
    }
    if (ctx.state !== 'running') void ctx.resume()
    return ctx
  } catch {
    return null
  }
}

/**
 * Uvoľni audio session po skončení ukážky/videa — inak iOS ďalej
 * zobrazuje prehrávanie z blizko.win v Dynamic Islande a na zamknutej
 * obrazovke, hoci už nič nehrá (Daniel 12. 12. 2026).
 */
export function clearMediaSession(): void {
  try {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = null
      navigator.mediaSession.playbackState = 'none'
      for (const action of ['play', 'pause', 'stop', 'previoustrack', 'nexttrack', 'seekbackward', 'seekforward', 'seekto'] as MediaSessionAction[]) {
        try {
          navigator.mediaSession.setActionHandler(action, null)
        } catch {
          /* akcia nemusí byť podporovaná */
        }
      }
    }
  } catch {
    /* ignore */
  }
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'ambient'
  } catch {
    /* starší iOS audioSession nemá */
  }
}

/** Odomkni AudioContext prvým dotykom — volať z pointerdown/keydown handlera. */
export function unlockAudio(): void {
  const c = ensureCtx()
  if (!c || !master) return
  // iOS Safari odomkne audio len vtedy, keď sa v rámci gesta naozaj
  // niečo prehrá — samotné resume() nestačí. Krátky tichý buffer
  // kontext definitívne rozbehne.
  try {
    const buffer = c.createBuffer(1, 1, 22050)
    const source = c.createBufferSource()
    source.buffer = buffer
    source.connect(master)
    source.start(0)
  } catch {
    /* ignore */
  }
  if (c.state !== 'running') void c.resume()
}

// Odblokovanie pri prvom dotyku kdekoľvek v appke — registruje sa hneď
// pri načítaní modulu, nezávisle od obrazovky/roly (hostiteľ aj hráč).
// iOS niekedy neuzná pointerdown ako gesto pre audio, preto aj
// touchend a click.
if (typeof window !== 'undefined') {
  const unlock = () => unlockAudio()
  window.addEventListener('pointerdown', unlock)
  window.addEventListener('touchend', unlock)
  window.addEventListener('click', unlock)
  window.addEventListener('keydown', unlock)
}

function tone(
  freq: number,
  startAt: number,
  duration: number,
  type: OscillatorType = 'sine',
  gain = 0.3,
  dest?: GainNode,
): void {
  if (!ctx || !master) return
  if (ctx.state !== 'running') {
    // Kontext ešte bežíť nezačal (iOS ho drží pozastavený) — naplánuj
    // tón až po rozbehnutí, inak sa stratí.
    const delay = Math.max(startAt - ctx.currentTime, 0.02)
    void ctx.resume().then(() => {
      if (ctx) tone(freq, ctx.currentTime + delay, duration, type, gain, dest)
    })
    return
  }
  const osc = ctx.createOscillator()
  const g = ctx.createGain()
  osc.type = type
  osc.frequency.value = freq
  g.gain.setValueAtTime(0, startAt)
  g.gain.linearRampToValueAtTime(gain, startAt + 0.02)
  g.gain.exponentialRampToValueAtTime(0.001, startAt + duration)
  osc.connect(g)
  g.connect(dest ?? master)
  osc.start(startAt)
  osc.stop(startAt + duration + 0.05)
}

/** Jeden úder srdca „lub-dub": silný tlkot a hneď za ním slabší. */
function playHeartbeatBeat(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  // Lub — hlboký úder.
  tone(58, t, 0.16, 'sine', 0.7)
  tone(116, t, 0.12, 'sine', 0.25)
  // Dub — slabší úder o štvrť sekundy neskôr.
  tone(52, t + 0.28, 0.14, 'sine', 0.45)
  tone(104, t + 0.28, 0.1, 'sine', 0.18)
}

export function startHeartbeatLoop(): void {
  if (!soundEnabled() || suspenseTimer !== null) return
  playHeartbeatBeat()
  suspenseTimer = window.setInterval(playHeartbeatBeat, 1100)
}

export function stopHeartbeatLoop(): void {
  if (suspenseTimer !== null) {
    window.clearInterval(suspenseTimer)
    suspenseTimer = null
  }
}

/** Buzzer ako v Česko Slovensko má talent pri odmietnutí — hlasité, drsné „bzzz" ~1,4 s. */
export function playBuzzer(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(110, t, 1.4, 'sawtooth', 0.4)
  tone(220, t, 1.4, 'sawtooth', 0.22)
  tone(55, t, 1.4, 'square', 0.25)
}

/** Cinknutie „ding-dong" — keď na teba príde nová žiadosť o potvrdenie. */
export function playDing(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(880, t, 0.25, 'sine', 0.35)
  tone(659.25, t + 0.28, 0.5, 'sine', 0.35)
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

// ---------------------------------------------------------------------------
// 🦎 Chameleón (Web Audio, žiadne súbory)
// ---------------------------------------------------------------------------

/** Jemné „šuchnutie" pri rozdaní slova. */
export function playChameleonDeal(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(660, t, 0.12, 'triangle', 0.2)
  tone(880, t + 0.1, 0.16, 'triangle', 0.2)
  tone(1174.66, t + 0.22, 0.22, 'triangle', 0.18)
}

/** Tichý tón pre chameleóna pri rozdaní (+ vibrácia na klientovi). */
export function playChameleonQuiet(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(220, t, 0.5, 'sine', 0.16)
  tone(164.81, t + 0.35, 0.6, 'sine', 0.14)
}

/** Krátke cinknutie — si na rade s nápovedou. */
export function playChameleonChime(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(1046.5, t, 0.22, 'sine', 0.3)
  tone(1318.5, t + 0.14, 0.3, 'sine', 0.25)
}

/** Krátke kliknutie pri odovzdaní hlasu. */
export function playChameleonClick(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(1500, t, 0.06, 'square', 0.12)
}

/** Dramatický tón, keď odhlasujú všetci. */
export function playChameleonDrama(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(98, t, 1.2, 'sawtooth', 0.25)
  tone(146.83, t + 0.15, 1.1, 'sawtooth', 0.18)
  tone(196, t + 0.3, 1.0, 'triangle', 0.2)
}

/** Fanfára pri odhalení chameleóna. */
export function playChameleonFanfare(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.13, 0.35, 'triangle', 0.3))
  tone(1318.5, t + 0.55, 0.9, 'triangle', 0.28)
}

/** Temnejší tón, keď kolo vyhrá chameleón. */
export function playChameleonDark(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  tone(110, t, 1.0, 'sawtooth', 0.22)
  tone(103.83, t + 0.4, 1.2, 'sawtooth', 0.2)
  tone(55, t, 1.6, 'sine', 0.3)
}

// ---------------------------------------------------------------------------
// 🎵 Hádaj pesničku (Web Audio, žiadne súbory)
// ---------------------------------------------------------------------------

/** Krátky scratch platne pri štarte kola / Skip. */
export function playPesnickaScratch(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  // Rýchly zostup a návrat ako ihla na vinyle.
  ;[1400, 900, 500, 900, 1500].forEach((f, i) =>
    tone(f, t + i * 0.05, 0.07, 'sawtooth', 0.07),
  )
}

/** Správny tip — veselý akord ako záver pesničky. */
export function playPesnickaCorrect(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.03
  ;[659.25, 783.99, 987.77, 1318.5].forEach((f, i) =>
    tone(f, t + i * 0.11, 0.35, 'triangle', 0.3),
  )
  tone(1567.98, t + 0.46, 0.8, 'triangle', 0.28)
}

/** Nesprávny tip — krátke „ééé" ako zlá nota. */
export function playPesnickaWrong(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(233.08, t, 0.28, 'sawtooth', 0.16)
  tone(220, t + 0.16, 0.4, 'sawtooth', 0.16)
}

/** „Viem!" — zvonček prihlásenia. */
export function playPesnickaBuzz(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(1567.98, t, 0.3, 'sine', 0.32)
  tone(2093, t + 0.08, 0.35, 'sine', 0.22)
}

// ---------------------------------------------------------------------------
// 🤖📸 Čo je to? (Web Audio, žiadne súbory)
// ---------------------------------------------------------------------------

/** Jemné cvaknutie dlaždice pri odkrytí (R10). */
export function playObrazokTile(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(1180, t, 0.06, 'triangle', 0.08)
  tone(1560, t + 0.04, 0.07, 'sine', 0.06)
}

/** „Viem!" — zvonček prihlásenia ako cvaknutie fotoaparátu. */
export function playObrazokBuzz(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(2093, t, 0.12, 'square', 0.1)
  tone(1567.98, t + 0.07, 0.28, 'sine', 0.3)
  tone(2093, t + 0.15, 0.32, 'sine', 0.2)
}

/** Správny tip — veselý akord. */
export function playObrazokCorrect(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.03
  ;[783.99, 987.77, 1174.66, 1567.98].forEach((f, i) =>
    tone(f, t + i * 0.11, 0.35, 'triangle', 0.3),
  )
  tone(2093, t + 0.46, 0.8, 'triangle', 0.26)
}

/** Nesprávny tip — krátke „ééé". */
export function playObrazokWrong(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(246.94, t, 0.28, 'sawtooth', 0.15)
  tone(220, t + 0.16, 0.4, 'sawtooth', 0.15)
}

/** Posledná šanca — rýchle pípnutie časomiery. */
export function playObrazokLastChance(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  ;[0, 0.16, 0.32].forEach((d) => tone(1318.5, t + d, 0.1, 'square', 0.14))
}

/** Veselá hudba k intro videu Čo je to? (~10 s, Daniel 13. 12. 2026).
 *  Syntetizovaná cez WebAudio ako ostatné zvuky, rešpektuje
 *  vypnutie zvukov v profile. stopObrazokIntroMusic() ju okamžite
 *  stlmí (preskočenie intra ťuknutím). */
let introMusicGain: GainNode | null = null

export function startObrazokIntroMusic(): void {
  const c = ensureCtx()
  if (!c || !master || !soundEnabled()) return
  stopObrazokIntroMusic()
  const out = c.createGain()
  out.gain.value = 0.9
  out.connect(master)
  introMusicGain = out
  const t = c.currentTime + 0.05
  const beat = 0.42
  // Xylofónová melódia v C dur — robot pribehne a fotí.
  const melody: [number, number][] = [
    [523.25, 0], [659.25, 1], [783.99, 2], [1046.5, 3],
    [783.99, 4], [880, 5], [783.99, 6], [659.25, 7],
    [587.33, 8], [659.25, 9], [698.46, 10], [880, 11],
    [783.99, 12], [659.25, 13], [587.33, 14], [523.25, 15],
    [659.25, 16], [783.99, 17], [1046.5, 18], [1318.5, 19],
  ]
  for (const [f, i] of melody) {
    tone(f, t + i * beat, 0.38, 'triangle', 0.26, out)
    tone(f * 2, t + i * beat, 0.18, 'sine', 0.07, out)
  }
  // Basová linka každé dva údery.
  const bass = [130.81, 196, 146.83, 196, 174.61, 196, 130.81, 196, 130.81, 196]
  bass.forEach((f, i) => tone(f, t + i * beat * 2, 0.7, 'sine', 0.3, out))
  // Cvaknutia fotoaparátu počas odkrývania obrázka.
  ;[2.2, 3.6, 5.0].forEach((d) => {
    tone(2093, t + d, 0.07, 'square', 0.1, out)
    tone(1567.98, t + d + 0.09, 0.1, 'square', 0.08, out)
  })
  // Fanfára pri názve hry na konci intra (~8,4 s).
  ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) =>
    tone(f, t + 8.4 + i * 0.14, 0.5, 'triangle', 0.28, out),
  )
  tone(1318.5, t + 9.0, 0.9, 'triangle', 0.26, out)
  tone(783.99, t + 9.0, 0.9, 'sine', 0.14, out)
}

export function stopObrazokIntroMusic(): void {
  if (!introMusicGain || !ctx) {
    introMusicGain = null
    return
  }
  const out = introMusicGain
  introMusicGain = null
  try {
    out.gain.setValueAtTime(out.gain.value, ctx.currentTime)
    out.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.12)
    window.setTimeout(() => out.disconnect(), 200)
  } catch {
    out.disconnect()
  }
}
