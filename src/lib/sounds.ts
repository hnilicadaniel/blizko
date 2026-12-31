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
  // POZOR: audioSession tu zámerne NEprepíname na 'ambient'. Po intre
  // (každé intro volá clearMediaSession) by ambient na iPhone stlmil
  // všetky herné zvuky prepínačom tichého režimu — Danielovi sa zvuky
  // pustili až po pol hodine hrania (13. 12. 2026). 'playback' nechávame,
  // herné zvuky sú zámerné ako video/hudba.
  try {
    const nav = navigator as unknown as { audioSession?: { type: string } }
    if (nav.audioSession) nav.audioSession.type = 'playback'
  } catch {
    /* starší iOS audioSession nemá */
  }
}

// Tichý WAV pre <audio> element — prehratie média v rámci gesta na
// iPhone prepne audio session na prehrávanie a odomkne aj WebAudio,
// samotný AudioContext.resume() niekedy nestačí.
const SILENT_WAV =
  'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='
let silentEl: HTMLAudioElement | null = null

/** Odomkni AudioContext prvým dotykom — volať z pointerdown/keydown handlera. */
export function unlockAudio(): void {
  // Kontext v stave 'interrupted' (iOS po videu/zamknutí) sa resume()
  // často už nerozbehne — v rámci gesta ho radšej vytvoríme nanovo.
  if (ctx && (ctx.state as string) === 'interrupted') {
    try {
      void ctx.close()
    } catch {
      /* ignore */
    }
    ctx = null
    master = null
  }
  const c = ensureCtx()
  if (!c || !master) return
  if (c.state !== 'running') {
    try {
      if (!silentEl) {
        silentEl = new Audio(SILENT_WAV)
        silentEl.setAttribute('playsinline', '')
      }
      void silentEl.play().catch(() => {})
    } catch {
      /* ignore */
    }
  }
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
  // Capture fáza + touchstart: gesto musí audio odomknúť skôr, než ho
  // spracujú handlery obrazoviek (napr. preskočenie intra), a iOS
  // niekedy neuzná pointerdown, preto všetky typy dotyku.
  window.addEventListener('touchstart', unlock, { capture: true, passive: true })
  window.addEventListener('pointerdown', unlock, { capture: true })
  window.addEventListener('touchend', unlock, { capture: true, passive: true })
  window.addEventListener('click', unlock, { capture: true })
  window.addEventListener('keydown', unlock, { capture: true })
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
    const queuedAt = Date.now()
    void ctx
      .resume()
      .then(() => {
        // Starý tón už nehráme — inak sa po odblokovaní ozvú všetky
        // nazbierané zvuky naraz (Daniel: zvuky až po pol hodine).
        if (ctx && Date.now() - queuedAt < 2000)
          tone(freq, ctx.currentTime + delay, duration, type, gain, dest)
      })
      .catch(() => {})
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

// 🍾 Kto z nás? — fanfára fľaše (Web Audio, žiadne súbory)
export function playKtoVote(): void {
  const c = ensureCtx(); if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(880, t, 0.12, 'triangle', 0.28); tone(1318.5, t + 0.09, 0.18, 'triangle', 0.24)
}
export function playKtoReveal(): void {
  const c = ensureCtx(); if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  ;[523.25, 659.25, 783.99, 1046.5].forEach((fr, i) => tone(fr, t + i * 0.13, 0.4, 'triangle', 0.3))
  tone(1567.98, t + 0.55, 0.7, 'sine', 0.26)
}

/** Otočenie karty v Hádaj kto (brožúra 14. 12. 2026 bod 20). */
export function playHadajKtoFlip(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(660, t, 0.07, 'triangle', 0.16)
  tone(990, t + 0.06, 0.09, 'triangle', 0.14)
}

/** ÁNO v Hádaj kto — stúpajúci tón (bod 21). */
export function playHadajKtoYes(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(659.25, t, 0.12, 'sine', 0.26)
  tone(987.77, t + 0.1, 0.2, 'sine', 0.26)
}

/** NIE v Hádaj kto — klesajúci tón (bod 21). */
export function playHadajKtoNo(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(392, t, 0.12, 'sine', 0.26)
  tone(261.63, t + 0.1, 0.22, 'sine', 0.26)
}

/** Šuchnutie obálky pri novej misii (brožúra 14. 12. 2026 bod 22). */
export function playEnvelope(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.03
  tone(520, t, 0.08, 'triangle', 0.12)
  tone(780, t + 0.09, 0.1, 'triangle', 0.14)
  tone(1040, t + 0.2, 0.18, 'sine', 0.16)
}

/** Fanfára víťaza vo finále večera (bod 23). */
export function playFanfare(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.05
  ;[392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, t + i * 0.16, 0.45, 'triangle', 0.3))
  tone(1046.5, t + 0.85, 1.2, 'triangle', 0.32)
  tone(1318.5, t + 0.85, 1.2, 'sine', 0.18)
  tone(1568, t + 1.15, 1.0, 'sine', 0.14)
}

/** 👑 Faraón: položenie karty — krátke šuchnutie a ťuknutie. */
export function playFaraonCard(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(340, t, 0.07, 'triangle', 0.16)
  tone(510, t + 0.05, 0.09, 'triangle', 0.14)
  tone(180, t + 0.1, 0.08, 'sine', 0.2)
}

/** 👑 Faraón: potiahnutie karty z balíčka. */
export function playFaraonDraw(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(620, t, 0.06, 'triangle', 0.1)
  tone(440, t + 0.06, 0.09, 'triangle', 0.1)
}

/** 👑 Faraón: sedma — hlboký úder trestu. */
export function playFaraonSeven(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(98, t, 0.35, 'sine', 0.5)
  tone(147, t, 0.25, 'triangle', 0.3)
  tone(73.4, t + 0.16, 0.4, 'sine', 0.45)
}

/** 👑 Faraón: eso — mrazivé cinknutie státia. */
export function playFaraonEso(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(1568, t, 0.3, 'sine', 0.2)
  tone(2093, t + 0.1, 0.35, 'sine', 0.16)
  tone(2637, t + 0.22, 0.45, 'sine', 0.12)
}

/** 👑 Faraón: horník — egyptské arpeggio zmeny farby. */
export function playFaraonHornik(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  ;[440, 523.25, 659.25, 880].forEach((f, i) => tone(f, t + i * 0.09, 0.28, 'triangle', 0.22))
}

/** 👑 Faraón: zelený dolník — obrana, štít zazvoní. */
export function playFaraonDefense(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.02
  tone(784, t, 0.18, 'triangle', 0.26)
  tone(1175, t + 0.08, 0.3, 'sine', 0.22)
  tone(1568, t + 0.18, 0.4, 'sine', 0.14)
}

/** Hod kockou (Človeče): rýchle klepnutia ako kocka na stole. */
export function playDiceRoll(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.03
  ;[0, 0.09, 0.17, 0.27, 0.4].forEach((d, i) =>
    tone(900 - i * 90, t + d, 0.05, 'square', 0.12),
  )
}

/** Vyhodenie figúrky (Človeče): tupý úder a klesajúci tón. */
export function playCapture(): void {
  const c = ensureCtx()
  if (!c || !soundEnabled()) return
  const t = c.currentTime + 0.03
  tone(160, t, 0.18, 'sine', 0.55)
  tone(320, t, 0.12, 'triangle', 0.3)
  tone(523.25, t + 0.12, 0.16, 'triangle', 0.25)
  tone(392, t + 0.28, 0.3, 'triangle', 0.25)
}
