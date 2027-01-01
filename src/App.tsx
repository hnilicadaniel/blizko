import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'

// PAY by square QR pre dobrovoľnú podporu hry (príjemca tím BLIZKO, poznámka „blizko", bez sumy)
const SUPPORT_QR_PAYLOAD =
  '0804400068PGVIQ09C97P8IB3OO91L09H9VE7VT5E8J0JKR4U9VLUTGCK9MV5JBLF912OASGTJ7GDQCCDTFHMD1S6ML0U8G726HHT5T78Q27ANVU75O00'
const SUPPORT_IBAN = 'LT203250099524460308'
const SUPPORT_IBAN_FORMATTED = SUPPORT_IBAN.replace(/(.{4})/g, '$1 ').trim()
import * as game from './lib/game'
import './components/bingo.css'
import './components/faraon.css'
import { loadSubojSession, readSubojStats, subojApi } from './lib/suboj'
import {
  joinPripadRoom,
  pripadRoomInfo,
  verifyPripadPin,
  type PripadRoomSession,
} from './lib/pripad'
import { useAutoAdvance } from './lib/autoAdvance'
import { bodWord, minutaWord, sekundaWord, skPlural, timWord } from './lib/sk'
import type {
  ArchiveEntry,
  ChameleonDifficulty,
  ChameleonView,
  FeedItem,
  GameMode,
  GameState,
  GuessView,
  PlayerView,
  Session,
  TiebreakView,
} from './lib/game'
import {
  CHAMELEON_CATEGORIES,
  CHAMELEON_CATEGORY_LABELS,
  chameleonCategoryParent,
} from './data/chameleonCategories'
import { describeHadajKtoCharacter, generateHadajKtoRoster, HADAJKTO_SHIRTS } from './data/hadajKtoCharacters'
import {
  ensurePushRow,
  getPushState,
  isPushSupported,
  subscribePush,
  unsubscribePush,
  type PushFailStep,
  type PushState,
} from './lib/push'
import {
  applyBlurLevel,
  computeBadges,
  emptyStats,
  readBlurLevel,
  readIntroEnabled,
  readSchodyCounts,
  readStats,
  recordGameResult,
  resetStats,
  saveBlurLevel,
  saveIntroEnabled,
  seedStatsFromArchive,
  type BlurLevel,
  type PlayerStats,
} from './lib/playerStats'
import {
  applySeasonChoice,
  readSeasonChoice,
  resolveSeason,
  SEASON_LABELS,
  SEASON_OPTIONS,
  type SeasonChoice,
} from './lib/seasonTheme'
import {
  playBuzzer,
  playChameleonChime,
  playChameleonClick,
  playChameleonDark,
  playChameleonDeal,
  playChameleonDrama,
  playChameleonFanfare,
  playDing,
  playEnvelope,
  playFanfare,
  playFinale,
  playGong,
  playHadajKtoFlip,
  playHadajKtoNo,
  playHadajKtoYes,
  playObrazokBuzz,
  playWinJingle,
  setSoundEnabled,
  soundEnabled,
  startHeartbeatLoop,
  startTicking,
  stopHeartbeatLoop,
  stopTicking,
  clearMediaSession,
  unlockAudio,
} from './lib/sounds'

// Slovné schody (sólo, lokálne) sa načítajú až po otvorení hry —
// slovník sk_SK (~15-tisíc slov) tak nespomalí štart ostatných hier.
const SlovneSchody = lazy(() => import('./components/SlovneSchody'))
// Súboj mozgov (16. 12. 2026): krčmový kvízový večer, vstup dlaždicou na domovskej obrazovke.
const SubojMozgov = lazy(() => import('./components/SubojMozgov'))
const PripadPanel = lazy(() => import('./components/PripadPanel'))

import { LockEyesSvg, OwlBeerSvg } from './components/gameIcons'
import {
  autoLocalBackup,
  autoRestoreIfMissing,
  exportLocalBackup,
  importLocalBackup,
  localSnapshots,
  restoreLocalSnapshot,
} from './lib/localBackup'

// Rýchlejšie načítanie (dávka 4, 18. 12. 2026): panely hier, intrá,
// QR kód aj rebríček sa načítajú až keď ich hráč potrebuje — domovská
// obrazovka tak neťahá kód všetkých hier naraz. Po zobrazení domova
// sa v pokoji (idle) prednačítajú, aby v hre nečakali na sieť.
const KvizPanel = lazy(() =>
  import('./components/NewGames').then((m) => ({ default: m.KvizPanel })),
)
const NeprezradPanel = lazy(() =>
  import('./components/NewGames').then((m) => ({ default: m.NeprezradPanel })),
)
const PesnickaPanel = lazy(() =>
  import('./components/PesnickaPanel').then((m) => ({ default: m.PesnickaPanel })),
)
const ObrazokPanel = lazy(() =>
  import('./components/ObrazokPanel').then((m) => ({ default: m.ObrazokPanel })),
)
const KtoPanel = lazy(() =>
  import('./components/KtoPanel').then((m) => ({ default: m.KtoPanel })),
)
const SymbolPanel = lazy(() =>
  import('./components/SymbolPanel').then((m) => ({ default: m.SymbolPanel })),
)
const BleskPanel = lazy(() =>
  import('./components/BleskPanel').then((m) => ({ default: m.BleskPanel })),
)
const BingoPanel = lazy(() =>
  import('./components/BingoPanel').then((m) => ({ default: m.BingoPanel })),
)
const FaraonPanel = lazy(() =>
  import('./components/FaraonPanel').then((m) => ({ default: m.FaraonPanel })),
)
const SaradyPanel = lazy(() =>
  import('./components/SaradyPanel').then((m) => ({ default: m.SaradyPanel })),
)
const ClovecePanel = lazy(() =>
  import('./components/ClovecePanel').then((m) => ({ default: m.ClovecePanel })),
)
const Rebricek = lazy(() =>
  import('./components/Rebricek').then((m) => ({ default: m.Rebricek })),
)
const QRCodeSVG = lazy(() =>
  import('qrcode.react').then((m) => ({ default: m.QRCodeSVG })),
)
const KvizIntro = lazy(() =>
  import('./components/KvizIntro').then((m) => ({ default: m.KvizIntro })),
)
const PesnickaIntro = lazy(() =>
  import('./components/PesnickaIntro').then((m) => ({ default: m.PesnickaIntro })),
)
const ChameleonIntro = lazy(() =>
  import('./components/ChameleonIntro').then((m) => ({ default: m.ChameleonIntro })),
)
const CmaranicaIntro = lazy(() =>
  import('./components/CmaranicaIntro').then((m) => ({ default: m.CmaranicaIntro })),
)
const BlizkoPivkoIntro = lazy(() =>
  import('./components/BlizkoPivkoIntro').then((m) => ({ default: m.BlizkoPivkoIntro })),
)
const HadajSlovoIntro = lazy(() =>
  import('./components/HadajSlovoIntro').then((m) => ({ default: m.HadajSlovoIntro })),
)
const SchodyIntro = lazy(() =>
  import('./components/SchodyIntro').then((m) => ({ default: m.SchodyIntro })),
)
const HadajKtoIntro = lazy(() =>
  import('./components/HadajKtoIntro').then((m) => ({ default: m.HadajKtoIntro })),
)
const NeprezradIntro = lazy(() =>
  import('./components/NeprezradIntro').then((m) => ({ default: m.NeprezradIntro })),
)
const ObrazokIntro = lazy(() =>
  import('./components/ObrazokIntro').then((m) => ({ default: m.ObrazokIntro })),
)
const FaraonIntro = lazy(() =>
  import('./components/FaraonIntro').then((m) => ({ default: m.FaraonIntro })),
)
const BingoIntro = lazy(() =>
  import('./components/BingoIntro').then((m) => ({ default: m.BingoIntro })),
)
const PripadIntro = lazy(() =>
  import('./components/PripadIntro').then((m) => ({ default: m.PripadIntro })),
)
const HoruciSymbolIntro = lazy(() =>
  import('./components/HoruciSymbolIntro').then((m) => ({ default: m.HoruciSymbolIntro })),
)
const KtoZnasIntro = lazy(() =>
  import('./components/KtoZnasIntro').then((m) => ({ default: m.KtoZnasIntro })),
)
const SubojIntro = lazy(() =>
  import('./components/SubojIntro').then((m) => ({ default: m.SubojIntro })),
)

const panelFallback = (
  <section className="card center">
    <p className="muted">
      <span className="spinner" aria-hidden="true" /> Načítavam hru…
    </p>
  </section>
)

/** Prednačítanie chunkov v pokoji po štarte (dávka 4) — len keď je
 *  spojenie v poriadku, na slabom signáli nič navyše neťaháme. */
function prefetchGameChunks(): void {
  if (game.getConnectionStatus() !== 'online') return
  const load = () => {
    void import('./components/NewGames').catch(() => undefined)
    void import('./components/PesnickaPanel').catch(() => undefined)
    void import('./components/ObrazokPanel').catch(() => undefined)
    void import('./components/KtoPanel').catch(() => undefined)
    void import('./components/SymbolPanel').catch(() => undefined)
    void import('./components/BleskPanel').catch(() => undefined)
    void import('./components/BingoPanel').catch(() => undefined)
    void import('./components/FaraonPanel').catch(() => undefined)
    void import('./components/SaradyPanel').catch(() => undefined)
    void import('./components/ClovecePanel').catch(() => undefined)
    void import('qrcode.react').catch(() => undefined)
  }
  const ric = (window as unknown as {
    requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => void
  }).requestIdleCallback
  if (ric) ric(load, { timeout: 4000 })
  else window.setTimeout(load, 2500)
}

// Denné záznamy z localStorage (rovnaké kľúče ako v paneloch hier) —
// čítajú sa tu, aby domov nemusel ťahať panely len kvôli poznámke.
function readKvizSeen(): number[] {
  try {
    const parsed = JSON.parse(localStorage.getItem('blizko.kviz.seen.v1') ?? '[]') as number[]
    return Array.isArray(parsed) ? parsed.filter((n) => typeof n === 'number') : []
  } catch {
    return []
  }
}
function readDailyRecord<T extends { day: string }>(key: string): T | null {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) ?? 'null') as T | null
    return parsed && typeof parsed.day === 'string' ? parsed : null
  } catch {
    return null
  }
}
const readPesnickaDaily = () =>
  readDailyRecord<{ day: string; points: number; title: string }>(
    'blizko.pesnicka.daily.v1',
  )
const readObrazokDaily = () =>
  readDailyRecord<{ day: string; points: number; correct: number }>(
    'blizko.obrazok.daily.v1',
  )

const CLOVECE_DOODLE_CHARS = ['♟️', '🎲', '⭐', '🏠', '🏆', '🔴', '🔵', '🟢', '🟡']
const SARADY_DOODLE_CHARS = ['🎭', '⭐', '🤫', '✏️', '💬', '🎬', '⚽', '🍻', '📜', '😂']
const DOODLE_CHARS = [
  '❓', '⭐', '🍺', '🍷', '🎲', '🃏', '🎵', '🎸', '🍕', '🎉', '😂', '🔥', '👀', '🤫',
  '🎯', '🍀', '🌙', '💡', '🎤', '🥳', '🍻', '🎭', '♠️', '♥️', '♣️', '♦️', '🎶',
  '🍔', '🌮', '🍿', '🥂', '🎊', '✨', '💬', '🕵️', '🔍', '🎪', '🍩', '🧀', '🥜',
]

const HADAJ_DOODLE_CHARS = [
  '💬', '❓', '🤔', '🗣️', '🔤', '💡', '🎤', '👀', '🎯', '⭐', '✨', '🧠', '💭',
  '🎲', '📝', '❔',
]

const CHAMELEON_SVG_COUNT = 4 // 3 nakreslené SVG chameleóny + 1 🦎 emoji

const CMARANICA_DOODLE_CHARS = [
  '🎨', '🖌️', '🖍️', '✏️', '🌀', '⭐', '💧', '🎭', '🖼️', '✨', '🌈', '❓',
]

// Hádaj kto (D3 A): tváre + lupy + otázniky.
const HADAJKTO_DOODLE_CHARS = [
  '🕵️', '🔍', '❓', '😀', '😎', '🤠', '🥸', '👀', '❔', '🎭', '👓', '⭐',
]

const SCHODY_DOODLE_CHARS = [
  '🪜', '🔤', '📝', '⭐', '✨', '🧠', '💡', '🎯', '❓', '🪵', '🍊', '🔠',
]

// Horúci symbol: tyrkysová s ružovou, symboly a bomby.
const ASOCIACIE_DOODLE_CHARS = [
  '⭐', '💣', '❤️', '⚡', '🔵', '🔺', '❄️', '🃏', '🔥', '✨', '🎯', '💗',
]

// Neprezraď! (ND2 B): červená s čiernymi pruhmi ako výstražná páska.
const NEPREZRAD_DOODLE_CHARS = [
  '🤐', '🔒', '🚫', '⚠️', '🗣️', '👀', '❗', '🔇', '🎭', '⭐', '🛡️', '🤫',
]

// Hádaj pesničku: ružovo-fialový neón, noty, platne a ekvalizér.
const PESNICKA_DOODLE_CHARS = [
  '🎵', '🎶', '🎧', '💿', '🎤', '⭐', '✨', '🎸', '🔊', '🎼', '💜', '🩷',
]

// Čo je to? (N3 A): tyrkysová + doodles fotoaparátov a otáznikov.
const OBRAZOK_DOODLE_CHARS = [
  '📸', '🤖', '❓', '🖼️', '🔍', '⭐', '✨', '👀', '🎯', '💡', '🧩', '❔',
]
const KTO_DOODLE_CHARS = ['👉', '🍾', '⭐', '✨', '👀', '❓', '🎭', '👑', '💡', '🎯', '😂', '🍺']
const BLESK_DOODLE_CHARS = ['⚡', '🦊', '✨', '🔤', '💡', '⭐', '🍺', '🎯', '💬', '🏆']
const BINGO_DOODLE_CHARS = ['🎱', '⭐', '✨', '🍀', '🏆', '🎲', '💗', '🔴', '🟡', '🍺']
// Faraón: pyramídy, hieroglyfy a zlato (egyptský dizajn, brožúra brozura-faraon).
const FARAON_DOODLE_CHARS = ['▲', '𓂀', '𓆣', '𓅓', '𓋹', '☀️', '👑', '⭐', '✨', '🃏']

// Krčmový kvíz (KD2 + poznámky Daniela 11. 12. 2026): pozadie ako pivo
// v pohári — hrubá pena hore, husté stúpajúce bublinky, žiadne doodles.
function BeerBackground() {
  const bubbles = useMemo(
    () =>
      Array.from({ length: 80 }, (_, i) => ({
        id: i,
        left: (i * 37.7 + 3) % 100,
        size: 4 + ((i * 13) % 16),
        duration: 6 + ((i * 7) % 9),
        delay: -((i * 2.9) % 15),
        sway: ((i * 29) % 24) - 12,
        opacity: 0.35 + ((i * 11) % 45) / 100,
      })),
    [],
  )
  return (
    <div className="beer-bg" aria-hidden="true">
      <svg
        className="beer-foam"
        viewBox="0 0 400 190"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          d="M0 0 H400 V70
             C 385 105, 365 78, 350 108
             C 338 132, 322 96, 305 118
             C 290 138, 276 92, 258 112
             C 242 130, 228 84, 210 106
             C 194 126, 180 80, 162 104
             C 146 126, 132 86, 114 110
             C 98 132, 84 90, 66 112
             C 50 132, 36 92, 20 110
             C 10 122, 4 104, 0 96 Z"
          fill="#fffdf4"
        />
        {/* stekajúce kvapky peny */}
        <g fill="#fffdf4">
          <rect x="52" y="88" width="15" height="62" rx="7.5" />
          <rect x="150" y="84" width="13" height="46" rx="6.5" />
          <rect x="243" y="90" width="16" height="74" rx="8" />
          <rect x="332" y="86" width="13" height="52" rx="6.5" />
        </g>
        {/* bublinky v pene */}
        <g fill="#fde9c8">
          <circle cx="34" cy="34" r="13" />
          <circle cx="88" cy="58" r="9" />
          <circle cx="130" cy="28" r="15" />
          <circle cx="186" cy="52" r="10" />
          <circle cx="228" cy="30" r="13" />
          <circle cx="282" cy="56" r="9" />
          <circle cx="322" cy="30" r="14" />
          <circle cx="372" cy="52" r="10" />
          <circle cx="62" cy="78" r="7" />
          <circle cx="206" cy="76" r="7" />
          <circle cx="300" cy="80" r="7" />
        </g>
      </svg>
      {bubbles.map((b) => (
        <span
          key={b.id}
          className="beer-bubble"
          style={
            {
              left: `${b.left}%`,
              width: b.size,
              height: b.size,
              animationDuration: `${b.duration}s`,
              animationDelay: `${b.delay}s`,
              opacity: b.opacity,
              '--sway': `${b.sway}px`,
            } as CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** Režim domovskej obrazovky — téma celej stránky. Ukladá sa do localStorage. */
export type HomeMode =
  | 'blizko'
  | 'hadaj'
  | 'chameleon'
  | 'cmaranica'
  | 'hadajkto'
  | 'schody'
  | 'asociacie'
  | 'neprezrad'
  | 'kviz'
  | 'pesnicka'
  | 'obrazok'
  | 'ktoznas'
  | 'blesk'
  | 'pripad'
  | 'bingo'
  | 'faraon'
  | 'sarady'
  | 'clovece'

/** Súboj mozgov nie je domovský režim (má vlastnú stránku
 *  /subojmozgov), intro má ale rovnaké ako ostatné hry. */
type IntroMode = HomeMode | 'suboj'

const HOME_MODE_KEY = 'blizko-home-mode'

/** 12. hra Kto z nás? — Daniel ju odblokoval 18. 12. 2026. */
const KTOZNAS_BLOCKED = false

/** 13. hra Bleskové slová (dávka 5, 18. 12. 2026) — postavená, ale
 *  zablokovaná ako Už čoskoro, kým ju Daniel neschváli. V test režime
 *  (?test=1) sa dá otestovať, štatistiky sa vtedy nehýbu. */
const BLESK_BLOCKED = true

/** 14. hra Prípad večera (20. 12. 2026) — detektívna kooperatívna hra
 *  podľa zaklikanej brožúry. Daniel ju odblokoval, ale vstup je len
 *  s PIN-om overovaným na serveri (ako moderátor/TV v Súboji mozgov). */
const PRIPAD_BLOCKED = false

/** 15. hra Bingo (22. 12. 2026, brožúra brozura-bingo) — postavená podľa
 *  zaklikanej brožúry, ale verejne zablokovaná ako Už čoskoro, kým ju
 *  Daniel neotvorí. V test režime (?test=1) sa dá otestovať. */
const BINGO_BLOCKED = true

/** 16. hra Faraón (25. 12. 2026, brožúra brozura-faraon) — kartová hra
 *  so slovenským balíčkom podľa zaklikanej brožúry. Daniel ju
 *  25. 12. 2026 otvoril verejne. */
const FARAON_BLOCKED = false

/** 17. hra Šarády (31. 12. 2026, brožúra 38/38) — postavená podľa
 *  zaklikanej brožúry, verejne zablokovaná ako Už čoskoro, kým ju
 *  Daniel neotvorí. V test režime (?test=1) sa dá otestovať.
 *  Intro zatiaľ chýba (ako Bleskovým slovám) — nové intrá najprv
 *  schvaľuje Daniel, do hry až potom. */
const SARADY_BLOCKED = true

/** 18. hra Človeče nehnevaj sa (31. 12. 2026, brožúra 35/35) —
 *  verejne zablokovaná ako Už čoskoro, v test režime hrateľná.
 *  Intro zatiaľ chýba — najprv Danielovo schválenie. */
const CLOVECE_BLOCKED = true

/** Priama adresa Súboja mozgov: blizko.win/subojmozgov (28. 12. 2026).
 *  Cloudflare Pages pre neznámu cestu vráti index.html (SPA), appka
 *  podľa cesty otvorí rovno Súboj mozgov. */
function isSubojPath(): boolean {
  try {
    const p = window.location.pathname.replace(/\/+$/, '').toLowerCase()
    return p === '/subojmozgov' || p === '/suboj-mozgov'
  } catch {
    return false
  }
}

function readHomeMode(): HomeMode {
  try {
    const v = localStorage.getItem(HOME_MODE_KEY)
    if (
      v === 'hadaj' ||
      v === 'chameleon' ||
      v === 'cmaranica' ||
      v === 'hadajkto' ||
      v === 'schody' ||
      v === 'asociacie' ||
      v === 'neprezrad' ||
      v === 'kviz' ||
      v === 'pesnicka' ||
      v === 'obrazok' ||
      (v === 'ktoznas' && !KTOZNAS_BLOCKED) ||
      (v === 'blesk' && (!BLESK_BLOCKED || game.isTestMode())) ||
      (v === 'pripad' && (!PRIPAD_BLOCKED || game.isTestMode())) ||
      (v === 'bingo' && (!BINGO_BLOCKED || game.isTestMode())) ||
      (v === 'faraon' && (!FARAON_BLOCKED || game.isTestMode())) ||
      (v === 'sarady' && (!SARADY_BLOCKED || game.isTestMode())) ||
      (v === 'clovece' && (!CLOVECE_BLOCKED || game.isTestMode()))
    )
      return v
  } catch {
    /* ignore */
  }
  return 'blizko'
}

/** Originálne ploché SVG chameleóny, nakreslené pre ?BLIZKO! (nie kopírované
    z obrázkov). V téme Chameleón lietajú len tieto — žiadne iné doodles. */
function ChameleonSvg({ variant = 0, size = 40 }: { variant?: number; size?: number }) {
  if (variant === 1) {
    // Milý chameleón spredu — veľké oči na stopkách, zatočený chvost.
    return (
      <svg width={size} height={size} viewBox="0 0 120 100" aria-hidden="true">
        <path d="M84 74 C 98 72, 102 84, 94 90 C 88 94, 80 90, 83 84" stroke="#15803d" strokeWidth="7" fill="none" strokeLinecap="round" />
        <ellipse cx="58" cy="68" rx="30" ry="24" fill="#22c55e" />
        <ellipse cx="58" cy="74" rx="18" ry="12" fill="#86efac" opacity="0.7" />
        <circle cx="58" cy="38" r="26" fill="#4ade80" />
        <circle cx="42" cy="20" r="10" fill="#22c55e" />
        <circle cx="74" cy="20" r="10" fill="#22c55e" />
        <circle cx="42" cy="20" r="5" fill="#fff" />
        <circle cx="43" cy="20" r="2.5" fill="#14532d" />
        <circle cx="74" cy="20" r="5" fill="#fff" />
        <circle cx="73" cy="20" r="2.5" fill="#14532d" />
        <circle cx="38" cy="44" r="4" fill="#86efac" />
        <circle cx="78" cy="44" r="4" fill="#86efac" />
        <path d="M48 46 q10 8 20 0" stroke="#15803d" strokeWidth="3" fill="none" strokeLinecap="round" />
        <ellipse cx="40" cy="88" rx="9" ry="5" fill="#15803d" />
        <ellipse cx="76" cy="88" rx="9" ry="5" fill="#15803d" />
      </svg>
    )
  }
  if (variant === 2) {
    // Jednoduchý plochý profil doprava — telo s pruhmi, hrebeň, špirálový chvost.
    return (
      <svg width={size} height={size} viewBox="0 0 120 100" aria-hidden="true">
        <path d="M22 56 C 10 52, 6 62, 12 68 C 17 73, 24 70, 22 64" stroke="#15803d" strokeWidth="7" fill="none" strokeLinecap="round" />
        <path d="M22 60 C 18 44, 34 30, 56 30 C 78 30, 92 42, 90 56 C 88 68, 70 74, 50 72 C 34 70, 24 68, 22 60 Z" fill="#16a34a" />
        <path d="M44 34 l5 26 M58 32 l5 30 M72 34 l5 28" stroke="#15803d" strokeWidth="4" opacity="0.6" />
        <path d="M78 40 C 86 26, 82 14, 70 16 C 62 18, 62 30, 70 38 C 74 42, 80 44, 78 40 Z" fill="#15803d" />
        <circle cx="74" cy="42" r="7" fill="#fff" />
        <circle cx="72" cy="42" r="3.5" fill="#14532d" />
        <path d="M44 70 L42 84 M66 70 L68 84" stroke="#15803d" strokeWidth="5" strokeLinecap="round" />
      </svg>
    )
  }
  // Profil doľava na konáriku — hrebeň na hlave, veľké oko, zatočený chvost.
  return (
    <svg width={size} height={size} viewBox="0 0 120 100" aria-hidden="true">
      <path d="M4 86 C 40 80, 78 84, 116 78" stroke="#7c4a21" strokeWidth="6" fill="none" strokeLinecap="round" />
      <path d="M104 80 q10 -10 18 -4 q-8 10 -18 4z" fill="#16a34a" />
      <path d="M92 52 C 104 48, 110 58, 104 66 C 99 72, 90 69, 92 62 C 93 57, 99 56, 101 60" stroke="#15803d" strokeWidth="7" fill="none" strokeLinecap="round" />
      <path d="M30 64 C 24 46, 42 32, 64 34 C 84 36, 96 46, 92 58 C 88 70, 68 74, 50 72 C 38 70, 32 70, 30 64 Z" fill="#22c55e" />
      <path d="M32 42 C 26 28, 32 16, 44 18 C 52 20, 52 32, 44 40 C 40 44, 34 46, 32 42 Z" fill="#16a34a" />
      <path d="M52 35 l5 -9 4 9 M66 34 l5 -9 4 9 M80 37 l5 -9 4 9" fill="#15803d" />
      <circle cx="40" cy="40" r="8.5" fill="none" stroke="#16a34a" strokeWidth="2" />
      <circle cx="40" cy="40" r="7" fill="#fff" />
      <circle cx="42" cy="40" r="3.5" fill="#14532d" />
      <path d="M28 52 q6 4 12 2" stroke="#15803d" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      <path d="M36 64 C 52 68, 72 67, 88 58" stroke="#86efac" strokeWidth="3" fill="none" strokeLinecap="round" opacity="0.8" />
      <path d="M46 70 L44 84 M72 70 L74 84" stroke="#15803d" strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

/** Úvodná animácia pri otvorení stránky hry z domova (Daniel 13. 12. 2026); pri štarte hry sa už neprehráva (Daniel 11. 12. 2026): celá obrazovka
 *  v téme hry, maskot v pohybe, nápis s odrazom, asi 3,6 s, ťuknutím sa
 *  preskočí. Len vizuálna vrstva nad hrou — hra pod ňou už beží. */
function GameIntro({ mode, onDone }: { mode: IntroMode; onDone: () => void }) {
  // Všetky hry majú vlastné prerobené intro v3 (Daniel schválil videá 11. 12. 2026).
  if (mode === 'blizko') return <BlizkoPivkoIntro onDone={onDone} />
  if (mode === 'hadaj') return <HadajSlovoIntro onDone={onDone} />
  if (mode === 'schody') return <SchodyIntro onDone={onDone} />
  if (mode === 'hadajkto') return <HadajKtoIntro onDone={onDone} />
  if (mode === 'neprezrad') return <NeprezradIntro onDone={onDone} />
  if (mode === 'kviz') return <KvizIntro onDone={onDone} />
  if (mode === 'pesnicka') return <PesnickaIntro onDone={onDone} />
  if (mode === 'chameleon') return <ChameleonIntro onDone={onDone} />
  if (mode === 'cmaranica') return <CmaranicaIntro onDone={onDone} />
  if (mode === 'obrazok') return <ObrazokIntro onDone={onDone} />
  if (mode === 'ktoznas') return <KtoZnasIntro onDone={onDone} />
  if (mode === 'pripad') return <PripadIntro onDone={onDone} />
  if (mode === 'faraon') return <FaraonIntro onDone={onDone} />
  if (mode === 'bingo') return <BingoIntro onDone={onDone} />
  if (mode === 'asociacie') return <HoruciSymbolIntro onDone={onDone} />
  if (mode === 'suboj') return <SubojIntro onDone={onDone} />
  return null
}

/** Animácia podpory (Daniel schválil video v7 12. 12. 2026): po kliknutí na
 *  „Páči sa ti hra?" celá obrazovka, Pivko zastaví QR tabuľu a zamáva.
 *  QR kód vo videu nie je skutočný, preto po videu (alebo po preskočení
 *  ťuknutím) nasleduje záverečná scéna z posledného záberu videa, kde je
 *  na tabuli skutočný QR kód podpory. Scéna zostane, kým niekto neťukne. */
// Video aj záverečný záber sú v public/ ako base64 text (snapshot push
// na GitHub berie len UTF-8 súbory) a sťahujú sa až pri ťuknutí na tlačidlo.
let supportMediaPromise: Promise<{ videoUrl: string; finalUrl: string }> | null = null
function loadSupportMedia() {
  if (!supportMediaPromise) {
    const fetchUrl = async (path: string, type: string) => {
      const res = await fetch(path)
      if (!res.ok) throw new Error(path)
      const bin = atob((await res.text()).replace(/\s/g, ''))
      const bytes = new Uint8Array(bin.length)
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
      return URL.createObjectURL(new Blob([bytes], { type }))
    }
    supportMediaPromise = Promise.all([
      fetchUrl('/podpora-animacia.b64.txt', 'video/mp4'),
      fetchUrl('/podpora-final.b64.txt', 'image/jpeg'),
    ]).then(([videoUrl, finalUrl]) => ({ videoUrl, finalUrl }))
    supportMediaPromise.catch(() => {
      supportMediaPromise = null
    })
  }
  return supportMediaPromise
}

function SupportOverlay({ onClose }: { onClose: () => void }) {
  const [phase, setPhase] = useState<'video' | 'final'>(() =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ? 'final'
      : 'video',
  )
  const [media, setMedia] = useState<{ videoUrl: string; finalUrl: string } | null>(null)
  const [ibanCopied, setIbanCopied] = useState(false)
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    let alive = true
    loadSupportMedia()
      .then((m) => {
        if (alive) setMedia(m)
      })
      .catch(() => {
        if (alive) setPhase('final')
      })
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (phase !== 'video' || !media) return
    const video = videoRef.current
    if (video) {
      video.play().catch(() => {
        video.muted = true
        video.play().catch(() => setPhase('final'))
      })
    }
    // Poistka: keby video zlyhalo, záverečná scéna nabehne sama.
    const timer = window.setTimeout(() => setPhase('final'), 13000)
    return () => {
      window.clearTimeout(timer)
      // Uvoľni video aj media session, inak iOS ďalej zobrazuje
      // prehrávanie z blizko.win (Daniel 12. 12. 2026).
      if (video) {
        video.pause()
        video.removeAttribute('src')
        video.load()
      }
      clearMediaSession()
    }
  }, [phase, media])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  return (
    <div
      className="support-overlay"
      role="dialog"
      aria-modal="true"
      aria-label="Podpora hry — Ak sa ti páči, tak nás podpor."
      onClick={() => (phase === 'video' ? setPhase('final') : onClose())}
    >
      <div className="support-stage">
        {!media ? (
          phase === 'final' ? (
            <div className="support-qr-fallback">
              <Suspense fallback={panelFallback}><QRCodeSVG value={SUPPORT_QR_PAYLOAD} size={240} level="M" /></Suspense>
            </div>
          ) : (
            <p className="support-loading">🍺</p>
          )
        ) : phase === 'video' ? (
          <video
            ref={videoRef}
            className="support-video"
            src={media.videoUrl}
            poster={media.finalUrl}
            playsInline
            preload="auto"
            onEnded={() => setPhase('final')}
            onError={() => setPhase('final')}
          />
        ) : (
          <>
            <img
              className="support-final-img"
              src={media.finalUrl}
              alt="Pivko vedľa QR kódu — Ak sa ti páči, tak nás podpor."
            />
            <div className="support-qr" aria-label="QR kód na podporu hry">
              <Suspense fallback={panelFallback}><QRCodeSVG
                value={SUPPORT_QR_PAYLOAD}
                size={480}
                level="M"
                style={{ width: '94%', height: 'auto', display: 'block' }}
              /></Suspense>
            </div>
          </>
        )}
      </div>
      {phase === 'final' && (
        <div className="support-note">
          Hra je zadarmo. Ak chceš tím BLIZKO podporiť, naskenuj
          QR kód v bankovej appke a zvoľ si sumu podľa seba. Ďakujeme! 🍺
          <span>Príjemca: tím BLIZKO · poznámka: blizko</span>
          <span>Ak QR kód nevieš naskenovať, použi IBAN:</span>
          <button
            type="button"
            className="support-iban"
            onClick={async (e) => {
              e.stopPropagation()
              try {
                await navigator.clipboard.writeText(SUPPORT_IBAN)
                setIbanCopied(true)
              } catch {
                setIbanCopied(false)
              }
            }}
            aria-label="Kopírovať IBAN"
          >
            {SUPPORT_IBAN_FORMATTED}
            <strong>{ibanCopied ? '✓ Skopírované' : 'Kopírovať'}</strong>
          </button>
        </div>
      )}
      <p className="support-skip">Ťuknutím preskočiť</p>
    </div>
  )
}

function Doodles({ variant = 'blizko' }: { variant?: HomeMode }) {
  const chars =
    variant === 'hadaj'
      ? HADAJ_DOODLE_CHARS
      : variant === 'chameleon'
        ? null
        : variant === 'cmaranica'
          ? CMARANICA_DOODLE_CHARS
          : variant === 'hadajkto'
            ? HADAJKTO_DOODLE_CHARS
            : variant === 'schody'
              ? SCHODY_DOODLE_CHARS
              : variant === 'asociacie'
                ? ASOCIACIE_DOODLE_CHARS
                : variant === 'neprezrad'
                  ? NEPREZRAD_DOODLE_CHARS
                  : variant === 'pesnicka'
                    ? PESNICKA_DOODLE_CHARS
                    : variant === 'obrazok'
                      ? OBRAZOK_DOODLE_CHARS
                      : variant === 'ktoznas'
                        ? KTO_DOODLE_CHARS
                        : variant === 'blesk'
                          ? BLESK_DOODLE_CHARS
                          : variant === 'bingo'
                            ? BINGO_DOODLE_CHARS
                            : variant === 'faraon'
                              ? FARAON_DOODLE_CHARS
                              : variant === 'sarady'
                                ? SARADY_DOODLE_CHARS
                                : variant === 'clovece'
                                  ? CLOVECE_DOODLE_CHARS
                      : DOODLE_CHARS
  const items = useMemo(
    () =>
      Array.from({ length: 42 }, (_, i) => ({
        id: i,
        char: chars ? chars[i % chars.length] : '🦎',
        svg: variant === 'chameleon' ? i % CHAMELEON_SVG_COUNT : -1,
        left: (i * 37.7 + 11) % 100,
        top: (i * 53.3 + 7) % 100,
        size: 18 + ((i * 13) % 26),
        duration: 9 + ((i * 7) % 12),
        delay: -((i * 3.1) % 14),
        rotate: ((i * 47) % 60) - 30,
      })),
    [chars, variant],
  )
  // Farebný návrat (Daniel 12. 12. 2026): doodles v každej hre,
  // kvíz si necháva pivo — penu a bublinky.
  if (variant === 'kviz') return <BeerBackground />
  return (
    <div className="doodles" aria-hidden="true">
      {items.map((d) => (
        <span
          key={d.id}
          className="doodle"
          style={{
            left: `${d.left}%`,
            top: `${d.top}%`,
            fontSize: d.size,
            animationDuration: `${d.duration}s`,
            animationDelay: `${d.delay}s`,
            transform: `rotate(${d.rotate}deg)`,
          }}
        >
          {d.svg >= 0 ? (
            d.svg === CHAMELEON_SVG_COUNT - 1 ? (
              '🦎'
            ) : (
              <ChameleonSvg variant={d.svg} size={d.size} />
            )
          ) : (
            d.char
          )}
        </span>
      ))}
    </div>
  )
}




/** Maskoti hier (Daniel 12. 12. 2026) — presne tí zo schváleného obrázka:
 *  papagáj, chameleón, ceruzka, detektív, veverička, mozog a zámok;
 *  Krčmový kvíz má schválenú múdru sovu s krígľom.
 *  Obrázky sú v public/maskoti/ ako base64 text (snapshot push na GitHub
 *  berie len UTF-8 súbory), priehľadné pozadie, načítajú sa raz. */
const MASCOT_FILES: Partial<Record<HomeMode, string>> = {
  blizko: 'pivko-plast',
  hadaj: 'papagaj',
  chameleon: 'chameleon',
  cmaranica: 'ceruzka',
  hadajkto: 'detektiv',
  schody: 'vevericka',
  asociacie: 'chobotnica',
  neprezrad: 'zamok',
  kviz: 'sova',
  pesnicka: 'vinyl',
  obrazok: 'robot-objektiv',
  ktoznas: 'flaska',
  blesk: 'liska',
  bingo: 'bingo-lopticka',
  faraon: 'faraon',
  pripad: 'pripad-pes',
  sarady: 'sarady-masky',
  clovece: 'clovece-figurka',
}
const mascotUrlCache = new Map<string, Promise<string>>()
function loadMascotUrl(name: string): Promise<string> {
  // Starý robot (uložený v profile) → nový robot s objektívom (13. 12. 2026).
  if (name === 'robot') name = 'robot-objektiv'
  // Staré Pivko (uložené v profile) → Pivko v plášti s obálkou (13. 12. 2026).
  if (name === 'pivko') name = 'pivko-plast'
  // Starý reflektor Kto z nás? (uložený v profile) → fľaša (28. 12. 2026).
  if (name === 'reflektor') name = 'flaska'
  let pr = mascotUrlCache.get(name)
  if (!pr) {
    pr = fetch(`/maskoti/${name}.b64.txt`)
      .then((r) => {
        if (!r.ok) throw new Error(name)
        return r.text()
      })
      .then((t) => `data:image/webp;base64,${t.replace(/\s/g, '')}`)
    pr.catch(() => mascotUrlCache.delete(name))
    mascotUrlCache.set(name, pr)
  }
  return pr
}
function MascotImg({
  mode,
  size = 92,
  file,
  fallback,
}: {
  mode: HomeMode
  size?: number
  file?: string
  /** Emoji, kým maskot súbor chýba (Faraón: 👑). */
  fallback?: string
}) {
  const name = file ?? MASCOT_FILES[mode]
  const [url, setUrl] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    if (!name) return
    let alive = true
    loadMascotUrl(name)
      .then((u) => {
        if (alive) setUrl(u)
      })
      .catch(() => {
        if (alive) setFailed(true)
      })
    return () => {
      alive = false
    }
  }, [name])
  if ((!name || failed) && fallback) {
    return (
      <span
        className="faraon-mascot-fallback"
        aria-hidden="true"
        style={{ fontSize: Math.round(size * 0.82), height: size }}
      >
        {fallback}
      </span>
    )
  }
  if (!name || !url) return null
  return (
    <img
      className="mascot-img"
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ height: size, width: 'auto' }}
    />
  )
}


/** Logo Krčmový kvíz č. 3 — drevené s tabuľou (Daniel vybral 13. 12. 2026). */
let kvizLogoPromise: Promise<string> | null = null
function KvizLogoImg() {
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!kvizLogoPromise) {
      kvizLogoPromise = fetch('/logo/krcmovy-kviz.b64.txt?v=2')
        .then((r) => { if (!r.ok) throw new Error('logo'); return r.text() })
        .then((t) => `data:image/webp;base64,${t.replace(/\s/g, '')}`)
      kvizLogoPromise.catch(() => { kvizLogoPromise = null })
    }
    let alive = true
    kvizLogoPromise.then((u) => { if (alive) setUrl(u) }).catch(() => {})
    return () => { alive = false }
  }, [])
  if (!url) return <h1 className="kviz-logo">🧠 Krčmový kvíz</h1>
  return <h1 className="kviz-logo-wrap"><img className="kviz-logo-img" src={url} alt="Krčmový kvíz" draggable={false} /></h1>
}

/** Avatar z profilu: maskot hry („maskot:<súbor>") alebo emoji. */
function ProfileAvatarFace({ avatar, size = 32 }: { avatar: string; size?: number }) {
  const [aiFailed, setAiFailed] = useState(false)
  useEffect(() => { setAiFailed(false) }, [avatar])
  const file = avatar.startsWith('maskot:') ? avatar.slice('maskot:'.length) : null
  const [url, setUrl] = useState<string | null>(null)
  useEffect(() => {
    if (!file) return
    let alive = true
    loadMascotUrl(file)
      .then((u) => {
        if (alive) setUrl(u)
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [file])
  // Hooks musia byť vždy pred podmieneným návratom — inak po nastavení
  // AI avatara (emoji -> ai:) React spadne na zmene počtu hookov.
  if (avatar.startsWith('ai:') && !aiFailed) {
    return (
      <img
        className="profile-avatar-img ai-avatar-img"
        src={avatar.slice(3)}
        alt=""
        aria-hidden="true"
        draggable={false}
        style={{ height: size, width: size, objectFit: 'cover', borderRadius: '50%' }}
        onError={() => setAiFailed(true)}
      />
    )
  }
  if (!file) return <>{avatar.startsWith('ai:') ? '⭐' : avatar}</>
  if (!url) return <>⭐</>
  return (
    <img
      className="profile-avatar-img"
      src={url}
      alt=""
      aria-hidden="true"
      draggable={false}
      style={{ height: size, width: 'auto' }}
    />
  )
}

/** Maskot hry pobehuje hore po obrazovke (Daniel 12. 12. 2026) —
 *  na stránke režimu aj v hre, stále, neblokuje ťuknutia. */
function MascotRunner({ mode }: { mode: HomeMode }) {
  const face = MASCOT_FILES[mode] ? (
    <MascotImg mode={mode} size={46} />
  ) : (
    '🍺'
  )
  return (
    <div className="mascot-runner" aria-hidden="true">
      <span className="mascot-runner-track">
        <span className="mascot-runner-face">{face}</span>
      </span>
    </div>
  )
}

/** Slabé neónové doodles len na domovskej mriežke (Daniel 12. 12. 2026):
 *  pivko, vínko, karty a kocky ako jemné obrysy, pomaly plávajú za
 *  obsahom a neblokujú ťuknutia. */
function NeonDoodleIcon({ kind }: { kind: 'beer' | 'wine' | 'cards' | 'dice' }) {
  const common = {
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 2.4,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
  }
  if (kind === 'beer') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path {...common} d="M14 22 h30 v30 a6 6 0 0 1 -6 6 H20 a6 6 0 0 1 -6 -6 Z" />
        <path {...common} d="M44 28 h4 a8 8 0 0 1 0 16 h-4" />
        <path {...common} d="M14 22 c-3-7 4-11 8-7 c1-6 9-7 12-2 c5-4 12 1 10 9" />
        <path {...common} d="M23 32 v16 M34 32 v16" opacity="0.65" />
      </svg>
    )
  }
  if (kind === 'wine') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <path {...common} d="M18 8 h28 c0 14 -5 24 -14 24 S18 22 18 8 Z" />
        <path {...common} d="M19 17 h26" opacity="0.65" />
        <path {...common} d="M32 32 v18 M20 56 h24 M32 50 v6" />
      </svg>
    )
  }
  if (kind === 'cards') {
    return (
      <svg viewBox="0 0 64 64" aria-hidden="true">
        <rect {...common} x="10" y="14" width="30" height="42" rx="5" transform="rotate(-9 25 35)" />
        <rect {...common} x="26" y="10" width="30" height="42" rx="5" transform="rotate(8 41 31)" />
        <path {...common} d="M41 24 c2-4 9-2 8 3 c-1 4-5 6-8 8 c-3-2-7-4-8-8 c-1-5 6-7 8-3 Z" opacity="0.8" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true">
      <rect {...common} x="10" y="10" width="44" height="44" rx="10" transform="rotate(-6 32 32)" />
      <g fill="currentColor">
        <circle cx="22" cy="22" r="3.2" />
        <circle cx="42" cy="22" r="3.2" />
        <circle cx="32" cy="32" r="3.2" />
        <circle cx="22" cy="42" r="3.2" />
        <circle cx="42" cy="42" r="3.2" />
      </g>
    </svg>
  )
}

function NeonDoodles() {
  const items: {
    kind: 'beer' | 'wine' | 'cards' | 'dice'
    cls: string
    left: string
    top: string
    size: number
    duration: string
    delay: string
  }[] = [
    { kind: 'beer', cls: 'neon-amber', left: '4%', top: '9%', size: 46, duration: '13s', delay: '-2s' },
    { kind: 'wine', cls: 'neon-pink', left: '84%', top: '7%', size: 42, duration: '15s', delay: '-6s' },
    { kind: 'cards', cls: 'neon-violet', left: '86%', top: '34%', size: 48, duration: '14s', delay: '-4s' },
    { kind: 'dice', cls: 'neon-cyan', left: '3%', top: '38%', size: 40, duration: '12s', delay: '-8s' },
    { kind: 'dice', cls: 'neon-pink', left: '88%', top: '63%', size: 36, duration: '16s', delay: '-3s' },
    { kind: 'beer', cls: 'neon-cyan', left: '5%', top: '68%', size: 38, duration: '14s', delay: '-10s' },
    { kind: 'wine', cls: 'neon-violet', left: '7%', top: '88%', size: 40, duration: '15s', delay: '-5s' },
    { kind: 'cards', cls: 'neon-amber', left: '82%', top: '88%', size: 44, duration: '13s', delay: '-7s' },
  ]
  return (
    <div className="neon-doodles" aria-hidden="true">
      {items.map((d, i) => (
        <span
          key={i}
          className={`neon-doodle ${d.cls}`}
          style={{
            left: d.left,
            top: d.top,
            width: d.size,
            height: d.size,
            animationDuration: d.duration,
            animationDelay: d.delay,
          }}
        >
          <NeonDoodleIcon kind={d.kind} />
        </span>
      ))}
    </div>
  )
}

/** Padajúce konfety vo finále — čisto dekorácia, neblokuje ťukanie. */
function ConfettiRain() {
  const pieces = useMemo(
    () =>
      Array.from({ length: 36 }, (_, i) => ({
        id: i,
        left: (i * 29.7 + 4) % 100,
        delay: ((i * 0.37) % 1.6).toFixed(2),
        duration: (2.2 + ((i * 7) % 12) / 10).toFixed(2),
        color: ['#facc15', '#ec4899', '#22c55e', '#38bdf8', '#a78bfa', '#fb923c'][i % 6],
      })),
    [],
  )
  return (
    <div className="confetti-rain" aria-hidden="true">
      {pieces.map((c) => (
        <span
          key={c.id}
          style={{
            left: `${c.left}%`,
            background: c.color,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.duration}s`,
          }}
        />
      ))}
    </div>
  )
}

function errMsg(e: unknown): string {
  // B10 + dávka 4: chyba spojenia sa hlási ako chyba spojenia, nie ako
  // chyba hry; hra na hráča počká a po návrate signálu sa obnoví sama.
  if (game.isConnectionError(e)) {
    return typeof navigator !== 'undefined' && !navigator.onLine
      ? '📡 Nemáš spojenie — hra na teba počká, skús to po návrate signálu.'
      : '📡 Slabé spojenie — skús to o chvíľu znova, hra na teba počká.'
  }
  if (e instanceof Error) return e.message
  return 'Niečo sa nepodarilo. Skús to ešte raz.'
}

// Meno z poslednej hry — predvyplní sa vo formulároch „Nová hra" aj „Pripojiť sa".
const LAST_NAME_KEY = 'blizko-last-name'

// Základný profil hráča — uložený len na zariadení (localStorage).
const PROFILE_KEY = 'blizko-profile'
// Maskoti hier ako avatary (13. 12. 2026) — ukladajú sa ako „maskot:<súbor>".
const PROFILE_MASCOT_AVATARS = [
  { id: 'maskot:papagaj', file: 'papagaj', label: 'Papagáj' },
  { id: 'maskot:chameleon', file: 'chameleon', label: 'Chameleón' },
  { id: 'maskot:ceruzka', file: 'ceruzka', label: 'Ceruzka' },
  { id: 'maskot:detektiv', file: 'detektiv', label: 'Detektív' },
  { id: 'maskot:vevericka', file: 'vevericka', label: 'Veverička' },
  { id: 'maskot:mozog', file: 'mozog', label: 'Mozog' },
  { id: 'maskot:zamok', file: 'zamok', label: 'Zámok' },
  { id: 'maskot:sova', file: 'sova', label: 'Sova s krígľom' },
  { id: 'maskot:vinyl', file: 'vinyl', label: 'Vinyl' },
  { id: 'maskot:pivko-plast', file: 'pivko-plast', label: 'Pivko v plášti' },
  { id: 'maskot:robot-objektiv', file: 'robot-objektiv', label: 'Robot' },
  { id: 'maskot:flaska', file: 'flaska', label: 'Fľaša' },
]
const PROFILE_AVATARS = [
  '🦎', '🦉', '🍺', '🕵️', '🎨', '🧠', '🔒', '✏️', '💭', '🤐', '⭐', '🎲',
  '🍷', '🃏', '🎵', '🎤', '🏆', '👑', '🔥', '💎', '🚀', '🌈', '⚡', '🍀',
  '🦊', '🐼', '🐸', '🦁', '🐙', '🦄', '🐲', '🤖', '👻', '🎃', '😎', '🤠',
]
const PROFILE_COLORS = [
  '#ff4fa3', '#ffd23f', '#4fc3f7', '#7be495', '#b388ff', '#ff8a65',
  '#ff5252', '#ff9800', '#ffee58', '#69f0ae', '#26c6da', '#42a5f5',
  '#7e57c2', '#ec407a', '#8d6e63', '#78909c', '#d4e157', '#ffffff',
]

interface PlayerProfile {
  name: string
  avatar: string
  color: string
}

function readProfile(): PlayerProfile {
  const fallback: PlayerProfile = { name: '', avatar: '⭐', color: PROFILE_COLORS[0] }
  try {
    const raw = localStorage.getItem(PROFILE_KEY)
    if (!raw) return { ...fallback, name: localStorage.getItem(LAST_NAME_KEY) ?? '' }
    const p = JSON.parse(raw) as Partial<PlayerProfile>
    return {
      // Meno len z medzier sa nesmie uložiť ani predvyplniť (13. 12. 2026).
      name: typeof p.name === 'string' && p.name.trim() ? p.name : '',
      avatar: typeof p.avatar === 'string' && p.avatar ? p.avatar : fallback.avatar,
      color: typeof p.color === 'string' && p.color ? p.color : fallback.color,
    }
  } catch {
    return fallback
  }
}

function saveProfile(p: PlayerProfile): void {
  try {
    // Meno len z medzier = prázdne meno, nikdy sa neuloží (13. 12. 2026).
    const clean: PlayerProfile = { ...p, name: p.name.trim() ? p.name : '' }
    localStorage.setItem(PROFILE_KEY, JSON.stringify(clean))
    if (clean.name.trim()) localStorage.setItem(LAST_NAME_KEY, clean.name.trim())
  } catch {
    /* ignore */
  }
}

function readLastName(): string {
  try {
    return readProfile().name || (localStorage.getItem(LAST_NAME_KEY) ?? '')
  } catch {
    return ''
  }
}

function rememberName(n: string): void {
  try {
    localStorage.setItem(LAST_NAME_KEY, n)
    saveProfile({ ...readProfile(), name: n })
  } catch {
    /* ignore */
  }
}

/** Inštalačný prompt prehliadača (Chrome/Android) — v Safari neexistuje. */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

const INSTALL_DISMISSED_KEY = 'blizko-install-card-dismissed'

/** Beží appka už nainštalovaná (na ploche / standalone), alebo v prehliadači? */
function isStandaloneMode(): boolean {
  try {
    if (window.matchMedia('(display-mode: standalone)').matches) return true
    return (navigator as unknown as { standalone?: boolean }).standalone === true
  } catch {
    return false
  }
}

/** Krátka vibrácia pri nároku (vždy, aj pri vypnutom zvuku). */
function buzzClaim(): void {
  try {
    if (typeof navigator.vibrate === 'function') navigator.vibrate([200, 100, 200])
  } catch {
    /* ignore */
  }
}

const pointsLabel = bodWord

/** Text na zdieľanie výsledkov večera (poradie + tituly + blizko.win). */
function buildResultsText(s: GameState): string {
  const useTotal = s.round > 1
  const sorted = [...s.players].sort(
    (a, b) =>
      (useTotal ? b.totalPoints - a.totalPoints : b.score - a.score) ||
      b.totalCatches - a.totalCatches,
  )
  const pts = (p: PlayerView) => (useTotal ? p.totalPoints : p.score)
  const lines = sorted.map((p, i) => `${i + 1}. ${p.name} — ${pts(p)} ${pointsLabel(pts(p))}`)
  const titles: string[] = []
  const bestCatcher = [...s.players].sort((a, b) => b.catches - a.catches)[0]
  if (bestCatcher && bestCatcher.catches > 0) titles.push(`Najlepší lovec: ${bestCatcher.name}`)
  const mostCaught = [...s.players].sort((a, b) => b.caught - a.caught)[0]
  if (mostCaught && mostCaught.caught > 0) titles.push(`Najčastejšie nachytaný: ${mostCaught.name}`)
  const mostGiveUps = [...s.players].sort((a, b) => b.giveUps - a.giveUps)[0]
  if (mostGiveUps && mostGiveUps.giveUps > 0) titles.push(`Najviac vzdaní: ${mostGiveUps.name}`)
  return [
    '?BLIZKO! — výsledky večera 🏆',
    '',
    ...lines,
    ...(titles.length > 0 ? ['', ...titles] : []),
    '',
    'Hrali sme na blizko.win',
  ].join('\n')
}

function fmtClock(iso: string): string {
  return new Date(iso).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' })
}

function fmtCountdown(ms: number): string {
  if (ms <= 0) return '0:00'
  const total = Math.floor(ms / 1000)
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

function fmtArchiveDate(iso: string): string {
  return new Date(iso).toLocaleString('sk-SK', {
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function difficultyLabel(d: 'lahka' | 'stredna' | 'tazka' | null): string | null {
  if (d === 'lahka') return 'Ľahká'
  if (d === 'stredna') return 'Stredná'
  if (d === 'tazka') return 'Ťažká'
  return null
}

function durationLabel(seconds: number | null): string {
  if (seconds == null) return 'Bez časového limitu — hru ukončí hostiteľ.'
  const minutes = Math.round(seconds / 60)
  return `${minutes} ${minutaWord(minutes)}`
}

const FAQ: { q: string; a: string }[] = [
  {
    q: 'Ako sa hrá',
    a: 'Každý hráč dostane tajnú úlohu na iného hráča pri stole — napríklad dostať ho k tomu, aby povedal slovo „sneh“. Úlohu plníš nenápadne počas večera. Keď sa ti podarí, nahlásiš to v appke a cieľ to musí na svojom telefóne potvrdiť.',
  },
  {
    q: 'Pripojenie kódom',
    a: 'Hostiteľ vytvorí hru a ukáže ostatným kód hry. Každý otvorí https://blizko.win/, ťukne na „Pripojiť sa kódom“, zadá kód a svoje meno — alebo naskenuje QR kód z hostiteľovho telefónu a kód sa predvyplní sám. Žiadne účty ani heslá netreba.',
  },
  {
    q: 'Od 2 hráčov',
    a: 'Hrať sa dá už vo dvojici — vtedy lovíte jeden druhého. Pri stole môže byť najviac 10 hráčov.',
  },
  {
    q: 'Tajné úlohy',
    a: 'Svoju misiu vidíš len ty na svojom telefóne. Cieľ ju uvidí až vo chvíli, keď má potvrdiť tvoje nahlásenie. Nikto iný ju nevidí nikdy — až do záverečného odhalenia.',
  },
  {
    q: 'Potvrdzovanie',
    a: 'Keď nahlásiš splnenie úlohy, cieľ dostane žiadosť „Nachytal ťa?“ a odpovie „Áno, je to pravda“ alebo „Nie, nestalo sa“. Potvrdenie znamená bod pre teba, odmietnutie znamená, že hráš ďalej s tou istou úlohou.',
  },
  {
    q: 'Body',
    a: 'Potvrdené nachytanie = 1 bod pre lovca, ťažká misia = 2 body. Keď sa lovec vzdá úlohy, cieľ bod nedostane — lovec len dostane novú misiu. Každých 30 minút príde špeciálne kolo: všetci naraz dostanú špeciálnu misiu za 2 body, napríklad dostať cieľa, aby celému stolu povedal kompliment. Vyhráva ten, kto má na konci najviac bodov. Pri remíze nasleduje rozstrel — piškvorky alebo vedomostná otázka — a ten rozhodne o víťazovi večera.',
  },
  {
    q: 'Rozstrel pri remíze',
    a: 'Keď majú dvaja alebo viacerí hráči na konci rovnaký najvyšší počet bodov, hostiteľ vyberie rozstrel: piškvorky 3×3 na 2 víťazné kolá (pri troch a viac remizujúcich pavúk) alebo vedomostnú otázku — kto prvý odpovie správne, vyhráva. Ak odídu všetci remizujúci okrem jedného, vyhráva ten, čo ostal.',
  },
  {
    q: 'Vzdanie sa',
    a: 'Ak sa ti úloha nedarí, môžeš sa jej vzdať — aj keď čakáš na potvrdenie. Cieľ bod nedostane a ty hneď dostaneš novú úlohu na náhodného hráča.',
  },
  {
    q: 'Časomiera',
    a: 'Pri vytvorení hry si partia môže zvoliť časový limit (15, 30 alebo 60 minút) alebo hrať bez limitu — vtedy hru ukončí hostiteľ. V poslednej minúte zaznie gong a tikajú hodiny.',
  },
  {
    q: 'Rebríček večera',
    a: 'Počas hry vidíš priebežné poradie kola. Po skončení sa ukáže aj celkové poradie večera, ak ste hrali viac kôl, a tituly ako Najlepší lovec či Najčastejšie nachytaný.',
  },
  {
    q: 'Reakcie na nachytanie',
    a: 'Na každý záznam v zozname „Už sa stalo pri stole“ môžeš dať jednu emoji reakciu. Ťuknutie na iné emoji reakciu vymení, ťuknutie na to isté ju zruší. Reagovať sa dá aj po skončení hry.',
  },
  {
    q: 'Vlastné slová partie',
    a: 'Partia si môže pridať vlastné slová (napríklad interné vtipy), ktoré sa potom objavujú ako slovné pasce. Slovo musí mať 2–24 znakov a nesmie byť už v knižnici. Maximum je 50 vlastných slov na večer.',
  },
]

/**
 * Pravidlá na obrazovke „Pravidlá" — 5 na režim, prvé 3 sú zakrúžkované
 * navrchu (plná výplň), zvyšné 2 sú pod nimi s prerušovaným okrajom.
 * Texty podľa schváleného návrhu dizajnu (december 2026).
 */
const RULES: Record<HomeMode, { title: string; text: string }[]> = {
  blizko: [
    {
      title: 'Tajná úloha na niekoho pri stole',
      text: 'Dostaneš tajnú úlohu na náhodného hráča — jeden hráč môže byť cieľom aj viacerých a nikto nevie, kto loví jeho.',
    },
    {
      title: 'Cieľ musí splnenie potvrdiť',
      text: 'Keď sa ti podarí, ťukni „Podarilo sa mi to!“ — bod dostaneš až po potvrdení cieľa.',
    },
    {
      title: 'Ťažká misia je za 2 body',
      text: 'Ľahká a stredná misia = 1 bod, ťažká = 2 body. Vzdanie sa cieľu bod nedáva.',
    },
    {
      title: 'Príklad misie',
      text: '„Dostaň hráča Ferko do situácie, v ktorej povie slovo sneh.“ Naveď rozhovor na zimu a počkaj, kým slovo padne samo.',
    },
    {
      title: 'Pri remíze rozhodne rozstrel',
      text: 'Vedomostná otázka alebo piškvorky — vyberá hostiteľ.',
    },
    {
      title: 'Hrá najviac 10 hráčov',
      text: 'Hra beží od 2 hráčov, najviac 10 pri stole.',
    },
  ],
  hadaj: [
    {
      title: 'Nič sa nepíše, všetko je ústne',
      text: 'Opisujúci odpovedá len „áno“ alebo „nie“ (výnimočne „neviem“).',
    },
    {
      title: 'Každý má v kole jednu otázku',
      text: 'Poradie ukazuje appka — posunúť ho môže ktokoľvek, s potvrdením.',
    },
    {
      title: 'Body za uhádnutie aj opisovanie',
      text: 'Prihlás sa tlačidlom „Viem slovo!“ — opisujúci potvrdí SPRÁVNE alebo NESPRÁVNE. Každý má 2 pokusy, vypadáva až po druhom nesprávnom. Uhádnutie do 3 otázok = 2 body, inak 1 bod; opisujúci dostane +1, keď niekto uhádne.',
    },
    {
      title: 'Opisujúci sa striedajú spravodlivo',
      text: 'Každý opisuje rovnako často. Po odhalení sa nové slovo rozbehne samo za 5 sekúnd. Príklad: „Je to živé?“ — Áno. „Má to štyri nohy?“ — Áno. „Šteká to?“ — Áno. Nepýtaj sa priamo na písmená slova. Opisujúci môže raz za kolo povedať „neviem“ bez trestu a dať druhú nápovedu alebo presnú kategóriu za −1 bod hádačovi.',
    },
    {
      title: 'Cieľ alebo časomiera',
      text: 'Hra skončí, čo príde skôr — cieľ alebo čas. Cieľ je predvolene 10 bodov; časový limit si partia môže zvoliť pri vytvorení hry.',
    },
  ],
  cmaranica: [
    {
      title: 'Žiadne písmená ani čísla',
      text: 'Kresliaci nesmie napísať názov ani prvé písmeno — len kresba.',
    },
    {
      title: 'Kresliaci nerozpráva',
      text: 'Žiadne ústne nápovedy, len kresba na plátne.',
    },
    {
      title: 'Tip platí len po odoslaní v appke',
      text: 'Tip napíš a odošli v appke — appka ho porovná so slovom. Nesprávny tip = 5 sekúnd zákaz.',
    },
    {
      title: 'Kresliaci si vyberá z troch slov',
      text: 'Slová za 1, 2 alebo 3 body — kto uhádne, získa body slova, kresliaci +1.',
    },
    {
      title: 'Hrá sa do cieľového skóre',
      text: 'Predvolene 10 bodov — pri remíze na cieli rozhodne rozhodujúce kolo kreslenia.',
    },
    {
      title: '😂 Najvtipnejšia kresba',
      text: 'Po každom kole, uhádnutom aj neuhádnutom, môžeš kresbe dať ❤️ za dobre nakreslené alebo 😂 za vtipné. Vo finále sa vyhlásia obe kresby večera.',
    },
  ],
  hadajkto: [
    {
      title: 'Otázky len áno/nie, ústne',
      text: 'Nič sa nepíše — pýtaš sa nahlas, súper odpovie a ťukne ÁNO alebo NIE.',
    },
    {
      title: 'Nesprávne hádanie = prehra kola',
      text: 'Pomenuješ nesprávnu postavu a kolo okamžite vyhráva súper.',
    },
    {
      title: 'Svoju postavu nikomu neukazuj',
      text: 'Tajný výber vidíš len ty; na doske je rozmazaný, ukáže sa podržaním.',
    },
    {
      title: 'Bonus za rýchle uhádnutie',
      text: 'Správne uhádnutie do 5 otázok vrátane dáva bod navyše.',
    },
    {
      title: 'Hrá sa do cieľového skóre',
      text: 'Predvolene 10 bodov, presne dvaja hráči, bez časomiery.',
    },
    {
      title: 'Príklad otázok',
      text: '„Je to žena?“ „Má okuliare?“ „Má klobúk?“ „Má bradu?“ — po každej odpovedi sklop na doske postavy, ktoré nesedia.',
    },
    {
      title: 'Stratégia',
      text: 'Pýtaj sa na črty, ktoré dosku rozdelia zhruba na polovicu. Hádať sa oplatí, až keď ti ostane jediný podozrivý — nesprávne hádanie kolo prehráva. Do 5 otázok máš za uhádnutie bod navyše.',
    },
  ],
  schody: [
    {
      title: 'V každom kroku zmeň jedno písmeno',
      text: 'Dostaň sa od štartového slova k cieľovému — napríklad DOM → DAM → SAM → SEM → SEN.',
    },
    {
      title: 'Každé medzislovo musí existovať',
      text: 'Appka slovo skontroluje v slovníku; diakritiku písať nemusíš.',
    },
    {
      title: 'Bez bodov, len pre radosť',
      text: 'Žiadne bodovanie ani tituly — počíta sa, či dôjdeš do cieľa.',
    },
    {
      title: 'Denná úloha a voľné schody',
      text: 'Každý deň jedna úloha pre všetkých, navyše si môžeš zvoliť vlastný štart aj cieľ.',
    },
    {
      title: 'Všetko ostáva v telefóne',
      text: 'Štatistiky aj história sa ukladajú len na tomto zariadení a hra funguje aj offline.',
    },
  ],
  chameleon: [
    {
      title: 'Slovo poznajú všetci okrem chameleóna',
      text: 'Chameleón vidí len kategóriu slova — a musí sa tváriť, že slovo pozná.',
    },
    {
      title: 'Každý povie jedno slovo-nápovedu',
      text: 'Nápoveda sa hovorí nahlas, po rade — presne jedno slovo.',
    },
    {
      title: 'Partia hlasuje v appke',
      text: 'Chytený chameleón má jeden pokus uhádnuť slovo. Uhádne ho, vyhráva kolo. Remíza v hlasovaní = druhé kolo nápoved a nové hlasovanie; druhá remíza po sebe rozhodne náhodne spomedzi remizujúcich.',
    },
    {
      title: 'Body: oklamaní a správne hlasy',
      text: 'Keď vyhrá chameleón, dostane +1 bod za každého oklamaného hráča; chytený chameleón, ktorý uhádne slovo, má aspoň +1, aj keď nikoho neoklamal. +1 bod má vždy každý, kto hlasoval za chameleóna — aj keď väčšina obviní niekoho iného. Tip pre chameleóna: povedz všeobecné slovo z kategórie a počúvaj ostatných. Chameleón sa losuje spravodlivo — každý je ním raz, kým sa neprejde celé kolo.',
    },
    {
      title: 'Hrá sa do cieľového skóre',
      text: 'Predvolene 10 bodov. Od 8 hráčov môže hostiteľ zapnúť 2 chameleónov — vtedy treba chytiť oboch.',
    },
  ],
  asociacie: [
    {
      title: 'Telefóny na stôl, obrazovkou hore',
      text: 'Každý hráč má svoj cieľový symbol. Symboly blikajú asi na sekundu na rôznych telefónoch na stole — klikaj na svoj symbol kdekoľvek na stole!',
    },
    {
      title: 'Správny symbol +1, zlý −1',
      text: 'Body idú hráčovi, ktorému symbol patrí. Zlatý symbol je za +3, žolík za +1 a mráz zamrazí súpera na 3 sekundy.',
    },
    {
      title: 'Pozor na bombu!',
      text: 'Kto klikne na bombu, vybuchne mu a majiteľ telefónu príde o 3 body. Bomby neklikať!',
    },
    {
      title: 'Cieľ sa mení, obtiažnosť stúpa',
      text: 'Najprv zbieraš farbu, potom tvar a vo finále farbu aj tvar. Cieľový symbol sa počas kola mení približne každých 20 sekúnd.',
    },
    {
      title: '5 kôl, finále dvojnásobné',
      text: 'Kolo trvá 60 sekúnd, pred hrou je cvičné kolo. Posledné kolo je za dvojnásobné body, potom pódium a odveta.',
    },
  ],
  neprezrad: [
    {
      title: 'Opíš slovo bez zakázaných slov',
      text: 'Opisujúci vidí slovo a 5 zakázaných slov, ktoré nesmie povedať.',
    },
    {
      title: 'Strážca ťa chytí za −1 bod',
      text: 'Kartu vidí aj strážca zo súperného tímu. Povieš zakázané, tím stráca bod.',
    },
    {
      title: 'Čo najviac slov za ťah',
      text: 'Uhádnuté slovo +1, jedno preskočenie zadarmo, ďalšie −1.',
    },
    {
      title: 'Dva tímy, férové striedanie',
      text: 'Tímy sa striedajú a dohrá sa celé kolo, aby mali rovnaký počet ťahov.',
    },
    {
      title: 'Pri remíze rozhodujúci ťah',
      text: 'Každý tím jeden 30-sekundový ťah; ak je stále remíza, víťazi sú oba tímy.',
    },
  ],
  pesnicka: [
    {
      title: 'Najprv len pol sekundy',
      text: 'Ukážka hrá na telefóne hostiteľa — najprv 0,5 s za 10 bodov. Skip ukážku predĺži (1, 2, 5, 10, 15 s) a bodov ubúda.',
    },
    {
      title: 'Kto vie, ťukne „Viem!"',
      text: 'Prihlásený hráč tipuje vyhľadávaním v appke a má na tip 30 sekúnd. Keď čas vyprší, v tomto kole už tipovať nemôže a tipovať môžu ostatní. Správny tip = body podľa dĺžky ukážky a séria 🔥.',
    },
    {
      title: 'Nesprávny tip je −1 bod',
      text: 'Po nesprávnom tipe v tomto kole už tipovať nemôžeš, tipujú ostatní. Interpret body navyše nedáva.',
    },
    {
      title: 'Obtiažnosť rastie sama',
      text: 'V lobby si vyberieš len kategóriu (Mix, slovenské hity, 80s, ľudovky…). Prvé kolo je Ľahké, obtiažnosť rastie a posledné kolo je Nemožné — pri ňom je najdlhšia ukážka 5 s.',
    },
    {
      title: 'Cieľ, kolá alebo denná výzva',
      text: 'Hrá sa na cieľové skóre, alebo počet kôl; bez rozstrelu, pri remíze vyhrávajú viacerí. Sólo si môžeš dať dennú výzvu — rovnakú pesničku pre všetkých v daný deň.',
    },
  ],
  obrazok: [
    {
      title: 'Obrázok sa odkrýva po dlaždiciach',
      text: 'Dlaždice miznú v náhodnom poradí, kategória je viditeľná od začiatku. Čím skôr uhádneš, tým viac bodov — od 5 po 1.',
    },
    {
      title: 'Kto vie, ťukne „Viem!"',
      text: 'Odkrývanie sa zastaví a tipuješ písaním v appke, máš na to 10 sekúnd. Appka uzná aj preklepy, gramatiku a písanie bez diakritiky; pri osobách stačí priezvisko. Pri tesnom preklepe (Hlobus) sa opýta „Mali ste na mysli: Glóbus?“ a tip platí až po tvojom Áno.',
    },
    {
      title: 'Nesprávny tip = bez bodu',
      text: 'Po nesprávnom tipe v tomto kole už tipovať nemôžeš, len v poslednej šanci. Ak sa prihlásili viacerí, možnosť dostane ďalší vo fronte. Ak už hádali všetci, obrázok sa odhalí hneď. Séria správnych 🔥 dáva bonusový bod za každú ďalšiu.',
    },
    {
      title: 'Posledná šanca pre všetkých',
      text: 'Po úplnom odkrytí beží ešte 5 sekúnd — tipujú všetci naraz, správne je za 1 bod. Ak už v nej hádali všetci, obrázok sa odhalí hneď.',
    },
    {
      title: 'Kolá, cieľ alebo denná výzva',
      text: 'Hostiteľ v lobby zvolí rýchlosť odkrývania, obtiažnosť (rastie počas hry), kategórie a počet kôl alebo cieľové skóre. Pri remíze rozhodne rozstrel. Sólo si môžeš dať dennú výzvu — rovnakých 5 obrázkov pre všetkých.',
    },
  ],
  ktoznas: [
    { title: 'Otázka o vašej partii', text: 'Appka ukáže otázku typu „Kto z nás najčastejšie mešká?“' },
    { title: 'Tajne hlasuj za hráča', text: 'Ťukni na hráča, na ktorého to podľa teba najviac sedí. Za seba sa hlasovať nedá.' },
    { title: 'Fľaša a body', text: 'Hráč s najviac hlasmi je ten, na koho fľaša ukazuje, a dostane +2 body. Kto za neho hlasoval, má +1 bod.' },
    { title: '5, 10 alebo 15 kôl', text: 'Hostiteľ v lobby zvolí počet kôl. Otázky sa neopakujú.' },
    { title: 'Víťaz večera', text: 'Po poslednom kole vyhráva hráč s najviac bodmi. Appka ukáže aj to, na koho fľaša najčastejšie ukázala.' },
  ],
  blesk: [
    { title: 'Kategória a písmeno', text: 'Appka ukáže kategóriu (napr. Zviera) a písmeno (napr. P).' },
    { title: '30 sekúnd na jedno slovo', text: 'Každý tajne napíše jedno slovo z kategórie na dané písmeno. Odpoveď sa nedá zmeniť.' },
    { title: 'Jedinečné slovo vyhráva', text: 'Jedinečné slovo +3 body, rovnaké ako iný hráč +1, najrýchlejšie jedinečné ešte +1 bleskový bonus.' },
    { title: '5, 8 alebo 12 kôl', text: 'Hostiteľ v lobby zvolí počet kôl. Kategórie sa neopakujú.' },
    { title: 'Appka slovo skontroluje', text: 'Slovo musí dávať zmysel pre kategóriu aj písmeno. Neuznané slovo ti appka ukáže a môžeš ho opraviť, kým beží čas. Preklep appka opraví na uznané slovo, takže sa neráta ako jedinečné.' },
  ],
  bingo: [
    { title: 'Tvoja karta 5×5', text: 'Každý hráč dostane vlastnú kartu s číslami 1–75 (B 1–15, I 16–30, N 31–45, G 46–60, O 61–75). Stred so ⭐ je zadarmo. Dá sa hrať aj sólo proti appke.' },
    { title: 'Čísla padajú samé', text: 'Hostiteľ spustí losovanie a čísla padajú automaticky v nastavenom tempe. Ukážu sa veľké ako loptička z osudia — bez čítania nahlas. História všetkých čísel je vidieť a žiadne číslo nepadne dvakrát.' },
    { title: 'Označuj si sám', text: 'Vylosované číslo si na karte označíš ťuknutím. Označiť sa dá len číslo, ktoré už padlo; chybné označenie zrušíš ďalším ťuknutím. Appka ti číslo na karte nezvýrazňuje — pozeraj sa poriadne!' },
    { title: 'Zakrič BINGO!', text: 'Keď máš celý rad, stĺpec, diagonálu, štyri rohy, X, rámik alebo celú kartu, ťukni na veľké tlačidlo BINGO! Appka výhru skontroluje. Falošné BINGO znamená, že vynecháš ďalšie 3 losovania.' },
    { title: 'Body a miesta', text: 'Rad a stĺpec 10 b, diagonála a rohy 15 b, X 30 b, rámik 40 b, celá karta 50 b — plus bonus za rýchlosť. Hrá sa o 1.–3. miesto, občas padne zlaté číslo za +5. Kolá 1/3/5 alebo cieľové skóre; pri remíze rozhodne rozstrel.' },
  ],
  faraon: [
    { title: '5 kariet a slovenský balíček', text: 'Hrá sa s 32 kartami: srdce, guľa, žaluď a zeleň od sedmy po eso. Každý dostane 5 kariet, začína hráč po rozdávajúcom. Dá sa hrať aj sólo proti 3 botom appky.' },
    { title: 'Prikladaj farbu alebo hodnotu', text: 'Na kôpku položíš kartu rovnakej farby alebo rovnakej hodnoty. Viac kariet rovnakej hodnoty naraz ide tiež a účinky sa sčítajú. Keď nemáš hrateľnú kartu, potiahneš 1 a ťah končí.' },
    { title: 'Sedma, eso, horník a obrana', text: 'Sedma: ďalší berie 3 karty a nehrá, sedmy sa reťazia. Obrana proti trestu je zelený dolník — trest celý padá a môžeš k nemu priložiť aj ďalších dolníkov naraz. Eso: každé eso zastaví iného hráča po tebe — 2 esá stoja dvaja, 3 esá traja, nikto nestojí viackrát. Horník je divoký, položí sa na čokoľvek a ten, čo ho položí, určuje farbu pre ďalšieho hráča.' },
    { title: 'Červená sedma vracia do hry', text: 'Červená (srdcová) sedma vracia do hry ktoréhokoľvek hráča bez kariet. Ide vtedy na čokoľvek a vrátený hráč si berie 3 karty.' },
    { title: 'Kolá bez bodov', text: 'Všetci dohrajú do konca. Kolo vyhráva prvý hráč bez kariet, posledný hráč s kartami kolo prehráva a v ďalšom kole dostane o jednu kartu menej. Hrá sa kolo za kolom, kým partia sama neskončí.' },
    { title: 'Štatistiky večera', text: 'Na konci appka ukáže, kto má na konte najviac sedmičiek a horníkov, kto prijal najväčší trest a aké bolo najrýchlejšie kolo.' },
  ],
  pripad: [
    { title: 'Spolupracujte na prípade', text: '1–10 hráčov pri jednom telefóne, dá sa hrať aj sólo. Dôkazy sú rozdelené medzi hráčov, ale každý môže nahliadnuť do všetkých.' },
    { title: 'Dôkazy a výpovede', text: 'Fotografie, odtlačky, správy, kamera, laboratórium, mapa, dokumenty a časová os. Výpovede si môžete prehrať ako audiozáznamy – jedna z nich klame.' },
    { title: 'Nástenka a poznámky', text: 'Dôležité dôkazy si pripnite na nástenku a zapisujte si poznámky. Nápoveda stojí body.' },
    { title: 'Tvrdý časový limit', text: 'Pred hrou si vyberiete 30, 60 alebo 90 minút a obtiažnosť. Po vypršaní času musíte obviniť. Prestávka časomieru zastaví.' },
    { title: 'Jedno obvinenie', text: 'Obviníte páchateľa, spôsob, motív, miesto a čas. Len 1 pokus, čiastočné body, bonus za rýchlosť a trest za zlé časti.' },
  ],
  clovece: [
    { title: 'Šestka nasadí a hádžeš znova', text: 'Figúrka ide z domčeka von len na šestku a po šestke hádžeš ešte raz. Kým máš všetky figúrky doma, máš na šestku tri pokusy.' },
    { title: 'Vyhadzovanie a domčeky', text: 'Keď stúpiš na súperovu figúrku, ide späť do domčeka. Na domček súpera sa nestáva — ťah na jeho štartovacie políčko so hviezdou nie je dovolený, prejsť cez neho sa smie.' },
    { title: 'Blokáda a odraz od cieľa', text: 'Vlastné figúrky sa neprekrývajú a na okruhu sa cez vlastnú figúrku nedá prejsť. Keď prehodíš koniec cieľového domčeka, figúrka sa odrazí naspäť.' },
    { title: 'Výhra a dohrávanie', text: 'Vyhráva, kto má prvý všetky 4 figúrky v cieli. Potom sa dohráva o 2. a 3. miesto. Pre 2–4 hráčov je vždy klasická štvorhráčska doska, pre 5–6 väčšia šesťhráčska.' },
    { title: 'Sólo, boti a diváci', text: 'Sám hráš proti botom, počet si vyberieš v nastaveniach. Diváci môžu dosku len sledovať, napríklad na TV.' },
  ],
  sarady: [
    { title: 'Vyber si kartu z troch', text: 'Predvádzajúci si vyberá z troch kariet: pantomíma, kreslenie alebo opis, kategória a slovo za 1, 2 alebo 3 body. Kategóriu appka nevyberá za neho. Predvádzajúci sa striedajú po poradí.' },
    { title: 'Hádajte nahlas, 60 sekúnd', text: 'Ostatní hádajú nahlas pri stole, nepíše sa. Predvádzajúci tlačidlom potvrdí hráča, ktorý uhádol. Na ťah je 60 sekúnd a slovo sa dá preskočiť bez trestu.' },
    { title: 'Pravidlá spôsobov', text: 'Pantomíma bez slov (nehlasové zvuky áno). Kreslenie na telefóne, ostatní vidia kresbu na svojich. Opis bez daného slova a jeho koreňa. Ukazovanie na veci v miestnosti je zakázané — všetko sa dá splniť v sede pri stole.' },
    { title: 'Tímy alebo každý sám', text: 'V tímoch háda len tím predvádzajúceho a body idú tímu. Každý sám: body dostane hádajúci aj predvádzajúci. Hrá sa na cieľ 10/15/20 bodov alebo na počet kôl, kde každý predvádza rovnako veľakrát.' },
    { title: 'Kategórie a rodinný režim', text: 'Zvieratá, povolania, filmy, jedlá, športy, krčmové a párty frázy aj slovenské príslovia — kategórie sa zapínajú v nastaveniach. Rodinný režim vyradí alkoholové a dospelácke slová.' },
  ],
  kviz: [
    {
      title: 'Každý odpovedá sám za seba',
      text: 'Ťukni na jednu zo štyroch možností — správna odpoveď je za 1 bod. Dá sa hrať aj sám.',
    },
    {
      title: 'Na otázku máš len pár sekúnd',
      text: 'Odpoveď sa po ťuknutí nedá zmeniť. Kto neodpovie, má za otázku nulu.',
    },
    {
      title: 'Záchranné koleso 50:50',
      text: 'Raz za hru si môžeš nechať skryť dve nesprávne možnosti.',
    },
    {
      title: 'Otázky alebo cieľové skóre',
      text: 'V lobby si vyberiete počet otázok, alebo cieľové skóre.',
    },
    {
      title: 'Príklad otázky',
      text: '„Ktorá rieka preteká Bratislavou?“ — A Váh, B Hron, C Dunaj, D Slaná. Správne je C. Obtiažnosť predvolene stúpa od najľahšej po najťažšiu a pri remíze vyhrávajú remizujúci spolu.',
    },
  ],
}

/** Poradie hier na obrazovke Pravidlá — všetky hrateľné režimy,
 * v poradí dlaždíc na domove. Listovanie (swipe/šípky) je cyklické. */
const RULES_ORDER: HomeMode[] = [
  'blizko',
  'hadaj',
  'chameleon',
  'schody',
  'hadajkto',
  'cmaranica',
  'asociacie',
  'neprezrad',
  'kviz',
  'pesnicka',
  'obrazok',
  'ktoznas',
  'blesk',
  'pripad',
  'bingo',
  'faraon',
  'sarady',
  'clovece',
]

/** Poradie karuselu stránok hier na domove — ako RULES_ORDER, ale bez
 * verejne zablokovaných hier (Bleskové slová, Bingo): swipe/bodky ich
 * nesmú otvoriť, kým ich Daniel neuvoľní. V test režime sú dostupné. */
function homeCarouselOrder(): HomeMode[] {
  return RULES_ORDER.filter(
    (m) =>
      !(
        (m === 'blesk' && BLESK_BLOCKED) ||
        (m === 'bingo' && BINGO_BLOCKED) ||
        (m === 'sarady' && SARADY_BLOCKED) ||
        (m === 'clovece' && CLOVECE_BLOCKED)
      ) || game.isTestMode(),
  )
}

const RULES_META: Record<HomeMode, { title: string; players: string; icon: string }> = {
  blizko: { title: '?BLIZKO!', players: '2–10 hráčov', icon: '🎯' },
  hadaj: { title: 'Hádaj slovo', players: '2–10 hráčov', icon: '💬' },
  chameleon: { title: 'Chameleón', players: '3–10 hráčov', icon: '🦎' },
  cmaranica: { title: 'Čmáranica', players: '2–10 hráčov', icon: '🎨' },
  hadajkto: { title: 'Hádaj kto', players: '2 hráči', icon: '🕵️' },
  schody: { title: 'Slovné schody', players: '1 hráč', icon: '🪜' },
  asociacie: { title: 'Horúci symbol', players: '3–10 hráčov', icon: '🔥' },
  neprezrad: { title: 'Neprezraď!', players: '4–10 hráčov', icon: '🤐' },
  kviz: { title: 'Krčmový kvíz', players: '1–10 hráčov', icon: '🧠' },
  pesnicka: { title: 'Hádaj pesničku', players: '1–10 hráčov', icon: '🎵' },
  obrazok: { title: 'Čo je to?', players: '1–10 hráčov', icon: '🤖📸' },
  ktoznas: { title: 'Kto z nás?', players: '2–10 hráčov', icon: '🍾' },
  blesk: { title: 'Bleskové slová', players: '2–10 hráčov', icon: '⚡' },
  pripad: { title: 'Prípad večera', players: '1–10 hráčov', icon: '🗂️' },
  bingo: { title: 'Bingo', players: '1–10 hráčov', icon: '🎱' },
  faraon: { title: 'Faraón', players: '1–5 hráčov', icon: '👑' },
  sarady: { title: 'Šarády', players: '3–10 hráčov', icon: '🎭' },
  clovece: { title: 'Človeče nehnevaj sa', players: '2–6 hráčov', icon: '♟️' },
}

/** Pravidlá jednej hry — 5 pravidiel, prvé 3 zakrúžkované navrchu;
 * v klasike aj rozbaľovacie FAQ, v Hádaj slovo poznámka o kategórii.
 * Zdieľa obrazovka Pravidlá aj stránka režimu (karusel). */
function RulesBody({
  mode,
  faqOpen,
  setFaqOpen,
  part = 'all',
}: {
  mode: HomeMode
  faqOpen: number | null
  setFaqOpen: (i: number | null) => void
  /** D2: 'top' = len 3 zakrúžkované pravidlá, 'rest' = zvyšné + FAQ. */
  part?: 'all' | 'top' | 'rest'
}) {
  const rules =
    part === 'top'
      ? RULES[mode].slice(0, 3)
      : part === 'rest'
        ? RULES[mode].slice(3)
        : RULES[mode]
  const offset = part === 'rest' ? 3 : 0
  return (
    <>
      <ol className="rules-list">
        {rules.map((r, j) => {
          const i = j + offset
          return (
          <li key={r.title} className={i < 3 ? 'rule-top' : 'rule-rest'}>
            <span className="rule-num">{i + 1}</span>
            <span className="rule-text">
              <strong>{r.title}</strong>
              <span>{r.text}</span>
            </span>
          </li>
          )
        })}
      </ol>
      {mode === 'blizko' && part !== 'top' && (
        <ul className="faq">
          {FAQ.map((item, i) => (
            <li key={item.q}>
              <button
                type="button"
                className="faq-q"
                aria-expanded={faqOpen === i}
                onClick={() => setFaqOpen(faqOpen === i ? null : i)}
              >
                <span>{item.q}</span>
                <span>{faqOpen === i ? '▲' : '▼'}</span>
              </button>
              {faqOpen === i && <p className="faq-a">{item.a}</p>}
            </li>
          ))}
        </ul>
      )}
      {mode === 'hadaj' && part !== 'top' && (
        <p className="muted small">
          Na začiatku slova opisujúci nahlas povie kategóriu (napr. povolanie,
          vták, ovocie alebo príroda) — kategóriu ukazuje appka všetkým. Slovo na jeho
          displeji je skryté — ukáže sa len na podržanie.
        </p>
      )}
    </>
  )
}

const ARCHIVE_MODE_LABELS: Record<string, string> = {
  classic: '?BLIZKO!',
  guess: 'Hádaj slovo',
  chameleon: 'Chameleón',
  kresli: 'Čmáranica',
  hadajkto: 'Hádaj kto',
  asociacie: 'Horúci symbol',
  neprezrad: 'Neprezraď!',
  kviz: 'Krčmový kvíz',
  pesnicka: 'Hádaj pesničku',
  obrazok: 'Čo je to?',
  ktoznas: 'Kto z nás?',
  blesk: 'Bleskové slová',
  bingo: 'Bingo',
  faraon: 'Faraón',
  sarady: 'Šarády',
  clovece: 'Človeče nehnevaj sa',
}

/** Režim do archívu/štatistík: nové hry bežia vnútri režimu asociacie,
 * bez rozlíšenia by sa všetky zapisovali ako Horúci symbol. */
function archiveModeOf(state: GameState): string {
  if (state.asociacie?.clovece) return 'clovece'
  if (state.asociacie?.sarady) return 'sarady'
  if (state.asociacie?.faraon) return 'faraon'
  if (state.asociacie?.bingo) return 'bingo'
  if (state.asociacie?.blesk) return 'blesk'
  if (state.asociacie?.kto) return 'ktoznas'
  return state.mode
}

function archiveModeLabel(mode: string): string {
  return ARCHIVE_MODE_LABELS[mode] ?? mode
}

// Poradie režimov v štatistikách profilu.
const STATS_MODE_ORDER = [
  'classic',
  'guess',
  'chameleon',
  'kresli',
  'hadajkto',
  'asociacie',
  'neprezrad',
  'kviz',
  'pesnicka',
  'obrazok',
  'ktoznas',
  'blesk',
  'bingo',
  'faraon',
  'sarady',
  'clovece',
]

/**
 * Vyhral som skončenú hru? true/false, null = bez víťaza alebo remíza
 * (séria výhier sa vtedy nemení). Rovnaké pravidlá ako víťazi archívu.
 */
function myGameResult(state: GameState, me: PlayerView): boolean | null {
  const tb = state.tiebreak
  if (tb && tb.phase === 'done' && tb.winnerId) return tb.winnerId === me.id
  if (state.mode === 'hadajkto' && state.hadajkto) {
    if (state.hadajkto.endedByLeave) return null
    if (state.hadajkto.matchWinnerName) return state.hadajkto.matchWinnerName === me.name
  }
  if (state.mode === 'neprezrad' && state.neprezrad) {
    const n = state.neprezrad
    if (n.annulled) return null
    if (n.winnerTeam !== null) return n.myTeam !== null && n.winnerTeam === n.myTeam
    return null
  }
  if (state.mode === 'asociacie' && state.asociacie?.sarady?.tie) return null
  if (state.mode === 'asociacie' && state.asociacie?.winnerNames.length) {
    return state.asociacie.winnerNames.includes(me.name)
  }
  if (state.mode === 'kviz' && state.kviz?.winnerNames.length) {
    return state.kviz.winnerNames.includes(me.name)
  }
  if (state.mode === 'pesnicka' && state.pesnicka?.winnerNames.length) {
    return state.pesnicka.winnerNames.includes(me.name)
  }
  if (state.mode === 'obrazok' && state.obrazok?.winnerNames.length) {
    return state.obrazok.winnerNames.includes(me.name)
  }
  if (state.mode === 'kresli' && state.kresli?.teamsEnabled) {
    const [a, b] = state.kresli.teamScores
    if (a === b) return null
    return state.kresli.teamMembers[a > b ? 0 : 1].includes(me.name)
  }
  const max = state.players.length > 0 ? Math.max(...state.players.map((p) => p.score)) : 0
  if (max <= 0) return null
  return me.score === max
}

/** Prehľad štatistík hráča v profile — všetko len z tohto zariadenia. */
function ProfileStats({ stats }: { stats: PlayerStats }) {
  const schody = readSchodyCounts()
  const winPct =
    stats.totalGames > 0 ? Math.round((stats.totalWins / stats.totalGames) * 100) : null
  const modeRows = STATS_MODE_ORDER.filter((m) => (stats.modes[m]?.games ?? 0) > 0)
  if (stats.totalGames === 0 && schody.total === 0) {
    return (
      <p className="muted">
        Zatiaľ žiadna dohraná hra. Štatistiky sa začnú počítať po prvej skončenej
        hre — ukladajú sa len na tomto zariadení.
      </p>
    )
  }
  return (
    <>
      <div className="profile-stats-grid">
        <div className="profile-stat">
          <strong>{stats.totalGames}</strong>
          <span>odohraných hier</span>
        </div>
        <div className="profile-stat">
          <strong>
            {stats.totalWins}
            {winPct !== null && <small> · {winPct} %</small>}
          </strong>
          <span>výhier</span>
        </div>
        <div className="profile-stat">
          <strong>{stats.totalPoints}</strong>
          <span>bodov spolu</span>
        </div>
        <div className="profile-stat">
          <strong>
            {stats.currentStreak > 0 ? `🔥 ${stats.currentStreak}` : '—'}
            {stats.bestStreak > 0 && <small> · max {stats.bestStreak}</small>}
          </strong>
          <span>séria výhier</span>
        </div>
        <div className="profile-stat">
          <strong>🎯 {stats.totalCatches}</strong>
          <span>nachytení</span>
        </div>
        <div className="profile-stat">
          <strong>🙈 {stats.totalCaught}</strong>
          <span>nachytali ťa</span>
        </div>
      </div>
      {(modeRows.length > 0 || schody.total > 0) && (
        <table className="profile-stats-table">
          <thead>
            <tr>
              <th>Hra</th>
              <th>Hry</th>
              <th>Výhry</th>
              <th>Body</th>
            </tr>
          </thead>
          <tbody>
            {modeRows.map((m) => (
              <tr key={m}>
                <td>{archiveModeLabel(m)}</td>
                <td>{stats.modes[m].games}</td>
                <td>{stats.modes[m].wins}</td>
                <td>{stats.modes[m].points}</td>
              </tr>
            ))}
            {schody.total > 0 && (
              <tr>
                <td>Slovné schody (sólo)</td>
                <td>{schody.total}</td>
                <td>{schody.completed}</td>
                <td>—</td>
              </tr>
            )}
          </tbody>
        </table>
      )}
      {(stats.modes.sarady?.guessed ?? 0) > 0 && (
        <p className="muted small">
          🎭 Šarády: uhádnutých slov {stats.modes.sarady.guessed}.
        </p>
      )}
      {schody.total > 0 && (
        <p className="muted small">
          Pri Slovných schodoch sú „hry" úlohy a „výhry" dokončené úlohy.
        </p>
      )}
    </>
  )
}

/** Odznaky hráča v profile (dávka 3) — zo štatistík na zariadení. */
function ProfileBadges({ stats }: { stats: PlayerStats }) {
  const schody = readSchodyCounts()
  const suboj = readSubojStats()
  const badges = computeBadges(stats, {
    schodyCompleted: schody.completed,
    subojEvenings: suboj?.evenings ?? 0,
    subojWins: suboj?.wins ?? 0,
  })
  const earned = badges.filter((b) => b.earned).length
  return (
    <>
      <p className="label">🏅 Odznaky ({earned}/{badges.length})</p>
      <div className="profile-badges">
        {badges.map((b) => (
          <div key={b.id} className={b.earned ? 'profile-badge earned' : 'profile-badge locked'}>
            <span className="badge-icon" aria-hidden="true">{b.earned ? b.icon : '🔒'}</span>
            <strong>{b.label}</strong>
            <small>{b.earned ? 'Získaný ✓' : `${b.hint} (${b.progress}/${b.target})`}</small>
          </div>
        ))}
      </div>
      <p className="muted small">Odznaky sa počítajú z hier na tomto zariadení.</p>
    </>
  )
}

/** Prepínač rodinného režimu v lobby (dávka 3): bez alkoholu a nevhodných úloh/otázok. */
function FamilyModeToggle({
  on,
  disabled,
  onToggle,
  note,
}: {
  on: boolean
  disabled: boolean
  onToggle: (next: boolean) => void
  note: string
}) {
  return (
    <div className="family-mode-row">
      <p className="label">Rodinný režim</p>
      <div className="pills">
        <button
          type="button"
          className={`pill ${on ? 'active' : ''}`}
          aria-pressed={on}
          disabled={disabled}
          onClick={() => onToggle(!on)}
        >
          {on ? '✅' : '⬜'} 👨‍👩‍👧 Rodinný režim
        </button>
      </div>
      <p className="muted small">{note}</p>
    </div>
  )
}

/** Riadok výberu v nastaveniach pred vytvorením hry (30. 12. 2026). */
function PrePills<T extends string | number | boolean | null>({
  label,
  options,
  value,
  onChange,
}: {
  label: string
  options: { v: T; label: string }[]
  value: T
  onChange: (v: T) => void
}) {
  return (
    <>
      <p className="label">{label}</p>
      <div className="pills">
        {options.map((opt) => (
          <button
            key={opt.label}
            type="button"
            className={`pill ${value === opt.v ? 'active' : ''}`}
            aria-pressed={value === opt.v}
            onClick={() => onChange(opt.v)}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </>
  )
}

function Scoreboard({
  players,
  title,
  byTotal,
  detailed,
  hideStats,
}: {
  players: PlayerView[]
  title: string
  byTotal?: boolean
  detailed?: boolean
  hideStats?: boolean
}) {
  const sorted = useMemo(() => {
    const arr = [...players]
    if (byTotal) {
      arr.sort((a, b) => b.totalPoints - a.totalPoints || b.totalCatches - a.totalCatches)
    }
    return arr
  }, [players, byTotal])
  const points = (p: PlayerView) => (byTotal ? p.totalPoints : p.score)
  const medals = ['🥇', '🥈', '🥉']
  // C7: medaila podľa skóre, nie podľa poradia v zozname — rovnaké
  // skóre = rovnaká medaila, 0 bodov = bez medaily.
  const distinctScores = [...new Set(sorted.map(points))].sort((a, b) => b - a)
  const medalFor = (p: PlayerView): string | null => {
    if (points(p) <= 0) return null
    const idx = distinctScores.indexOf(points(p))
    return idx >= 0 && idx < 3 ? medals[idx] : null
  }
  const max = sorted.length > 0 ? points(sorted[0]) : 0
  const titles: { label: string; name: string }[] = []
  if (detailed) {
    const bestCatcher = [...players].sort((a, b) => b.catches - a.catches)[0]
    const mostCaught = [...players].sort((a, b) => b.caught - a.caught)[0]
    const mostGiveUps = [...players].sort((a, b) => b.giveUps - a.giveUps)[0]
    if (bestCatcher && bestCatcher.catches > 0)
      titles.push({ label: '🏆 Najúspešnejší lovec', name: bestCatcher.name })
    const neverCaught = players.filter((pl) => pl.caught === 0 && pl.catches > 0)
    if (neverCaught.length > 0)
      titles.push({ label: '🛡️ Najťažšie nachytateľný', name: neverCaught.map((pl) => pl.name).join(', ') })
    if (mostCaught && mostCaught.caught > 0)
      titles.push({ label: 'Najčastejšie nachytaný', name: mostCaught.name })
    if (mostGiveUps && mostGiveUps.giveUps > 0)
      titles.push({ label: 'Najviac vzdaní', name: mostGiveUps.name })
  }
  return (
    <section className="card">
      <h2>{title}</h2>
      {sorted.length === 0 && <p className="muted">Zatiaľ nikto.</p>}
      <ol className="scoreboard">
        {sorted.map((p, i) => (
          <li key={p.id} className={p.isMe ? 'me' : ''}>
            <span className="rank">{medalFor(p) ?? `${i + 1}.`}</span>
            <span className="sb-name">
              {p.name}
              {max > 0 && points(p) === max && <span className="crown" title="Vedie"> 👑</span>}
              {p.streak >= 2 && (
                <span className="streak" style={{ fontSize: `${Math.min(30, 14 + p.streak * 3)}px` }} title={`Séria: ${p.streak} uhádnuté slová po sebe`}>
                  {' '}🔥{p.streak}
                </span>
              )}
              {p.isHost && <span className="badge">Hostiteľ</span>}
                      {p.isBot && <span className="badge">Bot</span>}
              {p.isMe && <span className="badge you">Ty</span>}
            </span>
            <span className="sb-stats">
              {!hideStats && (
                <>
                  🎯 {byTotal ? p.totalCatches : p.catches} · 😳 {byTotal ? p.totalCaught : p.caught}
                  {(byTotal ? p.totalGiveUps : p.giveUps) > 0 &&
                    ` · 🏳️ ${byTotal ? p.totalGiveUps : p.giveUps}`}
                </>
              )}
            </span>
            <span className="sb-points">
              {points(p)} {bodWord(points(p))}
            </span>
          </li>
        ))}
      </ol>
      {!hideStats && sorted.length > 0 && (
        <p className="muted small scoreboard-legend">
          🎯 nachytal · 😳 nachytaný · 🏳️ vzdanie sa úlohy
        </p>
      )}
      {titles.length > 0 && (
        <div className="titles">
          {titles.map((t) => (
            <p key={t.label}>
              <strong>{t.label}:</strong> {t.name}
            </p>
          ))}
        </div>
      )}
    </section>
  )
}

function Feed({
  feed,
  showRound,
  onReact,
}: {
  feed: FeedItem[]
  showRound: boolean
  onReact: (missionId: string, emoji: string) => void
}) {
  // Text úlohy je predvolene zbalený — rozbalí sa až na ťuknutie, pre každú položku zvlášť.
  const [expanded, setExpanded] = useState<Set<string>>(new Set())
  const toggle = (id: string) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }
  if (feed.length === 0) {
    return (
      <section className="card">
        <h2>Už sa stalo pri stole</h2>
        <p className="muted">Zatiaľ sa nič nestalo… ale večer je ešte mladý. 🤫</p>
      </section>
    )
  }
  return (
    <section className="card">
      <h2>Už sa stalo pri stole</h2>
      <ul className="feed timeline">
        {feed.map((item) => (
          <li key={item.id} className="feed-item timeline-item">
            <span className="timeline-avatar" aria-hidden="true">{item.hunterName.slice(0, 1).toUpperCase()}</span>
            <p className="feed-head">
              {item.kind === 'catch' ? (
                <>
                  <strong>{item.hunterName}</strong> nachytal/a hráča <strong>{item.targetName}</strong>
                </>
              ) : (
                <>
                  <strong>{item.hunterName}</strong> sa vzdal/a úlohy na hráča{' '}
                  <strong>{item.targetName}</strong>
                </>
              )}
              {showRound && <span className="badge">Kolo {item.round}</span>}
              <span className="feed-time">{fmtClock(item.at)}</span>
            </p>
            {expanded.has(item.id) && <p className="feed-text">{item.text}</p>}
            <button type="button" className="link-btn feed-toggle" onClick={() => toggle(item.id)}>
              {expanded.has(item.id) ? 'Skryť úlohu' : 'Zobraziť úlohu'}
            </button>
            <div className="reactions">
              {item.reactions.map((r) => (
                <button
                  key={r.emoji}
                  type="button"
                  className={`reaction ${r.mine ? 'mine' : ''}`}
                  title={r.names.length > 0 ? r.names.join(', ') : r.emoji}
                  onClick={() => onReact(item.id, r.emoji)}
                >
                  {r.emoji} {r.count > 0 ? r.count : ''}
                </button>
              ))}
            </div>
            {item.reactions.some((r) => r.names.length > 0) && (
              <p className="reaction-names">
                {item.reactions
                  .filter((r) => r.names.length > 0)
                  .map((r) => `${r.emoji} ${r.names.join(', ')}`)
                  .join(' · ')}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

function CustomWordsPanel({
  words,
  canAdd,
  onAdd,
  categoryMode,
  excludeOsoba,
}: {
  words: GameState['customWords']
  canAdd: boolean
  onAdd: (word: string, category?: string) => Promise<void>
  /** V Chameleónovi a Čmáranici je ku slovu povinný výber kategórie. */
  categoryMode?: boolean
  /** V Čmáranici sa kategória Osoba nekreslí. */
  excludeOsoba?: boolean
}) {
  const [open, setOpen] = useState(false)
  const [input, setInput] = useState('')
  const [category, setCategory] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async () => {
    if (!input.trim() || busy) return
    if (categoryMode && !category) return
    setBusy(true)
    try {
      await onAdd(input, categoryMode ? category : undefined)
      setInput('')
      setCategory('')
    } catch {
      /* chyba sa ukáže ako toast v App */
    } finally {
      setBusy(false)
    }
  }
  return (
    <section className="card">
      <button type="button" className="card-toggle" onClick={() => setOpen((o) => !o)}>
        <span>Vlastné slová partie ({words.length}/50)</span>
        <span>{open ? '▲' : '▼'}</span>
      </button>
      {open && (
        <div className="card-body">
          <p className="muted">
            {excludeOsoba
              ? 'Pridaj slovo aj s kategóriou — objaví sa v ponuke na kreslenie. Svoje vlastné slovo na kreslenie nedostaneš.'
              : categoryMode
                ? 'Pridaj slovo aj s kategóriou — v Chameleónovi sa objaví ako tajné slovo a chameleón uvidí len jeho kategóriu.'
                : 'Pridaj slovo, ktoré má partia dostať z niekoho von — napríklad interný vtip. Objaví sa ako slovná pasca.'}
          </p>
          {canAdd && (
            <div className="row">
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Napr. kapustnica"
                maxLength={24}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') void submit()
                }}
              />
              <button type="button" className="btn small" disabled={busy || (categoryMode && !category)} onClick={() => void submit()}>
                Pridať
              </button>
            </div>
          )}
          {canAdd && categoryMode && (
            <div className="pills">
              {CHAMELEON_CATEGORIES
                .filter((c) => !excludeOsoba || chameleonCategoryParent(c) !== 'osoba')
                .map(
                (c) => (
                  <button
                    key={c}
                    type="button"
                    className={`pill ${category === c ? 'active' : ''}`}
                    aria-pressed={category === c}
                    onClick={() => setCategory(c)}
                  >
                    {CHAMELEON_CATEGORY_LABELS[c]}
                  </button>
                ),
              )}
            </div>
          )}
          {words.length === 0 ? (
            <p className="muted">Zatiaľ žiadne vlastné slová.</p>
          ) : (
            <ul className="word-list">
              {words.map((w) => (
                <li key={w.id}>
                  <strong>{w.mine ? w.word : '•••••'}</strong>
                  <span className="muted">
                    {' '}
                    — {w.mine ? 'ty' : w.addedByName}
                    {w.category ? ` · ${CHAMELEON_CATEGORY_LABELS[w.category as keyof typeof CHAMELEON_CATEGORY_LABELS] ?? w.category}` : ''}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}


/**
 * Karta „Upozornenia" — zobrazí sa po vstupe do hry (lobby aj počas
 * hry), kým si ich hráč nezapne. Systémový prompt vyskočí len po ťuknutí
 * na tlačidlo, nikdy automaticky. Keď prehliadač push nepodporuje, karta
 * sa vôbec nezobrazí; keď sú zapnuté, tiež sa skryje.
 */
const PUSH_CARD_HIDDEN_KEY = 'blizko.pushcard.hidden'

function PushCard({
  pushState,
  failStep,
  busy,
  onEnable,
  allowHide = true,
}: {
  pushState: PushState
  failStep: PushFailStep | null
  busy: boolean
  onEnable: () => void
  /** Vo Viac → Upozornenia si hráč kartu otvoril sám — tam sa neskrýva. */
  allowHide?: boolean
}) {
  const [hidden, setHidden] = useState(() => {
    try {
      return localStorage.getItem(PUSH_CARD_HIDDEN_KEY) === '1'
    } catch {
      return false
    }
  })
  if (pushState === 'unsupported' || pushState === 'subscribed') return null
  if (allowHide && hidden) return null
  const failText =
    failStep === 'no-service-worker'
      ? 'Nepodarilo sa nájsť service worker. Obnov stránku a skús to znova.'
      : failStep === 'subscribe-failed'
        ? 'Nepodarilo sa vytvoriť odber v prehliadači. Skús to znova.'
        : failStep === 'save-failed'
          ? 'Odber sa vytvoril, ale nepodarilo sa ho uložiť. Skús to znova.'
          : 'Upozornenia sa nepodarilo zapnúť. Skús to znova.'
  return (
    <section className="card">
      <h2>🔔 Upozornenia</h2>
      <div className="card-body">
        <p className="muted">
          Keď ťa niekto nachytá, telefón ťa upozorní — aj keď máš zamknutú obrazovku
          alebo si práve v inej aplikácii.
        </p>
        <p className="muted small">
          Na iPhone fungujú upozornenia, až keď máš hru pridanú na plochu — návod
          nájdeš pod Viac → Pridať na plochu.
        </p>
        {pushState === 'denied' ? (
          <p className="error">
            Upozornenia sú vypnuté. Na iPhone ich zapni v Nastaveniach →
            Upozornenia → ?BLIZKO!, v prehliadači v nastaveniach stránky
            blizko.win. Potom obnov stránku.
          </p>
        ) : (
          <button type="button" className="btn primary" disabled={busy} onClick={onEnable}>
            {busy ? 'Zapínam…' : 'Zapnúť upozornenia'}
          </button>
        )}
        {pushState === 'error' && <p className="error">{failText}</p>}
        {allowHide && (
          <p>
            <button
              type="button"
              className="link-btn"
              onClick={() => {
                try {
                  localStorage.setItem(PUSH_CARD_HIDDEN_KEY, '1')
                } catch {
                  /* ignore */
                }
                setHidden(true)
              }}
            >
              Nezobrazovať znova
            </button>
          </p>
        )}
      </div>
    </section>
  )
}

/**
 * Karta „Pridaj si ?BLIZKO! na plochu" na domovskej obrazovke.
 * Zatvorenie sa pamätá (localStorage), v nainštalovanej appke sa nezobrazuje.
 * Na Androide/Chromu ponúkne aj natívne tlačidlo „Inštalovať" (beforeinstallprompt).
 */
function InstallCard({
  installPrompt,
  onInstall,
  onDismiss,
}: {
  installPrompt: BeforeInstallPromptEvent | null
  onInstall: () => void
  onDismiss: () => void
}) {
  return (
    <section className="card">
      <div className="dossier-head">
        <h2>📱 Pridaj si ?BLIZKO! na plochu</h2>
        <button type="button" className="icon-btn" title="Zavrieť" onClick={onDismiss}>
          ✕
        </button>
      </div>
      <div className="card-body">
        <p className="muted">
          Hra sa bude otvárať na celú obrazovku bez lišty prehliadača a načíta sa
          rýchlejšie — a upozornenia fungujú až po pridaní na plochu.
        </p>
        <p>
          <strong>iPhone:</strong> ťukni na Zdieľať (štvorec so šípkou hore) → „Pridať na
          plochu“.
        </p>
        <p>
          <strong>Android:</strong> menu ⋮ → „Pridať na plochu“ (alebo „Inštalovať
          aplikáciu“).
        </p>
        {installPrompt && (
          <button type="button" className="btn primary" onClick={onInstall}>
            Inštalovať
          </button>
        )}
      </div>
    </section>
  )
}

/**
 * Rozstrel pri remíze — výber minihry hostiteľom, piškvorky (aj pavúk)
 * a vedomostná otázka. Diváci vidia všetko naživo, odpovedať/ťahať môžu
 * len remizujúci (pri piškvorkách len duelanti).
 */
function BracketView({
  bracket,
  nameOf,
}: {
  bracket: NonNullable<TiebreakView['bracket']>
  nameOf: (id: string) => string
}) {
  const round = bracket.rounds[bracket.currentRound]
  const playersInRound = round.reduce((n, d) => n + (d.b ? 2 : 1), 0)
  const label = playersInRound <= 2 ? 'Finále' : playersInRound <= 4 ? 'Semifinále' : 'Štvrťfinále'
  return (
    <div className="bracket">
      <p className="center muted">
        🎯 Pavúk — {label}
      </p>
      <ul className="bracket-list">
        {round.map((d, i) => (
          <li key={i}>
            {nameOf(d.a)}
            {d.b ? ` vs. ${nameOf(d.b)}` : ' — voľný žreb do ďalšieho kola'}
            {d.winnerId
              ? ` → postupuje ${nameOf(d.winnerId)}`
              : i === bracket.currentDuel
                ? ' (prebieha)'
                : ''}
          </li>
        ))}
      </ul>
    </div>
  )
}

function TiebreakPanel({
  state,
  now,
  acting,
  onChoose,
  onMove,
  onNextRound,
  onAnswer,
}: {
  state: GameState
  now: number
  acting: boolean
  onChoose: (kind: 'tictactoe' | 'quiz') => void
  onMove: (cell: number) => void
  onNextRound: () => void
  onAnswer: (choice: number) => void
}) {
  const tb = state.tiebreak
  if (!tb) return null
  const nameOf = (id: string) => state.players.find((p) => p.id === id)?.name ?? '???'
  const tiedNames = tb.tiedIds.map(nameOf)
  const tiedLabel =
    tiedNames.length === 2 ? tiedNames.join(' a ') : tiedNames.join(', ')

  if (tb.phase === 'choose') {
    return (
      <section className="card center tiebreak-card">
        <h2>🏆 Remíza na vrchole!</h2>
        <p>
          {tiedLabel} majú zhodne {tb.tiedScore}{' '}
          {bodWord(tb.tiedScore)}.
        </p>
        <p>Rozstrel rozhodne o víťazovi večera. Vyber, ako sa bude hrať:</p>
        {state.me.isHost ? (
          <div className="row center-row">
            <button
              type="button"
              className="btn primary big"
              disabled={acting}
              onClick={() => onChoose('tictactoe')}
            >
              🎯 Piškvorky
            </button>
            <button
              type="button"
              className="btn primary big"
              disabled={acting}
              onClick={() => onChoose('quiz')}
            >
              ❓ Vedomostná otázka
            </button>
          </div>
        ) : (
          <p className="muted">Čaká sa, kým hostiteľ vyberie rozstrel…</p>
        )}
      </section>
    )
  }

  if (tb.phase === 'tictactoe' && tb.duel) {
    const duel = tb.duel
    const aName = nameOf(duel.a)
    const bName = nameOf(duel.b)
    const aSymbol = duel.xId === duel.a ? '✕' : '◯'
    const bSymbol = duel.xId === duel.b ? '✕' : '◯'
    const turnName = nameOf(duel.turnId)
    const isDuelist = state.me.id === duel.a || state.me.id === duel.b
    const myTurn = duel.turnId === state.me.id && !duel.roundOver
    const wA = duel.roundsWon[duel.a] ?? 0
    const wB = duel.roundsWon[duel.b] ?? 0
    const canAdvance = isDuelist || state.me.isHost
    return (
      <section className="card tiebreak-card">
        <h2 className="center">🎯 Rozstrel: Piškvorky</h2>
        <p className="center">
          {aName} ({aSymbol}) vs. {bName} ({bSymbol})
        </p>
        <p className="center">
          Kolo {duel.roundNo} — {aName} {wA}:{wB} {bName}
        </p>
        {duel.roundOver ? (
          <p className="center">
            {duel.roundDraw
              ? 'Remíza v kole — hrá sa znova.'
              : `🎉 Kolo pre ${nameOf(duel.roundWinnerId ?? '')}!`}
          </p>
        ) : (
          <p className="center">
            <strong>Na rade: {turnName}</strong>
            {myTurn ? ' — ťukni na políčko' : ''}
          </p>
        )}
        <div className="ttt-board">
          {duel.board.map((cell, i) => (
            <button
              key={i}
              type="button"
              className="ttt-cell"
              disabled={!myTurn || cell !== '' || acting}
              onClick={() => onMove(i)}
            >
              {cell}
            </button>
          ))}
        </div>
        {duel.roundOver && canAdvance && (
          <div className="row center-row">
            <button type="button" className="btn primary" disabled={acting} onClick={onNextRound}>
              Ďalšie kolo
            </button>
          </div>
        )}
        {duel.roundOver && !canAdvance && (
          <p className="center muted">Čaká sa na ďalšie kolo…</p>
        )}
        {!isDuelist && (
          <p className="center muted">
            Sleduješ rozstrel — {aName} vs. {bName}.
          </p>
        )}
        {tb.bracket && tb.tiedIds.length > 2 && (
          <BracketView bracket={tb.bracket} nameOf={nameOf} />
        )}
      </section>
    )
  }

  if (tb.phase === 'quiz' && tb.quiz) {
    const q = tb.quiz
    // Text otázky a možnosti posiela server; správnu odpoveď klient
    // nepozná (banka žije len na serveri) — vie len, či bola jeho
    // vlastná odpoveď správna, a po uzavretí aj správny index.
    const question =
      q.question != null ? { question: q.question, options: q.options } : null
    const isTied = tb.tiedIds.includes(state.me.id)
    const remainingMs = Date.parse(q.deadline) - now
    const remainingS = Math.max(0, Math.ceil(remainingMs / 1000))
    const correct = q.correctIndex
    const myWrong = q.myChoice !== null && q.myCorrect === false
    const myRight = q.myChoice !== null && q.myCorrect === true
    return (
      <section className="card tiebreak-card">
        <h2 className="center">❓ Rozstrel: Vedomostná otázka</h2>
        <p className="center muted">Otázka {q.questionNo}</p>
        {!q.closed && <p className="center countdown">⏳ {remainingS} s</p>}
        {question ? (
          <p className="quiz-question">{question.question}</p>
        ) : (
          <p className="center muted">Otázka sa nenačítala.</p>
        )}
        {question && (
          <div className="quiz-options">
            {question.options.map((opt, i) => {
              const isMine = q.myChoice === i
              let cls = 'quiz-option'
              if (q.closed && correct === i) cls += ' correct'
              if (q.closed && isMine && correct !== i) cls += ' wrong'
              if (isMine) cls += ' mine'
              return (
                <button
                  key={i}
                  type="button"
                  className={cls}
                  disabled={
                    !isTied || q.closed || q.myChoice !== null || acting || remainingMs <= 0
                  }
                  onClick={() => onAnswer(i)}
                >
                  <strong>{'ABCD'[i]}</strong> {opt}
                </button>
              )
            })}
          </div>
        )}
        {q.myChoice !== null && !q.closed && myWrong && (
          <p className="center">😔 Zle — v tejto otázke si von. Počkaj na ďalšiu.</p>
        )}
        {q.myChoice !== null && !q.closed && myRight && (
          <p className="center">🎉 Správne! Čaká sa na vyhodnotenie…</p>
        )}
        {q.myChoice !== null && !q.closed && !myWrong && !myRight && (
          <p className="center">Odpovedal si — čaká sa na ostatných…</p>
        )}
        {!isTied && (
          <p className="center muted">
            Sleduješ rozstrel — odpovedať môžu len remizujúci hráči.
          </p>
        )}
        {q.answeredIds.length > 0 && !q.closed && (
          <p className="center muted small">
            Už odpovedali: {q.answeredIds.map(nameOf).join(', ')}
          </p>
        )}
        {q.closed && q.winnerId && (
          <p className="center">🎉 Správne! {nameOf(q.winnerId)} odpovedal/a prvý/á.</p>
        )}
        {q.closed && !q.winnerId && (
          <p className="center">Nikto neodpovedal správne — ďalšia otázka.</p>
        )}
      </section>
    )
  }

  return null
}

function GuessModePanel({
  guess,
  acting,
  isHost,
  onBuzz,
  onCancelBuzz,
  onJudge,
  onNextWord,
  onSwap,
  onNextQuestion,
  onNeviem,
  onHint,
}: {
  guess: GuessView
  acting: boolean
  isHost: boolean
  onBuzz: () => void
  onCancelBuzz: () => void
  onJudge: (correct: boolean) => void
  onNextWord: (auto?: boolean) => Promise<string | null>
  onSwap: () => void
  onNextQuestion: (auto?: boolean) => Promise<string | null>
  onNeviem: () => void
  onHint: (kind: 'second' | 'category') => void
}) {
  const guessed = guess.status === 'done' && guess.buzzedByName != null
  // Slovo opisujúceho je predvolene rozmazané — ukáže sa len na podržanie (prvok K).
  const [wordHeld, setWordHeld] = useState(false)
  // Potvrdenie pred posunom otázky (návrh č. 3) — proti náhodným kliknutiam.
  const [confirmNextQ, setConfirmNextQ] = useState(false)
  useEffect(() => {
    setConfirmNextQ(false)
  }, [guess.wordNo, guess.questionsAsked, guess.status])
  useEffect(() => {
    setWordHeld(false)
  }, [guess.wordNo])
  // Po odhalení slova sa nové slovo spustí samo po 5 sekundách.
  // Odpočítavanie vidia všetci; zavolať ho smie opisujúci alebo hostiteľ
  // (B9 — keď opisujúcemu zamkne telefón, hra nestojí).
  const canAdvance = guess.isDescriber || isHost
  const { msLeft: nextWordMsLeft } = useAutoAdvance({
    active: guess.status === 'done' && canAdvance,
    key: `guess-done:${guess.wordNo}`,
    delayMs: 5000,
    action: () => onNextWord(true),
  })
  const countdown =
    guess.status === 'done'
      ? Math.max(0, Math.ceil((nextWordMsLeft ?? 0) / 1000))
      : 5
  // Tlačidlo „Ďalšia otázka" (návrh č. 3) — pre všetkých hráčov, s potvrdením
  // proti náhodným kliknutiam. Bez poradia otázok (2 hráči) sa nezobrazuje.
  const [qLeft, setQLeft] = useState<number | null>(null)
  useEffect(() => {
    if (!guess.questionDeadline || guess.status !== 'guessing') { setQLeft(null); return }
    const tick = () => setQLeft(Math.max(0, Math.ceil((Date.parse(guess.questionDeadline!) - Date.now()) / 1000)))
    tick()
    const id = window.setInterval(tick, 500)
    return () => window.clearInterval(id)
  }, [guess.questionDeadline, guess.status, guess.questionsAsked])
  // Po uplynutí času na otázku posun opakujeme, kým sa nepodarí —
  // jeden zlyhaný pokus (slabý signál) nesmie hru zaseknúť.
  const questionDelayMs = useMemo(
    () =>
      guess.questionDeadline
        ? Math.max(0, Date.parse(guess.questionDeadline) - Date.now())
        : 0,
    [guess.questionDeadline, guess.questionsAsked],
  )
  useAutoAdvance({
    // Len opisujúci/hostiteľ ako pri ďalšom slove — inak by posun
    // skúšali všetky telefóny naraz a retry mohol preskočiť otázku.
    active:
      guess.status === 'guessing' &&
      canAdvance &&
      !!guess.questionDeadline &&
      !!guess.questionTurnName,
    key: `guess-question:${guess.wordNo}:${guess.questionsAsked}:${guess.questionDeadline}`,
    delayMs: questionDelayMs,
    action: () => onNextQuestion(true),
  })
  const nextQuestionBtn = guess.questionTurnName ? (
    confirmNextQ ? (
      <div className="judge-box">
        <p>
          <strong>Naozaj chcete ďalšiu otázku?</strong>
        </p>
        <div className="row">
          <button
            type="button"
            className="btn primary small"
            disabled={acting}
            onClick={() => {
              setConfirmNextQ(false)
              void onNextQuestion()
            }}
          >
            Áno, ďalšia otázka
          </button>
          <button
            type="button"
            className="btn ghost small"
            onClick={() => setConfirmNextQ(false)}
          >
            Zrušiť
          </button>
        </div>
      </div>
    ) : (
      <button
        type="button"
        className="btn small"
        disabled={acting}
        onClick={() => setConfirmNextQ(true)}
      >
        Ďalšia otázka ➡️
      </button>
    )
  ) : null
  return (
    <section className="card">
      <h2>
        🔍 Hádaj slovo · slovo {guess.wordNo} · {guess.round}. kolo
      </h2>
      {guess.status !== 'done' && (
        <div className="guess-spotlight" aria-label={`V reflektore opisuje ${guess.describerName}`}>
          <div className="guess-spotlight-beam" aria-hidden="true" />
          <div className="guess-spotlight-bubble">
            <strong>Pýtajte sa!</strong>
            <span>Odpovedám len áno / nie</span>
          </div>
          <div className="guess-spotlight-stage">
            <div className="guess-spotlight-player">
              <span className="guess-spotlight-label">{guess.isDescriber ? 'Ty si v reflektore' : 'V reflektore opisuje'}</span>
              <strong>{guess.describerName}</strong>
              {guess.categoryLabel && <span className="guess-spotlight-category">Kategória: {guess.categoryLabel}</span>}
            </div>
            <div className="guess-spotlight-mascot"><MascotImg mode="hadaj" size={104} /></div>
          </div>
          <span className="guess-spotlight-q q1" aria-hidden="true">?</span>
          <span className="guess-spotlight-q q2" aria-hidden="true">?</span>
          <span className="guess-spotlight-q q3" aria-hidden="true">?</span>
        </div>
      )}
      {guess.categoryLabel && guess.status !== 'done' && (
        <p className="guess-category">
          Kategória: <strong>{guess.categoryLabel}</strong>
          {guess.isDescriber ? ' — povedz ju nahlas partii.' : ''}
        </p>
      )}
      {guess.categoryHintLabel && guess.status !== 'done' && (
        <p className="guess-category">Presná kategória: <strong>{guess.categoryHintLabel}</strong></p>
      )}
      {guess.neviemFlash && guess.status !== 'done' && (
        <p className="guess-bubble guess-bubble-neviem">🤷 {guess.describerName}: „Neviem.“</p>
      )}
      {(guess.orderNames?.length ?? 0) > 0 && guess.status !== 'done' && (
        <div className="guess-order" aria-label="Poradie otázok">
          {guess.orderNames!.map((n) => (
            <span key={n} className={`guess-chip${n === guess.questionTurnName ? ' active' : ''}${guess.eliminatedNames?.includes(n) ? ' eliminated' : ''}`}>
              {n === guess.questionTurnName ? '💬 ' : ''}{n}
            </span>
          ))}
        </div>
      )}
      {qLeft !== null && guess.status === 'guessing' && (
        <p className="muted small">⏱️ Na otázku zostáva {qLeft} s{guess.settings?.questionLimit ? ` · limit ${guess.settings.questionLimit} ${skPlural(guess.settings.questionLimit, 'otázka', 'otázky', 'otázok')}` : ''}</p>
      )}
      {guess.status === 'done' ? (
        <div className="reveal-box">
            {guessed ? (
            <p>
              🎉 Slovo bolo:{' '}
              <strong className="guess-word guess-letters">
                {(guess.word ?? '').toUpperCase().split('').map((ch, i) => (
                  <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>{ch === ' ' ? '\u00a0' : ch}</span>
                ))}
              </strong>{' '}
              — uhádol/a ho {guess.buzzedByName}! +{guess.lastPoints ?? 1} pre {guess.buzzedByName}
              {(guess.lastDescriberPoints ?? 0) > 0 && <> a +{guess.lastDescriberPoints} pre opisujúceho</>}
            </p>
          ) : (
            <p>
              😅 Slovo bolo:{' '}
              <strong className="guess-word guess-letters">
                {(guess.word ?? '').toUpperCase().split('').map((ch, i) => (
                  <span key={i} style={{ animationDelay: `${i * 0.12}s` }}>{ch === ' ' ? '\u00a0' : ch}</span>
                ))}
              </strong>{' '}
              — nikto ho neuhádol.
            </p>
          )}
          {(guess.bestGuesserName || guess.fewestQuestionsName) && (
            <p className="muted small">
              {guess.bestGuesserName && <>🏅 Najlepší hádač: {guess.bestGuesserName} ({guess.bestGuesserCount}×). </>}
              {guess.fewestQuestionsName && <>⚡ Najmenej otázok: {guess.fewestQuestionsName} ({guess.fewestQuestions}).</>}
            </p>
          )}
          <p className="muted">⏳ Nové slovo o {countdown} s…</p>
          {canAdvance ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={() => void onNextWord()}>
              ➡️ Ďalšie slovo
            </button>
          ) : (
            <p className="muted">Nové slovo sa spustí samo.</p>
          )}
        </div>
      ) : guess.isDescriber ? (
        <>
          <p className="muted">Ty opisuješ slovo — ostatní ho hádajú.</p>
          <p
            className={`big-code guess-word guess-word-hold${wordHeld ? '' : ' blurred'}`}
            onPointerDown={() => setWordHeld(true)}
            onPointerUp={() => setWordHeld(false)}
            onPointerLeave={() => setWordHeld(false)}
            onPointerCancel={() => setWordHeld(false)}
            onContextMenu={(e) => e.preventDefault()}
          >
            {guess.word}
          </p>
          {!wordHeld && (
            <p className="muted small">
              👆 Podrž slovo, aby si ho videl — inak je skryté pred zvedavými očami.
            </p>
          )}
          {guess.status === 'guessing' && guess.guessersLeft === 1 && (
            <p className="last-guesser-box">
              ⚠️ Zostal už len jeden hádajúci! Všetko alebo nič — ak to neuhádne,
              slovo končí bez bodu.
            </p>
          )}
          <p className="muted">Na otázky odpovedaj len áno alebo nie.</p>
          {guess.questionTurnName && (
            <>
              <p className="muted">
                💬 Na rade s otázkou: <strong>{guess.questionTurnName}</strong>
              </p>
              <p className="muted small">Otázok v tomto slove: {guess.questionsAsked}</p>
            </>
          )}
          {guess.status === 'guessing' && (
            <div className="row">
              {nextQuestionBtn}
              {guess.swapAllowed && (
                <button type="button" className="btn ghost small" disabled={acting} onClick={onSwap}>
                  🔄 Neviem toto slovo — vymeniť
                </button>
              )}
            </div>
          )}
          {guess.status === 'guessing' && (
            <div className="row guess-hint-row">
              <button type="button" className="btn ghost small" disabled={acting || guess.neviemUsedThisRound} onClick={onNeviem}>
                🤷 Neviem{guess.neviemUsedThisRound ? ' (už padlo)' : ''}
              </button>
              <button type="button" className="btn ghost small" disabled={acting || guess.secondHintUsed} onClick={() => onHint('second')}>
                💡 Druhá nápoveda (−1 hádačovi)
              </button>
              <button type="button" className="btn ghost small" disabled={acting || !!guess.categoryHintLabel} onClick={() => onHint('category')}>
                🏷️ Presná kategória (−1)
              </button>
            </div>
          )}
          {guess.status === 'judging' && (
            <div className="judge-box">
              <p>
                <strong>{guess.buzzedByName}</strong> sa prihlásil, že vie slovo!
              </p>
              <p className="muted small">Povedal ti slovo ústne — je správne?</p>
              <div className="row">
                <button
                  type="button"
                  className="btn primary"
                  disabled={acting}
                  onClick={() => onJudge(true)}
                >
                  ✅ SPRÁVNE
                </button>
                <button
                  type="button"
                  className="btn danger"
                  disabled={acting}
                  onClick={() => onJudge(false)}
                >
                  ❌ NESPRÁVNE
                </button>
              </div>
            </div>
          )}
          {guess.status === 'guessing' && (
            <p className="muted">Čaká sa, kým sa niekto prihlási, že vie slovo…</p>
          )}
        </>
      ) : (
        <>
          <p className="muted">
            Slovo opisuje <strong>{guess.describerName}</strong>. Každý má v kole jednu otázku
            — pýtaj sa ústne, opisujúci odpovedá len áno alebo nie. Keď si myslíš, že slovo
            vieš, prihlás sa tlačidlom.
          </p>
          {guess.questionTurnName && (
            <>
              <p className="muted">
                💬 Na rade s otázkou: <strong>{guess.questionTurnName}</strong>
              </p>
              <p className="muted small">Otázok v tomto slove: {guess.questionsAsked}</p>
            </>
          )}
          {guess.swapped && <p className="muted small">Opisujúci vymenil slovo.</p>}
          {guess.isEliminated ? (
            <p className="eliminated-box">
              😔 Vypadol si z tohto slova po 2 pokusoch — počkaj na ďalšie slovo.
            </p>
          ) : (
            <>
              {guess.status === 'guessing' && (
                <>
                  {guess.guessersLeft === 1 && (
                    <p className="last-guesser-box">
                      ⚠️ Zostal si sám! Všetko alebo nič — ak to neuhádneš, slovo
                      končí bez bodu.
                    </p>
                  )}
                  <button
                    type="button"
                    className="btn primary big guess-buzz-big"
                    disabled={acting}
                    onClick={onBuzz}
                  >
                    🙋 Viem slovo!
                  </button>
                  <p className="muted small">Zostávajúce pokusy: {guess.myAttemptsLeft ?? 2}</p>
                  {nextQuestionBtn}
                </>
              )}
              {guess.status === 'judging' && (
                <>
                  <p className="muted">
                    <strong>{guess.buzzedByName}</strong> sa prihlásil, čaká sa na posúdenie.
                  </p>
                  {guess.isBuzzedByMe && (
                    <button
                      type="button"
                      className="btn ghost big"
                      disabled={acting}
                      onClick={onCancelBuzz}
                    >
                      Omyl — zrušiť prihlásenie
                    </button>
                  )}
                </>
              )}
            </>
          )}
        </>
      )}
      {guess.status === 'guessing' && (
        <p className="muted small">
          💡 Prvá extra ústna nápoveda je zadarmo; druhá a presná kategória stoja hádača −1 bod.
        </p>
      )}
      <p className="muted small">
        Ešte hádajú {guess.guessersLeft}{' '}
        {guess.guessersLeft === 1 ? 'hráč' : guess.guessersLeft >= 2 && guess.guessersLeft <= 4 ? 'hráči' : 'hráčov'}.
        Uhádnutie do 3 otázok = 2 body, inak 1 bod; opisujúci +1.
      </p>
    </section>
  )
}


/** Maskot Čmáranice (D2 A): štetec s tvárou a kvapkou farby — vlastné SVG. */
function BrushSvg({ size = 56 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M78 6 L96 24 L62 58 L44 40 Z" fill="#f59e0b" />
      <path d="M78 6 L96 24 L88 32 L70 14 Z" fill="#fbbf24" />
      <path d="M44 40 L62 58 L52 68 L34 50 Z" fill="#94a3b8" />
      <path d="M34 50 L52 68 C 44 84, 30 96, 14 102 C 18 84, 24 64, 34 50 Z" fill="#0d9488" />
      <path d="M30 62 C 26 76, 20 90, 14 102 C 24 92, 34 80, 40 68 Z" fill="#2dd4bf" />
      <circle cx="82" cy="26" r="4" fill="#042f2e" />
      <circle cx="70" cy="38" r="4" fill="#042f2e" />
      <path d="M72 30 q6 6 12 2" stroke="#042f2e" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="66" cy="46" r="5" fill="#f9a8d4" opacity="0.8" />
      <path d="M22 108 q6 -10 12 0 q-6 8 -12 0" fill="#ec4899" />
    </svg>
  )
}

const KRESLI_COLORS = [
  '#111827', '#dc2626', '#2563eb', '#16a34a',
  '#eab308', '#92400e', '#ec4899', '#7c3aed',
]

// Stropy pre prijímané broadcast ťahy Čmáranice (kanál nie je
// autentifikovaný, ťahy vie poslať ktokoľvek s gameId). Legitímny
// kresliaci posiela segment najviac každých 70 ms (sendSegment)
// a kolo trvá max 90 s, takže ~1 300 segmentov; stropy sú nad tým
// s rezervou, ale bránia neobmedzenému rastu plátna/redraw/persist
// pri záplave správ. Snapshot navyše obmedzuje sanitizeKresliStrokes
// (300 ťahov / 2 500 bodov).
const KRESLI_MAX_STROKES = 2500
const KRESLI_MAX_POINTS = 12000
const KRESLI_MAX_MSGS_PER_SEC = 30
const KRESLI_SNAPSHOT_MIN_INTERVAL_MS = 2000

/** Prekreslí ťahy na canvas (súradnice 0–1000, plátno ako list papiera D6). */
function drawKresliStrokes(canvas: HTMLCanvasElement, strokes: game.KresliStroke[]) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const scale = canvas.width / 1000
  for (const st of strokes) {
    ctx.strokeStyle = st.c
    ctx.lineWidth = Math.max(1, st.w * scale)
    ctx.beginPath()
    for (let i = 0; i + 1 < st.p.length; i += 2) {
      const x = st.p[i] * scale
      const y = st.p[i + 1] * scale
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    }
    if (st.p.length === 2) ctx.lineTo(st.p[0] * scale + 0.1, st.p[1] * scale + 0.1)
    ctx.stroke()
  }
}

/** Dokreslí len časť ťahu od bodu fromPoint (index bodu, nie čísla)
 *  — prírastkové kreslenie bez prekreslenia celého plátna 1000×1000
 *  pri každom pohybe prsta (to na telefóne sekalo). */
function drawKresliStrokePart(
  canvas: HTMLCanvasElement,
  st: game.KresliStroke,
  fromPoint = 0,
) {
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  const scale = canvas.width / 1000
  ctx.strokeStyle = st.c
  ctx.lineWidth = Math.max(1, st.w * scale)
  const start = Math.max(0, fromPoint)
  ctx.beginPath()
  for (let i = start * 2; i + 1 < st.p.length; i += 2) {
    const x = st.p[i] * scale
    const y = st.p[i + 1] * scale
    if (i === start * 2) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  }
  if (st.p.length - start * 2 === 2) {
    ctx.lineTo(st.p[start * 2] * scale + 0.1, st.p[start * 2 + 1] * scale + 0.1)
  }
  ctx.stroke()
}

/** Malé plátno galérie/archívu (len na pozeranie). */
function StrokeCanvas({
  strokes,
  className,
}: {
  strokes: game.KresliStroke[] | null
  className?: string
}) {
  const ref = useRef<HTMLCanvasElement | null>(null)
  useEffect(() => {
    if (ref.current) drawKresliStrokes(ref.current, strokes ?? [])
  }, [strokes])
  return <canvas ref={ref} width={500} height={500} className={className ?? 'kresli-mini'} />
}

/**
 * Režim 🎨 Čmáranica — výber slova, živé kreslenie (Broadcast), tipovanie
 * písaním, odhalenie, finále s galériou. Žiadne zvuky (D8 NIE).
 */
function KresliPanel({
  kresli,
  players,
  gameId,
  myId,
  acting,
  isHost,
  onPick,
  onGuess,
  onNext,
  onCancel,
  onSaveStrokes,
  onVoteFunny,
}: {
  kresli: game.KresliView
  players: PlayerView[]
  gameId: string
  myId: string
  acting: boolean
  isHost: boolean
  onPick: (index: number) => void
  onGuess: (text: string) => Promise<'correct' | 'wrong'>
  onNext: (auto: boolean) => Promise<string | null>
  onCancel: () => void
  onSaveStrokes: (round: number, strokes: game.KresliStroke[]) => void
  onVoteFunny: (round: number, kind: 'funny' | 'heart') => void
}) {
  const [nowMs, setNowMs] = useState(Date.now())
  const [guessInput, setGuessInput] = useState('')
  const [guessBusy, setGuessBusy] = useState(false)
  const [guessFeedback, setGuessFeedback] = useState<string | null>(null)
  const [wordHeld, setWordHeld] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [confirmClear, setConfirmClear] = useState(false)
  const [color, setColor] = useState(KRESLI_COLORS[0])
  const [width, setWidth] = useState(9)
  const [eraser, setEraser] = useState(false)
  // Počet otvorených WebRTC spojení živého kanála (0 = len záložný
  // delta polling). Hádač s živým spojením polling spomalí.
  const [rtcPeers, setRtcPeers] = useState(0)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const strokesRef = useRef<game.KresliStroke[]>([])
  const liveUpdatedAtRef = useRef<string | null>(null)
  const liveSeqRef = useRef<number | null>(null)
  const liveEpochRef = useRef<number | null>(null)
  const lastQueueLiveRef = useRef(0)
  const persistTimerRef = useRef<number | null>(null)
  const drawingRef = useRef<game.KresliStroke | null>(null)
  const sentPointsRef = useRef(0)
  const lastSentRef = useRef(0)
  const roundRef = useRef(kresli.roundSeq)
  roundRef.current = kresli.roundSeq
  const isDrawerRef = useRef(kresli.isDrawer)
  isDrawerRef.current = kresli.isDrawer
  const phaseRef = useRef(kresli.phase)
  phaseRef.current = kresli.phase
  // Očakávaný odosielateľ broadcast ťahov na kontrolu `from`.
  // Server posiela drawerId v kresliView; odvodenie z drawerName
  // ostáva len ako fallback pre starší server. Pozn.:
  // id hráčov vidia všetci v hre, takže je to len ochrana pred
  // náhodným/naivným podvrhnutím, nie autentifikácia odosielateľa.
  const drawerMatches = kresli.drawerName
    ? players.filter((p) => p.name === kresli.drawerName)
    : []
  const drawerIdRef = useRef<string | null>(null)
  drawerIdRef.current =
    typeof kresli.drawerId === 'string' && kresli.drawerId
      ? kresli.drawerId
      : drawerMatches.length === 1
        ? drawerMatches[0].id
        : null
  const kresliMsgTimesRef = useRef<number[]>([])
  const lastSnapshotSentRef = useRef(0)
  // Poradie aktuálneho ťahu kresliaceho (sid v segmente) a koľko
  // bodov z ktorého ťahu už hádač cez živý kanál prijal — duplicitný
  // segment sa zahodí, resp. oreže na neprijatú časť.
  const strokeSidRef = useRef(0)
  const appliedSegRef = useRef(new Map<number, number>())

  const storageKey = `blizko-kresli-strokes-${gameId}-${kresli.roundSeq}`

  const persistStrokes = useCallback(() => {
    try {
      // Ukladá sa aj čas zápisu — pri obnove sa overí, že kópia patrí
      // tomuto kolu, nie staršej hre s rovnakým roundSeq (odveta kedysi
      // roundSeq resetovala a staré kresby sa vracali na plátno).
      localStorage.setItem(
        storageKey,
        JSON.stringify({ at: Date.now(), strokes: strokesRef.current.slice(-300) }),
      )
    } catch {
      /* lokálna kópia je len poistka po obnovení stránky */
    }
  }, [storageKey])

  const redraw = useCallback(() => {
    if (canvasRef.current) drawKresliStrokes(canvasRef.current, strokesRef.current)
  }, [])

  // Lokálna kópia sa ukladá najviac raz za sekundu — JSON celého
  // plátna pri každom segmente zbytočne brzdil telefón.
  const persistSoon = useCallback(() => {
    if (persistTimerRef.current != null) return
    persistTimerRef.current = window.setTimeout(() => {
      persistTimerRef.current = null
      persistStrokes()
    }, 1000)
  }, [persistStrokes])

  // Kresliaci: nové body na server najviac každých 50 ms (delta
  // segmenty počíta queueKresliLiveStrokes); force na začiatku a
  // konci ťahu aj pri vymazaní plátna.
  const queueLive = useCallback(
    (force = false) => {
      if (!game.isCloudflareTransport()) return
      const now = Date.now()
      if (!force && now - lastQueueLiveRef.current < 80) return
      lastQueueLiveRef.current = now
      game.queueKresliLiveStrokes(roundRef.current, strokesRef.current, force)
    },
    [],
  )

  // Hádač: preber snapshot zo servera. Staršia verzia (pomalší
  // polling) sa zahodí, aby kresba neskákala dozadu; keď nový
  // snapshot len predlžuje doterajšie ťahy, dokreslí sa len rozdiel.
  const applyLiveStrokes = useCallback(
    (
      strokes: game.KresliStroke[],
      updatedAt: string | null,
      seq?: number | null,
      epoch?: number | null,
    ) => {
      if (
        epoch != null &&
        liveEpochRef.current != null &&
        epoch < liveEpochRef.current
      ) {
        return
      }
      if (
        seq != null &&
        liveSeqRef.current != null &&
        epoch != null &&
        epoch === liveEpochRef.current &&
        seq <= liveSeqRef.current
      ) {
        return
      }
      if (
        seq == null &&
        updatedAt &&
        liveUpdatedAtRef.current &&
        updatedAt <= liveUpdatedAtRef.current
      ) {
        return
      }
      const next = game.sanitizeKresliStrokes(strokes)
      const prev = strokesRef.current
      // Živý WebRTC kanál je pred serverovým snapshotom: snapshot
      // z rovnakej epochy s menej bodmi, než už plátno má, je starší
      // a nesmie kresbu vrátiť dozadu. Vymazanie nesie vyššiu epochu,
      // to prejde vždy.
      if (
        epoch != null &&
        liveEpochRef.current != null &&
        epoch === liveEpochRef.current &&
        prev.length > 0
      ) {
        const prevPoints = prev.reduce((sum, s) => sum + Math.floor(s.p.length / 2), 0)
        const nextPoints = next.reduce((sum, s) => sum + Math.floor(s.p.length / 2), 0)
        if (nextPoints < prevPoints) return
      }
      if (updatedAt) liveUpdatedAtRef.current = updatedAt
      if (seq != null) liveSeqRef.current = seq
      if (epoch != null) liveEpochRef.current = epoch
      const canvas = canvasRef.current
      let extendsPrev = next.length >= prev.length && prev.length > 0
      if (extendsPrev) {
        for (let i = 0; i < prev.length; i++) {
          const a = prev[i]
          const b = next[i]
          if (a.c !== b.c || a.w !== b.w || b.p.length < a.p.length) {
            extendsPrev = false
            break
          }
          // Stačí overiť začiatok a koniec predošlého ťahu.
          if (
            a.p.length >= 2 &&
            (a.p[0] !== b.p[0] ||
              a.p[1] !== b.p[1] ||
              a.p[a.p.length - 2] !== b.p[a.p.length - 2] ||
              a.p[a.p.length - 1] !== b.p[a.p.length - 1])
          ) {
            extendsPrev = false
            break
          }
        }
      }
      strokesRef.current = next
      if (canvas && extendsPrev) {
        for (let i = 0; i < next.length; i++) {
          const prevPoints = i < prev.length ? Math.floor(prev[i].p.length / 2) : 0
          const nextPoints = Math.floor(next[i].p.length / 2)
          if (nextPoints > prevPoints) {
            drawKresliStrokePart(canvas, next[i], Math.max(0, prevPoints - 1))
          }
        }
      } else if (canvas) {
        drawKresliStrokes(canvas, next)
      }
      persistSoon()
    },
    [persistSoon],
  )

  // Hádač: pripoj len chýbajúce segmenty a dokresli len ich.
  const applyLiveDelta = useCallback(
    (result: game.KresliLiveDeltaResult) => {
      if (
        liveEpochRef.current != null &&
        (result.epoch < liveEpochRef.current ||
          (result.epoch === liveEpochRef.current &&
            liveSeqRef.current != null &&
            result.seq <= liveSeqRef.current))
      ) {
        return
      }
      if (result.reset) {
        if (result.strokes) {
          applyLiveStrokes(result.strokes, result.updatedAt, result.seq, result.epoch)
        }
        return
      }
      if (result.updatedAt) liveUpdatedAtRef.current = result.updatedAt
      liveSeqRef.current = result.seq
      liveEpochRef.current = result.epoch
      if (!result.segments || result.segments.length === 0) return
      const next = strokesRef.current.map((st) => ({ c: st.c, w: st.w, p: [...st.p] }))
      const canvas = canvasRef.current
      for (const segment of result.segments) {
        const clean = game.sanitizeKresliStrokes([segment])[0]
        if (!clean || segment.i < 0 || segment.i > next.length) continue
        if (segment.i === next.length) {
          next.push(clean)
          if (canvas) drawKresliStrokePart(canvas, clean)
          continue
        }
        const target = next[segment.i]
        const fromPoint = Math.floor(target.p.length / 2) - 1
        if (segment.from !== Math.max(0, fromPoint)) continue
        target.p.push(...clean.p.slice(2))
        if (canvas) drawKresliStrokePart(canvas, target, Math.max(0, fromPoint))
      }
      strokesRef.current = next
      persistSoon()
    },
    [applyLiveStrokes, persistSoon],
  )

  // Nové kolo: vyčisti plátno; po obnovení stránky obnov lokálnu kópiu
  // a (ako hádajúci) vyžiadaj snapshot od kresliaceho (F1 A).
  useEffect(() => {
    strokesRef.current = []
    drawingRef.current = null
    liveUpdatedAtRef.current = null
    liveSeqRef.current = null
    liveEpochRef.current = null
    kresliMsgTimesRef.current = []
    lastSnapshotSentRef.current = 0
    strokeSidRef.current = 0
    appliedSegRef.current = new Map()
    setGuessInput('')
    setGuessFeedback(null)
    setWordHeld(false)
    setConfirmCancel(false)
    setConfirmClear(false)
    try {
      // Uprataj lokálne kópie starších kôl tejto hry, nech sa nemôžu
      // vrátiť na plátno v ďalšej hre/odvete.
      const prefix = `blizko-kresli-strokes-${gameId}-`
      for (let i = localStorage.length - 1; i >= 0; i--) {
        const k = localStorage.key(i)
        if (k && k.startsWith(prefix) && k !== storageKey) localStorage.removeItem(k)
      }
      const raw = localStorage.getItem(storageKey)
      if (raw) {
        const parsed: unknown = JSON.parse(raw)
        // Starý formát (holé pole ťahov bez času) sa nedá overiť —
        // zahodí sa, inak by sa po odvete obnovili cudzie kresby.
        const rec =
          parsed && typeof parsed === 'object' && !Array.isArray(parsed)
            ? (parsed as { at?: unknown; strokes?: unknown })
            : null
        const roundStart = kresli.startedAt
          ? Date.parse(kresli.startedAt)
          : kresli.pickEndsAt
            ? Date.parse(kresli.pickEndsAt) - 15000
            : null
        if (
          rec &&
          typeof rec.at === 'number' &&
          roundStart != null &&
          rec.at >= roundStart - 10000 &&
          Array.isArray(rec.strokes)
        ) {
          strokesRef.current = game.sanitizeKresliStrokes(rec.strokes as game.KresliStroke[])
        } else {
          localStorage.removeItem(storageKey)
        }
      }
    } catch {
      /* ignore */
    }
    redraw()
    // Snapshot si vyžiadaj s oneskorením (kanál sa ešte len pripája)
    // a zopakuj, kým plátno ostáva prázdne.
    const timers: number[] = []
    if (!isDrawerRef.current) {
      const ask = () =>
        game.sendKresliBroadcast(gameId, {
          kind: 'snapshot-request',
          round: kresli.roundSeq,
          from: myId,
        })
      timers.push(window.setTimeout(ask, 600))
      timers.push(
        window.setTimeout(() => {
          if (strokesRef.current.length === 0) ask()
        }, 2500),
      )
    }
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kresli.roundSeq, gameId])

  // Príjem živých ťahov / snapshotov. Broadcast kanál nie je
  // autentifikovaný — správu vie poslať ktokoľvek s gameId, preto:
  // ťahy/clear/snapshot sa prijímajú len vo fáze drawing, len od
  // očakávaného kresliaceho (ak je známy, pozri drawerIdRef),
  // snapshot len na prázdne plátno a všetko so stropom celkových
  // ťahov/bodov aj frekvencie (pozri KRESLI_MAX_*).
  useEffect(() => {
    return game.onKresliBroadcast(gameId, (msg) => {
      if (!msg || typeof msg !== 'object') return
      if (msg.round !== roundRef.current) return
      if (typeof msg.from !== 'string' || !msg.from || msg.from === myId) return
      if (msg.kind === 'snapshot-request') {
        // Snapshot posiela len kresliaci a len počas kreslenia — pri
        // výbere slova má byť plátno prázdne, staré ťahy sa nesmú
        // poslať hádajúcim; v reveal už kresbu nesie galéria zo
        // servera. Odpoveď najviac raz za interval, aby spam
        // žiadostí nevyvolával záplavu veľkých snapshotov všetkým.
        if (!isDrawerRef.current || phaseRef.current !== 'drawing') return
        if (strokesRef.current.length === 0) return
        const now = Date.now()
        if (now - lastSnapshotSentRef.current < KRESLI_SNAPSHOT_MIN_INTERVAL_MS) return
        lastSnapshotSentRef.current = now
        game.sendKresliBroadcast(gameId, {
          kind: 'snapshot',
          round: msg.round,
          from: myId,
          strokes: game.sanitizeKresliStrokes(strokesRef.current),
        })
        return
      }
      if (msg.kind !== 'strokes' && msg.kind !== 'clear' && msg.kind !== 'snapshot') return
      if (isDrawerRef.current) return
      // Len počas kreslenia — v picking by ťahy prezradili/zašpinili
      // plátno pred štartom, v reveal/finished by prepísali výsledok.
      if (phaseRef.current !== 'drawing') return
      const expectedDrawerId = drawerIdRef.current
      if (expectedDrawerId && msg.from !== expectedDrawerId) return
      if (msg.kind === 'clear') {
        if (strokesRef.current.length === 0) return
      } else {
        if (!Array.isArray(msg.strokes) || msg.strokes.length === 0) return
        // Snapshot smie len doplniť prázdne plátno (neskorý príchod /
        // obnova stránky), nikdy prepísať už prijatú kresbu.
        if (msg.kind === 'snapshot' && strokesRef.current.length > 0) return
      }
      // Strop frekvencie prijatých správ (legitímny kresliaci
      // posiela segment najviac každých 70 ms).
      const now = Date.now()
      const recent = kresliMsgTimesRef.current.filter((t) => now - t < 1000)
      if (recent.length >= KRESLI_MAX_MSGS_PER_SEC) {
        kresliMsgTimesRef.current = recent
        return
      }
      recent.push(now)
      kresliMsgTimesRef.current = recent
      if (msg.kind === 'clear') {
        strokesRef.current = []
        appliedSegRef.current = new Map()
      } else if (msg.kind === 'snapshot') {
        // Plátno je prázdne (kontrola vyššie) a sanitize obmedzí
        // snapshot na 300 ťahov / 2 500 bodov — pod celkovými stropmi.
        strokesRef.current = game.sanitizeKresliStrokes(msg.strokes!)
      } else {
        // Append so stropom celkových ťahov a bodov na plátne;
        // prebytok sa oreže, legitímna kresba sa kreslí ďalej.
        const currentPoints = strokesRef.current.reduce(
          (sum, s) => sum + Math.floor(s.p.length / 2),
          0,
        )
        let strokeBudget = KRESLI_MAX_STROKES - strokesRef.current.length
        let pointBudget = KRESLI_MAX_POINTS - currentPoints
        if (strokeBudget <= 0 || pointBudget <= 0) return
        // Deduplikácia segmentu živého kanála: sid = poradie ťahu,
        // pts = kumulatívne body ťahu po segmente. Už prijatá časť
        // sa oreže (1 bod prekrytia ostáva kvôli spojitosti čiary).
        let incomingStrokes = game.sanitizeKresliStrokes(msg.strokes!)
        if (
          typeof msg.sid === 'number' &&
          typeof msg.pts === 'number' &&
          incomingStrokes.length === 1
        ) {
          const applied = appliedSegRef.current.get(msg.sid) ?? 0
          if (msg.pts <= applied) return
          const segPoints = Math.floor(incomingStrokes[0].p.length / 2)
          const firstIndex = msg.pts - segPoints + 1
          if (applied >= firstIndex) {
            const trim = applied - firstIndex
            if (trim > 0) {
              incomingStrokes = [{
                ...incomingStrokes[0],
                p: incomingStrokes[0].p.slice(trim * 2),
              }]
            }
          }
          appliedSegRef.current.set(msg.sid, msg.pts)
        }
        const incoming: game.KresliStroke[] = []
        for (const st of incomingStrokes) {
          if (strokeBudget <= 0 || pointBudget <= 0) break
          const points = Math.floor(st.p.length / 2)
          if (points > pointBudget) {
            incoming.push({ ...st, p: st.p.slice(0, pointBudget * 2) })
            break
          }
          incoming.push(st)
          strokeBudget -= 1
          pointBudget -= points
        }
        if (incoming.length === 0) return
        strokesRef.current = [...strokesRef.current, ...incoming]
      }
      persistSoon()
      if (msg.kind === 'strokes' && canvasRef.current) {
        for (const st of strokesRef.current.slice(-(msg.strokes?.length ?? 0))) {
          drawKresliStrokePart(canvasRef.current, st)
        }
      } else {
        redraw()
      }
    })
  }, [gameId, myId, persistSoon, redraw])

  // Prechod do drawing s prázdnym plátnom: ťahy, ktoré dorazili ešte
  // vo fáze picking (môj pohľad meškal za kresliacim), handler vyššie
  // zahodil — vyžiadaj si snapshot, nech kresba nechýba od začiatku.
  useEffect(() => {
    if (kresli.phase !== 'drawing' || kresli.isDrawer) return
    if (strokesRef.current.length > 0) return
    const t = window.setTimeout(() => {
      if (strokesRef.current.length === 0 && phaseRef.current === 'drawing') {
        game.sendKresliBroadcast(gameId, {
          kind: 'snapshot-request',
          round: roundRef.current,
          from: myId,
        })
      }
    }, 600)
    return () => window.clearTimeout(t)
  }, [kresli.phase, kresli.roundSeq, kresli.isDrawer, gameId, myId])

  // Odpočet (výber slova aj kreslenie) — lokálne, každých 250 ms.
  useEffect(() => {
    if (kresli.phase !== 'picking' && kresli.phase !== 'drawing' && kresli.phase !== 'reveal') return
    const t = window.setInterval(() => setNowMs(Date.now()), 250)
    return () => window.clearInterval(t)
  }, [kresli.phase, kresli.roundSeq])

  // Záloha živých ťahov bez broadcastu (Cloudflare transport):
  // kresliaci pri každej zmene plátna zaradí snapshot na
  // odoslanie cez game-api (throttling v queueKresliLiveStrokes,
  // na Supabase transporte no-op) a hádači preberú plátno
  // z liveStrokes vo view, ktorý prinesie polling getState.
  useEffect(() => {
    if (!kresli.isDrawer || kresli.phase !== 'drawing') return
    queueLive(true)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kresli.isDrawer, kresli.phase, kresli.roundSeq])

  // Snapshot z pomalého pollingu celého stavu (poistka).
  useEffect(() => {
    if (!game.isCloudflareTransport()) return
    if (kresli.isDrawer || kresli.phase !== 'drawing') return
    if (!Array.isArray(kresli.liveStrokes)) return
    applyLiveStrokes(
      kresli.liveStrokes,
      kresli.liveStrokesUpdatedAt ?? null,
      kresli.liveStrokesSeq ?? null,
      kresli.liveStrokesEpoch ?? null,
    )
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kresli.liveStrokes, kresli.liveStrokesUpdatedAt, kresli.liveStrokesSeq, kresli.liveStrokesEpoch, kresli.isDrawer, kresli.phase, kresli.roundSeq])

  // Živý WebRTC kanál: spojenie kresliaci ↔ hádači sa nadväzuje
  // už pri výbere slova, aby pri štarte kreslenia bolo hotové
  // a ťahy chodili priamo medzi telefónmi bez serverového pollingu.
  const rtcPhaseActive = kresli.phase === 'picking' || kresli.phase === 'drawing'
  useEffect(() => {
    if (!game.isCloudflareTransport()) return
    if (!rtcPhaseActive) return
    const drawerId =
      typeof kresli.drawerId === 'string' && kresli.drawerId
        ? kresli.drawerId
        : drawerIdRef.current
    if (!kresli.isDrawer && !drawerId) return
    return game.startKresliRtc({
      gameId,
      roundSeq: kresli.roundSeq,
      myId,
      isDrawer: kresli.isDrawer,
      drawerId,
      onPeers: setRtcPeers,
    })
    // Zámerne nie kresli.phase: prechod picking → drawing nesmie
    // hotové spojenie zhodiť a nadväzovať ho nanovo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gameId, myId, rtcPhaseActive, kresli.roundSeq, kresli.isDrawer, kresli.drawerId])

  // Reálny čas pre hádačov: ľahký dotaz na chýbajúce segmenty.
  // Cieľový interval je 60 ms pri partii do 5 hráčov; pri väčšej
  // partii sa predĺži, aby spoločná Wi-Fi a limit požiadaviek
  // rýchly kanál nezadusili. Ďalší dotaz sa plánuje podľa trvania
  // predošlého — po pomalej odpovedi sa nečaká ďalší celý interval.
  useEffect(() => {
    if (!game.isCloudflareTransport()) return
    if (kresli.isDrawer || kresli.phase !== 'drawing') return
    let alive = true
    let timer: number | null = null
    // So živým WebRTC spojením je polling len poistka raz za
    // sekundu; bez neho beží rýchly delta kanál ako doteraz.
    const targetMs = rtcPeers > 0
      ? 1000
      : players.length <= 5 ? 60 : players.length <= 7 ? 90 : 130
    const tick = async () => {
      if (!alive) return
      const startedAt = Date.now()
      let delay = targetMs
      if (document.visibilityState === 'visible') {
        const r = await game.fetchKresliLiveDelta(
          kresli.roundSeq,
          liveSeqRef.current,
          liveEpochRef.current,
          strokesRef.current.map((st) => Math.floor(st.p.length / 2)),
          liveUpdatedAtRef.current,
        )
        if (!alive) return
        if (r) {
          applyLiveDelta(r)
          delay = Math.max(0, targetMs - (Date.now() - startedAt))
        } else {
          delay = 300
        }
      }
      timer = window.setTimeout(() => void tick(), delay)
    }
    void tick()
    return () => {
      alive = false
      if (timer != null) window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kresli.isDrawer, kresli.phase, kresli.roundSeq, players.length, rtcPeers])

  // Kresliaci po kole nahrá ťahy do galérie (F3).
  useEffect(() => {
    if (kresli.strokesMissing) {
      onSaveStrokes(kresli.round, game.sanitizeKresliStrokes(strokesRef.current))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kresli.strokesMissing, kresli.roundSeq])

  // Automatický posun na ďalšie kolo po 10 s od odhalenia
  // (kresliaci alebo hostiteľ; tichý — druhý z nich už len uvidí nové kolo).
  // Pri zlyhaní sa opakuje, kým fáza ostáva reveal.
  const revealAtRef = useRef<number | null>(null)
  useEffect(() => {
    if (kresli.phase !== 'reveal') {
      revealAtRef.current = null
      return
    }
    if (revealAtRef.current === null) revealAtRef.current = Date.now()
  }, [kresli.phase, kresli.roundSeq])
  useAutoAdvance({
    active: kresli.phase === 'reveal' && (kresli.isDrawer || isHost),
    key: `kresli-reveal:${kresli.roundSeq}`,
    delayMs: 10000,
    action: () => onNext(true),
  })

  const pickLeft =
    kresli.phase === 'picking' && kresli.pickEndsAt
      ? Math.max(0, Math.ceil((Date.parse(kresli.pickEndsAt) - nowMs) / 1000))
      : null
  const drawLeft =
    kresli.phase === 'drawing' && kresli.endsAt
      ? Math.max(0, Math.ceil((Date.parse(kresli.endsAt) - nowMs) / 1000))
      : null
  const lockLeft = kresli.lockoutUntil
    ? Math.max(0, Math.ceil((Date.parse(kresli.lockoutUntil) - nowMs) / 1000))
    : 0
  const revealLeft =
    kresli.phase === 'reveal' && revealAtRef.current
      ? Math.max(0, 10 - Math.floor((nowMs - revealAtRef.current) / 1000))
      : null

  const mask = kresli.wordLength
    ? Array.from({ length: kresli.wordLength }, (_, i) =>
        i === 0 && kresli.firstLetter ? kresli.firstLetter.toUpperCase() : '_',
      ).join(' ')
    : null

  const sendSegment = useCallback(
    (force = false) => {
      const cur = drawingRef.current
      if (!cur) return
      const now = Date.now()
      if (!force && now - lastSentRef.current < 40) return
      const from = Math.max(0, sentPointsRef.current - 2)
      const segment = cur.p.slice(from)
      if (segment.length < 2) return
      sentPointsRef.current = cur.p.length
      lastSentRef.current = now
      game.sendKresliBroadcast(gameId, {
        kind: 'strokes',
        round: roundRef.current,
        from: myId,
        strokes: [{ c: cur.c, w: cur.w, p: segment }],
        sid: strokeSidRef.current,
        pts: Math.floor(cur.p.length / 2),
      })
    },
    [gameId, myId],
  )

  const pointerPos = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    return {
      x: Math.round(Math.min(1000, Math.max(0, ((e.clientX - rect.left) / rect.width) * 1000))),
      y: Math.round(Math.min(1000, Math.max(0, ((e.clientY - rect.top) / rect.height) * 1000))),
    }
  }

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!kresli.isDrawer || kresli.phase !== 'drawing') return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    const pos = pointerPos(e)
    const stroke: game.KresliStroke = {
      c: eraser ? '#ffffff' : color,
      w: eraser ? 34 : width,
      p: [pos.x, pos.y],
    }
    drawingRef.current = stroke
    sentPointsRef.current = 0
    strokeSidRef.current += 1
    strokesRef.current = [...strokesRef.current, stroke]
    drawKresliStrokePart(e.currentTarget, stroke)
    sendSegment(true)
    queueLive(true)
  }

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const cur = drawingRef.current
    if (!cur) return
    e.preventDefault()
    // Všetky zlúčené udalosti prsta (plynulejšia čiara) a len
    // dokreslenie nového úseku — žiadne prekreslenie celého
    // plátna ani React render pri každom pohybe.
    const events =
      typeof e.nativeEvent.getCoalescedEvents === 'function'
        ? e.nativeEvent.getCoalescedEvents()
        : [e.nativeEvent]
    const fromPoint = Math.floor(cur.p.length / 2) - 1
    let added = false
    for (const ev of events.length > 0 ? events : [e.nativeEvent]) {
      const rect = e.currentTarget.getBoundingClientRect()
      const pos = {
        x: Math.round(Math.min(1000, Math.max(0, ((ev.clientX - rect.left) / rect.width) * 1000))),
        y: Math.round(Math.min(1000, Math.max(0, ((ev.clientY - rect.top) / rect.height) * 1000))),
      }
      const lastX = cur.p[cur.p.length - 2]
      const lastY = cur.p[cur.p.length - 1]
      if (Math.hypot(pos.x - lastX, pos.y - lastY) < 3) continue
      cur.p.push(pos.x, pos.y)
      added = true
    }
    if (!added) return
    drawKresliStrokePart(e.currentTarget, cur, Math.max(0, fromPoint))
    sendSegment()
    queueLive()
  }

  const onPointerUp = () => {
    if (!drawingRef.current) return
    sendSegment(true)
    drawingRef.current = null
    persistStrokes()
    queueLive(true)
  }

  const clearAll = () => {
    strokesRef.current = []
    drawingRef.current = null
    persistStrokes()
    redraw()
    game.sendKresliBroadcast(gameId, { kind: 'clear', round: kresli.roundSeq, from: myId })
    queueLive(true)
    setConfirmClear(false)
  }

  const submitGuess = async () => {
    const text = guessInput.trim()
    if (!text || guessBusy || lockLeft > 0) return
    setGuessBusy(true)
    setGuessFeedback(null)
    try {
      const result = await onGuess(text)
      if (result === 'correct') {
        setGuessInput('')
        setGuessFeedback('🎉 Správne!')
      } else {
        setGuessFeedback(`„${text}" to nie je — počkaj 5 sekúnd.`)
        setGuessInput('')
      }
    } catch (e) {
      setGuessFeedback(errMsg(e))
    } finally {
      setGuessBusy(false)
    }
  }

  const shareDrawing = async (item: game.KresliGalleryView) => {
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 960
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const grad = ctx.createLinearGradient(0, 0, 0, 960)
      grad.addColorStop(0, '#0f766e')
      grad.addColorStop(1, '#2dd4bf')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 800, 960)
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.font = 'bold 54px sans-serif'
      ctx.fillText('🎨 Čmáranica', 400, 84)
      ctx.font = 'bold 40px sans-serif'
      ctx.fillText(item.word.toUpperCase(), 400, 148)
      const paper = document.createElement('canvas')
      paper.width = 640
      paper.height = 640
      drawKresliStrokes(paper, item.strokes ?? [])
      ctx.drawImage(paper, 80, 180)
      ctx.font = '30px sans-serif'
      ctx.fillText(
        `Kreslil/a ${item.drawerName}${item.winnerName ? ` · uhádol/la ${item.winnerName}` : ' · nikto neuhádol'}`,
        400,
        880,
      )
      ctx.font = 'bold 30px sans-serif'
      ctx.fillText('Hrali sme na blizko.win', 400, 928)
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) return
      const file = new File([blob], 'cmaranica-kresba.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Čmáranica — kresba' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'cmaranica-kresba.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      /* zdieľanie je len doplnok */
    }
  }

  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)
  const maxPts = sorted.length > 0 ? sorted[0].totalPoints : 0
  const winners = sorted.filter((p) => p.totalPoints === maxPts && maxPts > 0)
  const lastGallery = kresli.gallery[kresli.gallery.length - 1]
  const maxFunnyVotes = Math.max(0, ...kresli.gallery.map((g) => g.funnyVotes ?? 0))
  const funniest =
    maxFunnyVotes > 0
      ? kresli.gallery.filter((g) => (g.funnyVotes ?? 0) === maxFunnyVotes)
      : []
  const maxHeartVotes = Math.max(0, ...kresli.gallery.map((g) => g.heartVotes ?? 0))
  const bestDrawn =
    maxHeartVotes > 0
      ? kresli.gallery.filter((g) => (g.heartVotes ?? 0) === maxHeartVotes)
      : []
  const opposingTeam =
    kresli.teamsEnabled &&
    !kresli.isDrawer &&
    kresli.myTeam != null &&
    kresli.drawerTeam != null &&
    kresli.myTeam !== kresli.drawerTeam

  const teamsBar = kresli.teamsEnabled && (
    <div className="kresli-teams">
      {[0, 1].map((t) => (
        <div key={t} className={`kresli-team ${kresli.myTeam === t ? 'mine' : ''}`}>
          <strong>
            {t === 0 ? '🟢 Tím 1' : '🟣 Tím 2'} · {kresli.teamScores[t]} b
            {kresli.myTeam === t ? ' (ty)' : ''}
          </strong>
          <span>{kresli.teamMembers[t].join(', ')}</span>
        </div>
      ))}
    </div>
  )

  const cancelUi = isHost && (kresli.phase === 'picking' || kresli.phase === 'drawing') && (
    confirmCancel ? (
      <div className="judge-box">
        <p>
          <strong>Naozaj anulovať kolo?</strong> Kolo sa zruší bez bodov a rozdá sa nové
          slovo aj kresliaci.
        </p>
        <div className="row">
          <button
            type="button"
            className="btn danger small"
            disabled={acting}
            onClick={() => {
              setConfirmCancel(false)
              onCancel()
            }}
          >
            Áno, anulovať
          </button>
          <button type="button" className="btn ghost small" onClick={() => setConfirmCancel(false)}>
            Zrušiť
          </button>
        </div>
      </div>
    ) : (
      <button type="button" className="link-btn danger-text" onClick={() => setConfirmCancel(true)}>
        Anulovať kolo
      </button>
    )
  )

  const funnyVoteBtn = (g: game.KresliGalleryView) => (
    <span
      style={{ display: 'inline-flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}
    >
      <button
        type="button"
        className={`btn small ${g.myHeartVote ? 'primary' : 'ghost'}`}
        disabled={acting || !g.canVoteFunny}
        onClick={() => onVoteFunny(g.round, 'heart')}
        title="Dobre nakreslené"
      >
        ❤️ {g.heartVotes ?? 0}
      </button>
      <span
        aria-hidden="true"
        style={{
          color: '#facc15',
          fontWeight: 900,
          fontSize: 26,
          lineHeight: 1,
          textShadow: '2px 2px 0 #ec4899, -1px -1px 0 #1e1b4b, 1px -1px 0 #1e1b4b, -1px 1px 0 #1e1b4b',
        }}
      >
        ?
      </span>
      <button
        type="button"
        className={`btn small ${g.myFunnyVote ? 'primary' : 'ghost'}`}
        disabled={acting || !g.canVoteFunny}
        onClick={() => onVoteFunny(g.round, 'funny')}
        title="Vtipné"
      >
        😂 {g.funnyVotes ?? 0}
      </button>
    </span>
  )

  const galleryUi = kresli.gallery.length > 0 && (
    <div className="kresli-gallery">
      <h3>🖼️ Galéria kresieb večera</h3>
      <div className="kresli-gallery-grid">
        {kresli.gallery.map((g) => (
          <figure key={g.round} className="kresli-gallery-item">
            <StrokeCanvas strokes={g.strokes} />
            <figcaption>
              <strong>{g.word}</strong>
              <span>
                kreslil/a {g.drawerName}
                {g.winnerName ? ` · uhádol/la ${g.winnerName}` : ' · nikto neuhádol'}
              </span>
              {funnyVoteBtn(g)}
              <button type="button" className="link-btn" onClick={() => void shareDrawing(g)}>
                📤 Zdieľať obrázok
              </button>
            </figcaption>
          </figure>
        ))}
      </div>
    </div>
  )

  if (kresli.phase === 'finished') {
    const teamWinner =
      kresli.teamsEnabled && kresli.teamScores[0] !== kresli.teamScores[1]
        ? kresli.teamScores[0] > kresli.teamScores[1]
          ? 0
          : 1
        : null
    return (
      <section className="card kresli-finale">
        <div className="kresli-mascot" aria-hidden="true">
          <MascotImg mode="cmaranica" size={92} />
        </div>
        <h2>
          👑{' '}
          {teamWinner != null
            ? `Večer vyhráva ${teamWinner === 0 ? '🟢 Tím 1' : '🟣 Tím 2'}!`
            : winners.length === 1
              ? `Večer vyhráva ${winners[0].name}!`
              : winners.length > 1
                ? `Remíza na vrchole: ${winners.map((w) => w.name).join(' a ')}`
                : 'Večer skončil'}
        </h2>
        {teamsBar}
        {lastGallery && (
          <div className="reveal-box kresli-reveal">
            <p className="muted">Posledné kolo — slovo bolo:</p>
            <p>
              <strong className="guess-word">{lastGallery.word.toUpperCase()}</strong>
            </p>
            <StrokeCanvas strokes={lastGallery.strokes ?? strokesRef.current} className="kresli-paper kresli-paper-small" />
            <p className="muted">
              Kreslil/a {lastGallery.drawerName}
              {lastGallery.winnerName
                ? `, uhádol/la ${lastGallery.winnerName}${lastGallery.seconds != null ? ` za ${lastGallery.seconds} s` : ''}.`
                : ', nikto neuhádol.'}
            </p>
          </div>
        )}
        {(kresli.fastest || kresli.bestDrawer || funniest.length > 0 || bestDrawn.length > 0) && (
          <div className="kresli-stats">
            <h3>📊 Štatistiky večera</h3>
            {kresli.fastest && (
              <p>
                ⚡ Najrýchlejšie uhádnutie: <strong>{kresli.fastest.name}</strong> — „
                {kresli.fastest.word}" za {kresli.fastest.seconds} s
              </p>
            )}
            {kresli.bestDrawer && (
              <p>
                🖌️ Najlepší kresliaci: <strong>{kresli.bestDrawer.name}</strong> —{' '}
                {kresli.bestDrawer.count}{' '}
                {kresli.bestDrawer.count === 1 ? 'uhádnutá kresba' : 'uhádnutých kresieb'}
              </p>
            )}
            {bestDrawn.map((g) => (
              <div key={`heart-${g.round}`}>
                <p>
                  ❤️ Najlepšie nakreslená kresba večera: „{g.word}" od {g.drawerName} (
                  {g.heartVotes} {g.heartVotes === 1 ? 'hlas' : g.heartVotes < 5 ? 'hlasy' : 'hlasov'})
                </p>
                <StrokeCanvas strokes={g.strokes} className="kresli-paper kresli-paper-small" />
              </div>
            ))}
            {funniest.map((g) => (
              <div key={g.round}>
                <p>
                  😂 Najvtipnejšia kresba večera: „{g.word}" od {g.drawerName} ({g.funnyVotes}{' '}
                  {g.funnyVotes === 1 ? 'hlas' : g.funnyVotes < 5 ? 'hlasy' : 'hlasov'})
                </p>
                <StrokeCanvas strokes={g.strokes} className="kresli-paper kresli-paper-small" />
              </div>
            ))}
          </div>
        )}
        {galleryUi}
      </section>
    )
  }

  return (
    <section className="card kresli-panel">
      <h2 className="kresli-title">
        🎨 Čmáranica · {kresli.round}. kolo
        {kresli.decisive ? ' · ⚔️ rozhodujúce kolo' : ''}
      </h2>
      {teamsBar}
      {kresli.decisive && kresli.phase !== 'reveal' && (
        <p className="kresli-decisive">
          Remíza na cieli! Rozhodujúce kolo kreslenia
          {kresli.tiedNames.length > 0 ? ` medzi: ${kresli.tiedNames.join(', ')}` : ''} — kto
          získa body, vyhráva večer.
        </p>
      )}

      {kresli.phase === 'picking' && (
        <>
          {kresli.isDrawer && kresli.choices ? (
            <>
              <p className="center">
                <strong>Vyber si slovo na kreslenie</strong>
                {pickLeft != null && <> — ostáva {pickLeft} s, potom sa vezme stredné</>}
              </p>
              <div className="kresli-choices">
                {kresli.choices.map((c, i) => (
                  <button
                    key={`${c.word}-${i}`}
                    type="button"
                    className="kresli-choice"
                    disabled={acting}
                    onClick={() => onPick(i)}
                  >
                    <span className="kresli-choice-word">{c.word}</span>
                    <span className="muted small">
                      {CHAMELEON_CATEGORY_LABELS[c.category as keyof typeof CHAMELEON_CATEGORY_LABELS] ?? c.category}
                    </span>
                    <span className="badge">
                      {c.points} {bodWord(c.points)}
                    </span>
                  </button>
                ))}
              </div>
            </>
          ) : (
            <div className="center">
              <div className="kresli-mascot" aria-hidden="true">
                <MascotImg mode="cmaranica" size={84} />
              </div>
              <p>
                <strong>{kresli.drawerName}</strong> si vyberá slovo…
                {pickLeft != null && <> ({pickLeft} s)</>}
              </p>
            </div>
          )}
          {cancelUi}
        </>
      )}

      {kresli.phase === 'drawing' && (
        <>
          <div className={`kresli-timer ${drawLeft != null && drawLeft <= 10 ? 'pulse' : ''}`}>
          {drawLeft != null && <span className="timer-bar" style={{ width: `${Math.min(100, (drawLeft / Math.max(1, kresli.roundSeconds)) * 100)}%` }} />}
            ⏱️ {drawLeft ?? kresli.roundSeconds} s · za {kresli.points}{' '}
            {bodWord(kresli.points)}
          </div>
          {kresli.isDrawer ? (
            <>
              <p className="center muted small">Kreslíš ty! Slovo je skryté — podrž ho, aby si ho videl/a.</p>
              <button
                type="button"
                className="kresli-secret-word"
                onPointerDown={() => setWordHeld(true)}
                onPointerUp={() => setWordHeld(false)}
                onPointerLeave={() => setWordHeld(false)}
              >
                <span className={wordHeld ? '' : 'blurred'}>{kresli.word?.toUpperCase()}</span>
                <span className="muted small"> {kresli.categoryLabel}</span>
              </button>
            </>
          ) : opposingTeam ? (
            <p className="center">
              Kreslí <strong>{kresli.drawerName}</strong> pre svoj tím — toto kolo háda len
              jeho tím. Ďalšie kolo kreslíte vy!
            </p>
          ) : (
            <p className="center">
              Kreslí <strong>{kresli.drawerName}</strong>
              {kresli.categoryLabel && <> · {kresli.categoryLabel}</>}
              {mask && (
                <>
                  {' '}· <span className="kresli-mask">{mask}</span>
                </>
              )}
            </p>
          )}

          {!opposingTeam && (
            <canvas
              ref={canvasRef}
              width={1000}
              height={1000}
              className={`kresli-paper ${kresli.isDrawer ? 'drawable' : ''}`}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            />
          )}

          {kresli.isDrawer && (
            <div className="kresli-tools">
              <div className="kresli-palette" role="group" aria-label="Farby">
                {KRESLI_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    aria-label={`Farba ${c}`}
                    className={`kresli-color ${!eraser && color === c ? 'active' : ''}`}
                    style={{ background: c }}
                    onClick={() => {
                      setColor(c)
                      setEraser(false)
                    }}
                  />
                ))}
                <button
                  type="button"
                  className={`btn small ${eraser ? 'primary' : 'ghost'}`}
                  onClick={() => setEraser((v) => !v)}
                >
                  🧽 Guma
                </button>
              </div>
              <div className="row center-row">
                {[5, 12].map((w) => (
                  <button
                    key={w}
                    type="button"
                    className={`pill ${width === w ? 'active' : ''}`}
                    aria-pressed={width === w}
                    onClick={() => setWidth(w)}
                  >
                    {w === 5 ? 'Tenká čiara' : 'Hrubá čiara'}
                  </button>
                ))}
                {confirmClear ? (
                  <>
                    <button type="button" className="btn danger small" onClick={clearAll}>
                      Naozaj vymazať všetko
                    </button>
                    <button type="button" className="btn ghost small" onClick={() => setConfirmClear(false)}>
                      Zrušiť
                    </button>
                  </>
                ) : (
                  <button type="button" className="btn ghost small" onClick={() => setConfirmClear(true)}>
                    🗑️ Vymazať všetko
                  </button>
                )}
              </div>
            </div>
          )}

          {!kresli.isDrawer && kresli.canGuess && (
            <div className="kresli-guess">
              <div className="row">
                <input
                  value={guessInput}
                  onChange={(e) => setGuessInput(e.target.value)}
                  placeholder="Napíš svoj tip…"
                  maxLength={40}
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  disabled={lockLeft > 0 || guessBusy}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void submitGuess()
                  }}
                />
                <button
                  type="button"
                  className="btn primary"
                  disabled={lockLeft > 0 || guessBusy || !guessInput.trim()}
                  onClick={() => void submitGuess()}
                >
                  {lockLeft > 0 ? `Počkaj ${lockLeft} s` : 'Tipnúť'}
                </button>
              </div>
              {guessFeedback && <p className="muted small">{guessFeedback}</p>}
            </div>
          )}
          {!kresli.isDrawer && !kresli.canGuess && !opposingTeam && (
            <p className="center muted small">Toto kolo len sleduješ.</p>
          )}
          {kresli.guesses.length > 0 && (
            <p className="muted small kresli-guesses">
              Tipy: {kresli.guesses.slice(-8).map((g) => `${g.name}: „${g.text}"`).join(' · ')}
            </p>
          )}
          {kresli.lockedNames.length > 0 && (
            <p className="muted small">⏳ Zákaz tipovania: {kresli.lockedNames.join(', ')}</p>
          )}
          {cancelUi}
        </>
      )}

      {kresli.phase === 'reveal' && (
        <div className="reveal-box kresli-reveal kresli-flip">
          {kresli.winnerName && <p className="confetti" aria-hidden="true">🎉 ✨ 🎊</p>}
          <p className="muted">Slovo bolo:</p>
          <p>
            <strong className="guess-word kresli-reveal-word">{kresli.word?.toUpperCase()}</strong>
          </p>
          <StrokeCanvas
            strokes={lastGallery?.strokes ?? strokesRef.current}
            className="kresli-paper kresli-paper-small"
          />
          <p>
            {kresli.winnerName ? (
              <>
                🎉 <strong>{kresli.winnerName}</strong> uhádol/la
                {kresli.lastSeconds != null ? ` za ${kresli.lastSeconds} s` : ''}! Kreslil/a{' '}
                {kresli.drawerName}.
              </>
            ) : (
              <>😂 Nikto neuhádol — kreslil/a {kresli.drawerName}.</>
            )}
          </p>
          {kresli.lastPoints.length > 0 && (
            <p className="muted">
              Body: {kresli.lastPoints.map((p) => `${p.name} +${p.points}`).join(' · ')}
            </p>
          )}
          {lastGallery && (
            <p>
              {funnyVoteBtn(lastGallery)}{' '}
              <span className="muted small">❤️ dobre nakreslené · 😂 vtipné</span>
            </p>
          )}
          {kresli.decisive && (
            <p className="kresli-decisive">
              ⚔️ Remíza na cieli — nasleduje rozhodujúce kolo kreslenia
              {kresli.tiedNames.length > 0 ? ` medzi: ${kresli.tiedNames.join(', ')}` : ''}.
            </p>
          )}
          {(kresli.isDrawer || isHost) && (
            <button
              type="button"
              className="btn primary big"
              disabled={acting}
              onClick={() => void onNext(false)}
            >
              Ďalšie kolo{revealLeft != null ? ` (${revealLeft} s)` : ''}
            </button>
          )}
          {!kresli.isDrawer && !isHost && (
            <p className="muted small">
              Ďalšie kolo sa spustí samo{revealLeft != null ? ` o ${revealLeft} s` : ''}…
            </p>
          )}
        </div>
      )}
    </section>
  )
}

/**
 * Režim 🦎 Chameleón — rozdanie, nápovedy, hlasovanie, obvinenie, odhalenie, finále.
 * Slovo vidia len ne-chameleóni (server ho chameleónovi vôbec nepošle);
 * obrazovka chameleóna vyzerá zvonku rovnako ako ostatné (D11).
 */
const HK_HAIR_HEX: Record<string, string> = {
  cierne: '#26221f',
  hnede: '#6b4226',
  blond: '#e8c15a',
  rysave: '#c85a1e',
  sive: '#b8bcc4',
  plesaty: '#9ca3af',
}

/** Parametrická SVG tvár postavy Hádaj kto z jej čŕt — žiadne externé
 *  obrázky. Vrstvy: tričko, dlhé vlasy vzadu, uši, hlava, črty tváre,
 *  brada/fúzy, vlasy vpredu, okuliare, pokrývka, tematický doplnok. */
function CharacterFace({
  character,
  theme,
  size = 72,
}: {
  character: game.HadajKtoCharacter
  theme: game.HadajKtoTheme
  size?: number
}) {
  const c = character
  const skin = c.skin === 'tmavsia' ? '#a9713f' : '#ffd9b3'
  const skinShade = c.skin === 'tmavsia' ? '#8f5c31' : '#f2c491'
  const hair = HK_HAIR_HEX[c.hairColor]
  const shirt = HADAJKTO_SHIRTS[theme][c.shirt]?.[0] ?? '#9333ea'
  const pointyEars = theme === 'rozpravka' && c.extra === 'c'
  return (
    <svg width={size} height={size * 1.1} viewBox="0 0 100 110" aria-hidden="true">
      {/* tričko / dres / odev */}
      <path d="M12 110 C14 90 30 80 50 80 C70 80 86 90 88 110 Z" fill={shirt} />
      <path d="M40 81 L50 92 L60 81 L56 79 L50 86 L44 79 Z" fill="rgba(0,0,0,0.18)" />
      {theme === 'sport' && c.extra === 'c' && (
        <text x="50" y="106" textAnchor="middle" fontSize="15" fontWeight="900" fill="#fff">
          10
        </text>
      )}
      {/* krk */}
      <rect x="44" y="66" width="12" height="16" rx="4" fill={skinShade} />
      {/* dlhé vlasy vzadu */}
      {c.hairLength === 'dlhe' && (
        <path
          d="M27 34 C22 58 24 82 29 94 L71 94 C76 82 78 58 73 34 C68 16 32 16 27 34 Z"
          fill={hair}
        />
      )}
      {/* uši (rozprávkové špicaté pri doplnku c) */}
      {pointyEars ? (
        <>
          <path d="M31 46 L16 36 L29 58 Z" fill={skin} />
          <path d="M69 46 L84 36 L71 58 Z" fill={skin} />
        </>
      ) : (
        <>
          <circle cx="29" cy="52" r="6" fill={skin} />
          <circle cx="71" cy="52" r="6" fill={skin} />
        </>
      )}
      {c.earrings && (
        <>
          <circle cx="29" cy="60" r="2.6" fill="#facc15" stroke="#b45309" strokeWidth="0.8" />
          <circle cx="71" cy="60" r="2.6" fill="#facc15" stroke="#b45309" strokeWidth="0.8" />
        </>
      )}
      {/* hlava */}
      <ellipse cx="50" cy="48" rx="21" ry="24" fill={skin} />
      {/* pehy */}
      {c.freckles && (
        <g fill="#c2703d">
          <circle cx="38" cy="56" r="1.3" />
          <circle cx="42" cy="58" r="1.1" />
          <circle cx="58" cy="58" r="1.1" />
          <circle cx="62" cy="56" r="1.3" />
          <circle cx="50" cy="57" r="1" />
        </g>
      )}
      {/* obočie a oči */}
      <path d="M37 44 q5 -3 9 0" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <path d="M54 44 q5 -3 9 0" stroke={hair} strokeWidth="2.4" fill="none" strokeLinecap="round" />
      <circle cx="42" cy="49" r="2.6" fill="#26221f" />
      <circle cx="58" cy="49" r="2.6" fill="#26221f" />
      {c.gender === 'zena' && (
        <g stroke="#26221f" strokeWidth="1.4" strokeLinecap="round">
          <path d="M38.5 46.5 l-2 -2" />
          <path d="M61.5 46.5 l2 -2" />
        </g>
      )}
      {/* nos */}
      <path d="M50 52 q2 4 0 6" stroke={skinShade} strokeWidth="2" fill="none" strokeLinecap="round" />
      {/* ústa: úsmev so zubami / bez */}
      {c.teeth ? (
        <g>
          <path d="M41 63 Q50 71 59 63 Q50 66 41 63 Z" fill="#fff" stroke="#9a3412" strokeWidth="1.4" />
          <path d="M46 64.6 L46 67 M50 65.2 L50 68 M54 64.6 L54 67" stroke="#d6d3d1" strokeWidth="1" />
        </g>
      ) : (
        <path d="M42 64 Q50 69 58 64" stroke="#9a3412" strokeWidth="2.4" fill="none" strokeLinecap="round" />
      )}
      {/* brada */}
      {c.beard && (
        <path
          d="M31 50 C31 70 39 80 50 80 C61 80 69 70 69 50 C65 62 59 67 50 67 C41 67 35 62 31 50 Z"
          fill={hair}
          opacity="0.92"
        />
      )}
      {/* fúzy */}
      {c.mustache && (
        <g fill={hair}>
          <ellipse cx="44" cy="61" rx="6" ry="2.8" transform="rotate(-12 44 61)" />
          <ellipse cx="56" cy="61" rx="6" ry="2.8" transform="rotate(12 56 61)" />
        </g>
      )}
      {/* vlasy vpredu / plešina */}
      {c.hairColor === 'plesaty' ? (
        <ellipse cx="43" cy="32" rx="7" ry="3.4" fill="#fff" opacity="0.45" transform="rotate(-18 43 32)" />
      ) : c.hairLength === 'dlhe' ? (
        <path
          d="M28 48 C26 28 37 19 50 19 C63 19 74 28 72 48 C70 36 63 30 50 30 C37 30 30 36 28 48 Z"
          fill={hair}
        />
      ) : (
        <path
          d="M29 45 C28 27 38 19 50 19 C62 19 72 27 71 45 C65 35 59 32 50 32 C41 32 35 35 29 45 Z"
          fill={hair}
        />
      )}
      {/* čelenka (šport, doplnok a) */}
      {theme === 'sport' && c.extra === 'a' && (
        <path d="M29 40 C34 31 66 31 71 40 L71 46 C64 38 36 38 29 46 Z" fill="#e11d48" />
      )}
      {/* okuliare */}
      {c.glasses && (
        <g fill="rgba(255,255,255,0.14)" stroke="#26221f" strokeWidth="2.4">
          <rect x="33" y="43" width="15" height="12" rx="4" />
          <rect x="52" y="43" width="15" height="12" rx="4" />
          <path d="M48 47 L52 47" fill="none" />
        </g>
      )}
      {/* pokrývka hlavy */}
      {c.hat === 'klobuk' && (
        <g>
          <ellipse cx="50" cy="31" rx="27" ry="6" fill="#57534e" />
          <path d="M36 31 C36 18 42 13 50 13 C58 13 64 18 64 31 Z" fill="#78716c" />
          <rect x="36" y="26" width="28" height="5" fill="#44403c" />
        </g>
      )}
      {c.hat === 'ciapka' && (
        <g>
          <path d="M30 36 C30 20 40 14 50 14 C60 14 70 20 70 36 Z" fill="#0ea5e9" />
          <rect x="29" y="33" width="42" height="7" rx="3.5" fill="#0369a1" />
          <circle cx="50" cy="12" r="5" fill="#f0f9ff" />
        </g>
      )}
      {c.hat === 'siltovka' && (
        <g>
          <path d="M31 36 C31 21 40 15 50 15 C60 15 69 21 69 36 Z" fill="#dc2626" />
          <ellipse cx="50" cy="38" rx="24" ry="5" fill="#991b1b" />
          <circle cx="50" cy="15" r="3" fill="#991b1b" />
        </g>
      )}
      {/* tematické doplnky */}
      {theme === 'krcma' && c.extra === 'a' && (
        <g fill="#c026d3">
          <path d="M50 84 L36 77 L36 91 Z" />
          <path d="M50 84 L64 77 L64 91 Z" />
          <circle cx="50" cy="84" r="3.4" fill="#86198f" />
        </g>
      )}
      {theme === 'krcma' && c.extra === 'b' && (
        <g>
          <path d="M36 78 Q50 86 64 78 L64 86 Q50 94 36 86 Z" fill="#f59e0b" />
          <path d="M58 86 L66 86 L64 102 L57 102 Z" fill="#d97706" />
        </g>
      )}
      {theme === 'krcma' && c.extra === 'c' && (
        <g fill="none" stroke="#facc15" strokeWidth="2.6">
          <path d="M38 80 Q50 94 62 80" />
          <circle cx="50" cy="91" r="3.4" fill="#facc15" stroke="#b45309" strokeWidth="1" />
        </g>
      )}
      {theme === 'sport' && c.extra === 'b' && (
        <g>
          <path d="M42 80 L50 96 L58 80" fill="none" stroke="#2563eb" strokeWidth="4" />
          <circle cx="50" cy="100" r="7" fill="#facc15" stroke="#b45309" strokeWidth="1.6" />
          <text x="50" y="104" textAnchor="middle" fontSize="9" fontWeight="900" fill="#92400e">
            1
          </text>
        </g>
      )}
      {theme === 'rozpravka' && c.extra === 'a' && (
        <g fill="#facc15" stroke="#b45309" strokeWidth="1.4">
          <path d="M34 26 L34 12 L43 20 L50 8 L57 20 L66 12 L66 26 Z" />
          <circle cx="50" cy="21" r="2.6" fill="#e11d48" stroke="none" />
        </g>
      )}
      {theme === 'rozpravka' && c.extra === 'b' && (
        <g fill="#ec4899">
          <ellipse cx="68" cy="30" rx="8" ry="5" transform="rotate(-28 68 30)" />
          <ellipse cx="76" cy="38" rx="8" ry="5" transform="rotate(38 76 38)" />
          <circle cx="71" cy="34" r="3.4" fill="#be185d" />
        </g>
      )}
      {theme === 'pirati' && c.extra === 'a' && (
        <g>
          <path d="M28 34 L72 52" stroke="#1c1917" strokeWidth="4" />
          <circle cx="62" cy="48" r="9" fill="#1c1917" />
          <circle cx="62" cy="48" r="3" fill="#44403c" />
        </g>
      )}
      {theme === 'pirati' && c.extra === 'b' && (
        <g>
          <ellipse cx="84" cy="76" rx="8" ry="12" fill="#16a34a" transform="rotate(14 84 76)" />
          <circle cx="80" cy="63" r="6.5" fill="#22c55e" />
          <path d="M74 63 L66 66 L74 70 Z" fill="#f59e0b" />
          <circle cx="79" cy="61" r="1.8" fill="#1c1917" />
          <path d="M88 86 L94 102 L86 100 Z" fill="#15803d" />
        </g>
      )}
      {theme === 'pirati' && c.extra === 'c' && (
        <g>
          <path d="M29 38 C29 20 40 13 50 13 C60 13 71 20 71 38 L64 34 C58 27 42 27 36 34 Z" fill="#dc2626" />
          <circle cx="42" cy="24" r="2.4" fill="#fecaca" />
          <circle cx="56" cy="20" r="2.4" fill="#fecaca" />
          <path d="M68 32 L78 46 L70 48 L64 36 Z" fill="#b91c1c" />
        </g>
      )}
    </svg>
  )
}

/** Maskot detektív s lupou (D2 A) — vlastné ploché SVG. */
function DetectiveSvg({ size = 84 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" aria-hidden="true">
      <path d="M28 120 C30 96 44 86 60 86 C76 86 90 96 92 120 Z" fill="#86198f" />
      <path d="M50 88 L60 102 L70 88 L64 85 L60 92 L56 85 Z" fill="#fdf4ff" />
      <ellipse cx="60" cy="58" rx="24" ry="26" fill="#ffd9b3" />
      <circle cx="51" cy="58" r="3" fill="#26221f" />
      <circle cx="69" cy="58" r="3" fill="#26221f" />
      <path d="M51 72 Q60 78 69 72" stroke="#9a3412" strokeWidth="3" fill="none" strokeLinecap="round" />
      <ellipse cx="60" cy="40" rx="34" ry="7" fill="#57534e" />
      <path d="M42 40 C42 24 50 17 60 17 C70 17 78 24 78 40 Z" fill="#78716c" />
      <rect x="42" y="34" width="36" height="6" fill="#c026d3" />
      <circle cx="88" cy="82" r="17" fill="rgba(165,243,252,0.45)" stroke="#164e63" strokeWidth="5" />
      <path d="M100 94 L112 108" stroke="#164e63" strokeWidth="8" strokeLinecap="round" />
      <path d="M80 74 q5 -5 11 -4" stroke="#fff" strokeWidth="4" fill="none" strokeLinecap="round" opacity="0.8" />
    </svg>
  )
}

/** Ukážka zostavy v lobby (brožúra 14. 12. 2026 bod 34) — skutočná
 *  zostava kola sa generuje nanovo pri štarte, toto je len náhľad sady. */
function HadajKtoRosterPreview({ theme }: { theme: game.HadajKtoTheme }) {
  const roster = useMemo(() => generateHadajKtoRoster(theme, `preview:${theme}`), [theme])
  return (
    <div className="hk-preview" aria-label="Ukážka zostavy postáv">
      {roster.map((c) => (
        <span key={c.id} className="hk-preview-face" title={c.name}>
          <CharacterFace character={c} theme={theme} size={40} />
        </span>
      ))}
    </div>
  )
}

/** Panel režimu 🕵️ Hádaj kto: tajný výber, doska 4×6 so sklápaním,
 *  ústne otázky (ÁNO/NIE ťuká odpovedajúci), hádanie, odhalenie, finále. */
function HadajKtoPanel({
  view,
  players,
  acting,
  isHost,
  gameId,
  myId,
  targetScore,
  onPick,
  onAnswer,
  onGuess,
  onNextRound,
  onReact,
  onRematch,
}: {
  view: game.HadajKtoView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  gameId: string
  myId: string
  targetScore?: number | null
  onPick: (characterId: string) => void
  onAnswer: (answer: boolean) => void
  onGuess: (characterId: string) => void
  onNextRound: (auto?: boolean) => Promise<string | null>
  onReact: (emoji: string) => void
  onRematch: () => void
}) {
  const [selectedPick, setSelectedPick] = useState<string | null>(null)
  const [guessMode, setGuessMode] = useState(false)
  const [guessConfirm, setGuessConfirm] = useState<game.HadajKtoCharacter | null>(null)
  const [traitsChar, setTraitsChar] = useState<game.HadajKtoCharacter | null>(null)
  const [myHeld, setMyHeld] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [reactionShown, setReactionShown] = useState(false)
  const longPressTimer = useRef<number | null>(null)
  const longPressedRef = useRef(false)

  // Sklopená doska je čisto lokálna (F3 A) — localStorage podľa hry,
  // rozdania kola a hráča; výpadok/refresh ju obnoví.
  const boardKey = `blizko-hadajkto-board-${gameId}-${view.roundSeq}-${myId}`
  const [flipped, setFlipped] = useState<Set<string>>(new Set())
  useEffect(() => {
    try {
      const raw = localStorage.getItem(boardKey)
      setFlipped(new Set(raw ? (JSON.parse(raw) as string[]) : []))
    } catch {
      setFlipped(new Set())
    }
    setSelectedPick(null)
    setGuessMode(false)
    setGuessConfirm(null)
    setTraitsChar(null)
    setMyHeld(false)
  }, [boardKey])

  const toggleFlipped = (id: string) => {
    playHadajKtoFlip()
    setFlipped((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      try {
        localStorage.setItem(boardKey, JSON.stringify([...next]))
      } catch {
        /* doska nesmie pokaziť hru */
      }
      return next
    })
  }

  // Poradie tvárí premiešané na každom telefóne inak (F2 B), ale stabilné
  // pre hráča počas kola — seed z hry, rozdania a id hráča.
  const orderedRoster = useMemo(() => {
    const arr = [...view.roster]
    let h = 2166136261
    const seedStr = `${gameId}:${view.roundSeq}:${myId}`
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i)
      h = Math.imul(h, 16777619)
    }
    let a = h >>> 0
    const rng = () => {
      a = (a + 0x6d2b79f5) >>> 0
      let t = a
      t = Math.imul(t ^ (t >>> 15), t | 1)
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1))
      ;[arr[i], arr[j]] = [arr[j], arr[i]]
    }
    return arr
  }, [view.roster, view.roundSeq, gameId, myId])

  // Vibrácia pri tvojom ťahu (F7 A).
  const prevTurnRef = useRef<boolean>(false)
  useEffect(() => {
    if (view.isMyTurn && !prevTurnRef.current) {
      try {
        if (typeof navigator.vibrate === 'function') navigator.vibrate(140)
      } catch {
        /* ignore */
      }
    }
    prevTurnRef.current = view.isMyTurn
  }, [view.isMyTurn, view.roundSeq])

  // Zvuky odhalenia/finále (sklápanie aj ÁNO/NIE sú ticho — D7 C, F6 C).
  const prevPhaseRef = useRef<string>(view.phase)
  useEffect(() => {
    const prev = prevPhaseRef.current
    if (prev !== view.phase) {
      if (view.phase === 'reveal') {
        if (view.iWonRound) playWinJingle()
        else playBuzzer()
      } else if (view.phase === 'finished' && !view.endedByLeave) {
        playFinale()
      }
    }
    prevPhaseRef.current = view.phase
  }, [view.phase, view.iWonRound, view.endedByLeave])

  // Emoji reakcia súpera (F11 A) — bublina na pár sekúnd.
  const reactionSeq = view.reaction?.seq ?? 0
  useEffect(() => {
    if (!reactionSeq) return
    setReactionShown(true)
    const t = window.setTimeout(() => setReactionShown(false), 2800)
    return () => window.clearTimeout(t)
  }, [reactionSeq])

  // Brožúra 14. 12. 2026 bod 14: ďalšie kolo samo za 5 s (spustí hostiteľ,
  // ťuknutie na tlačidlo ho preskočí hneď). Pri zlyhaní sa posun opakuje.
  const { msLeft: autoNextMs } = useAutoAdvance({
    active: view.phase === 'reveal' && isHost,
    key: `hadajkto-reveal:${view.roundSeq}`,
    delayMs: 5000,
    action: () => onNextRound(true),
  })
  const autoNext = Math.max(0, Math.ceil((autoNextMs ?? 0) / 1000))

  const myChar = view.roster.find((c) => c.id === view.myPickId) ?? null
  const oppChar = view.roster.find((c) => c.id === view.opponentPickId) ?? null
  const guessedChar = view.roster.find((c) => c.id === view.lastGuess?.characterId) ?? null
  const suspectsLeft = view.roster.length - flipped.size
  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)

  /** Ťuknutie = akcia podľa fázy; podržanie = črty textom (F12 A). */
  const cardHandlers = (c: game.HadajKtoCharacter, onTap: () => void) => ({
    onPointerDown: () => {
      longPressedRef.current = false
      if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
      longPressTimer.current = window.setTimeout(() => {
        longPressedRef.current = true
        setTraitsChar(c)
      }, 450)
    },
    onPointerUp: () => {
      if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
      if (!longPressedRef.current) onTap()
    },
    onPointerLeave: () => {
      if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
    },
    onPointerCancel: () => {
      if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
    },
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
  })

  const renderCard = (c: game.HadajKtoCharacter, onTap: () => void, extraCls = '') => {
    const isFlipped = view.phase === 'playing' && flipped.has(c.id)
    return (
      <button
        key={c.id}
        type="button"
        className={`hk-card ${isFlipped ? 'flipped' : ''} ${extraCls}`}
        aria-label={isFlipped ? `${c.name} (sklopená)` : c.name}
        {...cardHandlers(c, onTap)}
      >
        <span className="hk-card-inner">
          <span className="hk-card-front">
            <CharacterFace character={c} theme={view.theme} size={84} />
            <span className="hk-card-name">{c.name}</span>
          </span>
          <span className="hk-card-back" aria-hidden="true">
            ?
          </span>
        </span>
      </button>
    )
  }

  const reactionsUi = (
    <div className="hk-reactions" role="group" aria-label="Emoji reakcie">
      {game.REACTION_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          className="hk-reaction-btn"
          disabled={acting}
          onClick={() => onReact(emoji)}
        >
          {emoji}
        </button>
      ))}
    </div>
  )

  const reactionBubble = reactionShown && view.reaction && (
    <div className="hk-reaction-bubble" role="status">
      <span className="hk-reaction-emoji">{view.reaction.emoji}</span>
      <span>{view.reaction.mine ? 'Ty' : view.reaction.byName}</span>
    </div>
  )

  const traitsModal = traitsChar && (
    <div className="bug-overlay" role="dialog" aria-label={`Črty — ${traitsChar.name}`}>
      <div className="card hk-traits-modal">
        <CharacterFace character={traitsChar} theme={view.theme} size={120} />
        <h2>{traitsChar.name}</h2>
        <p>{describeHadajKtoCharacter(traitsChar, view.theme)}</p>
        <button type="button" className="btn primary big" onClick={() => setTraitsChar(null)}>
          Zavrieť
        </button>
      </div>
    </div>
  )

  /** Zdieľanie výsledku zápasu ako obrázok (F8 A). */
  const shareAsImage = async () => {
    if (sharing) return
    setSharing(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 1000
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const grad = ctx.createLinearGradient(0, 0, 0, 1000)
      grad.addColorStop(0, '#86198f')
      grad.addColorStop(1, '#e879f9')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 800, 1000)
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.font = 'bold 64px sans-serif'
      ctx.fillText('🕵️ Hádaj kto', 400, 110)
      ctx.font = 'bold 44px sans-serif'
      ctx.fillText(
        view.matchWinnerName ? `🏆 ${view.matchWinnerName}` : 'Zápas skončil',
        400,
        190,
      )
      ctx.font = '36px sans-serif'
      sorted.forEach((p, i) => {
        ctx.fillText(
          `${i + 1}. ${p.name} — ${p.totalPoints} ${pointsLabel(p.totalPoints)}`,
          400,
          280 + i * 56,
        )
      })
      if (view.stats) {
        ctx.font = '30px sans-serif'
        ctx.fillText(
          `Priemerne ${String(view.stats.avgQuestionsPerRound).replace('.', ',')} otázok na kolo`,
          400,
          430,
        )
        if (view.stats.fastestRound) {
          ctx.fillText(
            `Najrýchlejšie kolo: ${view.stats.fastestRound.winnerName} (${view.stats.fastestRound.questions} ${skPlural(view.stats.fastestRound.questions, 'otázka', 'otázky', 'otázok')})`,
            400,
            480,
          )
        }
      }
      ctx.font = 'bold 36px sans-serif'
      ctx.fillText('Hrali sme na blizko.win', 400, 920)
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) return
      const file = new File([blob], 'hadaj-kto-vysledky.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Hádaj kto — výsledok zápasu' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'hadaj-kto-vysledky.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      /* zdieľanie je len doplnok */
    } finally {
      setSharing(false)
    }
  }

  // Finále zápasu (F8 A + odveta F9 A).
  if (view.phase === 'finished') {
    return (
      <section className="card hk-finale">
        {reactionBubble}
        <div className="hk-mascot" aria-hidden="true">
          <MascotImg mode="hadajkto" size={110} />
        </div>
        <h2>
          {view.endedByLeave
            ? 'Zápas sa skončil odchodom'
            : view.matchWinnerName
              ? `👑 Zápas vyhráva ${view.matchWinnerName}!`
              : 'Zápas skončil remízou'}
        </h2>
        {view.endedByLeave && (
          <p className="muted">
            {view.leftName ?? 'Súper'} odišiel/a — {view.roundWinnerName ?? 'zostávajúci'} vyhral/a
            len aktuálne kolo, celkový víťaz zápasu nie je.
          </p>
        )}
        {(myChar || oppChar) && (
          <div className="hk-reveal-faces">
            {myChar && (
              <figure className="hk-reveal-figure">
                <CharacterFace character={myChar} theme={view.theme} size={96} />
                <figcaption>
                  Ty si bol/a <strong>{myChar.name}</strong>
                </figcaption>
              </figure>
            )}
            {oppChar && (
              <figure className="hk-reveal-figure">
                <CharacterFace character={oppChar} theme={view.theme} size={96} />
                <figcaption>
                  {view.opponentName ?? 'Súper'} bol/a <strong>{oppChar.name}</strong>
                </figcaption>
              </figure>
            )}
          </div>
        )}
        {view.stats && (
          <div className="hk-stats">
            <p>
              🎤 Priemerný počet otázok na kolo:{' '}
              <strong>{String(view.stats.avgQuestionsPerRound).replace('.', ',')}</strong>
              {view.stats.avgQuestions.length > 0 &&
                ` (${view.stats.avgQuestions
                  .map((a) => `${a.name} ${String(a.avg).replace('.', ',')}`)
                  .join(' · ')})`}
            </p>
            {view.stats.fastestRound && (
              <p>
                ⚡ Najrýchlejšie kolo: <strong>{view.stats.fastestRound.winnerName}</strong> —
                kolo {view.stats.fastestRound.round} len {view.stats.fastestRound.questions}{' '}
                {skPlural(view.stats.fastestRound.questions, 'otázka', 'otázky', 'otázok')}
                .
              </p>
            )}
            {view.stats.roundsWon.length > 0 && (
              <p>
                🏅 Vyhraté kolá:{' '}
                <strong>{view.stats.roundsWon.map((r) => `${r.name} ${r.count}`).join(' · ')}</strong>
              </p>
            )}
            {view.stats.winStreak && (
              <p>
                🔥 Najdlhšia séria výhier: <strong>{view.stats.winStreak.name}</strong> —{' '}
                {view.stats.winStreak.count} {skPlural(view.stats.winStreak.count, 'kolo', 'kolá', 'kôl')} v rade.
              </p>
            )}
            {view.stats.fewestQuestions && (
              <p>
                🎯 Najmenej otázok na uhádnutie: <strong>{view.stats.fewestQuestions.name}</strong>{' '}
                — len {view.stats.fewestQuestions.questions}{' '}
                {skPlural(view.stats.fewestQuestions.questions, 'otázka', 'otázky', 'otázok')}.
              </p>
            )}
            <p className="muted small">Odohraných kôl: {view.stats.rounds}</p>
          </div>
        )}
        <button
          type="button"
          className="btn primary big"
          disabled={sharing}
          onClick={() => void shareAsImage()}
        >
          {sharing ? 'Pripravujem…' : '📤 Zdieľať výsledok ako obrázok'}
        </button>
        {!view.endedByLeave &&
          (isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={onRematch}>
              🔄 Odveta — rovnaká dvojica
            </button>
          ) : (
            <p className="muted">Odveta spustí hostiteľ.</p>
          ))}
        {reactionsUi}
        {traitsModal}
      </section>
    )
  }

  return (
    <section className="card hk-panel">
      {reactionBubble}
      <h2 className="hk-title">
        <span className="hk-detective-bob" aria-hidden="true">
          <MascotImg mode="hadajkto" size={46} />
        </span>{' '}
        Hádaj kto · {view.round}. kolo
      </h2>
      <p className="muted small hk-theme-label">{game.HADAJKTO_THEME_LABELS[view.theme]}</p>
      {/* Pretek bodov k cieľu (brožúra 14. 12. 2026 bod 3). */}
      <div className="hk-race" aria-label="Pretek bodov">
        {sorted.map((pl) => (
          <div key={pl.id} className="hk-race-row">
            <span className="hk-race-name">{pl.name}</span>
            <span className="hk-race-track">
              <span
                className="hk-race-fill"
                style={{ width: `${Math.min(100, (pl.totalPoints / Math.max(1, targetScore ?? 10)) * 100)}%` }}
              />
            </span>
            <span className="hk-race-score">{pl.totalPoints}/{targetScore ?? 10} 🏁</span>
          </div>
        ))}
      </div>

      {/* Moja tajná postava pripnutá hore, rozmazaná (D5 A). */}
      {myChar && view.phase !== 'picking' && (
        <div
          className="hk-my-char"
          role="button"
          aria-label="Moja tajná postava — podrž, aby si ju videl"
          onPointerDown={() => setMyHeld(true)}
          onPointerUp={() => setMyHeld(false)}
          onPointerLeave={() => setMyHeld(false)}
          onPointerCancel={() => setMyHeld(false)}
          onContextMenu={(e) => e.preventDefault()}
        >
          <span className={myHeld ? '' : 'hk-blurred'}>
            <CharacterFace character={myChar} theme={view.theme} size={44} />
          </span>
          <span className="hk-my-char-text">
            Tvoja tajná postava:{' '}
            <strong className={myHeld ? '' : 'hk-blurred'}>{myChar.name}</strong>
            {!myHeld && <span className="muted small"> (podrž, aby si ju videl)</span>}
          </span>
        </div>
      )}

      {view.phase === 'picking' && (
        <>
          {view.myPickId ? (
            <div className="hk-waiting">
              {myChar && <CharacterFace character={myChar} theme={view.theme} size={110} />}
              <p>
                Tvoja postava je <strong>{myChar?.name}</strong> — nikomu ju neukazuj!
              </p>
              <p className="muted">
                {view.opponentPicked
                  ? 'Obaja máte vybrané — kolo sa rozbieha…'
                  : `Súper ${view.opponentName ?? ''} si ešte vyberá postavu…`}
              </p>
            </div>
          ) : (
            <>
              <p className="hk-instruction">
                Vyber si tajnú postavu — súper ju musí uhádnuť. Ťuknutím vyberieš, podržaním
                uvidíš črty.
              </p>
              <div className="hk-board">
                {orderedRoster.map((c) =>
                  renderCard(
                    c,
                    () => setSelectedPick(c.id),
                    selectedPick === c.id ? 'selected' : '',
                  ),
                )}
              </div>
              <div className="row hk-actions">
                <button
                  type="button"
                  className="btn ghost big"
                  disabled={acting}
                  onClick={() =>
                    setSelectedPick(
                      orderedRoster[Math.floor(Math.random() * orderedRoster.length)]?.id ?? null,
                    )
                  }
                >
                  🎲 Náhodná
                </button>
                <button
                  type="button"
                  className="btn primary big"
                  disabled={acting || !selectedPick}
                  onClick={() => selectedPick && onPick(selectedPick)}
                >
                  Toto je moja postava
                </button>
              </div>
            </>
          )}
        </>
      )}

      {view.phase === 'playing' && (
        <>
          <div className={`hk-turn ${view.isMyTurn ? 'mine' : ''}`} role="status">
            {view.isMyTurn ? (
              <>🎤 Pýtaš sa ty — polož ústne jednu áno/nie otázku.</>
            ) : (
              <>🎤 Pýta sa {view.turnName ?? 'súper'}…</>
            )}
            <span className="hk-suspects">Ostáva ti {suspectsLeft} podozrivých</span>
          </div>
          <div className="hk-board">
            {orderedRoster.map((c) =>
              renderCard(c, () => {
                if (guessMode) setGuessConfirm(c)
                else toggleFlipped(c.id)
              }),
            )}
          </div>
          <p className="muted small hk-hint">
            Ťuknutím sklopíš/vrátiš kartu na svojej doske, podržaním uvidíš črty. Súper tvoju
            dosku nevidí.
          </p>
          {flipped.size > 0 && (
            <button
              type="button"
              className="btn ghost small hk-unflip-all"
              onClick={() => {
                playHadajKtoFlip()
                setFlipped(new Set())
                try { localStorage.removeItem(boardKey) } catch { /* ignore */ }
              }}
            >
              ↩️ Vrátiť všetky karty ({flipped.size})
            </button>
          )}
          {view.isMyTurn ? (
            guessMode ? (
              <div className="hk-guess-banner">
                <p>
                  <strong>Hádam!</strong> Ťukni na postavu, o ktorej si myslíš, že je súperova.
                  Nesprávne hádanie = prehra kola!
                </p>
                <button type="button" className="btn ghost" onClick={() => setGuessMode(false)}>
                  Zrušiť hádanie
                </button>
              </div>
            ) : (
              <button
                type="button"
                className="btn primary big"
                disabled={acting}
                onClick={() => setGuessMode(true)}
              >
                🔍 Hádam!
              </button>
            )
          ) : (
            <div className="hk-answer">
              <p className="muted">
                Súper sa pýta ústne — odpovedz nahlas a ťukni:
              </p>
              <div className="row hk-answer-row">
                <button
                  type="button"
                  className="btn hk-yes big"
                  disabled={acting}
                  onClick={() => { playHadajKtoYes(); onAnswer(true) }}
                >
                  ÁNO
                </button>
                <button
                  type="button"
                  className="btn hk-no big"
                  disabled={acting}
                  onClick={() => { playHadajKtoNo(); onAnswer(false) }}
                >
                  NIE
                </button>
              </div>
            </div>
          )}
        </>
      )}

      {view.phase === 'reveal' && (
        <div className="hk-reveal">
          <p className="confetti" aria-hidden="true">
            {view.iWonRound ? '🎉 ✨ 🎊' : '🕵️ 🔍'}
          </p>
          <h3>
            {view.iWonRound
              ? 'Vyhrávaš kolo! 🎉'
              : `${view.roundWinnerName ?? 'Súper'} vyhráva kolo.`}
          </h3>
          {view.lastGuess && guessedChar && (
            <p className="muted">
              {view.lastGuess.correct
                ? `${view.lastGuess.byName} správne uhádol/la postavu ${guessedChar.name}.`
                : `${view.lastGuess.byName} hádal/a ${guessedChar.name} — nesprávne, kolo prehráva.`}
            </p>
          )}
          {/* Lupa priblíži víťaznú tvár (D6 B). */}
          <div className="hk-reveal-faces">
            {myChar && (
              <figure
                className={`hk-reveal-figure ${view.iWonRound ? 'hk-winner-zoom' : ''}`}
              >
                <span className="hk-face-wrap">
                  <CharacterFace character={myChar} theme={view.theme} size={104} />
                  {view.iWonRound && <span className="hk-magnifier" aria-hidden="true">🔍</span>}
                </span>
                <figcaption>
                  Ty si bol/a <strong>{myChar.name}</strong>
                </figcaption>
              </figure>
            )}
            {oppChar && (
              <figure
                className={`hk-reveal-figure ${view.iWonRound === false ? 'hk-winner-zoom' : ''}`}
              >
                <span className="hk-face-wrap">
                  <CharacterFace character={oppChar} theme={view.theme} size={104} />
                  {view.iWonRound === false && (
                    <span className="hk-magnifier" aria-hidden="true">🔍</span>
                  )}
                </span>
                <figcaption>
                  {view.opponentName ?? 'Súper'} bol/a <strong>{oppChar.name}</strong>
                </figcaption>
              </figure>
            )}
          </div>
          {view.lastPoints.length > 0 && (
            <p>
              Body: {view.lastPoints.map((p) => `${p.name} +${p.points}`).join(' · ')}
              {view.lastPoints.some((p) => p.points > 1) &&
                ' (vrátane bonusu za rýchle uhádnutie)'}
            </p>
          )}
          <p className="muted">
            Skóre: {sorted.map((p) => `${p.name} ${p.totalPoints}`).join(' · ')}
          </p>
          <button type="button" className="btn primary big" disabled={acting} onClick={() => void onNextRound()}>
            Ďalšie kolo{isHost ? ` (samo za ${autoNext} s)` : ''}
          </button>
          <p className="muted small">Ďalšie kolo začína porazený, s novou zostavou postáv.</p>
        </div>
      )}

      {reactionsUi}
      {traitsModal}

      {guessConfirm && (
        <div className="bug-overlay" role="dialog" aria-label="Potvrdenie hádania">
          <div className="card hk-traits-modal">
            <CharacterFace character={guessConfirm} theme={view.theme} size={120} />
            <h2>Hádam, že si {guessConfirm.name}. Naozaj?</h2>
            <p className="muted">
              Ak sa mýliš, okamžite prehrávaš kolo a bod má súper.
            </p>
            <div className="row">
              <button
                type="button"
                className="btn primary big"
                disabled={acting}
                onClick={() => {
                  const id = guessConfirm.id
                  setGuessConfirm(null)
                  setGuessMode(false)
                  onGuess(id)
                }}
              >
                Áno, hádam
              </button>
              <button type="button" className="btn ghost big" onClick={() => setGuessConfirm(null)}>
                Zrušiť
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

function ChameleonPanel({
  chameleon,
  players,
  acting,
  isHost,
  onNextClue,
  onStartVoting,
  onVote,
  onGuess,
  onContinue,
  onNextRound,
  onCancelRound,
}: {
  chameleon: ChameleonView
  players: PlayerView[]
  acting: boolean
  isHost: boolean
  onNextClue: (auto?: boolean) => Promise<string | null>
  onStartVoting: () => void
  onVote: (playerId: string) => void
  onGuess: (word: string) => void
  onContinue: () => void
  onNextRound: (auto?: boolean) => Promise<string | null>
  onCancelRound: () => void
}) {
  // Karta je od začiatku kola rozmazaná pre všetkých a odkryje sa len
  // počas podržania (Daniel 11. 12. 2026). Držanie je viazané na konkrétne
  // kolo/slovo, takže nové kolo sa nemôže ani na okamih ukázať odkryté,
  // aj keby hráč držal prst na karte pri jeho začiatku.
  const cardKey = `${chameleon.round}:${chameleon.clueRound}:${chameleon.word ?? ''}:${chameleon.isChameleon ? 'c' : 'p'}`
  const [heldCardKey, setHeldCardKey] = useState<string | null>(null)
  const wordHeld = heldCardKey === cardKey
  const setWordHeld = (held: boolean) => setHeldCardKey(held ? cardKey : null)
  const [confirmNext, setConfirmNext] = useState(false)
  const [confirmVote, setConfirmVote] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [guessConfirm, setGuessConfirm] = useState(false)
  const [guessInput, setGuessInput] = useState('')
  const [sharing, setSharing] = useState(false)
  const [flippedVote, setFlippedVote] = useState<string | null>(null)
  const [timerLeft, setTimerLeft] = useState<number | null>(null)
  useEffect(() => {
    setWordHeld(false)
    setConfirmNext(false)
    setConfirmVote(false)
    setConfirmCancel(false)
    setGuessConfirm(false)
    setGuessInput('')
    setFlippedVote(null)
  }, [chameleon.round, chameleon.phase, chameleon.clueRound, chameleon.caughtNames.length])
  useEffect(() => {
    setWordHeld(false)
  }, [chameleon.word])
  // Brožúra 14. 12. 2026: ďalšie kolo samo za 5 s (hostiteľ), časovače.
  // Pri zlyhaní sa posun opakuje, kým fáza ostáva reveal.
  const { msLeft: autoNextMs } = useAutoAdvance({
    active: chameleon.phase === 'reveal' && isHost,
    key: `chameleon-reveal:${chameleon.round}`,
    delayMs: 5000,
    action: () => onNextRound(true),
  })
  const autoNext = Math.max(0, Math.ceil((autoNextMs ?? 0) / 1000))
  const timerTotal = chameleon.phase === 'clues' ? chameleon.clueSeconds : chameleon.phase === 'voting' ? chameleon.voteSeconds : 0
  useEffect(() => {
    if (!timerTotal) { setTimerLeft(null); return }
    setTimerLeft(timerTotal)
    const iv = setInterval(() => setTimerLeft((s) => (s == null ? s : Math.max(0, s - 1))), 1000)
    return () => clearInterval(iv)
  }, [timerTotal, chameleon.phase, chameleon.clueIdx, chameleon.clueRound, chameleon.round])
  // Po uplynutí času nápovedy posun opakujeme, kým sa nepodarí.
  useAutoAdvance({
    active:
      chameleon.phase === 'clues' &&
      isHost &&
      chameleon.clueSeconds > 0 &&
      chameleon.clueIdx < chameleon.clueOrderNames.length,
    key: `chameleon-clue:${chameleon.round}:${chameleon.clueRound}:${chameleon.clueIdx}`,
    delayMs: chameleon.clueSeconds * 1000,
    action: () => onNextClue(true),
  })

  // Anulovanie kola hostiteľom vo všetkých fázach vrátane hlasovania (K1).
  const cancelRoundUi = isHost ? (
    confirmCancel ? (
      <div className="judge-box">
        <p>
          <strong>Naozaj anulovať kolo?</strong> Kolo sa zruší bez bodov a rozdá sa nové
          slovo aj chameleón.
        </p>
        <div className="row">
          <button
            type="button"
            className="btn danger small"
            disabled={acting}
            onClick={() => {
              setConfirmCancel(false)
              onCancelRound()
            }}
          >
            Áno, anulovať
          </button>
          <button type="button" className="btn ghost small" onClick={() => setConfirmCancel(false)}>
            Zrušiť
          </button>
        </div>
      </div>
    ) : (
      <button type="button" className="link-btn danger-text" onClick={() => setConfirmCancel(true)}>
        Anulovať kolo
      </button>
    )
  ) : null

  const sorted = [...players].sort((a, b) => b.totalPoints - a.totalPoints)
  const maxPts = sorted.length > 0 ? sorted[0].totalPoints : 0
  const winners = sorted.filter((p) => p.totalPoints === maxPts && maxPts > 0)

  /** Zdieľanie výsledku večera ako obrázok (D12) — kresba na canvas. */
  const shareAsImage = async () => {
    if (sharing) return
    setSharing(true)
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 800
      canvas.height = 1000
      const ctx = canvas.getContext('2d')
      if (!ctx) return
      const grad = ctx.createLinearGradient(0, 0, 0, 1000)
      grad.addColorStop(0, '#14532d')
      grad.addColorStop(1, '#22c55e')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, 800, 1000)
      ctx.fillStyle = '#fff'
      ctx.textAlign = 'center'
      ctx.font = 'bold 64px sans-serif'
      ctx.fillText('🦎 Chameleón', 400, 110)
      ctx.font = 'bold 44px sans-serif'
      ctx.fillText(
        winners.length === 1
          ? `🏆 ${winners[0].name}`
          : winners.length > 1
            ? `🏆 ${winners.map((w) => w.name).join(' a ')}`
            : '🏆 Večer skončil',
        400,
        190,
      )
      ctx.font = '32px sans-serif'
      sorted.forEach((p, i) => {
        ctx.fillText(`${i + 1}. ${p.name} — ${p.totalPoints} ${bodWord(p.totalPoints)}`, 400, 280 + i * 52)
      })
      if (chameleon.bestSurvivorName) {
        ctx.fillText(`Najlepší chameleón večera: ${chameleon.bestSurvivorName}`, 400, 320 + sorted.length * 52)
      }
      ctx.font = 'bold 36px sans-serif'
      ctx.fillText('Hrali sme na blizko.win', 400, 920)
      const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'))
      if (!blob) return
      const file = new File([blob], 'chameleon-vysledky.png', { type: 'image/png' })
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], title: 'Chameleón — výsledky večera' })
      } else {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = 'chameleon-vysledky.png'
        a.click()
        URL.revokeObjectURL(url)
      }
    } catch {
      /* zdieľanie je len doplnok */
    } finally {
      setSharing(false)
    }
  }

  // Finále (D12): víťaz s veľkým chameleónom a korunou, poradie, najlepší chameleón, zdieľanie.
  if (chameleon.phase === 'finished') {
    return (
      <section className="card chameleon-finale">
        <div className="newgame-mascot mascot-bounce" aria-hidden="true">
          <MascotImg mode="chameleon" size={120} />
        </div>
        <h2>
          👑{' '}
          {winners.length === 1
            ? `Večer vyhráva ${winners[0].name}!`
            : winners.length > 1
              ? `Remíza na vrchole: ${winners.map((w) => w.name).join(' a ')} — dvaja víťazi!`
              : 'Večer skončil'}
        </h2>
        {chameleon.word && (
          <div className="reveal-box chameleon-reveal">
            <p>
              Posledné kolo — slovo bolo:{' '}
              <strong className="guess-word">{chameleon.word.toUpperCase()}</strong>
            </p>
            {chameleon.chameleonNames.length > 0 && (
              <p>
                Chameleón {chameleon.chameleonNames.length > 1 ? 'boli' : 'bol'}:{' '}
                <strong>{chameleon.chameleonNames.join(', ')}</strong>
                {chameleon.chameleonWon != null &&
                  (chameleon.chameleonWon
                    ? ' — chameleón vyhral kolo.'
                    : ' — partia ho odhalila.')}
              </p>
            )}
            {chameleon.lastPoints.length > 0 && (
              <p className="muted">
                Body z posledného kola:{' '}
                {chameleon.lastPoints.map((p) => `${p.name} +${p.points}`).join(' · ')}
              </p>
            )}
          </div>
        )}
        {chameleon.bestSurvivorName ? (
          <p className="muted">
            🦎 Najlepší chameleón večera: <strong>{chameleon.bestSurvivorName}</strong> — prežil{' '}
            {chameleon.bestSurvivorRounds}{' '}
            {chameleon.bestSurvivorRounds === 1 ? 'kolo' : chameleon.bestSurvivorRounds >= 2 && chameleon.bestSurvivorRounds <= 4 ? 'kolá' : 'kôl'}{' '}
            (neodhalený, alebo po chytení uhádol slovo).
          </p>
        ) : (
          <p className="muted">
            🦎 Najlepší chameleón večera: zatiaľ nikto — žiadny chameleón neprežil kolo
            neodhalený ani po chytení neuhádol slovo.
          </p>
        )}
        <div className="cham-podium">
          {sorted.slice(0, 3).map((pl, i) => (
            <div key={pl.id} className={`cham-podium-step step-${i + 1}`}>
              <span>{['🥇','🥈','🥉'][i]}</span><strong>{pl.name}</strong><span>{pl.totalPoints} b</span>
            </div>
          ))}
        </div>
        {chameleon.detectiveName && <p className="muted">🕵️ Detektív večera: <strong>{chameleon.detectiveName}</strong> — {chameleon.detectiveCount}× správne označil/a chameleóna.</p>}
        <button type="button" className="btn primary big" disabled={sharing} onClick={() => void shareAsImage()}>
          {sharing ? 'Pripravujem…' : '📤 Zdieľať výsledok ako obrázok'}
        </button>
      </section>
    )
  }

  return (
    <section className="card chameleon-panel">
      <h2>
        🦎 Chameleón · {chameleon.round}. kolo
        {chameleon.chameleonCount > 1 ? ' · 2 chameleóni' : ''}
      </h2>
      {timerLeft != null && timerTotal > 0 && (
        <p className={`cham-timer${timerLeft <= 5 ? ' low' : ''}`} aria-label={`Zostáva ${timerLeft} ${sekundaWord(timerLeft)}`}>⏱️ {timerLeft} s</p>
      )}

      {chameleon.phase === 'clues' && (
        <>
          {/* Rovnaká obrazovka pre všetkých (D11) — rozdiel je len v obsahu karty. */}
          <div className="tongue-anim" aria-hidden="true">
            <span className="tongue-cham">🦎</span>
            <span className="tongue-line" />
            <span className="tongue-fly">🪰</span>
          </div>
          {/* Diskrétna karta rovnaká pre všetkých (11. 12. 2026): chameleón
              nesmie byť rozoznateľný od ostatných ani cez stôl — žiadny
              červený baner. Kategóriu vidia všetci rovnako, obsah karty je
              rozmazaný a odkryje sa podržaním ako tajné slovo. */}
          <div className="chameleon-word-card">
            <p className="muted">Kategória: {chameleon.categoryLabel}</p>
            <p
              className={`big-code guess-word guess-word-hold${wordHeld ? '' : ' blurred'}`}
              onPointerDown={() => setWordHeld(true)}
              onPointerUp={() => setWordHeld(false)}
              onPointerLeave={() => setWordHeld(false)}
              onPointerCancel={() => setWordHeld(false)}
              onContextMenu={(e) => e.preventDefault()}
            >
              {chameleon.isChameleon ? (wordHeld ? 'Si chameleón' : 'chameleón') : chameleon.word}
            </p>
            {!wordHeld ? (
              <p className="muted small">👆 Podrž slovo, aby si ho videl — nikomu ho neukazuj.</p>
            ) : (
              <p className="muted small">
                {chameleon.isChameleon
                  ? 'Slovo nevidíš, len kategóriu. Tip: povedz všeobecné slovo z kategórie a počúvaj ostatných.'
                  : 'Nikomu ho neukazuj.'}
              </p>
            )}
          </div>
          <h3>
            Povedz jedno slovo, ktoré ti napadne k tajnému slovu
            {chameleon.clueRound === 2 ? ' (2. kolo nápoved po remíze)' : ''}
          </h3>
          <ul className="clue-order">
            {chameleon.clueOrderNames.map((n, i) => (
              <li key={`${n}-${i}`} className={i === chameleon.clueIdx ? 'clue-turn' : i < chameleon.clueIdx ? 'clue-done' : ''}>
                <span>
                  {i < chameleon.clueIdx ? '✓ ' : ''}
                  {n}
                </span>
                {i === chameleon.clueIdx && <span className="badge">na rade</span>}
              </li>
            ))}
          </ul>
          {chameleon.botClues.length > 0 && (
            <p className="muted">
              {chameleon.botClues.map((c, i) => (
                <span key={i}>
                  🤖 {c.name} povedal/a: <strong>{c.word}</strong>
                  {i < chameleon.botClues.length - 1 ? ' · ' : ''}
                </span>
              ))}
            </p>
          )}
          <div className="row">
            {chameleon.clueTurnName != null &&
            players.find((p) => p.isMe)?.name === chameleon.clueTurnName ? (
              <button type="button" className="btn small" disabled={acting} onClick={() => void onNextClue()}>
                Povedal som — ďalšia nápoveda ➡️
              </button>
            ) : confirmNext ? (
              <>
                <button
                  type="button"
                  className="btn primary small"
                  disabled={acting}
                  onClick={() => {
                    setConfirmNext(false)
                    void onNextClue()
                  }}
                >
                  Áno, ďalšia nápoveda
                </button>
                <button type="button" className="btn ghost small" onClick={() => setConfirmNext(false)}>
                  Zrušiť
                </button>
              </>
            ) : (
              <button type="button" className="btn small" disabled={acting} onClick={() => setConfirmNext(true)}>
                Ďalšia nápoveda ➡️
              </button>
            )}
            {confirmVote ? (
              <>
                <button
                  type="button"
                  className="btn primary small"
                  disabled={acting}
                  onClick={() => {
                    setConfirmVote(false)
                    onStartVoting()
                  }}
                >
                  Áno, hlasovať
                </button>
                <button type="button" className="btn ghost small" onClick={() => setConfirmVote(false)}>
                  Zrušiť
                </button>
              </>
            ) : (
              <button type="button" className="btn small" disabled={acting} onClick={() => setConfirmVote(true)}>
                🗳️ Hlasovať
              </button>
            )}
          </div>
          {cancelRoundUi}
        </>
      )}

      {chameleon.phase === 'voting' && (
        <>
          <h3>Kto je chameleón?</h3>
          <p className="muted">
            Hlasy sú tajné do konca. Odhlasovalo {chameleon.votedCount} z {chameleon.votersCount}{' '}
            hráčov.
          </p>
          {chameleon.iVoted ? (
            <p className="muted">✓ Tvoj hlas je odovzdaný — čaká sa na ostatných…</p>
          ) : chameleon.iAmCaught ? (
            <p className="muted">
              Už si chytený — v tomto hlasovaní nehlasuješ, čaká sa na ostatných…
            </p>
          ) : (
            <ul className="vote-list">
              {players
                .filter((p) => !p.isMe && !chameleon.caughtNames.includes(p.name))
                .map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      className={`btn big vote-btn${flippedVote === p.id ? ' vote-flip' : ''}`}
                      disabled={acting}
                      onClick={() => { if (flippedVote) return; setFlippedVote(p.id); playChameleonClick(); setTimeout(() => onVote(p.id), 450) }}
                    >
                      {flippedVote === p.id ? '🗳️ Hlas odovzdaný' : p.name}
                    </button>
                  </li>
                ))}
            </ul>
          )}
          {chameleon.caughtNames.length > 0 && (
            <p className="muted small">
              Už chytený: {chameleon.caughtNames.join(', ')} — hľadá sa druhý chameleón.
            </p>
          )}
          {cancelRoundUi}
        </>
      )}

      {chameleon.phase === 'accused' && (
        <>
          {chameleon.accusedIsMe ? (
            chameleon.guessResult === null ? (
              <>
                <h3>😱 Stôl si myslí, že si chameleón!</h3>
                <p className="muted">
                  Máš jeden pokus uhádnuť tajné slovo. Napíš ho do appky — tá ho sama skontroluje.
                </p>
                {guessConfirm ? (
                  <div className="judge-box">
                    <p>
                      <strong>
                        Naozaj je tajné slovo „{guessInput.trim()}“?
                      </strong>{' '}
                      Máš len jeden pokus.
                    </p>
                    <div className="row">
                      <button
                        type="button"
                        className="btn primary"
                        disabled={acting}
                        onClick={() => {
                          setGuessConfirm(false)
                          onGuess(guessInput)
                        }}
                      >
                        Áno, hádam toto slovo
                      </button>
                      <button
                        type="button"
                        className="btn ghost"
                        onClick={() => setGuessConfirm(false)}
                      >
                        Zrušiť
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="row">
                    <input
                      value={guessInput}
                      onChange={(e) => setGuessInput(e.target.value)}
                      placeholder="Tajné slovo…"
                      maxLength={24}
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && guessInput.trim()) setGuessConfirm(true)
                      }}
                    />
                    <button
                      type="button"
                      className="btn primary"
                      disabled={acting || !guessInput.trim()}
                      onClick={() => setGuessConfirm(true)}
                    >
                      Uhádnuť
                    </button>
                  </div>
                )}
              </>
            ) : (
              <div className="reveal-box">
                <p>
                  {chameleon.guessResult === 'guessed'
                    ? '🎉 Uhádol si slovo! Chameleón vyhráva kolo.'
                    : '😅 Slovo si neuhádol.'}
                </p>
                <button type="button" className="btn primary big" disabled={acting} onClick={onContinue}>
                  ➡️ Pokračovať
                </button>
              </div>
            )
          ) : (
            <>
              <h3>
                Stôl si myslí, že chameleón je <strong>{chameleon.accusedName}</strong>!
              </h3>
              {chameleon.guessResult === null ? (
                <p className="muted">Čakáme, či obvinený uhádne tajné slovo…</p>
              ) : (
                <div className="reveal-box">
                  <p>
                    {chameleon.guessResult === 'guessed'
                      ? '🎉 Obvinený uhádol slovo! Chameleón vyhráva kolo.'
                      : '😅 Obvinený slovo neuhádol.'}
                  </p>
                  <button type="button" className="btn primary big" disabled={acting} onClick={onContinue}>
                    ➡️ Pokračovať
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {chameleon.phase === 'accused' && cancelRoundUi}

      {chameleon.phase === 'reveal' && (
        <>
          <div className="reveal-box chameleon-reveal">
            <div className="cham-red" aria-hidden="true"><MascotImg mode="chameleon" size={110} /></div>
            <p className="confetti">🎉 🦎 🎉</p>
            <p>
              Slovo bolo: <strong className="guess-word">{chameleon.word?.toUpperCase()}</strong>
            </p>
            <p>
              Chameleón {chameleon.chameleonCount > 1 ? 'boli' : 'bol'}:{' '}
              <strong>{chameleon.chameleonNames.join(', ')}</strong>
            </p>
            <p>
              {chameleon.chameleonWon
                ? '🦎 Chameleón vyhráva kolo!'
                : '🎯 Chameleón odhalený! Vyhrávajú hlasujúci.'}
            </p>
            {chameleon.lastPoints.length > 0 && (
              <ul className="cham-points">
                {chameleon.lastPoints.map((p, i) => (
                  <li key={p.name} style={{ animationDelay: `${i * 0.35}s` }}><span>{p.name}</span><strong>+{p.points}</strong></li>
                ))}
              </ul>
            )}
          </div>
          {isHost ? (
            <button type="button" className="btn primary big" disabled={acting} onClick={() => void onNextRound()}>
              ➡️ Ďalšie kolo ({autoNext} s)
            </button>
          ) : (
            <p className="muted">Čaká sa, kým hostiteľ spustí ďalšie kolo…</p>
          )}
        </>
      )}
    </section>
  )
}

// Prehľad návštevnosti + zálohy pre Daniela (dávka 4, 18. 12. 2026).
// Len súčty bez osobných údajov, za moderátorským PIN-om Súboja mozgov.
// PIN sa nikam neukladá — žije len v pamäti obrazovky.
const MODE_LABELS: Record<string, string> = {
  classic: '🎭 ?BLIZKO!',
  guess: '🔍 Hádaj slovo',
  chameleon: '🦎 Chameleón',
  kresli: '🎨 Čmáranica',
  hadajkto: '🕵️ Hádaj kto',
  asociacie: '🔥 Horúci symbol / Kto z nás? / Bleskové slová / Bingo / Faraón / Šarády / Človeče',
  neprezrad: '🤐 Neprezraď!',
  kviz: '🧠 Krčmový kvíz',
  pesnicka: '🎵 Hádaj pesničku',
  obrazok: '🤖 Čo je to?',
}

function downloadJson(filename: string, value: unknown): void {
  const blob = new Blob([JSON.stringify(value, null, 1)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 4000)
}

function TrafficPanel({ showToast }: { showToast: (msg: string) => void }) {
  const [pin, setPin] = useState('')
  const [overview, setOverview] = useState<game.TrafficOverview | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [restoreAt, setRestoreAt] = useState<string | null>(null)
  const [localInfo, setLocalInfo] = useState(() => localSnapshots())
  const fileRef = useRef<HTMLInputElement | null>(null)

  const load = async () => {
    if (!pin.trim()) {
      setError('Zadaj moderátorský PIN.')
      return
    }
    setBusy(true)
    setError('')
    try {
      setOverview(await game.getTrafficOverview(pin.trim()))
    } catch (e) {
      setOverview(null)
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const downloadServerBackup = async (at?: string) => {
    setBusy(true)
    try {
      const data = await game.exportBackup(pin.trim(), at)
      downloadJson(`blizko-zaloha-${new Date().toISOString().slice(0, 10)}.json`, data)
      showToast('Záloha stiahnutá ✓ Ulož si ju mimo telefónu.')
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const restoreServerBackup = async (at: string) => {
    setBusy(true)
    try {
      const res = await game.restoreBackup(pin.trim(), at)
      const total = Object.values(res.restored).reduce((a, b) => a + b, 0)
      showToast(`Záloha obnovená ✓ (${total} záznamov)`)
      setRestoreAt(null)
      await load()
    } catch (e) {
      setError(errMsg(e))
    } finally {
      setBusy(false)
    }
  }

  const maxVisitors = Math.max(1, ...(overview?.days.map((d) => d.visitors) ?? [1]))
  const fmtDay = (day: string) =>
    new Intl.DateTimeFormat('sk-SK', { day: 'numeric', month: 'numeric' }).format(
      new Date(`${day}T12:00:00`),
    )
  const fmtAt = (at: string) =>
    new Intl.DateTimeFormat('sk-SK', {
      day: 'numeric',
      month: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(at))

  return (
    <div>
      <h3 style={{ margin: '14px 0 4px' }}>📈 Návštevnosť a zálohy (len pre teba)</h3>
      <p className="muted small">
        Koľko ľudí chodí na blizko.win a hrá — len súčty, bez mien a osobných
        údajov. Otvorí moderátorský PIN zo Súboja mozgov.
      </p>
      {!overview && (
        <div className="pin-row">
          <input
            type="password"
            inputMode="numeric"
            autoComplete="off"
            placeholder="Moderátorský PIN"
            value={pin}
            onChange={(e) => setPin(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void load()
            }}
            aria-label="Moderátorský PIN"
          />
          <button type="button" className="btn primary" disabled={busy} onClick={() => void load()}>
            {busy ? 'Načítavam…' : 'Zobraziť prehľad'}
          </button>
        </div>
      )}
      {error && <p className="error">{error}</p>}
      {overview && (
        <>
          <div className="traffic-grid">
            <div className="traffic-cell">
              <strong>{overview.days[overview.days.length - 1]?.visitors ?? 0}</strong>
              <small>návštevníkov dnes</small>
            </div>
            <div className="traffic-cell">
              <strong>{overview.last7.visitors}</strong>
              <small>návštevníkov za 7 dní</small>
            </div>
            <div className="traffic-cell">
              <strong>{overview.last30.visitors}</strong>
              <small>návštevníkov za 30 dní</small>
            </div>
            <div className="traffic-cell">
              <strong>{overview.last7.games}</strong>
              <small>hier za 7 dní</small>
            </div>
            <div className="traffic-cell">
              <strong>{overview.last7.players}</strong>
              <small>hráčov za 7 dní</small>
            </div>
            <div className="traffic-cell">
              <strong>
                {overview.activeGames} / {overview.activePlayers}
              </strong>
              <small>hier / hráčov práve teraz</small>
            </div>
          </div>
          <p className="muted small">
            Celkovo od začiatku: <strong>{overview.totals.visitors}</strong> návštev
            (zariadenie × deň), <strong>{overview.totals.games}</strong> hier,{' '}
            <strong>{overview.totals.players}</strong> hráčov.
          </p>
          <table className="traffic-table">
            <thead>
              <tr>
                <th>Deň</th>
                <th aria-label="Návštevníci graf" />
                <th>Návštevy</th>
                <th>Hry</th>
                <th>Hráči</th>
              </tr>
            </thead>
            <tbody>
              {[...overview.days].reverse().map((d) => (
                <tr key={d.day}>
                  <td>{fmtDay(d.day)}</td>
                  <td>
                    <div className="traffic-bar" aria-hidden="true">
                      <span style={{ width: `${Math.round((d.visitors / maxVisitors) * 100)}%` }} />
                    </div>
                  </td>
                  <td>{d.visitors}</td>
                  <td>{d.games}</td>
                  <td>{d.players}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {Object.keys(overview.modesToday).length > 0 && (
            <p className="muted small">
              Dnes založené hry:{' '}
              {Object.entries(overview.modesToday)
                .sort((a, b) => b[1] - a[1])
                .map(([mode, n]) => `${MODE_LABELS[mode] ?? mode} ${n}×`)
                .join(' · ')}
            </p>
          )}

          <h4 style={{ margin: '14px 0 4px' }}>💾 Automatické zálohy servera</h4>
          <p className="muted small">
            Samy sa ukladajú štatistiky, návštevnosť, denné rebríčky,
            hlásenia chýb a archív Súboja mozgov (história, liga, vlastné
            otázky) — prvá návšteva dňa zálohu vytvorí a počas dňa sa
            obnovuje, najstaršia je 3 hodiny. Drží sa posledných 14 snímok.
            Stiahnutá kópia mimo Supabase je poistka navyše.
          </p>
          {overview.backups.length === 0 && (
            <p className="muted small">Prvá záloha vznikne pri najbližšej návšteve stránky.</p>
          )}
          {overview.backups.map((b) => (
            <div className="backup-row" key={b.at}>
              <span className="backup-when">
                <strong>{fmtAt(b.at)}</strong>{' '}
                <span className="muted">
                  ({Math.max(1, Math.round(b.bytes / 1024))} kB ·{' '}
                  {(b.counts.dailyStats ?? 0) + (b.counts.dailyResults ?? 0)} záznamov štatistík
                  {b.counts.subojArchive ? ' · archív Súboja ✓' : ''})
                </span>
              </span>
              <button
                type="button"
                className="btn small ghost"
                disabled={busy}
                onClick={() => void downloadServerBackup(b.at)}
              >
                ⬇️ Stiahnuť
              </button>
              {restoreAt === b.at ? (
                <>
                  <button
                    type="button"
                    className="btn small primary"
                    disabled={busy}
                    onClick={() => void restoreServerBackup(b.at)}
                  >
                    Naozaj obnoviť
                  </button>
                  <button
                    type="button"
                    className="btn small ghost"
                    onClick={() => setRestoreAt(null)}
                  >
                    Zrušiť
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className="btn small ghost"
                  disabled={busy}
                  onClick={() => setRestoreAt(b.at)}
                >
                  ↩️ Obnoviť
                </button>
              )}
            </div>
          ))}
          {restoreAt && (
            <p className="muted small">
              Obnova prepíše súčasné štatistiky a archív Súboja tými zo zálohy.
              Rozohrané hry sa nedotknú.
            </p>
          )}
          <div className="pin-row">
            <button type="button" className="btn small ghost" disabled={busy} onClick={() => void load()}>
              🔄 Obnoviť prehľad
            </button>
            <button
              type="button"
              className="btn small ghost"
              onClick={() => {
                setOverview(null)
                setPin('')
              }}
            >
              Zamknúť
            </button>
          </div>
        </>
      )}

      <h4 style={{ margin: '14px 0 4px' }}>📱 Záloha tohto zariadenia</h4>
      <p className="muted small">
        Profil, štatistiky a archív hier sa na tomto telefóne zálohujú samy
        (posledných 7 snímok
        {localInfo[0] ? `, najnovšia ${fmtAt(localInfo[0].at)}` : ''}). Súbor si
        vieš stiahnuť a obnoviť aj na inom telefóne.
      </p>
      <div className="pin-row">
        <button
          type="button"
          className="btn small ghost"
          onClick={() => {
            downloadJson(
              `blizko-zariadenie-${new Date().toISOString().slice(0, 10)}.json`,
              exportLocalBackup(),
            )
            showToast('Záloha zariadenia stiahnutá ✓')
          }}
        >
          ⬇️ Stiahnuť zálohu zariadenia
        </button>
        <button
          type="button"
          className="btn small ghost"
          onClick={() => fileRef.current?.click()}
        >
          ↩️ Obnoviť zo súboru
        </button>
        {localInfo.length > 0 && (
          <button
            type="button"
            className="btn small ghost"
            onClick={() => {
              const n = restoreLocalSnapshot()
              setLocalInfo(localSnapshots())
              showToast(
                n > 0
                  ? 'Záloha zariadenia obnovená ✓ Obnov stránku.'
                  : 'Záloha sa nenašla.',
              )
            }}
          >
            ↩️ Obnoviť poslednú snímku
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="application/json"
          style={{ display: 'none' }}
          aria-label="Súbor zálohy zariadenia"
          onChange={(e) => {
            const file = e.target.files?.[0]
            e.target.value = ''
            if (!file) return
            void file
              .text()
              .then((text) => {
                const n = importLocalBackup(JSON.parse(text) as unknown)
                showToast(
                  n > 0
                    ? 'Záloha obnovená ✓ Obnov stránku, nech sa prejaví.'
                    : 'Tento súbor nevyzerá ako záloha ?BLIZKO!',
                )
              })
              .catch(() => showToast('Súbor sa nepodarilo prečítať.'))
          }}
        />
      </div>
    </div>
  )
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null)
  const [state, setState] = useState<GameState | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [acting, setActing] = useState(false)
  // Fronta akcií (audit 26. 12. 2026): kliky počas bežiacej akcie sa
  // zaradia FIFO a vykonajú sa v poradí; žiadna sa neprepíše ani
  // nezahodí len preto, že má rovnaký zdrojový text ako bežiaca
  // (napr. označenie iného čísla v Bingu). Akcie s kľúčom (automatické
  // posuny) sa deduplikujú — druhý pokus o ten istý posun počká na
  // výsledok prvého namiesto zaradenia duplicitného posunu.
  const actionQueueRef = useRef<
    {
      fn: () => Promise<void>
      opts?: { silentError?: boolean; key?: string }
      resolve: (error: string | null) => void
      promise: Promise<string | null>
    }[]
  >([])
  const actionRunningRef = useRef<(typeof actionQueueRef.current)[number] | null>(null)
  const [toast, setToast] = useState<string | null>(null)
  // Slabý signál (dávka 4): banner + samoobnova po návrate spojenia.
  const [connection, setConnection] = useState<game.ConnectionStatus>(() =>
    game.getConnectionStatus(),
  )
  const [reconnectNonce, setReconnectNonce] = useState(0)
  const refreshInFlightRef = useRef(false)
  const refreshQueuedRef = useRef(false)
  const refreshFailuresRef = useRef(0)
  const [soundOn, setSoundOn] = useState(soundEnabled())
  const [introOn, setIntroOn] = useState(() => readIntroEnabled())
  // Len svetlý dizajn C (Daniel 12. 12. 2026: tmavý režim odstránený).
  // Sezónna téma (dávka 3): automaticky podľa obdobia, vianočná sa dá
  // vypnúť vo Viac → Profil → Sezónna téma.
  const [seasonChoice, setSeasonChoice] = useState<SeasonChoice>(() => readSeasonChoice())
  useEffect(() => {
    document.documentElement.dataset.theme = 'light'
    applySeasonChoice(seasonChoice)
    try { localStorage.removeItem('blizko-theme') } catch { /* ignore */ }
  }, [seasonChoice])
  // Domovská obrazovka (meno sa predvyplní z poslednej hry)
  const [name, setName] = useState(() => readLastName())
  const [joinCode, setJoinCode] = useState('')
  const [joinName, setJoinName] = useState(() => readLastName())
  const [profile, setProfile] = useState<PlayerProfile>(() => readProfile())
  const updateProfile = (patch: Partial<PlayerProfile>) => {
    setProfile((prev) => {
      const next = { ...prev, ...patch }
      saveProfile(next)
      if (patch.name !== undefined) {
        const cleanName = patch.name.trim() ? patch.name : ''
        setName(cleanName)
        setJoinName(cleanName)
      }
      return next
    })
  }
  // Štatistiky hráča (len na zariadení). Prvý raz sa naplnia z lokálneho
  // archívu hier podľa mena v profile, potom sa zapisujú pri finále.
  const [playerStats, setPlayerStats] = useState<PlayerStats>(
    () => readStats() ?? seedStatsFromArchive(readProfile().name, game.loadArchive()) ?? emptyStats(),
  )
  const [statsResetConfirm, setStatsResetConfirm] = useState(false)
  const [blurLevel, setBlurLevel] = useState<BlurLevel>(() => readBlurLevel())
  useEffect(() => {
    applyBlurLevel(blurLevel)
  }, [blurLevel])
  const [todayStats, setTodayStats] = useState<{ games: number; players: number } | null>(null)
  const [statsFailed, setStatsFailed] = useState(false)
  const [todayVisitors, setTodayVisitors] = useState<number | null>(null)
  const [bugOpen, setBugOpen] = useState(false)
  const [bugText, setBugText] = useState('')
  const [bugEmail, setBugEmail] = useState('')
  const [bugSent, setBugSent] = useState(false)
  const [bugSending, setBugSending] = useState(false)
  const [bugError, setBugError] = useState('')
  const [scanOpen, setScanOpen] = useState(false)
  const [scanError, setScanError] = useState('')
  const scanVideoRef = useRef<HTMLVideoElement | null>(null)
  const scanCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const scanStreamRef = useRef<MediaStream | null>(null)
  const scanRafRef = useRef(0)

  const stopScan = useCallback(() => {
    cancelAnimationFrame(scanRafRef.current)
    scanStreamRef.current?.getTracks().forEach((t) => t.stop())
    scanStreamRef.current = null
    setScanOpen(false)
  }, [])

  useEffect(() => {
    if (!scanOpen) return
    let cancelled = false
    const start = async () => {
      try {
        // jsQR sa ťahá až pri skenovaní (dávka 4 — rýchlejší štart).
        const { default: jsQR } = await import('jsqr')
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
          audio: false,
        })
        if (cancelled) {
          stream.getTracks().forEach((t) => t.stop())
          return
        }
        scanStreamRef.current = stream
        const video = scanVideoRef.current
        if (!video) return
        video.srcObject = stream
        await video.play()
        const tick = () => {
          const canvas = scanCanvasRef.current
          if (!video || !canvas || video.readyState < 2) {
            scanRafRef.current = requestAnimationFrame(tick)
            return
          }
          canvas.width = video.videoWidth
          canvas.height = video.videoHeight
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            const data = ctx.getImageData(0, 0, canvas.width, canvas.height)
            const found = jsQR(data.data, data.width, data.height)
            if (found?.data) {
              // QR kóduje https://blizko.win/?code=XXXXXX (K6); starý QR
              // len kód. Kódy majú 6 znakov, staré hry 4 — berie sa 4–6.
              const fromUrl = found.data.match(/[?&]code=([A-Za-z0-9]{4,6})(?![A-Za-z0-9])/)
              const bare = found.data.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
              const code = fromUrl
                ? fromUrl[1].toUpperCase()
                : bare.length >= 4 && bare.length <= 6
                  ? bare
                  : ''
              if (code.length >= 4) {
                stopScan()
                // Po naskenovaní rovno do hry, bez potvrdzovania.
                autoJoinRef.current(code)
                return
              }
            }
          }
          scanRafRef.current = requestAnimationFrame(tick)
        }
        scanRafRef.current = requestAnimationFrame(tick)
      } catch {
        setScanError('Fotoaparát sa nepodarilo zapnúť. Skontroluj povolenie pre fotoaparát, alebo kód zadaj ručne.')
        setScanOpen(false)
      }
    }
    void start()
    return () => {
      cancelled = true
      cancelAnimationFrame(scanRafRef.current)
      scanStreamRef.current?.getTracks().forEach((t) => t.stop())
      scanStreamRef.current = null
    }
  }, [scanOpen, stopScan])
  const [duration, setDuration] = useState<string>('none')
  // Brožúra bod 9: presety dĺžky večera pre klasiku.
  const [classicPreset, setClassicPreset] = useState<'kratky' | 'klasika' | 'cely'>('klasika')
  const classicTarget = classicPreset === 'kratky' ? 5 : classicPreset === 'klasika' ? 10 : 15
  // Cieľové skóre zvlášť pre každý režim (B2) — „Bez cieľa" z Hádaj slovo
  // nesmie prejsť do Chameleóna a 20 nesmie prejsť do Hádaj slovo.
  const [targetScores, setTargetScores] = useState<{
    hadaj: number | null
    chameleon: number | null
    cmaranica: number | null
    hadajkto: number | null
  }>({ hadaj: 10, chameleon: 10, cmaranica: 10, hadajkto: 10 })
  // Horúci symbol má vlastné presety (rýchla/klasika/chaos) — všeobecný
  // preset cieľového skóre vyššie sa doň neprenášal a lobby vždy
  // začínala na Klasike. Tento výber ide pri vytvorení hry na server.
  const [symbolPresetCreate, setSymbolPresetCreate] =
    useState<game.SymbolPreset>('klasika')
  // Nastavenia pred vytvorením hry sú viditeľné hneď (30. 12. 2026).
  const [createOpen, setCreateOpen] = useState(true)
  // Hádaj pesničku: denná výzva sa dá zapnúť už pri vytvorení hry.
  const [pesnickaDailyCreate, setPesnickaDailyCreate] = useState(false)
  const [kvizDailyCreate, setKvizDailyCreate] = useState(false)
  const [obrazokDailyCreate, setObrazokDailyCreate] = useState(false)
  // Nastavenia pred vytvorením hry (30. 12. 2026, Daniel: „Vráť nastavenia
  // vo všetkých hrách pred vytvorením“ + roky pesničiek). Predvolené hodnoty
  // sedia so serverom; po vytvorení hry sa zapíšu cez update*Settings,
  // v lobby ich hostiteľ vie ďalej meniť.
  const [pre, setPre] = useState({
    classicCategory: 'krcmove' as game.ClassicCategory,
    classicNoAlcohol: false,
    guessDifficulty: 'mix' as game.ChameleonDifficulty,
    guessCategories: ['zviera', 'vec', 'jedlo', 'miesto', 'osoba'] as string[],
    guessQuestionSeconds: null as number | null,
    guessQuestionLimit: null as number | null,
    guessFamily: false,
    chamDifficulty: 'mix' as game.ChameleonDifficulty,
    chamClueSeconds: 0,
    chamVoteSeconds: 0,
    chamFamily: false,
    kresliRoundSeconds: 60,
    kresliDifficulty: 'mix' as game.ChameleonDifficulty,
    kresliHint: 'category' as game.KresliHintLevel,
    kresliTeams: false,
    kresliFamily: false,
    hadajktoTheme: 'krcma' as game.HadajKtoTheme,
    symbolToggles: { golden: true, joker: true, freeze: false, bomb: true } as game.SymbolToggles,
    neprezradTarget: 20,
    neprezradTurnSeconds: 60,
    neprezradDifficulty: 'mix' as game.ChameleonDifficulty,
    neprezradFamily: false,
    kvizLengthMode: 'questions' as 'questions' | 'target',
    kvizTotalQuestions: 15,
    kvizTarget: 10,
    kvizQuestionSeconds: 20,
    kvizDifficulty: 'stupajuca' as game.ChameleonDifficulty | 'stupajuca',
    kvizFamily: false,
    // Prázdny zoznam = 🎲 Mix (všetky roky a žánre); jednotlivé
    // žánre preto predvolene nesvietia ako zapnuté.
    pesnickaCategories: [] as string[],
    pesnickaLengthMode: 'rounds' as 'rounds' | 'target',
    pesnickaTotalRounds: 10,
    pesnickaTarget: 30,
    obrazokSpeed: 'stredna' as 'pomala' | 'stredna' | 'rychla',
    obrazokDifficulty: 'miesane' as 'lahke' | 'stredne' | 'tazke' | 'miesane',
    obrazokCategories: game.OBRAZOK_CATEGORIES.map((c) => c.id) as game.ObrazokKategoria[],
    obrazokLengthMode: 'rounds' as 'rounds' | 'target',
    obrazokTotalRounds: 10,
    obrazokTarget: 20,
    ktoRounds: 10,
    ktoFamily: false,
    bleskRounds: 8,
    bingoLengthMode: 'rounds' as 'rounds' | 'target',
    bingoRounds: 3,
    bingoTarget: 100,
    bingoCards: 1 as 1 | 2,
    bingoTempo: 5,
    bingoPattern: 'any' as game.BingoPattern,
    saradyPlayMode: 'teams' as 'teams' | 'solo',
    saradyLengthMode: 'target' as 'target' | 'rounds',
    saradyTarget: 15,
    saradyRounds: 2,
    saradyCategories: game.SARADY_CATEGORIES.map((c) => c.id) as game.SaradyCategory[],
    saradyFamily: false,
    cloveceBots: 3,
    cloveceSpeed: 'normal' as game.CloveceSpeed,
  })
  const setPreField = <K extends keyof typeof pre>(k: K, v: (typeof pre)[K]) =>
    setPre((cur) => ({ ...cur, [k]: v }))
  const [joinOpen, setJoinOpen] = useState(false)
  // Pripojenie cez QR/deep link: bez uloženého mena sa pýtame len na meno.
  const [qrJoin, setQrJoin] = useState(false)
  // Automatické pripojenie po naskenovaní QR (definované nižšie pri handleJoin).
  const autoJoinRef = useRef<(code: string) => void>(() => {})
  const [homeTab, setHomeTab] = useState<'domov' | 'pravidla' | 'viac'>('domov')
  // Domov: 'grid' = mriežka hier, 'game' = farebná stránka vybranej hry.
  // Appka sa po otvorení vždy ukáže na domovskej obrazovke (mriežka hier),
  // aj keď má hráč rozrobenú úlohu Slovných schodov — v nej pokračuje
  // až po ťuknutí na hru (Daniel 13. 12. 2026).
  const [homeView, setHomeView] = useState<'grid' | 'game'>('grid')
  // Súboj mozgov: overlay z dlaždice na domove / QR ?suboj=KÓD /
  // priama adresa blizko.win/subojmozgov.
  const [subojOpen, setSubojOpen] = useState(false)
  const [subojEntry, setSubojEntry] = useState<'tim' | 'moderator'>('tim')
  // Či už beží relácia kvízu (tím/moderátor/TV). Kým nie, vstupný
  // formulár je súčasťou novej špeciálnej stránky; stará samostatná
  // vstupná stránka bola odstránená (Daniel 28. 12. 2026).
  const [subojSessionActive, setSubojSessionActive] = useState(false)
  // Špeciálna stránka blizko.win/subojmozgov: kvíz sa otvorí hneď,
  // po jeho zatvorení ostane vlastná stránka Súboja (nie domov hier).
  const [subojPage, setSubojPage] = useState(isSubojPath)
  useEffect(() => {
    if (subojPage) document.title = 'Súboj mozgov | ?BLIZKO!'
  }, [subojPage])
  // Dopyt / objednanie kvízového večera zo špeciálnej stránky.
  const [dopyt, setDopyt] = useState({
    podnik: '', meno: '', kontakt: '', datum: '', cas: '', timy: '', ludia: '',
    typ: '', obtiaznost: '', dlzka: '', casto: '', ceny: '', naMieru: '', sprava: '',
  })
  const [dopytTemy, setDopytTemy] = useState<string[]>([])
  const [dopytTechnika, setDopytTechnika] = useState<string[]>([])
  const [dopytBusy, setDopytBusy] = useState(false)
  const [dopytSent, setDopytSent] = useState(false)
  // Prípad večera: po PIN-e server vydá HMAC token; drží ho len pamäť
  // tejto stránky (PIN ani token sa nikam neukladajú, po obnovení sa
  // PIN pýta znova) a panel ním sťahuje prípady zo servera.
  const [pripadToken, setPripadToken] = useState<string | null>(null)
  const [pripadPin, setPripadPin] = useState('')
  const [pripadPinBusy, setPripadPinBusy] = useState(false)
  const [pripadPinError, setPripadPinError] = useState('')
  // Miestnosť Prípadu večera (31. 12. 2026): partia sa pripája kódom
  // a menom bez PIN-u. Session hosťa/hostiteľa sa drží v zariadení,
  // aby refresh telefónu hráča nevyhodil z vyšetrovania.
  const [pripadRoom, setPripadRoomState] = useState<PripadRoomSession | null>(() => {
    try {
      const raw = localStorage.getItem('blizko-pripad-room')
      return raw ? (JSON.parse(raw) as PripadRoomSession) : null
    } catch {
      return null
    }
  })
  const setPripadRoom = (session: PripadRoomSession | null) => {
    setPripadRoomState(session)
    try {
      if (session) localStorage.setItem('blizko-pripad-room', JSON.stringify(session))
      else localStorage.removeItem('blizko-pripad-room')
    } catch {
      /* ignore */
    }
  }
  const [pripadJoinCode, setPripadJoinCode] = useState('')
  const [pripadJoinName, setPripadJoinName] = useState(() => readLastName())
  const [pripadJoinBusy, setPripadJoinBusy] = useState(false)
  const [pripadJoinError, setPripadJoinError] = useState('')
  const [subojInitialCode, setSubojInitialCode] = useState('')
  const [subojLive, setSubojLive] = useState<{ live: boolean; teams: number } | null>(null)
  // Vypnuté hry zo servera (admin z Windows programu, 28. 12. 2026).
  // Pred načítaním platí pôvodný stav: Bingo a Bleskové slová zatvorené.
  const [disabledGames, setDisabledGames] = useState<string[] | null>(null)
  useEffect(() => {
    let alive = true
    const load = () => game.getSiteStatus().then((st) => { if (alive) setDisabledGames(st.disabledGames) }).catch(() => {})
    load()
    const id = setInterval(load, 30000)
    return () => { alive = false; clearInterval(id) }
  }, [])
  const isGameDisabled = (key: string): boolean =>
    disabledGames ? disabledGames.includes(key) : key === 'blesk' || key === 'bingo' || key === 'sarady' || key === 'clovece'
  const [subojBanner, setSubojBanner] = useState<{
    code: string
    phase: string
    breakEndsAt: string | null
  } | null>(null)
  // Návratový banner počas hier z ?BLIZKO! v prestávke/čakaní:
  // varovanie 30 s pred koncom prestávky, automatický návrat do kvízu
  // na čakaciu obrazovku 10 s pred koncom (nie priamo na otázku);
  // počas otázky sú hry zamknuté — banner vráti hneď.
  useEffect(() => {
    if (subojOpen) {
      setSubojBanner(null)
      return
    }
    const sess = loadSubojSession()
    if (!sess || sess.role !== 'team') {
      setSubojBanner(null)
      return
    }
    let alive = true
    let knownVersion = 0
    let lastFull = 0
    const check = async () => {
      try {
        // „Bez zmeny“ polling ako v Súboji mozgov; plný stav každých
        // ~20 s (heartbeat/overenie), inak len kontrola verzie.
        const known =
          knownVersion > 0 && Date.now() - lastFull < 20_000 ? knownVersion : undefined
        const v = await subojApi.getState(sess.code, sess.role, sess.token, known)
        if (!alive || 'unchanged' in v) return
        knownVersion = v.version ?? 0
        lastFull = Date.now()
        if (v.phase === 'finished') {
          setSubojBanner(null)
          return
        }
        setSubojBanner({ code: v.code, phase: v.phase, breakEndsAt: v.breakEndsAt })
        const breakLeft = v.breakEndsAt ? Date.parse(v.breakEndsAt) - Date.now() : null
        if (
          v.phase === 'question' ||
          v.phase === 'reveal' ||
          v.phase === 'tiebreak' ||
          (v.phase === 'break' && breakLeft != null && breakLeft <= 10_000)
        ) {
          setSubojPage(true)
          window.history.replaceState(null, '', '/subojmozgov')
          setSubojOpen(true)
        }
      } catch {
        /* banner je doplnok */
      }
    }
    void check()
    // Bez broadcastu (Cloudflare) je tento polling jediný signál
    // na návrat do kvízu — 2 s namiesto 4 s, nech tím nepremešká
    // štart otázky.
    const id = setInterval(() => void check(), game.isCloudflareTransport() ? 2000 : 4000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [subojOpen])
  const [moreOpen, setMoreOpen] = useState<string | null>(null)
  // Celoobrazovková animácia podpory po kliknutí na „Páči sa ti hra?".
  const [supportOpen, setSupportOpen] = useState(false)
  const [faqOpen, setFaqOpen] = useState<number | null>(null)
  const rulesOrder: HomeMode[] = RULES_ORDER
  const carouselOrder: HomeMode[] = homeCarouselOrder().filter((m) => game.isTestMode() || !isGameDisabled(m))
  const [homeMode, setHomeModeState] = useState<HomeMode>(readHomeMode)
  // Odznak NAŽIVO na dlaždici Súboj mozgov (domovská obrazovka úplne hore).
  useEffect(() => {
    if (homeView !== 'grid') return
    let alive = true
    const load = () =>
      subojApi
        .liveStatus()
        .then((r) => {
          if (alive) setSubojLive(r)
        })
        .catch(() => {})
    load()
    const id = setInterval(load, 15000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [homeView])
  // Hra zobrazená na obrazovke Pravidlá — vlastný stav, aby listovanie
  // pravidlami nemenilo vybranú hru na domove ani localStorage.
  // Pri otvorení Pravidiel sa nastaví na posledný vybraný režim (homeMode).
  const [rulesMode, setRulesMode] = useState<HomeMode>(readHomeMode)
  const [rulesDir, setRulesDir] = useState<1 | -1>(1)
  const [homeDir, setHomeDir] = useState<1 | -1>(1)
  // Pravidlá sú predvolene zatvorené, hráč si ich rozklikne (13. 12. 2026).
  // Výnimka: 3 zakrúžkované pravidlá na karte Pravidlá ostávajú viditeľné.
  const [modeRulesOpen, setModeRulesOpen] = useState(false)
  const [rulesRestOpen, setRulesRestOpen] = useState(false)
  const [lobbyRulesOpen, setLobbyRulesOpen] = useState(false)
  // Počas hrania Slovných schodov sa karusel nesmie prepnúť swipeom.
  const [schodyPlaying, setSchodyPlaying] = useState(false)
  // Úvodná animácia pri otvorení stránky hry z domova (Daniel 13. 12. 2026); pri štarte hry sa už neprehráva — len vizuálna vrstva nad hrou,
  // ťuknutím sa preskočí, pri prefers-reduced-motion sa nezobrazí.
  const [introMode, setIntroMode] = useState<IntroMode | null>(null)
  const introShownRef = useRef<{ mode: IntroMode; at: number } | null>(null)
  const showIntro = useCallback((m: IntroMode) => {
    // Vypnuté v nastaveniach (Viac → Profil → Intrá hier) — číta sa
    // z úložiska zariadenia, aby platilo hneď po prepnutí.
    if (!readIntroEnabled()) return
    // Daniel 11. 12. 2026 schválil prerobené intrá Krčmového kvízu
    // aj Chameleóna — obe sú zapnuté.
    try {
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    } catch {
      /* ignore */
    }
    // Deduplikácia: hostiteľovi sa intro spustí priamo pri štarte hry
    // aj efektom zo zmeny stavu — ukáže sa len raz.
    const last = introShownRef.current
    if (last && last.mode === m && Date.now() - last.at < 5000) return
    introShownRef.current = { mode: m, at: Date.now() }
    setIntroMode(m)
  }, [])
  const closeIntro = useCallback(() => setIntroMode(null), [])
  const unlockPripad = async () => {
    if (pripadPinBusy) return
    if (pripadPin.length < 4) {
      setPripadPinError('Zadaj PIN.')
      return
    }
    setPripadPinBusy(true)
    setPripadPinError('')
    try {
      const token = await verifyPripadPin(pripadPin)
      setPripadPin('')
      setPripadToken(token)
      showIntro('pripad')
    } catch (e) {
      setPripadPinError(e instanceof Error ? e.message : 'Nesprávny PIN.')
    } finally {
      setPripadPinBusy(false)
    }
  }
  // Pripojenie do miestnosti Prípadu kódom a menom — bez PIN-u.
  const joinPripadParty = async (codeRaw: string, nameRaw: string) => {
    const code = codeRaw.trim().toUpperCase()
    const cleanName = nameRaw.trim()
    if (code.length < 4 || code.length > 6) {
      setPripadJoinError('Kód miestnosti má 6 znakov — nájdeš ho na telefóne hostiteľa.')
      return false
    }
    if (cleanName.length < 2) {
      setPripadJoinError('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
      return false
    }
    setPripadJoinBusy(true)
    setPripadJoinError('')
    try {
      const session = await joinPripadRoom(code, cleanName, game.isTestMode())
      rememberName(cleanName)
      setPripadRoom(session)
      setHomeMode('pripad')
      setHomeView('game')
      showIntro('pripad')
      return true
    } catch (e) {
      setPripadJoinError(e instanceof Error ? e.message : 'Pripojenie sa nepodarilo — skús to znova.')
      return false
    } finally {
      setPripadJoinBusy(false)
    }
  }
  // Bot v Chameleónovi: ťahy vykonáva hostiteľov telefón s oneskorením,
  // aby pôsobili prirodzene; funguje aj po obnovení stránky hostiteľa.
  const botKey =
    state?.mode === 'chameleon' && state.status === 'playing' && state.me.isHost &&
    state.players.some((p) => p.isBot) && state.chameleon
      ? `${state.code}:${state.chameleon.round}:${state.chameleon.phase}:${state.chameleon.clueRound}:${state.chameleon.clueIdx}:${state.chameleon.votedCount}:${state.chameleon.accusedName ?? ''}:${state.chameleon.guessResult ?? ''}`
      : null
  useEffect(() => {
    if (!botKey || !session) return
    const s = session
    const t = setTimeout(() => {
      void game
        .chameleonBotTurn(s.code, s.token)
        .then((acted) => {
          if (acted) void refresh()
        })
        .catch(() => undefined)
    }, 1900)
    return () => clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [botKey, session])
  const swipeRef = useRef<{ x: number; y: number; id: number } | null>(null)
  const swipedAtRef = useRef(0)
  const [archive, setArchive] = useState<ArchiveEntry[]>(() => game.loadArchive())
  const [archiveDeleteId, setArchiveDeleteId] = useState<string | null>(null)
  const [archiveClearConfirm, setArchiveClearConfirm] = useState(false)

  // Push upozornenia + karta „Pridať na plochu"
  // Počiatočný stav nesmie tvrdiť „unsupported", kým sa skutočný stav
  // nezistí — inak karta na Viac falošne hlási nedostupnosť aj v appke,
  // kde push funguje. Presný stav doplní refreshPushState nižšie.
  const [pushState, setPushState] = useState<PushState>(() =>
    isPushSupported() ? 'default' : 'unsupported',
  )
  const [pushFailStep, setPushFailStep] = useState<PushFailStep | null>(null)
  const [pushBusy, setPushBusy] = useState(false)
  const refreshPushState = useCallback(async () => {
    const s = await getPushState()
    setPushState(s)
    if (s !== 'error') setPushFailStep(null)
    return s
  }, [])

  // Stav upozornení zisťuj aj mimo hry: pri načítaní appky a pri každom
  // otvorení záložky Viac. Vnútri hry ho navyše rieši efekt nižšie
  // (tiché obnovenie odberu + ensurePushRow).
  useEffect(() => {
    void refreshPushState()
  }, [refreshPushState])

  useEffect(() => {
    if (homeTab === 'viac' && !session) void refreshPushState()
  }, [homeTab, session, refreshPushState])
  const [installPrompt, setInstallPrompt] = useState<BeforeInstallPromptEvent | null>(null)
  const [isStandalone] = useState(() => isStandaloneMode())

  // Herná obrazovka
  // B6: tajná úloha je predvolene skrytá (rozmazaná), oko ju ukáže.
  // Voľba sa pamätá pre konkrétnu misiu, takže skrytie prežije reload
  // a nová misia začína znova skrytá.
  const [censored, setCensored] = useState(true)
  const [giveUpConfirm, setGiveUpConfirm] = useState(false)
  const [swapConfirm, setSwapConfirm] = useState(false)
  const [leaveConfirm, setLeaveConfirm] = useState(false)
  const [endConfirm, setEndConfirm] = useState(false)
  const [kickId, setKickId] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [shareCopied, setShareCopied] = useState(false)
  const [now, setNow] = useState(Date.now())

  const sessionRef = useRef<Session | null>(null)
  const refreshSeq = useRef(0)
  const firstLoadDone = useRef(false)
  const seenIncomingRef = useRef<Set<string>>(new Set())
  const incomingInitRef = useRef(false)
  const incomingSeenAtRef = useRef<Map<string, number>>(new Map())
  const incomingRemindedRef = useRef<Set<string>>(new Set())
  const prevStatusRef = useRef<string | null>(null)
  const prevGuessRef = useRef<{ status: string; wordNo: number; buzzedBy: string | null } | null>(
    null,
  )
  const gongPlayedRef = useRef(false)
  const tiebreakPhaseRef = useRef<string | null>(null)
  const quizNoRef = useRef<string | null>(null)
  const stateKeyRef = useRef('')
  // Brožúra 14. 12. 2026: obálka/body/konfety/hostiteľ.
  const prevMissionIdRef = useRef<string | null>(null)
  const prevMyScoreRef = useRef<number | null>(null)
  const prevIsHostRef = useRef<boolean | null>(null)
  const claimActionDoneRef = useRef(false)
  const [pointsFly, setPointsFly] = useState<number | null>(null)
  const [catchConfetti, setCatchConfetti] = useState(0)
  const [showTips, setShowTips] = useState(() => {
    try { return !localStorage.getItem('blizko-tips-seen') } catch { return false }
  })
  const archiveSavedRef = useRef('')
  const tbArchiveRef = useRef('')
  const lastGameRef = useRef<{ gameId: string; playerId: string } | null>(null)
  // K5: odtlačky session hráčov — zmena u existujúceho hráča = návrat kódom+menom.
  const returnStampsRef = useRef<{ gameId: string; stamps: Map<string, number> } | null>(null)

  const showToast = useCallback((msg: string) => {
    setToast(msg)
  }, [])

  useEffect(() => {
    if (!toast) return
    // Toast musí stihnúť prečítať aj pomalší čitateľ — dlhšie správy
    // držia dlhšie (13. 12. 2026, predtým mizli po ~1,5–2,5 s).
    const t = window.setTimeout(
      () => setToast(null),
      Math.min(8000, Math.max(4500, toast.length * 90)),
    )
    return () => window.clearTimeout(t)
  }, [toast])

  // Prepnutie režimu domova (téma stránky) — zapamätá sa aj po obnovení.
  const setHomeMode = (m: HomeMode) => {
    try {
      localStorage.setItem(HOME_MODE_KEY, m)
    } catch {
      /* ignore */
    }
    setHomeModeState(m)
  }

  // Stará hra po 2 hodinách nečinnosti: hráč sám odíde (bez potvrdzovania)
  // a vráti sa na domovskú obrazovku — nech sa ráno neocitne vo včerajšej
  // Čmáranici (Daniel 12. 12. 2026).
  const autoLeaveStale = useCallback(
    (s: Session) => {
      refreshSeq.current++
      game.clearSession()
      sessionRef.current = null
      setSession(null)
      setState(null)
      setLoadError(null)
      setLoading(false)
      showToast('Stará hra sa ukončila, si späť doma 🏠')
      void game.leaveGame(s.code, s.token).catch(() => {
        /* odchod je best-effort, domov sa vráti tak či tak */
      })
    },
    [showToast],
  )

  const refresh = useCallback(async () => {
    const s = sessionRef.current
    if (!s) return
    // Slabý signál (dávka 4): refreshy sa nezhlukujú — kým jeden beží,
    // ďalšie sa zlejú do jedného opakovania hneď po ňom.
    if (refreshInFlightRef.current) {
      refreshQueuedRef.current = true
      return
    }
    refreshInFlightRef.current = true
    const seq = ++refreshSeq.current
    try {
      const next = await game.getState(s.code, s.token)
      if (seq !== refreshSeq.current) return
      // Session bez pečiatky aktivity: včerajšiu hru spozná vek hry.
      const stored = game.loadSession() ?? s
      if (game.isSessionStale(stored, next.createdAt)) {
        autoLeaveStale(s)
        return
      }
      if (document.visibilityState === 'visible') game.touchSession()
      // Pauza: session si ju pamätá, 2h limit nečinnosti hru neukončí.
      const sess = game.loadSession()
      if (sess && !!sess.paused !== !!next.pause) {
        game.saveSession({ ...sess, paused: !!next.pause })
      }
      refreshFailuresRef.current = 0
      setState(next)
      setLoadError(null)
    } catch (e) {
      if (seq !== refreshSeq.current) return
      refreshFailuresRef.current += 1
      // Pri výpadku spojenia ostáva posledný známy stav hry na obrazovke
      // a ukáže sa len banner — hra sa po návrate signálu obnoví sama.
      // Chyba hry zo servera (vyhodený hráč…) sa ukáže ako doteraz.
      if (!game.isConnectionError(e) || !firstLoadDone.current) {
        setLoadError(errMsg(e))
      }
    } finally {
      refreshInFlightRef.current = false
      if (!firstLoadDone.current) {
        firstLoadDone.current = true
        setLoading(false)
      }
      if (refreshQueuedRef.current) {
        refreshQueuedRef.current = false
        void refresh()
      }
    }
  }, [autoLeaveStale])

  // Stav spojenia pre banner + samoobnova (dávka 4): po návrate signálu
  // hneď obnov stav a znovu pripoj Realtime kanál.
  useEffect(() => {
    let wasDown = game.getConnectionStatus() !== 'online'
    const off = game.onConnectionChange((status) => {
      setConnection(status)
      if (status !== 'online') {
        wasDown = true
        return
      }
      if (wasDown) {
        wasDown = false
        setReconnectNonce((n) => n + 1)
        if (sessionRef.current) {
          showToast('📡 Spojenie je späť — si znova v hre ✓')
          void refresh()
        }
      }
    })
    const onOnline = () => {
      setReconnectNonce((n) => n + 1)
      void refresh()
    }
    window.addEventListener('online', onOnline)
    return () => {
      off()
      window.removeEventListener('online', onOnline)
    }
  }, [refresh, showToast])

  // Deep link https://blizko.win/?code=XXXX (QR kód): rovno pripojí do hry
  // bez potvrdzovania — s uloženým menom automaticky, bez mena sa opýta
  // len na meno. Keď už beží session, parameter sa len vyčistí z adresy.
  useEffect(() => {
    try {
      // Testovací režim ?test=1 / ?test=0 (13. 12. 2026): príznak sa
      // uloží do localStorage a parameter sa vyčistí z adresy.
      game.isTestMode()
      const params = new URLSearchParams(window.location.search)
      const raw = params.get('code')
      // QR kód Súboja mozgov: ?suboj=KÓD pripojí priamo do kvízu v krčme.
      const subojRaw = params.get('suboj')
      let subojQr = false
      if (subojRaw) {
        const c = subojRaw.toUpperCase().replace(/[^A-Z0-9]/g, '')
        if (c.length >= 4 && c.length <= 6) {
          subojQr = true
          setSubojInitialCode(c)
          setSubojEntry('tim')
          setSubojPage(true)
          setSubojOpen(true)
        }
      }
      const hadTest = params.has('test')
      if (!raw && !hadTest && !subojRaw) return
      params.delete('code')
      params.delete('test')
      params.delete('suboj')
      const rest = params.toString()
      window.history.replaceState(null, '', (subojQr ? '/subojmozgov' : window.location.pathname) + (rest ? `?${rest}` : ''))
      if (raw) {
        const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
        if (code.length >= 4 && code.length <= 6 && !game.loadSession()) {
          autoJoinRef.current(code)
        }
      }
    } catch {
      /* deep link nesmie pokaziť načítanie */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Obnova session pri otvorení appky + odomknutie zvuku prvým dotykom.
  useEffect(() => {
    const onInteract = () => unlockAudio()
    window.addEventListener('pointerdown', onInteract)
    window.addEventListener('keydown', onInteract)
    try { localStorage.removeItem('blizko-last-party') } catch { /* ignore */ }
    const s = game.loadSession()
    if (s && game.isSessionStale(s)) {
      // Viac ako 2 hodiny nečinnosti — stará hra sa ukončí sama.
      autoLeaveStale(s)
    } else if (s) {
      sessionRef.current = s
      setSession(s)
      void refresh()
    } else {
      setLoading(false)
    }
    // Návrat z pozadia po dlhej nečinnosti: skontroluj starú hru hneď,
    // pri skrytí appky si zapamätaj čas aktivity.
    const onVisibility = () => {
      const cur = sessionRef.current
      if (!cur) return
      if (document.visibilityState === 'hidden') {
        game.touchSession()
        return
      }
      const stored = game.loadSession() ?? cur
      if (game.isSessionStale(stored)) {
        autoLeaveStale(cur)
      } else {
        void refresh()
      }
    }
    const onPageHide = () => game.touchSession()
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('pagehide', onPageHide)
    return () => {
      window.removeEventListener('pointerdown', onInteract)
      window.removeEventListener('keydown', onInteract)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('pagehide', onPageHide)
    }
  }, [refresh, autoLeaveStale])

  // Počítadlo návštevníkov (migrácia 0016): raz pri načítaní appky zapíše
  // návštevu zariadenia a vráti dnešný počet. Bez migrácie ostane null
  // a pod Viac sa nič navyše nezobrazí.
  useEffect(() => {
    let alive = true
    // Rýchlejší štart (dávka 4): počítadlo návštev, záloha zariadenia
    // aj prednačítanie chunkov až po prvom vykreslení, nech nebrzdia
    // domovskú obrazovku. Záloha zariadenia: samoobnova, ak dáta
    // chýbajú, a denná snímka (dávka 4).
    const t = window.setTimeout(() => {
      if (autoRestoreIfMissing()) {
        setProfile(readProfile())
        setName(readLastName())
        setJoinName(readLastName())
        setArchive(game.loadArchive())
      }
      autoLocalBackup()
      prefetchGameChunks()
      void game.registerVisit().then((n) => {
        if (alive && n !== null) setTodayVisitors(n)
      })
    }, 1200)
    return () => {
      alive = false
      window.clearTimeout(t)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Dnešné štatistiky na domovskej obrazovke (len keď nie si v hre) — obnovujú sa každých 30 s.
  useEffect(() => {
    if (session) return
    let alive = true
    const load = () => {
      void game
        .getTodayStats()
        .then((s) => {
          if (!alive) return
          setTodayStats(s)
          // B10: null = nepodarilo sa načítať (offline/chyba) — ukáž
          // chybový stav namiesto večného „Načítavam štatistiky…".
          setStatsFailed(s === null)
        })
        .catch(() => {
          if (alive) setStatsFailed(true)
        })
    }
    load()
    const timer = window.setInterval(load, 30000)
    return () => {
      alive = false
      window.clearInterval(timer)
    }
  }, [session])

  // Polling každé 2 s + Realtime pingy (synchronizácia 13. 12. 2026).
  // Pri slabom signáli (dávka 4) sa interval predlžuje (2 → 4 → 6 → 8 s),
  // aby sa požiadavky nehromadili; po úspechu je späť na 2 s a návrat
  // spojenia refresh spustí hneď (efekt vyššie).
  useEffect(() => {
    if (!session) return
    let alive = true
    let timer = 0
    const loop = () => {
      if (!alive) return
      void refresh()
      const failures = refreshFailuresRef.current
      const delay = failures === 0 ? 2000 : Math.min(8000, 2000 + failures * 2000)
      timer = window.setTimeout(loop, delay)
    }
    timer = window.setTimeout(loop, 2000)
    return () => {
      alive = false
      window.clearTimeout(timer)
    }
  }, [session, refresh])

  // Natívny inštalačný prompt (Chrome/Android) — zachytiť, aby ho karta
  // „Pridať na plochu" mohla ukázať ako tlačidlo „Inštalovať".
  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setInstallPrompt(e as BeforeInstallPromptEvent)
    }
    window.addEventListener('beforeinstallprompt', onPrompt)
    return () => window.removeEventListener('beforeinstallprompt', onPrompt)
  }, [])

  // Push: pri vstupe do hry zisti stav odberu; ak má prehliadač odber,
  // ale záznam v DB chýba (napr. po obnovení stránky), ulož ho znova.
  // Ak je povolenie udelené, ale odber v prehliadači chýba (napr. po
  // odchode z predošlej hry), vytvor ho potichu — bez systémového promptu.
  useEffect(() => {
    if (!session || !state) return
    lastGameRef.current = { gameId: state.gameId, playerId: state.me.id }
    let alive = true
    void (async () => {
      const s = await getPushState()
      if (!alive) return
      if (s === 'default' && Notification.permission === 'granted') {
        const r = await subscribePush(state.gameId, state.me.id)
        if (!alive) return
        setPushState(r.state)
        setPushFailStep(r.failStep)
        return
      }
      setPushState(s)
      if (s === 'subscribed') {
        await ensurePushRow(state.gameId, state.me.id)
      }
    })()
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, state?.gameId])

  useEffect(() => {
    if (!session || !state?.gameId) return
    const unsub = game.subscribeToGame(state.gameId, () => void refresh())
    return unsub
    // reconnectNonce: po návrate signálu sa kanál pripojí nanovo (dávka 4).
  }, [state?.gameId, session, refresh, reconnectNonce])


  // Tikanie časomiery (lokálne odpočítavanie každú sekundu).
  useEffect(() => {
    if (!state || state.status !== 'playing' || !state.endsAt) return
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [state?.status, state?.endsAt])

  // Odpočítavanie vedomostnej otázky v rozstrele (každú sekundu).
  useEffect(() => {
    if (
      !state?.tiebreak ||
      state.tiebreak.phase !== 'quiz' ||
      !state.tiebreak.quiz ||
      state.tiebreak.quiz.closed
    ) {
      return
    }
    const t = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(t)
  }, [state?.tiebreak?.phase, state?.tiebreak?.quiz?.questionNo, state?.tiebreak?.quiz?.closed])

  // Brožúra: zvuk obálky pri novej misii, body priletia + konfety pri
  // nachytaní, oznámenie novému hostiteľovi, fanfára vo finále klasiky.
  useEffect(() => {
    if (!state || state.mode !== 'classic') return
    const mid = state.myMission?.id ?? null
    if (mid && prevMissionIdRef.current && prevMissionIdRef.current !== mid && state.status === 'playing') {
      playEnvelope()
      if (state.myMission?.special) showToast('⭐ Špeciálne kolo! Nová špeciálna misia za 2 body.')
    }
    if (mid) prevMissionIdRef.current = mid
    const myScore = state.me.score
    if (prevMyScoreRef.current != null && myScore > prevMyScoreRef.current && state.status === 'playing') {
      const gained = myScore - prevMyScoreRef.current
      setPointsFly(gained)
      setCatchConfetti((c) => c + 1)
      playWinJingle()
      window.setTimeout(() => setPointsFly(null), 2200)
    }
    prevMyScoreRef.current = myScore
    if (prevIsHostRef.current === false && state.me.isHost) {
      showToast('👑 Stal si sa hostiteľom — prebral si hru po odchode hostiteľa.')
    }
    prevIsHostRef.current = state.me.isHost
  }, [state, showToast])

  // Bod 15: rýchla reakcia z upozornenia — appka sa otvorí s
  // ?claimAction=confirm|deny a odpovie jedným ťuknutím na tlačidlo
  // v upozornení (service worker), bez hľadania karty.
  useEffect(() => {
    if (!state || !session || claimActionDoneRef.current) return
    try {
      const action = new URLSearchParams(window.location.search).get('claimAction')
      if (!action || state.incoming.length === 0) return
      claimActionDoneRef.current = true
      const params = new URLSearchParams(window.location.search)
      params.delete('claimAction')
      const rest = params.toString()
      window.history.replaceState(null, '', window.location.pathname + (rest ? `?${rest}` : ''))
      const inc = state.incoming[0]
      void runAction(async () => {
        await game.respondClaim(session.code, session.token, inc.missionId, action === 'confirm')
      })
    } catch { /* ignore */ }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state, session])

  // Zvuky podľa prechodov stavu (SPEC kap. 10).
  useEffect(() => {
    if (!state) return
    const key = `${state.code}:${state.round}`
    if (stateKeyRef.current !== key) {
      stateKeyRef.current = key
      seenIncomingRef.current = new Set()
      incomingInitRef.current = false
      incomingSeenAtRef.current = new Map()
      incomingRemindedRef.current = new Set()
      prevStatusRef.current = state.status
      gongPlayedRef.current = false
      quizNoRef.current = null
    }
    // Záverečná fanfára: len pri prechode playing → finished po vypršaní časomiery,
    // alebo v režime Hádaj slovo po dosiahnutí cieľového skóre.
    // Keď sa spustí rozstrel, fanfára sa nehrá — hra ešte nie je rozhodnutá.
    const timerExpired = state.endsAt != null && Date.parse(state.endsAt) <= Date.now()
    const target = state.targetScore
    const targetReached =
      state.mode === 'guess' &&
      target != null &&
      state.players.some((p) => p.score >= target)
    if (
      prevStatusRef.current === 'playing' &&
      state.status === 'finished' &&
      (timerExpired || targetReached) && !state.tiebreak
    ) {
      playFinale()
    }
    // Bod 23: fanfára víťaza vo finále klasiky (aj pri ukončení hostiteľom).
    if (state.mode === 'classic' && prevStatusRef.current === 'playing' && state.status === 'finished' && !state.tiebreak) {
      playFanfare()
    }
    prevStatusRef.current = state.status

    // Fanfára pri víťazovi rozstrelu (raz pri prechode z aktívnej fázy do 'done').
    const tbPhase = state.tiebreak?.phase ?? null
    if (
      tbPhase === 'done' &&
      (tiebreakPhaseRef.current === 'choose' ||
        tiebreakPhaseRef.current === 'tictactoe' ||
        tiebreakPhaseRef.current === 'quiz')
    ) {
      playFinale()
    }
    // Cinknutie pri novej otázke rozstrelu.
    const tbQuiz = tbPhase === 'quiz' ? state.tiebreak?.quiz : null
    if (tbQuiz && !tbQuiz.closed) {
      const qKey = `${tbQuiz.questionNo}`
      if (quizNoRef.current !== qKey) {
        quizNoRef.current = qKey
        playDing()
      }
    }
    tiebreakPhaseRef.current = tbPhase

    // Napínavá slučka: len pri NOVEJ žiadosti; tá z prvého načítania je tichá.
    // Nová žiadosť navyše cinkne a zavibruje (vibrácia aj pri vypnutom zvuku).
    const ids = new Set(state.incoming.map((i) => i.missionId))
    const seenNow = Date.now()
    if (!incomingInitRef.current) {
      ids.forEach((id) => {
        seenIncomingRef.current.add(id)
        if (!incomingSeenAtRef.current.has(id)) incomingSeenAtRef.current.set(id, seenNow)
      })
      incomingInitRef.current = true
    } else {
      const fresh = [...ids].filter((id) => !seenIncomingRef.current.has(id))
      if (fresh.length > 0) {
        startHeartbeatLoop()
        playDing()
        buzzClaim()
        fresh.forEach((id) => incomingSeenAtRef.current.set(id, seenNow))
        // C4: nový nárok nesmie ostať mimo obrazovky — banner + scroll
        // na kartu „Nachytal ťa?" (po vykreslení).
        showToast('😱 Niekto ťa nachytal — potvrď to v appke!')
        window.setTimeout(() => {
          document
            .querySelector('.incoming-card')
            ?.scrollIntoView({ behavior: 'smooth', block: 'center' })
        }, 80)
      }
      ids.forEach((id) => seenIncomingRef.current.add(id))
    }
    // Zmiznuté nároky (odpoveď) vypadnú zo sledovania — aby opakovaný nárok
    // tej istej misie znova cinkol a aby sa pripomenutie neopakovalo.
    for (const id of [...incomingSeenAtRef.current.keys()]) {
      if (!ids.has(id)) {
        incomingSeenAtRef.current.delete(id)
        incomingRemindedRef.current.delete(id)
        seenIncomingRef.current.delete(id)
      }
    }
    if (ids.size === 0) stopHeartbeatLoop()

    // Gong + tikanie v poslednej minúte (aj pri pripojení do nej).
    if (state.status === 'playing' && state.endsAt) {
      const rem = Date.parse(state.endsAt) - Date.now()
      if (rem <= 60000 && rem > 0 && !gongPlayedRef.current) {
        gongPlayedRef.current = true
        playGong()
        startTicking()
      }
      if (rem <= 0) stopTicking()
    } else {
      stopTicking()
    }
  }, [state])

  // Pripomenutie nároku po 60 s: vibrácia + cinknutie, najviac 1× za nárok.
  // Prvé cinknutie pri príchode nároku (bod 4) je inde — toto je len opakovanie.
  useEffect(() => {
    if (!session) return
    const t = window.setInterval(() => {
      const now = Date.now()
      for (const [id, firstSeen] of incomingSeenAtRef.current) {
        if (now - firstSeen > 60000 && !incomingRemindedRef.current.has(id)) {
          incomingRemindedRef.current.add(id)
          buzzClaim()
          playDing()
        }
      }
    }, 10000)
    return () => window.clearInterval(t)
  }, [session])


  // Zvuky režimu Hádaj slovo podľa prechodov stavu slova (len raz na prechod).
  useEffect(() => {
    const g = state?.guess
    if (!state || state.mode !== 'guess' || !g) {
      prevGuessRef.current = null
      return
    }
    const prev = prevGuessRef.current
    const cur = { status: g.status, wordNo: g.wordNo, buzzedBy: g.buzzedByName }
    if (prev && prev.wordNo === g.wordNo) {
      if (prev.status === 'guessing' && g.status === 'judging') {
        // Niekto sa prihlásil — ding na všetkých telefónoch, opisujúcemu aj vibrácia.
        playObrazokBuzz()
        if (g.isDescriber && typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([120, 60, 120])
        }
      } else if (g.status === 'done' && (prev.status === 'judging' || prev.status === 'guessing')) {
        // Slovo skončilo — uhádnuté = fanfára, neuhádnuté = buzzer.
        if (g.buzzedByName) playWinJingle()
        else playBuzzer()
      }
    }
    prevGuessRef.current = cur
  }, [state])

  // Zvuky režimu Chameleón podľa prechodov stavu kola (len raz na prechod).
  const prevChamRef = useRef<{ phase: string; round: number; clueTurn: string | null; voted: number } | null>(null)
  useEffect(() => {
    const c = state?.chameleon
    if (!state || state.mode !== 'chameleon' || !c) {
      prevChamRef.current = null
      return
    }
    const prev = prevChamRef.current
    const cur = { phase: c.phase, round: c.round, clueTurn: c.clueTurnName, voted: c.votedCount }
    if (prev && prev.round === c.round) {
      if ((prev.phase === 'clues' || prev.phase === 'accused') && c.phase === 'voting') playChameleonDrama()
      else if (c.phase === 'reveal' && prev.phase !== 'reveal') {
        if (c.chameleonWon) playChameleonDark()
        else playChameleonFanfare()
      } else if (c.phase === 'clues' && prev.clueTurn !== c.clueTurnName && c.clueTurnName) {
        // Nový hovoriaci v poradí nápoved — cinknutie len tomu, kto je na rade.
        const me = state.players.find((p) => p.isMe)
        if (me && c.clueTurnName === me.name) {
          playChameleonChime()
          if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(120)
        }
      }
    } else if (c.phase === 'clues' && (!prev || prev.round !== c.round)) {
      // Nové kolo — rozdanie: šuchnutie, chameleón tichý tón + vibrácia.
      playChameleonDeal()
    }
    if (prev && prev.phase !== 'finished' && c.phase === 'finished') playFinale()
    prevChamRef.current = cur
  }, [state])

  // Pripomienka nehlasujúcim po 30 s (F5 A): zvuk + vibrácia, najviac 1× za hlasovanie.
  const chamVoteRemindRef = useRef<{ key: string; since: number } | null>(null)
  useEffect(() => {
    const c = state?.chameleon
    if (!state || state.mode !== 'chameleon' || !c || c.phase !== 'voting' || c.iVoted) {
      if (!c || c.phase !== 'voting') chamVoteRemindRef.current = null
      return
    }
    if (!chamVoteRemindRef.current || chamVoteRemindRef.current.key !== `${c.round}:${c.clueRound}`) {
      chamVoteRemindRef.current = { key: `${c.round}:${c.clueRound}`, since: Date.now() }
    }
    const t = window.setInterval(() => {
      const r = chamVoteRemindRef.current
      if (r && Date.now() - r.since > 30000) {
        playDing()
        if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate([150, 80, 150])
        chamVoteRemindRef.current = null
      }
    }, 5000)
    return () => window.clearInterval(t)
  }, [state?.chameleon?.phase, state?.chameleon?.round, state?.chameleon?.clueRound, state?.chameleon?.iVoted])

  // K5: toast „X sa vrátil do hry" pre ostatných (bez PINu). Prvé načítanie
  // hry odtlačky len zapíše; návrat sa pozná podľa zmeny odtlačku tokenu.
  useEffect(() => {
    if (!state) {
      returnStampsRef.current = null
      return
    }
    const prev = returnStampsRef.current
    const stamps = new Map(state.players.map((pl) => [pl.id, pl.returnStamp]))
    if (prev && prev.gameId === state.gameId) {
      for (const pl of state.players) {
        const before = prev.stamps.get(pl.id)
        if (before !== undefined && before !== pl.returnStamp && !pl.isMe) {
          showToast(`${pl.name} sa vrátil/a do hry`)
        }
      }
    }
    returnStampsRef.current = { gameId: state.gameId, stamps }
  }, [state, showToast])

  // Lokálny archív: uložiť pri prvom zobrazení finished v danom kole.
  useEffect(() => {
    if (!state || state.status !== 'finished') return
    const key = `${state.code}:${state.round}`
    if (archiveSavedRef.current === key) return
    archiveSavedRef.current = key
    const max = state.players.length > 0 ? Math.max(...state.players.map((p) => p.score)) : 0
    let winners = max > 0 ? state.players.filter((p) => p.score === max).map((p) => p.name) : []
    // Hádaj kto po odchode: zápas bez celkového víťaza (R10 B).
    if (state.mode === 'hadajkto' && state.hadajkto?.endedByLeave) winners = []
    if (state.mode === 'hadajkto' && state.hadajkto?.matchWinnerName) {
      winners = [state.hadajkto.matchWinnerName]
    }
    // Neprezraď!: víťazom archívu je víťazný tím.
    if (state.mode === 'neprezrad' && state.neprezrad) {
      winners =
        state.neprezrad.winnerTeam !== null
          ? state.neprezrad.teamMembers[state.neprezrad.winnerTeam]
          : []
    }
    if (state.asociacie?.clovece) {
      winners = state.asociacie.clovece.winnerNames
    }
    // Šarády: víťazi zo servera (tím alebo hráč), remíza bez víťaza.
    if (state.asociacie?.sarady) {
      winners = state.asociacie.sarady.tie ? [] : state.asociacie.sarady.winnerNames
    }
    // Čmáranica v tímoch: víťazom archívu je víťazný tím (F3/F8).
    if (state.mode === 'kresli' && state.kresli?.teamsEnabled) {
      const [a, b] = state.kresli.teamScores
      if (a !== b) winners = state.kresli.teamMembers[a > b ? 0 : 1]
    }
    // Galéria kresieb do archívu (F3) — len posledných 12, ťahy zriedené,
    // aby sa archív zmestil do localStorage.
    const gallery =
      state.mode === 'kresli' && state.kresli
        ? state.kresli.gallery.slice(-12).map((g) => ({
            word: g.word,
            drawerName: g.drawerName,
            winnerName: g.winnerName,
            strokes: g.strokes
              ? g.strokes.map((st) => {
                  const step = Math.max(1, Math.floor(st.p.length / 400))
                  const p: number[] = []
                  for (let i = 0; i + 1 < st.p.length; i += 2 * step) p.push(st.p[i], st.p[i + 1])
                  return { c: st.c, w: st.w, p }
                })
              : null,
          }))
        : undefined
    const entry: ArchiveEntry = {
      id: `${state.code}:${state.round}:${state.players
        .map((p) => `${p.id}.${p.score}.${p.totalPoints}`)
        .join(',')}`,
      code: state.code,
      at: new Date().toISOString(),
      round: state.round,
      winners,
      players: state.players.map((p) => ({ name: p.name, score: p.score, totalPoints: p.totalPoints })),
      mode: archiveModeOf(state),
      gallery,
      test:
        game.isTestMode() ||
        state.players.some((p) => !p.isBot && game.isTestPlayerName(p.name)),
    }
    setArchive(game.saveArchiveEntry(entry))
  }, [state])

  // Lokálny archív: po rozhodnutí rozstrelu prepísať víťazov na jedného
  // víťaza (rovnaké id záznamu → saveArchiveEntry starý záznam nahradí).
  useEffect(() => {
    if (!state || state.status !== 'finished' || !state.tiebreak) return
    const tb = state.tiebreak
    if (tb.phase !== 'done' || !tb.winnerId) return
    const key = `${state.code}:${state.round}:tb`
    if (tbArchiveRef.current === key) return
    tbArchiveRef.current = key
    const winner = state.players.find((p) => p.id === tb.winnerId)
    if (!winner) return
    const entry: ArchiveEntry = {
      id: `${state.code}:${state.round}:${state.players
        .map((p) => `${p.id}.${p.score}.${p.totalPoints}`)
        .join(',')}`,
      code: state.code,
      at: new Date().toISOString(),
      round: state.round,
      winners: [winner.name],
      players: state.players.map((p) => ({ name: p.name, score: p.score, totalPoints: p.totalPoints })),
      mode: archiveModeOf(state),
      test:
        game.isTestMode() ||
        state.players.some((p) => !p.isBot && game.isTestPlayerName(p.name)),
    }
    setArchive(game.saveArchiveEntry(entry))
  }, [state])

  // Štatistiky hráča: zapísať skončenú hru raz (deduplikácia podľa id
  // záznamu archívu). Pri remíze sa čaká na rozhodnutie rozstrelu,
  // aby výhra patrila skutočnému víťazovi.
  useEffect(() => {
    if (!state || state.status !== 'finished') return
    const tb = state.tiebreak
    if (tb && tb.phase !== 'done' && tb.phase !== 'cancelled') return
    const me = state.players.find((p) => p.isMe)
    if (!me) return
    const next = recordGameResult({
      id: `${state.code}:${state.round}:${state.players
        .map((p) => `${p.id}.${p.score}.${p.totalPoints}`)
        .join(',')}`,
      mode: archiveModeOf(state),
      won: myGameResult(state, me),
      points: me.score,
      catches: me.catches,
      caught: me.caught,
      guessed: state.asociacie?.sarady?.stats.find((st) => st.id === me.id)?.guessed ?? 0,
      test:
        game.isTestMode() ||
        state.players.some((p) => !p.isBot && game.isTestPlayerName(p.name)),
    })
    if (next) setPlayerStats(next)
  }, [state])

  // Potvrdenia sa resetujú pri zmene misie; skrytie úlohy (B6) sa obnoví
  // z localStorage pre tú istú misiu, nová misia je predvolene skrytá.
  useEffect(() => {
    setGiveUpConfirm(false)
    setSwapConfirm(false)
    const mid = state?.myMission?.id
    if (!mid) return
    try {
      const raw = localStorage.getItem('blizko-mission-hidden')
      const saved = raw ? (JSON.parse(raw) as { id: string; hidden: boolean }) : null
      setCensored(saved && saved.id === mid ? saved.hidden : true)
    } catch {
      setCensored(true)
    }
  }, [state?.myMission?.id])

  const enterGame = useCallback(
    (s: Session) => {
      sessionRef.current = s
      firstLoadDone.current = false
      setLoading(true)
      setState(null)
      setLoadError(null)
      setSession(s)
      void refresh()
    },
    [refresh],
  )

  const goHome = useCallback(() => {
    // Odchod z hry odber push upozornení v telefóne NERUŠÍ — záznam v DB
    // sa aj tak vymaže kaskádou s hráčom a odber sa prenesie do ďalšej hry.
    lastGameRef.current = null
    // Stav upozornení po odchode z hry obnov, neresetuj na „unsupported" —
    // odber v telefóne prežíva a karta na Viac má ukazovať pravdu.
    void refreshPushState()
    game.clearSession()
    sessionRef.current = null
    setSession(null)
    setState(null)
    setLoadError(null)
    setLeaveConfirm(false)
    setEndConfirm(false)
    setHomeTab('domov')
    setHomeView('grid')
    setCreateOpen(false)
    setJoinOpen(false)
    setKickId(null)
    stopHeartbeatLoop()
    stopTicking()
  }, [refreshPushState])

  // Po finále (31. 12. 2026): veľké tlačidlá Späť domov / Nová hra.
  // Malé „Odísť" hore hráč prehliadol a po dennej výzve nemal ako
  // zapnúť ďalšiu hru. Nová hra otvorí nastavenie tej istej hry
  // s predvyplneným menom; odchod zo skončenej hry je best-effort,
  // domov sa ide aj pri výpadku spojenia.
  const leaveFinishedGame = (destination: 'home' | 'new') => {
    if (!session || !state) return
    const s = session
    const mode: HomeMode = state.asociacie?.clovece
      ? 'clovece'
      : state.asociacie?.sarady
      ? 'sarady'
      : state.asociacie?.faraon
      ? 'faraon'
      : state.asociacie?.bingo
        ? 'bingo'
        : state.asociacie?.blesk
          ? 'blesk'
          : state.asociacie?.kto
            ? 'ktoznas'
            : state.mode === 'guess'
              ? 'hadaj'
              : state.mode === 'kresli'
                ? 'cmaranica'
                : state.mode === 'chameleon' ||
                    state.mode === 'hadajkto' ||
                    state.mode === 'asociacie' ||
                    state.mode === 'neprezrad' ||
                    state.mode === 'kviz' ||
                    state.mode === 'pesnicka' ||
                    state.mode === 'obrazok'
                  ? state.mode
                  : 'blizko'
    if (state.me.name) setName(state.me.name)
    void runAction(async () => {
      try {
        await game.leaveGame(s.code, s.token)
      } catch {
        /* skončená hra — domov sa ide aj tak */
      }
      goHome()
      if (destination === 'new') {
        setHomeMode(mode)
        setHomeTab('domov')
        setHomeView('game')
        setCreateOpen(true)
        setJoinOpen(false)
      }
    })
  }

  // Tlačidlo Späť (13. 12. 2026): appka si vkladá history záznamy pre
  // obrazovky (domov / stránka režimu / Pravidlá / Viac / hra), aby Späť
  // išlo o krok späť v appke, nie von z webu. Listovanie karuselom
  // (len zmena režimu na tej istej obrazovke) záznam len prepíše.
  // Späť počas hry hráča nevyhodí — ukáže potvrdenie odchodu.
  interface NavEntry {
    blizkoNav: true
    tab: 'domov' | 'pravidla' | 'viac'
    view: 'grid' | 'game'
    mode: HomeMode
    rulesMode: HomeMode
    inGame: boolean
  }
  const navLastRef = useRef<NavEntry | null>(null)
  const navApplyingRef = useRef(false)
  const navCurrentRef = useRef<NavEntry | null>(null)
  const navEntry: NavEntry = {
    blizkoNav: true,
    tab: homeTab,
    view: homeView,
    mode: homeMode,
    rulesMode,
    inGame: session !== null,
  }
  navCurrentRef.current = navEntry
  const navKey = `${navEntry.tab}|${navEntry.view}|${navEntry.mode}|${navEntry.rulesMode}|${navEntry.inGame ? 1 : 0}`
  useEffect(() => {
    const entry = navCurrentRef.current
    if (!entry) return
    if (navApplyingRef.current) {
      navApplyingRef.current = false
      navLastRef.current = entry
      return
    }
    const prev = navLastRef.current
    navLastRef.current = entry
    try {
      if (!prev) {
        window.history.replaceState(entry, '', window.location.href)
      } else if (
        prev.tab === entry.tab &&
        prev.view === entry.view &&
        prev.inGame === entry.inGame
      ) {
        // Len listovanie karuselom/pravidlami — prepísať, nie pridávať.
        window.history.replaceState(entry, '', window.location.href)
      } else {
        window.history.pushState(entry, '', window.location.href)
      }
    } catch {
      /* history nesmie rozbiť appku */
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [navKey])
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const entry = e.state as NavEntry | null
      if (!entry || entry.blizkoNav !== true) return
      const cur = navCurrentRef.current
      if (sessionRef.current && !entry.inGame) {
        // Späť počas hry: ostať v hre a opýtať sa na odchod.
        try {
          if (cur) window.history.pushState(cur, '', window.location.href)
        } catch {
          /* ignore */
        }
        setLeaveConfirm(true)
        return
      }
      if (entry.inGame && !sessionRef.current) {
        // Záznam hry po odchode z nej — hra sa nevzkriesi, ide sa domov.
        const home: NavEntry = { ...entry, tab: 'domov', view: 'grid', inGame: false }
        try {
          window.history.replaceState(home, '', window.location.href)
        } catch {
          /* ignore */
        }
        if (cur && cur.tab === 'domov' && cur.view === 'grid' && !cur.inGame) return
        navApplyingRef.current = true
        setHomeTab('domov')
        setHomeView('grid')
        return
      }
      if (
        cur &&
        cur.tab === entry.tab &&
        cur.view === entry.view &&
        cur.mode === entry.mode &&
        cur.rulesMode === entry.rulesMode &&
        cur.inGame === entry.inGame
      ) {
        return
      }
      navApplyingRef.current = true
      setHomeTab(entry.tab)
      setHomeView(entry.view)
      setHomeMode(entry.mode)
      setRulesMode(entry.rulesMode)
      setCreateOpen(false)
      setJoinOpen(false)
      setQrJoin(false)
      setSupportOpen(false)
      setBugOpen(false)
      setScanOpen(false)
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function runAction(
    fn: () => Promise<void>,
    opts?: { silentError?: boolean; key?: string },
  ): Promise<string | null> {
    if (opts?.key) {
      const existing =
        actionRunningRef.current?.opts?.key === opts.key
          ? actionRunningRef.current
          : actionQueueRef.current.find((item) => item.opts?.key === opts.key)
      if (existing) return existing.promise
    }
    let resolve!: (error: string | null) => void
    const promise = new Promise<string | null>((res) => {
      resolve = res
    })
    actionQueueRef.current.push({ fn, opts, resolve, promise })
    void pumpActions()
    return promise
  }

  async function pumpActions(): Promise<void> {
    if (actionRunningRef.current) return
    let item = actionQueueRef.current.shift()
    while (item) {
      actionRunningRef.current = item
      setActing(true)
      try {
        await item.fn()
        // Okamžitá aktualizácia po vlastnej akcii + ping ostatným
        // telefónom; refresh neblokuje ďalšie kliknutie.
        if (state?.gameId) game.sendChangedPing(state.gameId)
        void refresh()
        item.resolve(null)
      } catch (e) {
        const message = errMsg(e)
        if (!item.opts?.silentError) showToast(message)
        void refresh()
        item.resolve(message)
      } finally {
        actionRunningRef.current = null
      }
      item = actionQueueRef.current.shift()
    }
    setActing(false)
  }

  const handleCreate = () => {
    const cleanName = name.trim()
    if (cleanName.length < 2) {
      showToast('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
      return
    }
    const seconds =
      homeMode === 'chameleon' ||
      homeMode === 'cmaranica' ||
      homeMode === 'hadajkto' ||
      homeMode === 'asociacie' ||
      homeMode === 'neprezrad' ||
      homeMode === 'kviz' ||
      homeMode === 'pesnicka' ||
      homeMode === 'obrazok' || homeMode === 'ktoznas' || homeMode === 'blesk' || homeMode === 'bingo' || homeMode === 'faraon' || homeMode === 'sarady' || homeMode === 'clovece'
        ? null
        : duration === 'none'
          ? null
          : Number(duration)
    const mode: GameMode =
      homeMode === 'hadaj'
        ? 'guess'
        : homeMode === 'chameleon'
          ? 'chameleon'
          : homeMode === 'cmaranica'
            ? 'kresli'
            : homeMode === 'hadajkto'
              ? 'hadajkto'
              : homeMode === 'asociacie'
                ? 'asociacie'
                : homeMode === 'neprezrad'
                  ? 'neprezrad'
                  : homeMode === 'kviz'
                    ? 'kviz'
                    : homeMode === 'pesnicka'
                      ? 'pesnicka'
                      : homeMode === 'obrazok' || homeMode === 'ktoznas' || homeMode === 'blesk' || homeMode === 'bingo' || homeMode === 'faraon' || homeMode === 'sarady' || homeMode === 'clovece'
                        ? homeMode === 'obrazok' ? 'obrazok' : 'asociacie'
                        : 'classic'
    void runAction(async () => {
      const res = await game.createGame(
        cleanName,
        seconds,
        mode,
        mode === 'guess'
          ? targetScores.hadaj
          : mode === 'chameleon'
            ? targetScores.chameleon
            : mode === 'kresli'
              ? targetScores.cmaranica
              : mode === 'hadajkto'
                ? targetScores.hadajkto
                : mode === 'classic'
                  ? classicTarget
                  : null,
        // Len Horúci symbol (asociacie bez podhry) — Kto z nás/Blesk/
        // Bingo/Faraón si stav inicializujú samé a preset nepotrebujú.
        homeMode === 'asociacie' ? symbolPresetCreate : null,
      )
      rememberName(cleanName)
      if (homeMode === 'ktoznas') {
        await game.initKto(res.code, res.token)
      }
      if (homeMode === 'blesk') {
        await game.initBlesk(res.code, res.token)
      }
      if (homeMode === 'bingo') {
        await game.initBingo(res.code, res.token)
      }
      if (homeMode === 'faraon') {
        await game.initFaraon(res.code, res.token)
      }
      if (homeMode === 'sarady') {
        await game.initSarady(res.code, res.token)
      }
      if (homeMode === 'clovece') {
        await game.initClovece(res.code, res.token)
      }
      // Nastavenia zvolené pred vytvorením hry (30. 12. 2026) sa zapíšu
      // hneď po vytvorení/inicializácii; v lobby ich hostiteľ vie meniť ďalej.
      const applyPre = async () => {
        if (homeMode === 'blizko') {
          await game.updateClassicSettings(res.code, res.token, {
            category: pre.classicCategory,
            noAlcohol: pre.classicNoAlcohol,
          })
        } else if (homeMode === 'hadaj') {
          await game.updateGuessSettings(res.code, res.token, {
            difficulty: pre.guessDifficulty,
            categories: pre.guessCategories,
            questionSeconds: pre.guessQuestionSeconds,
            questionLimit: pre.guessQuestionLimit,
            familyMode: pre.guessFamily,
          })
        } else if (homeMode === 'chameleon') {
          await game.updateChameleonSettings(res.code, res.token, {
            difficulty: pre.chamDifficulty,
            clueSeconds: pre.chamClueSeconds,
            voteSeconds: pre.chamVoteSeconds,
            familyMode: pre.chamFamily,
          })
        } else if (homeMode === 'cmaranica') {
          await game.updateKresliSettings(res.code, res.token, {
            roundSeconds: pre.kresliRoundSeconds,
            difficulty: pre.kresliDifficulty,
            hintLevel: pre.kresliHint,
            teamsEnabled: pre.kresliTeams,
            familyMode: pre.kresliFamily,
          })
        } else if (homeMode === 'hadajkto') {
          await game.updateHadajKtoSettings(res.code, res.token, { theme: pre.hadajktoTheme })
        } else if (homeMode === 'asociacie') {
          await game.updateSymbolSettings(res.code, res.token, { toggles: pre.symbolToggles })
        } else if (homeMode === 'neprezrad') {
          await game.updateNeprezradSettings(res.code, res.token, {
            targetScore: pre.neprezradTarget,
            turnSeconds: pre.neprezradTurnSeconds,
            difficulty: pre.neprezradDifficulty,
            familyMode: pre.neprezradFamily,
          })
        } else if (homeMode === 'kviz') {
          await game.updateKvizSettings(res.code, res.token, {
            lengthMode: pre.kvizLengthMode,
            totalQuestions: pre.kvizTotalQuestions,
            targetScore: pre.kvizTarget,
            questionSeconds: pre.kvizQuestionSeconds,
            difficulty: pre.kvizDifficulty,
            daily: kvizDailyCreate,
            familyMode: pre.kvizFamily,
          })
        } else if (homeMode === 'pesnicka') {
          await game.updatePesnickaSettings(res.code, res.token, {
            categories: pre.pesnickaCategories.length
              ? pre.pesnickaCategories
              : [...game.PESNICKA_CATEGORIES],
            lengthMode: pre.pesnickaLengthMode,
            totalRounds: pre.pesnickaTotalRounds,
            targetScore: pre.pesnickaTarget,
            daily: pesnickaDailyCreate,
          })
        } else if (homeMode === 'obrazok') {
          await game.updateObrazokSettings(res.code, res.token, {
            speed: pre.obrazokSpeed,
            difficultyMode: pre.obrazokDifficulty,
            categories: pre.obrazokCategories,
            lengthMode: pre.obrazokLengthMode,
            totalRounds: pre.obrazokTotalRounds,
            targetScore: pre.obrazokTarget,
            daily: obrazokDailyCreate,
          })
        } else if (homeMode === 'ktoznas') {
          await game.updateKtoSettings(res.code, res.token, {
            totalRounds: pre.ktoRounds,
            familyMode: pre.ktoFamily,
          })
        } else if (homeMode === 'blesk') {
          await game.updateBleskSettings(res.code, res.token, { totalRounds: pre.bleskRounds })
        } else if (homeMode === 'bingo') {
          await game.updateBingoSettings(res.code, res.token, {
            lengthMode: pre.bingoLengthMode,
            totalRounds: pre.bingoRounds,
            targetScore: pre.bingoTarget,
            cardsPerPlayer: pre.bingoCards,
            tempoSeconds: pre.bingoTempo,
            pattern: pre.bingoPattern,
          })
        } else if (homeMode === 'sarady') {
          await game.updateSaradySettings(res.code, res.token, {
            playMode: pre.saradyPlayMode,
            lengthMode: pre.saradyLengthMode,
            targetScore: pre.saradyTarget,
            totalRounds: pre.saradyRounds,
            categories: pre.saradyCategories,
            familyMode: pre.saradyFamily,
          })
        } else if (homeMode === 'clovece') {
          await game.updateCloveceSettings(res.code, res.token, {
            botCount: pre.cloveceBots,
            speed: pre.cloveceSpeed,
          })
        }
      }
      await applyPre().catch(() => undefined)
      enterGame({ code: res.code, token: res.token })
    })
  }

  const performJoin = (code: string, cleanName: string, fromQr = false) => {
    void runAction(async () => {
      // Kód miestnosti Prípadu večera patrí do Prípadu, nie do bežnej
      // hry — hosť sa pripojí bez PIN-u rovno k partii.
      if (await pripadRoomInfo(code).catch(() => false)) {
        const ok = await joinPripadParty(code, cleanName)
        if (!ok) throw new Error('Pripojenie do miestnosti Prípadu sa nepodarilo.')
        return
      }
      try {
        try {
          // Najprv návrat podľa mena (existujúci hráč), inak nové pripojenie.
          const res = await game.rejoinGame(code, cleanName)
          rememberName(cleanName)
          enterGame({ code: res.code, token: res.token })
        } catch (e) {
          if (e instanceof Error && e.message.includes('Žiadny hráč s týmto menom')) {
            const res = await game.joinGame(code, cleanName)
            rememberName(cleanName)
            enterGame({ code: res.code, token: res.token })
          } else {
            throw e
          }
        }
      } catch (e) {
        // Automatické pripojenie zlyhalo (plná hra, zlý kód…) — ukáž
        // formulár, nech hráč vidí chybu a môže údaje opraviť.
        if (fromQr) {
          setQrJoin(false)
          setJoinOpen(true)
        }
        throw e
      }
    })
  }

  // Po naskenovaní QR kódu rovno do hry, bez potvrdzovania: s uloženým
  // menom automaticky, bez mena sa opýtame len na meno.
  autoJoinRef.current = (code: string) => {
    const saved = readLastName().trim()
    setJoinCode(code)
    setHomeTab('domov')
    setHomeView('grid')
    if (saved.length >= 2) {
      setJoinName(saved)
      performJoin(code, saved, true)
    } else {
      setQrJoin(true)
      setJoinOpen(true)
    }
  }

  const handleJoin = () => {
    const code = joinCode.trim().toUpperCase()
    if (code.length < 4 || code.length > 6) {
      showToast('Kód hry má 6 znakov (staršie hry 4) — nájdeš ho na telefóne hostiteľa.')
      return
    }
    const cleanName = joinName.trim()
    if (cleanName.length < 2) {
      showToast('Meno musí mať aspoň 2 znaky, nech ťa kamaráti spoznajú.')
      return
    }
    performJoin(code, cleanName, qrJoin)
  }

  const toggleSound = () => {
    const next = !soundOn
    setSoundEnabled(next)
    setSoundOn(next)
    if (!next) {
      stopHeartbeatLoop()
      stopTicking()
    }
  }

  const toggleIntro = () => {
    const next = !introOn
    saveIntroEnabled(next)
    setIntroOn(next)
    if (!next) setIntroMode(null)
  }

  const enablePush = () => {
    if (pushBusy) return
    setPushBusy(true)
    void (async () => {
      try {
        // Vnútri hry sa záznam uloží hneď do DB; z Viac bez hry vznikne
        // len odber v prehliadači a záznam doplní ensurePushRow pri
        // vstupe do hry.
        const r =
          session && state
            ? await subscribePush(state.gameId, state.me.id)
            : await subscribePush()
        setPushState(r.state)
        setPushFailStep(r.failStep)
        if (r.state === 'subscribed') {
          showToast('Upozornenia zapnuté ✓ — keď ťa niekto nachytá, zastihne ťa aj pri zamknutej obrazovke.')
        } else if (r.state === 'denied') {
          showToast('Upozornenia sú vypnuté v prehliadači.')
        } else if (r.state === 'error') {
          showToast('Upozornenia sa nepodarilo zapnúť.')
        }
      } finally {
        setPushBusy(false)
      }
    })()
  }

  const disablePush = () => {
    if (pushBusy) return
    setPushBusy(true)
    void (async () => {
      try {
        // Výslovné vypnutie v profile: zruší odber v prehliadači aj
        // záznam zariadenia (mimo hry sú id prázdne, maže sa len zariadenie).
        await unsubscribePush(state?.gameId ?? '', state?.me.id ?? '')
        await refreshPushState()
        showToast('Upozornenia vypnuté.')
      } finally {
        setPushBusy(false)
      }
    })()
  }

  const dismissInstallCard = () => {
    try {
      localStorage.setItem(INSTALL_DISMISSED_KEY, '1')
    } catch {
      /* ignore */
    }
  }

  const installApp = () => {
    if (!installPrompt) return
    const evt = installPrompt
    setInstallPrompt(null)
    void evt
      .prompt()
      .then(() => evt.userChoice)
      .then((choice) => {
        if (choice?.outcome === 'accepted') dismissInstallCard()
      })
      .catch(() => {
        /* ignore */
      })
  }

  const copyCode = async () => {
    if (!state) return
    try {
      await navigator.clipboard.writeText(state.code)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = state.code
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2500)
  }

  // Pozvánka odkazom (dávka 3): odkaz otvorí hru s predvyplneným kódom,
  // stačí zadať meno. Zdieľať vie každý hráč v lobby, nielen hostiteľ.
  const inviteUrl = state ? `https://blizko.win/?code=${state.code}` : 'https://blizko.win/'
  const [inviteCopied, setInviteCopied] = useState(false)
  const copyInviteLink = async () => {
    if (!state) return
    try {
      await navigator.clipboard.writeText(inviteUrl)
    } catch {
      const ta = document.createElement('textarea')
      ta.value = inviteUrl
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    setInviteCopied(true)
    window.setTimeout(() => setInviteCopied(false), 2500)
  }
  const shareGame = async () => {
    if (!state) return
    const text = `Pridaj sa k mojej hre ?BLIZKO! Otvor odkaz a zadaj svoje meno — kód ${state.code} sa predvyplní sám.`
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '?BLIZKO! — pozvánka do hry', text, url: inviteUrl })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
        /* iné zlyhanie zdieľania → skopíruj odkaz */
      }
    }
    await copyInviteLink()
  }

  const shareGuessImage = async () => {
    if (!state) return
    try {
      const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 1000
      const ctx = canvas.getContext('2d'); if (!ctx) return
      const grad = ctx.createLinearGradient(0,0,0,1000); grad.addColorStop(0,'#4c1d95'); grad.addColorStop(1,'#db2777')
      ctx.fillStyle = grad; ctx.fillRect(0,0,800,1000); ctx.fillStyle = '#fff'; ctx.textAlign = 'center'
      ctx.font = 'bold 60px sans-serif'; ctx.fillText('💬 Hádaj slovo', 400, 110)
      const sorted = [...state.players].sort((a,b)=>b.totalPoints-a.totalPoints)
      ctx.font = 'bold 44px sans-serif'
      if (sorted[0]) ctx.fillText(`🏆 ${sorted[0].name}`, 400, 195)
      ctx.font = '32px sans-serif'
      sorted.forEach((pl,i)=>ctx.fillText(`${i+1}. ${pl.name} — ${pl.totalPoints} ${bodWord(pl.totalPoints)}`,400,285+i*52))
      if (state.guess?.bestGuesserName) ctx.fillText(`Najlepší hádač: ${state.guess.bestGuesserName}`,400,330+sorted.length*52)
      ctx.font = 'bold 38px sans-serif'; ctx.fillText('?BLIZKO! · blizko.win',400,925)
      const blob = await new Promise<Blob|null>((res)=>canvas.toBlob(res,'image/png')); if (!blob) return
      const file = new File([blob],'hadaj-slovo-vysledky.png',{type:'image/png'})
      if (navigator.canShare?.({files:[file]})) await navigator.share({files:[file],title:'Hádaj slovo — výsledky'})
      else { const url=URL.createObjectURL(blob); const a=document.createElement('a'); a.href=url; a.download='hadaj-slovo-vysledky.png'; a.click(); URL.revokeObjectURL(url) }
    } catch { /* zdieľanie je doplnok */ }
  }
  const shareResults = async () => {
    if (!state) return
    const text = buildResultsText(state)
    // Bod 29: obrázok s výsledkami a logom ?BLIZKO! na zdieľanie.
    try {
      const canvas = document.createElement('canvas')
      canvas.width = 1080
      canvas.height = 1350
      const ctx = canvas.getContext('2d')
      if (ctx) {
        const grad = ctx.createLinearGradient(0, 0, 0, 1350)
        grad.addColorStop(0, '#3b1470')
        grad.addColorStop(1, '#12082e')
        ctx.fillStyle = grad
        ctx.fillRect(0, 0, 1080, 1350)
        ctx.textAlign = 'center'
        ctx.font = '900 120px system-ui, sans-serif'
        ctx.fillStyle = '#ffd23f'
        ctx.fillText('?', 300, 220)
        ctx.fillStyle = '#ffffff'
        ctx.fillText('BLIZKO', 560, 220)
        ctx.fillStyle = '#ff4fa3'
        ctx.fillText('!', 810, 220)
        ctx.font = '700 52px system-ui, sans-serif'
        ctx.fillStyle = '#ffffff'
        ctx.fillText('Výsledky večera 🏆', 540, 340)
        ctx.font = '600 54px system-ui, sans-serif'
        text.split('\n').slice(2, 14).forEach((line, i) => {
          ctx.fillText(line, 540, 470 + i * 78)
        })
        ctx.font = '700 48px system-ui, sans-serif'
        ctx.fillStyle = '#ffd23f'
        ctx.fillText('blizko.win', 540, 1260)
        const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/png'))
        if (blob) {
          const file = new File([blob], 'blizko-vysledky.png', { type: 'image/png' })
          if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
            await navigator.share({ title: '?BLIZKO! — výsledky večera', text, files: [file] })
            return
          }
          const a = document.createElement('a')
          a.href = URL.createObjectURL(blob)
          a.download = 'blizko-vysledky.png'
          a.click()
          URL.revokeObjectURL(a.href)
          setShareCopied(true)
          window.setTimeout(() => setShareCopied(false), 2000)
          return
        }
      }
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return
      // Obrázok sa nepodaril — pokračuje textové zdieľanie nižšie.
    }
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: '?BLIZKO! — výsledky večera', text })
        return
      } catch (e) {
        if (e instanceof DOMException && e.name === 'AbortError') return
        // Iná chyba zdieľania → skús schránku.
      }
    }
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      try {
        const ta = document.createElement('textarea')
        ta.value = text
        document.body.appendChild(ta)
        ta.select()
        document.execCommand('copy')
        document.body.removeChild(ta)
      } catch {
        showToast('Zdieľanie sa nepodarilo. Skús to znova.')
        return
      }
    }
    setShareCopied(true)
    window.setTimeout(() => setShareCopied(false), 2000)
  }

  const respond = (missionId: string, confirm: boolean) => {
    if (!session) return
    void runAction(async () => {
      await game.respondClaim(session.code, session.token, missionId, confirm)
      stopHeartbeatLoop()
      if (confirm) playBuzzer()
      else playWinJingle()
    })
  }

  const chooseTiebreak = (kind: 'tictactoe' | 'quiz') => {
    if (!session) return
    void runAction(async () => {
      await game.chooseTiebreak(session.code, session.token, kind)
    })
  }

  const playTicTacToe = (cell: number) => {
    if (!session) return
    void runAction(async () => {
      await game.playTicTacToe(session.code, session.token, cell)
    })
  }

  const nextTicTacToeRound = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextTicTacToeRound(session.code, session.token)
    })
  }

  const answerQuiz = (choice: number) => {
    if (!session) return
    void runAction(async () => {
      await game.answerQuiz(session.code, session.token, choice)
    })
  }

  const submitBug = () => {
    const msg = bugText.trim()
    if (msg.length < 3) {
      setBugError('Napíš prosím, čo sa stalo.')
      return
    }
    const email = bugEmail.trim()
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setBugError('Email nevyzerá správne — skontroluj ho, alebo ho nechaj prázdny.')
      return
    }
    setBugSending(true)
    setBugError('')
    void game
      .reportBug(
        session?.code ?? null,
        (state?.me.name ?? joinName.trim()) || null,
        msg,
        email || null,
      )
      .then((ok) => {
        setBugSending(false)
        if (ok) {
          setBugSent(true)
          setBugText('')
          setBugEmail('')
        } else {
          setBugError('Hlásenie sa nepodarilo odoslať. Skús to znova.')
        }
      })
  }

  const openBugForm = () => {
    setBugOpen(true)
    setBugSent(false)
    setBugError('')
  }

  const addCustomWord = async (word: string, category?: string) => {
    if (!session) return
    try {
      await game.addCustomWord(session.code, session.token, word, category ?? null)
      await refresh()
    } catch (e) {
      showToast(errMsg(e))
      throw e
    }
  }

  const nextChameleonClue = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextChameleonClue(session.code, session.token)
      },
      { silentError: auto, key: 'nextChameleonClue' },
    )
  }

  const startChameleonVoting = () => {
    if (!session) return
    void runAction(async () => {
      await game.startChameleonVoting(session.code, session.token)
    })
  }

  const voteChameleon = (playerId: string) => {
    if (!session) return
    void runAction(async () => {
      await game.voteChameleon(session.code, session.token, playerId)
    })
  }

  const guessChameleonWord = (word: string) => {
    if (!session) return
    void runAction(async () => {
      await game.guessChameleonWord(session.code, session.token, word)
    })
  }

  const continueAfterChameleonGuess = () => {
    if (!session) return
    void runAction(async () => {
      await game.continueAfterChameleonGuess(session.code, session.token)
    })
  }

  const nextChameleonRound = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextChameleonRound(session.code, session.token)
      },
      { silentError: auto, key: 'nextChameleonRound' },
    )
  }

  const cancelChameleonRound = () => {
    if (!session) return
    void runAction(async () => {
      await game.cancelChameleonRound(session.code, session.token)
    })
  }

  const updateChameleonSettings = (opts: {
    targetScore?: number | null
    difficulty?: ChameleonDifficulty
    chameleonCount?: number
    clueSeconds?: number
    voteSeconds?: number
    familyMode?: boolean
  }) => {
    if (!session) return
    void runAction(async () => {
      await game.updateChameleonSettings(session.code, session.token, opts)
    })
  }

  const pickKresliWord = (index: number) => {
    if (!session) return
    void runAction(async () => {
      await game.pickKresliWord(session.code, session.token, index)
    })
  }

  const submitKresliGuess = async (text: string): Promise<'correct' | 'wrong'> => {
    if (!session) throw new Error('Nie si v hre.')
    let result: 'correct' | 'wrong' | null = null
    const error = await runAction(
      async () => {
        result = await game.submitKresliGuess(session.code, session.token, text)
      },
      { silentError: true },
    )
    if (error || !result) throw new Error(error ?? 'Tip sa nepodarilo odoslať.')
    return result
  }

  const nextKresliRound = (auto: boolean): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    // Automatický posun: tichý — keď kolo medzitým posunul druhý
    // (kresliaci/hostiteľ), chyba sa neukazuje; hook posun zopakuje,
    // kým fáza ostáva reveal (retry automatických posunov).
    return runAction(
      async () => {
        await game.nextKresliRound(session.code, session.token)
      },
      { silentError: auto, key: 'nextKresliRound' },
    )
  }

  const cancelKresliRound = () => {
    if (!session) return
    void runAction(async () => {
      await game.cancelKresliRound(session.code, session.token)
    })
  }

  const voteKresliFunny = (round: number, kind: 'funny' | 'heart') => {
    if (!session) return
    void runAction(async () => {
      await game.voteKresliFunny(session.code, session.token, round, kind)
    })
  }

  const saveKresliStrokes = (round: number, strokes: game.KresliStroke[]) => {
    if (!session) return
    void game
      .saveKresliStrokes(session.code, session.token, round, strokes)
      .then(() => refresh())
      .catch(() => undefined)
  }

  const updateKresliSettings = (opts: {
    targetScore?: number
    roundSeconds?: number
    difficulty?: ChameleonDifficulty
    hintLevel?: game.KresliHintLevel
    teamsEnabled?: boolean
    familyMode?: boolean
  }) => {
    if (!session) return
    void runAction(async () => {
      await game.updateKresliSettings(session.code, session.token, opts)
    })
  }

  const pickHadajKtoCharacter = (characterId: string) => {
    if (!session) return
    void runAction(async () => {
      await game.pickHadajKtoCharacter(session.code, session.token, characterId)
    })
  }

  const answerHadajKtoQuestion = (answer: boolean) => {
    if (!session) return
    void runAction(async () => {
      await game.answerHadajKtoQuestion(session.code, session.token, answer)
    })
  }

  const guessHadajKtoCharacter = (characterId: string) => {
    if (!session) return
    void runAction(async () => {
      await game.guessHadajKtoCharacter(session.code, session.token, characterId)
    })
  }

  const nextHadajKtoRound = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextHadajKtoRound(session.code, session.token)
      },
      { silentError: auto, key: 'nextHadajKtoRound' },
    )
  }

  const reactHadajKto = (emoji: string) => {
    if (!session) return
    void runAction(async () => {
      await game.reactHadajKto(session.code, session.token, emoji)
    })
  }

  const updateHadajKtoSettings = (opts: {
    targetScore?: number
    theme?: game.HadajKtoTheme
  }) => {
    if (!session) return
    void runAction(async () => {
      await game.updateHadajKtoSettings(session.code, session.token, opts)
    })
  }

  const tapSymbol = (tick: number) => {
    if (!session) return
    void runAction(async () => {
      await game.tapSymbol(session.code, session.token, tick)
    })
  }

  const advanceSymbol = (
    intent: 'timeout' | 'next' | 'skipPractice',
  ): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.advanceSymbol(session.code, session.token, intent)
      },
      { silentError: intent === 'timeout', key: `advanceSymbol:${intent}` },
    )
  }

  const updateSymbolSettings = (opts: Parameters<typeof game.updateSymbolSettings>[2]) => {
    if (!session) return
    void runAction(async () => {
      await game.updateSymbolSettings(session.code, session.token, opts)
    })
  }

  const voteKto = (playerId: string) => {
    if (!session) return
    void runAction(async () => { await game.voteKto(session.code, session.token, playerId) })
  }
  const nextKtoRound = () => {
    if (!session) return
    void runAction(async () => { await game.nextKtoRound(session.code, session.token) })
  }
  const updateKtoSettings = (opts: { totalRounds?: number; familyMode?: boolean }) => {
    if (!session) return
    void runAction(async () => { await game.updateKtoSettings(session.code, session.token, opts) })
  }
  const submitBleskWord = async (text: string): Promise<string | null> => {
    if (!session) return 'Hra práve nebeží.'
    return runAction(
      async () => { await game.submitBleskWord(session.code, session.token, text) },
      { silentError: true },
    )
  }
  const revealBleskRound = (): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => { await game.revealBleskRound(session.code, session.token) },
      { silentError: true, key: 'revealBleskRound' },
    )
  }
  const nextBleskRound = () => {
    if (!session) return
    void runAction(async () => { await game.nextBleskRound(session.code, session.token) })
  }
  const updateBleskSettings = (opts: { totalRounds?: number }) => {
    if (!session) return
    void runAction(async () => { await game.updateBleskSettings(session.code, session.token, opts) })
  }
  const updateBingoSettings = (opts: Parameters<typeof game.updateBingoSettings>[2]) => {
    if (!session) return
    void runAction(async () => { await game.updateBingoSettings(session.code, session.token, opts) })
  }
  const bingoDrawControl = (
    action: 'start' | 'pause' | 'resume' | 'drawNow',
    auto = false,
  ): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => { await game.bingoDrawControl(session.code, session.token, action) },
      // Kľúč pre každú akciu: dvojklik sa nezaradí ako dve akcie
      // (runAction vráti bežiacu/zaradenú akciu s rovnakým kľúčom).
      { silentError: auto, key: `bingoDraw:${action}` },
    )
  }
  const markBingoNumber = (n: number) => {
    if (!session) return
    void runAction(async () => { await game.markBingoNumber(session.code, session.token, n) })
  }
  const claimBingo = async (): Promise<string | null> => {
    if (!session) return 'Hra práve nebeží.'
    let message: string | null = null
    const err = await runAction(
      async () => {
        const res = await game.claimBingo(session.code, session.token)
        message = res.message
      },
      // Dvojklik na BINGO! = jedna akcia, nie dve zaradené za sebou.
      { silentError: true, key: 'claimBingo' },
    )
    return err ?? message
  }
  const nextBingoRound = (): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    // Kľúč dedupuje dvojklik; panel navyše drží tlačidlo vypnuté do
    // refreshu, takže ukončenie kola/hry neodíde dvakrát.
    return runAction(
      async () => { await game.nextBingoRound(session.code, session.token) },
      { key: 'nextBingoRound' },
    )
  }
  const updateSaradySettings = (opts: Parameters<typeof game.updateSaradySettings>[2]) => {
    if (!session) return
    void runAction(async () => { await game.updateSaradySettings(session.code, session.token, opts) })
  }
  const pickSaradyCard = (index: number) => {
    if (!session) return
    void runAction(async () => { await game.pickSaradyCard(session.code, session.token, index) }, { key: 'pickSaradyCard' })
  }
  const skipSaradyWord = () => {
    if (!session) return
    void runAction(async () => { await game.skipSaradyWord(session.code, session.token) }, { key: 'skipSaradyWord' })
  }
  const confirmSaradyGuess = (guesserId: string) => {
    if (!session) return
    void runAction(async () => { await game.confirmSaradyGuess(session.code, session.token, guesserId) }, { key: 'confirmSaradyGuess' })
  }
  const nextSaradyTurn = () => {
    if (!session) return
    void runAction(async () => { await game.nextSaradyTurn(session.code, session.token) }, { key: 'nextSaradyTurn' })
  }
  const reactSarady = (emoji: string) => {
    if (!session) return
    // Reakcie bez fronty akcií: nesmú blokovať ťahy a chyba sa nehlási.
    void game.reactSarady(session.code, session.token, emoji).then(() => refresh()).catch(() => undefined)
  }
  const saveSaradyStrokes = (turnSeq: number, strokes: game.KresliStroke[]) => {
    if (!session) return
    void game.saveSaradyStrokes(session.code, session.token, turnSeq, strokes).catch(() => undefined)
  }
  const updateCloveceSettings = (opts: Parameters<typeof game.updateCloveceSettings>[2]) => {
    if (!session) return
    void runAction(async () => { await game.updateCloveceSettings(session.code, session.token, opts) })
  }
  const setCloveceSpectator = (spectator: boolean) => {
    if (!session) return
    void runAction(async () => { await game.setCloveceSpectator(session.code, session.token, spectator) })
  }
  const cloveceRoll = () => {
    if (!session) return
    void runAction(async () => { await game.cloveceRoll(session.code, session.token) }, { key: 'cloveceRoll' })
  }
  const cloveceMove = (pawn: number) => {
    if (!session) return
    void runAction(async () => { await game.cloveceMove(session.code, session.token, pawn) }, { key: 'cloveceMove' })
  }
  const cloveceBotStep = () => {
    if (!session) return
    void game.cloveceBotStep(session.code, session.token).then(() => refresh()).catch(() => undefined)
  }
  const reactClovece = (emoji: string) => {
    if (!session) return
    void game.reactClovece(session.code, session.token, emoji).then(() => refresh()).catch(() => undefined)
  }
  const faraonPlay = async (
    cards: game.FaraonCard[],
    chosenSuit: game.FaraonSuit | null,
    returnTargetId?: string | null,
  ): Promise<string | null> => {
    if (!session) return 'Hra práve nebeží.'
    return runAction(
      async () => { await game.faraonPlay(session.code, session.token, cards, chosenSuit, returnTargetId) },
      { silentError: true },
    )
  }
  const faraonDraw = async (): Promise<string | null> => {
    if (!session) return 'Hra práve nebeží.'
    return runAction(
      async () => { await game.faraonDraw(session.code, session.token) },
      { silentError: true },
    )
  }
  const faraonAccept = async (): Promise<string | null> => {
    if (!session) return 'Hra práve nebeží.'
    return runAction(
      async () => { await game.faraonAccept(session.code, session.token) },
      { silentError: true },
    )
  }
  const nextFaraonRound = () => {
    if (!session) return
    void runAction(async () => { await game.nextFaraonRound(session.code, session.token) })
  }
  const neprezradCardResult = (result: 'guessed' | 'forbidden' | 'skipped') => {
    if (!session) return
    void runAction(async () => {
      await game.neprezradCardResult(session.code, session.token, result)
    })
  }

  const endNeprezradTurn = () => {
    if (!session) return
    void runAction(async () => {
      await game.endNeprezradTurnEarly(session.code, session.token)
    })
  }

  const nextNeprezradTurn = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextNeprezradTurn(session.code, session.token)
    })
  }

  const reactNeprezrad = (emoji: string) => {
    if (!session) return
    void runAction(async () => {
      await game.reactNeprezrad(session.code, session.token, emoji)
    })
  }

  const updateNeprezradSettings = (opts: Parameters<typeof game.updateNeprezradSettings>[2]) => {
    if (!session) return
    void runAction(async () => {
      await game.updateNeprezradSettings(session.code, session.token, opts)
    })
  }

  const answerKviz = (choice: number) => {
    if (!session) return
    void runAction(async () => {
      await game.answerKviz(session.code, session.token, choice)
    })
  }

  const useKvizFifty = () => {
    if (!session) return
    void runAction(async () => {
      await game.useKvizFifty(session.code, session.token)
    })
  }

  const nextKvizQuestion = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextKvizQuestion(session.code, session.token)
      },
      { silentError: auto, key: 'nextKvizQuestion' },
    )
  }

  const updateKvizSettings = (opts: Parameters<typeof game.updateKvizSettings>[2]) => {
    if (!session) return
    void runAction(async () => {
      await game.updateKvizSettings(session.code, session.token, opts)
    })
  }

  const buzzPesnicka = () => {
    if (!session) return
    void runAction(async () => {
      await game.buzzPesnicka(session.code, session.token)
    })
  }

  const cancelPesnickaBuzz = () => {
    if (!session) return
    void runAction(async () => {
      await game.cancelPesnickaBuzz(session.code, session.token)
    })
  }

  const skipPesnickaSegment = () => {
    if (!session) return
    void runAction(async () => {
      await game.skipPesnickaSegment(session.code, session.token)
    })
  }

  const revealPesnicka = () => {
    if (!session) return
    void runAction(async () => {
      await game.revealPesnicka(session.code, session.token)
    })
  }

  const searchPesnicka = async (query: string) => {
    if (!session) return []
    return game.searchPesnicka(session.code, session.token, query)
  }

  const guessPesnicka = async (track: game.PesnickaSearchResult) => {
    if (!session) return null
    const s = session
    let res: 'correct' | 'wrong' | null = null
    const error = await runAction(
      async () => {
        res = await game.guessPesnicka(s.code, s.token, track.trackId, track.title, track.artist)
      },
      { silentError: true },
    )
    if (error) {
      showToast(error)
      return null
    }
    return res
  }

  const nextPesnickaRound = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextPesnickaRound(session.code, session.token)
    })
  }

  const updatePesnickaSettings = (opts: Parameters<typeof game.updatePesnickaSettings>[2]) => {
    if (!session) return
    void runAction(async () => {
      await game.updatePesnickaSettings(session.code, session.token, opts)
    })
  }

  const buzzObrazok = () => {
    if (!session) return
    void runAction(async () => {
      await game.buzzObrazok(session.code, session.token)
    })
  }

  const guessObrazok = async (text: string) => {
    if (!session) return null
    const s = session
    let res: Awaited<ReturnType<typeof game.guessObrazok>> | null = null
    const error = await runAction(
      async () => {
        res = await game.guessObrazok(s.code, s.token, text)
      },
      { silentError: true },
    )
    if (error) {
      showToast(error)
      return null
    }
    return res
  }

  const confirmObrazokTypo = async (accept: boolean) => {
    if (!session) return null
    const s = session
    let res: Awaited<ReturnType<typeof game.confirmObrazokTypo>> | null = null
    const error = await runAction(
      async () => {
        res = await game.confirmObrazokTypo(s.code, s.token, accept)
      },
      { silentError: true },
    )
    if (error) {
      showToast(error)
      return null
    }
    return res
  }

  const nextObrazokRound = () => {
    if (!session) return
    void runAction(async () => {
      await game.nextObrazokRound(session.code, session.token)
    })
  }

  const updateObrazokSettings = (opts: Parameters<typeof game.updateObrazokSettings>[2]) => {
    if (!session) return
    void runAction(async () => {
      await game.updateObrazokSettings(session.code, session.token, opts)
    })
  }

  // KF6: hostiteľ v lobby kvízu pošle pamäť videných otázok z telefónu,
  // aby sa otázky neopakovali medzi večermi.
  const kvizSeenSentRef = useRef<string>('')
  useEffect(() => {
    if (!session || !state || state.mode !== 'kviz' || state.status !== 'lobby') return
    if (!state.me.isHost) return
    const key = state.gameId
    if (kvizSeenSentRef.current === key) return
    kvizSeenSentRef.current = key
    const seen = readKvizSeen()
    if (seen.length === 0) return
    void game
      .updateKvizSettings(session.code, session.token, { seenIds: seen })
      .then(() => refresh())
      .catch(() => undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session, state?.gameId, state?.mode, state?.status, state?.me.isHost])

  const pauseGameNow = () => {
    if (!session) return
    void runAction(async () => { await game.pauseGame(session.code, session.token) }, { key: 'pauseGame' })
  }
  const resumeGameNow = () => {
    if (!session) return
    void runAction(async () => { await game.resumeGame(session.code, session.token) }, { key: 'resumeGame' })
  }
  const rematchGame = () => {
    if (!session) return
    const s = session
    void runAction(async () => {
      await game.rematch(s.code, s.token)
    })
  }

  const onReact = (missionId: string, emoji: string) => {
    if (!session) return
    void runAction(async () => {
      await game.addReaction(session.code, session.token, missionId, emoji)
    })
  }

  const buzzToGuess = () => {
    if (!session) return
    void runAction(async () => {
      await game.buzzToGuess(session.code, session.token)
    })
  }

  const cancelBuzz = () => {
    if (!session) return
    void runAction(async () => {
      await game.cancelBuzz(session.code, session.token)
    })
  }

  const judgeGuess = (correct: boolean) => {
    if (!session) return
    // Zvuk (fanfára/buzzer) hrá prechod stavu slova na 'done' — pozri efekt vyššie.
    void runAction(async () => {
      await game.judgeGuess(session.code, session.token, correct)
    })
  }

  const nextGuessWord = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextGuessWord(session.code, session.token)
      },
      { silentError: auto, key: 'nextGuessWord' },
    )
  }

  const swapGuessWord = () => {
    if (!session) return
    void runAction(async () => {
      await game.swapGuessWord(session.code, session.token)
    })
  }

  const nextQuestion = (auto = false): Promise<string | null> => {
    if (!session) return Promise.resolve('Hra práve nebeží.')
    return runAction(
      async () => {
        await game.nextQuestion(session.code, session.token)
      },
      { silentError: auto, key: 'nextQuestion' },
    )
  }

  const guessNeviem = () => {
    if (!session) return
    void runAction(async () => { await game.guessNeviem(session.code, session.token) })
  }
  const guessHint = (kind: 'second' | 'category') => {
    if (!session) return
    void runAction(async () => { await game.guessHint(session.code, session.token, kind) })
  }
  const updateGuessSettings = (opts: Partial<game.GuessSettings>) => {
    if (!session) return
    void runAction(async () => { await game.updateGuessSettings(session.code, session.token, opts) })
  }
  const winnersText = (s: GameState): string => {
    if (s.mode === 'hadajkto' && s.hadajkto) {
      if (s.hadajkto.endedByLeave) return 'Zápas sa skončil odchodom — bez celkového víťaza'
      if (s.hadajkto.matchWinnerName) return `Zápas vyhráva ${s.hadajkto.matchWinnerName}!`
    }
    if (s.mode === 'neprezrad' && s.neprezrad) {
      if (s.neprezrad.tieWinners) return 'Remíza — víťazi sú oba tímy!'
      if (s.neprezrad.winnerTeam !== null) {
        return `Večer vyhráva tím ${s.neprezrad.teamNames[s.neprezrad.winnerTeam]}!`
      }
    }
    if (s.mode === 'kresli' && s.kresli?.teamsEnabled) {
      const [a, b] = s.kresli.teamScores
      if (a !== b) return `Večer vyhráva ${a > b ? '🟢 Tím 1' : '🟣 Tím 2'}!`
      return 'Remíza tímov na vrchole'
    }
    const tb = s.tiebreak
    if (tb?.phase === 'done' && tb.winnerId) {
      const w = s.players.find((p) => p.id === tb.winnerId)
      if (w) return `Večer vyhráva ${w.name}!`
    }
    const max = s.players.length > 0 ? Math.max(...s.players.map((p) => p.score)) : 0
    if (max <= 0)
      return s.mode === 'classic' ? 'Nikto nikoho nenachytal' : 'Večer skončil bez bodov'
    const winners = s.players.filter((p) => p.score === max)
    if (winners.length === 1) return `Večer vyhráva ${winners[0].name}!`
    return `Remíza na vrchole: ${winners.map((w) => w.name).join(' a ')}`
  }


  /** Víťazi režimu Hádaj slovo (body = total_points, v PlayerView.score). */
  const guessWinners = (s: GameState): { names: string; points: number } | null => {
    if (s.mode !== 'guess') return null
    const max = s.players.length > 0 ? Math.max(...s.players.map((p) => p.score)) : 0
    if (max <= 0) return null
    const winners = s.players.filter((p) => p.score === max)
    return { names: winners.map((w) => w.name).join(' a '), points: max }
  }

  const finishedGuessWinners = state && state.status === 'finished' ? guessWinners(state) : null

  // -------------------------------------------------------------------------
  // Domovská obrazovka
  // -------------------------------------------------------------------------
  const bugModal = bugOpen && (
    <div className="bug-overlay" role="dialog" aria-label="Nahlásiť chybu">
      <div className="card bug-modal">
        <h2>🐞 Nahlásiť chybu alebo problém</h2>
        {bugSent ? (
          <>
            <p>Ďakujeme! Hlásenie je odoslané, pozriem sa na to.</p>
            <button type="button" className="btn primary big" onClick={() => setBugOpen(false)}>
              Zavrieť
            </button>
          </>
        ) : (
          <>
            <p className="muted small">Čo sa stalo? Napíš, čo nefungovalo, a kedy — čím presnejšie, tým lepšie.</p>
            <textarea
              value={bugText}
              onChange={(e) => setBugText(e.target.value)}
              placeholder="Napr. Po potvrdení sa mi nezobrazila nová úloha…"
              rows={5}
              maxLength={2000}
            />
            <label>
              Tvoj email (nepovinné)
              <input
                type="email"
                value={bugEmail}
                onChange={(e) => setBugEmail(e.target.value)}
                placeholder="Ak chceš odpoveď, napíš svoj email"
                maxLength={200}
                autoComplete="email"
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
              />
              <span className="muted small">
                Ak chceš, aby sme ti na hlásenie odpovedali, nechaj nám svoj email.
                Bez neho hlásenie odíde anonymne.
              </span>
            </label>
            {bugError && <p className="error">{bugError}</p>}
            <div className="row">
              <button type="button" className="btn primary big" disabled={bugSending} onClick={submitBug}>
                {bugSending ? 'Odosielam…' : 'Odoslať hlásenie'}
              </button>
              <button type="button" className="btn ghost" onClick={() => setBugOpen(false)}>
                Zrušiť
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )

  // Mriežka hier na domove (3×4, jedenásť hier — posledná dlaždica je široká cez 2 stĺpce).
  // Každá dlaždica má maskota svojej hry (13. 12. 2026): Pivko, papagáj,
  // chameleón, veverička, detektív, ceruzka, mozog, zámok, sova, vinyl, robot.
  const gameTiles: {
    key: string
    icon: React.ReactNode
    name: React.ReactNode
    players: string
    cls: string
    mode?: HomeMode
    badge?: string
    blocked?: boolean
  }[] = [
    {
      key: 'blizko',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="blizko" size={56} />
        </span>
      ),
      name: (
        <span className="mini-logo-sm">
          <span className="q-mark">?</span>BLIZKO<span className="q-excl">!</span>
        </span>
      ),
      players: '2–10 hráčov',
      cls: 'game-tile-blizko',
      mode: 'blizko',
    },
    {
      key: 'hadaj',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="hadaj" size={56} />
        </span>
      ),
      name: 'Hádaj slovo',
      players: '2–10 hráčov',
      cls: 'game-tile-hadaj',
      mode: 'hadaj',
    },
    {
      key: 'chameleon',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="chameleon" size={56} />
        </span>
      ),
      name: 'Chameleón',
      players: '3–10 hráčov',
      cls: 'game-tile-chameleon',
      mode: 'chameleon',
    },
    {
      key: 'schody',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="schody" size={56} />
        </span>
      ),
      name: 'Slovné schody',
      players: '1 hráč',
      cls: 'game-tile-schody',
      mode: 'schody',
    },
    {
      key: 'hadajkto',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="hadajkto" size={56} />
        </span>
      ),
      name: 'Hádaj kto',
      players: '2 hráči',
      cls: 'game-tile-dvaja',
      mode: 'hadajkto',
    },
    {
      key: 'cmaranica',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="cmaranica" size={56} />
        </span>
      ),
      name: 'Čmáranica',
      players: '2–10 hráčov',
      cls: 'game-tile-cmaranica',
      mode: 'cmaranica',
    },
    {
      key: 'asociacie',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="asociacie" size={56} />
        </span>
      ),
      name: 'Horúci symbol',
      players: '3–10 hráčov',
      cls: 'game-tile-asociacie',
      mode: 'asociacie',
    },
    {
      key: 'neprezrad',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="neprezrad" size={56} />
        </span>
      ),
      name: 'Neprezraď!',
      players: '4–10 hráčov',
      cls: 'game-tile-neprezrad',
      mode: 'neprezrad',
    },
    {
      key: 'kviz',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="kviz" size={56} />
        </span>
      ),
      name: 'Krčmový kvíz',
      players: '1–10 hráčov',
      cls: 'game-tile-kviz',
      mode: 'kviz',
    },
    {
      key: 'pesnicka',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="pesnicka" size={56} />
        </span>
      ),
      name: 'Hádaj pesničku',
      players: '1–10 hráčov',
      cls: 'game-tile-pesnicka',
      mode: 'pesnicka',
    },
    {
      key: 'obrazok',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="obrazok" size={56} />
        </span>
      ),
      name: 'Čo je to?',
      players: '1–10 hráčov',
      cls: 'game-tile-obrazok',
      mode: 'obrazok',
    },
    {
      key: 'ktoznas',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="ktoznas" size={56} />
        </span>
      ),
      name: 'Kto z nás?',
      players: '2–10 hráčov',
      cls: 'game-tile-ktoznas',
      mode: 'ktoznas',
      badge: KTOZNAS_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: KTOZNAS_BLOCKED,
    },
    {
      key: 'blesk',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="blesk" size={56} />
        </span>
      ),
      name: 'Bleskové slová',
      players: '2–10 hráčov',
      cls: 'game-tile-blesk',
      mode: 'blesk',
      badge: BLESK_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: BLESK_BLOCKED && !game.isTestMode(),
    },
    {
      key: 'pripad',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="pripad" size={56} />
        </span>
      ),
      name: 'Prípad večera',
      players: '1–10 hráčov',
      cls: 'game-tile-pripad',
      mode: 'pripad',
      badge: PRIPAD_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: PRIPAD_BLOCKED && !game.isTestMode(),
    },
    {
      key: 'bingo',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="bingo" size={56} />
        </span>
      ),
      name: 'Bingo',
      players: '1–10 hráčov',
      cls: 'game-tile-bingo',
      mode: 'bingo',
      badge: BINGO_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: BINGO_BLOCKED && !game.isTestMode(),
    },
    {
      key: 'faraon',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="faraon" size={56} fallback="👑" />
        </span>
      ),
      name: 'Faraón',
      players: '1–5 hráčov',
      cls: 'game-tile-faraon',
      mode: 'faraon',
      badge: FARAON_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: FARAON_BLOCKED && !game.isTestMode(),
    },
    {
      key: 'sarady',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="sarady" size={56} />
        </span>
      ),
      name: 'Šarády',
      players: '3–10 hráčov',
      cls: 'game-tile-sarady',
      mode: 'sarady',
      badge: SARADY_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: SARADY_BLOCKED && !game.isTestMode(),
    },
    {
      key: 'clovece',
      icon: (
        <span className="game-tile-mascot">
          <MascotImg mode="clovece" size={56} />
        </span>
      ),
      name: 'Človeče nehnevaj sa',
      players: '2–6 hráčov',
      cls: 'game-tile-clovece',
      mode: 'clovece',
      badge: CLOVECE_BLOCKED ? 'Už čoskoro' : 'Nová hra',
      blocked: CLOVECE_BLOCKED && !game.isTestMode(),
    },
  ]
  // Admin vypnutie prepíše dlaždice (badge Vypnutá / Už čoskoro).
  for (const t of gameTiles) {
    if (!game.isTestMode() && isGameDisabled(t.key)) {
      t.blocked = true
      t.badge = t.key === 'blesk' || t.key === 'bingo' || t.key === 'sarady' || t.key === 'clovece' ? 'Už čoskoro' : 'Vypnutá'
    } else if (disabledGames && (t.key === 'blesk' || t.key === 'bingo' || t.key === 'sarady' || t.key === 'clovece')) {
      t.blocked = false
      t.badge = 'Nová hra'
    }
  }
  const gameGrid = (
    <div className="game-grid" role="group" aria-label="Hry">
      {/* Súboj mozgov — veľká dlaždica úplne hore nad všetkými hrami (Daniel 18. 12. 2026). */}
      <button
        type="button"
        className="game-tile game-tile-suboj"
        aria-label="Súboj mozgov — kvízový večer v krčme"
        onClick={() => { if (!game.isTestMode() && isGameDisabled('suboj')) { showToast('🧠 Súboj mozgov je momentálne vypnutý.') } else { setSubojPage(true); window.history.replaceState(null, '', '/subojmozgov'); showIntro('suboj') } }}
      >
        <span className="game-tile-suboj-decor" aria-hidden="true">
          <span className="game-tile-suboj-q1">?</span>
          <span className="game-tile-suboj-q2">!</span>
          <span className="game-tile-suboj-q3">?</span>
        </span>
        <span className="game-tile-suboj-mascot" aria-hidden="true">
          {/* Mozog patrí Súboju mozgov; chobotnica len Horúcemu symbolu (Daniel 18. 12. 2026). */}
          <MascotImg mode="asociacie" file="mozog" size={72} />
        </span>
        <span className="game-tile-suboj-text">
          <span className="game-tile-suboj-kicker">Kvízový večer v krčme</span>
          <span className="game-tile-suboj-name">Súboj mozgov</span>
          <span className="game-tile-suboj-chips" aria-hidden="true">
            <span>👥 Tímy pri stoloch</span>
            <span>🎤 Moderátor</span>
            <span>📺 TV obrazovka</span>
          </span>
        </span>
        {subojLive?.live ? (
          <span className="game-tile-suboj-live">
            ● NAŽIVO{subojLive.teams > 0 ? ` · ${subojLive.teams} ${timWord(subojLive.teams)}` : ''}
          </span>
        ) : (
          <span className="game-tile-suboj-arrow" aria-hidden="true">›</span>
        )}
      </button>
      {gameTiles.map((t) => (
        <button
          key={t.key}
          type="button"
          className={`game-tile ${t.cls}`}
          onClick={() => {
            if (t.blocked) {
              showToast(t.badge === 'Vypnutá' ? 'Táto hra je momentálne vypnutá.' : 'Už čoskoro!')
              return
            }
            if (t.mode) {
              setHomeMode(t.mode)
              setHomeView('game')
              if (t.mode === 'pripad' && !pripadToken) {
                setPripadPin('')
                setPripadPinError('')
              } else {
                showIntro(t.mode)
              }
              setCreateOpen(false)
              setJoinOpen(false)
              setModeRulesOpen(false)
            }
          }}
        >
          <span className="game-tile-icon">{t.icon}</span>
          <span className="game-tile-name">{t.name}</span>
          <span className="game-tile-players">{t.players}</span>
          {t.badge && <span className="game-tile-badge">{t.badge}</span>}
        </button>
      ))}
    </div>
  )

  // Jedna veta o aktuálnom režime pod dlaždicami.
  const modeNote =
    homeMode === 'blizko'
      ? 'Tajná párty hra — každý dostane tajnú úlohu na niekoho pri stole.'
      : homeMode === 'hadaj'
        ? 'Jeden myslí slovo, ostatní sa pýtajú. Odpoveď je len áno alebo nie.'
        : homeMode === 'cmaranica'
          ? 'Jeden kreslí, ostatní hádajú písaním v appke. Čím horšia kresba, tým lepšia zábava.'
          : homeMode === 'hadajkto'
            ? 'Vyber si tajnú postavu. Súper ju musí uhádnuť — skôr, než uhádneš ty jeho.'
            : homeMode === 'schody'
              ? 'Sólo slovná hra — zmeň vždy jedno písmeno a dôjdi od štartu k cieľu.'
              : homeMode === 'asociacie'
                ? 'Telefóny na stôl! Symboly blikajú na rôznych telefónoch — klikaj na svoj a vyhýbaj sa bombám!'
                : homeMode === 'neprezrad'
                  ? 'Opíš slovo svojmu tímu — ale zakázané slová nesmieš povedať.'
                  : homeMode === 'kviz'
                    ? 'Vedomostné otázky pre celú partiu — kto vie najviac?'
                    : homeMode === 'pesnicka'
                      ? 'Pol sekundy pesničky. Kto ju spozná prvý?'
                      : homeMode === 'obrazok'
                        ? 'Obrázok sa odkrýva po dlaždiciach — kto prvý spozná, čo je to, boduje.'
                        : homeMode === 'ktoznas'
                          ? 'Na koho z partie to najviac sedí? Tajne hlasujte!'
                          : homeMode === 'blesk'
                            ? 'Kategória a písmeno — kto napíše jedinečné slovo najrýchlejšie?'
                            : homeMode === 'pripad'
                              ? 'Detektívny prípad pre celú partiu — dôkazy, výpovede a jedno obvinenie.'
                              : homeMode === 'bingo'
                                ? 'Čísla padajú samé — označuj si kartu a zakrič BINGO! skôr ako ostatní.'
                                : homeMode === 'faraon'
                                  ? 'Slovenský balíček a egyptské zlato — sedmy, esá, horníci a zelený dolník ako obrana.'
                                  : homeMode === 'sarady'
                                    ? 'Pantomíma, kreslenie alebo opis — vyber si kartu a partia háda nahlas.'
                                    : homeMode === 'clovece'
                                      ? 'Klasika s figúrkami — šestka nasadí, súpera vyhodíš domov.'
                        : 'Jeden z vás je chameleón — nájdite ho skôr, ako uhádne slovo.'

  const rulesTitle = RULES_META[rulesMode].title

  // Prepnutie pravidiel na inú hru (pilulky/šípky/swipe) — homeMode sa nemení.
  const switchRules = (m: HomeMode, dir: 1 | -1) => {
    if (m === rulesMode) return
    setRulesDir(dir)
    setRulesMode(m)
    setFaqOpen(null)
    setRulesRestOpen(false)
  }
  const stepRules = (dir: 1 | -1) => {
    const i = rulesOrder.indexOf(rulesMode)
    const next = rulesOrder[(i + dir + rulesOrder.length) % rulesOrder.length]
    switchRules(next, dir)
  }
  // Nekonečný karusel stránok režimov: swipe na stránke hry prepne na
  // ďalšiu/predchádzajúcu hru v slučke (téma, názov aj pravidlá),
  // vybraná hra sa zapamätá ako pri ťuknutí na dlaždicu.
  const stepHomeMode = (dir: 1 | -1) => {
    const i = carouselOrder.indexOf(homeMode)
    const next =
      carouselOrder[
        ((i < 0 ? 0 : i) + dir + carouselOrder.length) % carouselOrder.length
      ]
    setHomeDir(dir)
    setHomeMode(next)
    setFaqOpen(null)
    setModeRulesOpen(false)
  }
  // Swipe do boku (zdieľaný pre Pravidlá aj karusel režimov): horizontálny
  // pohyb prepne hru, vertikálny patrí scrollovaniu (touch-action: pan-y
  // v CSS, prehliadač vtedy pošle pointercancel). Prah 48 px a prevaha
  // vodorovnej osi, aby ťuknutie na tlačidlá/FAQ ani scroll hru neprepli.
  // Swipe začínajúci vo formulárovom poli sa ignoruje.
  const swipePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('input, textarea, select')) {
      swipeRef.current = null
      return
    }
    swipeRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId }
  }
  const swipePointerUp = (e: React.PointerEvent, step: (dir: 1 | -1) => void) => {
    const start = swipeRef.current
    swipeRef.current = null
    if (!start || start.id !== e.pointerId) return
    const dx = e.clientX - start.x
    const dy = e.clientY - start.y
    if (Math.abs(dx) >= 48 && Math.abs(dx) > Math.abs(dy) * 1.5) {
      swipedAtRef.current = Date.now()
      step(dx < 0 ? 1 : -1)
    }
  }
  const swipePointerCancel = () => {
    swipeRef.current = null
  }
  // Klik po swipe nesmie aktivovať tlačidlo/FAQ pod prstom.
  const swipeClickCapture = (e: React.MouseEvent) => {
    if (Date.now() - swipedAtRef.current < 400) {
      e.preventDefault()
      e.stopPropagation()
    }
  }

  // Banner slabého signálu (dávka 4): nenápadný, hru neblokuje.
  const connectionBanner =
    connection !== 'online' ? (
      <div className="connection-banner" role="status" aria-live="polite">
        {connection === 'offline'
          ? '📡 Nemáš spojenie — hra na teba počká, po návrate signálu sa obnoví sama.'
          : '📡 Slabé spojenie — hra beží ďalej, obnovuje sa sama.'}
      </div>
    ) : null

  // Súboj mozgov overlay + návratový banner (prestávkové hry z ?BLIZKO!).
  const subojOverlay = subojOpen ? (
    <Suspense key="suboj" fallback={null}>
      <SubojMozgov
        initialCode={subojInitialCode}
        initialTab={subojEntry}
        embedded
        onSessionChange={setSubojSessionActive}
        profile={profile}
        onClose={() => { setSubojOpen(false); setSubojSessionActive(false) }}
        onPlayGame={(mode) => {
          setSubojOpen(false)
          setSubojSessionActive(false)
          setSubojPage(false)
          if (isSubojPath()) window.history.replaceState(null, '', '/')
          setHomeTab('domov')
          setHomeMode(mode as HomeMode)
          setHomeView('game')
        }}
      />
    </Suspense>
  ) : null
  const subojBreakLeft =
    subojBanner?.phase === 'break' && subojBanner.breakEndsAt
      ? Math.max(0, Math.ceil((Date.parse(subojBanner.breakEndsAt) - Date.now()) / 1000))
      : null
  const subojBannerEl =
    !subojOpen && subojBanner ? (
      <button
        type="button"
        onClick={() => { setSubojPage(true); window.history.replaceState(null, '', '/subojmozgov'); setSubojOpen(true) }}
        style={{
          position: 'fixed',
          left: '50%',
          transform: 'translateX(-50%)',
          bottom: 84,
          zIndex: 55,
          background: subojBreakLeft != null && subojBreakLeft <= 30 ? '#ff3b57' : '#0a1030',
          color: '#fff',
          border: '3px solid #ffe600',
          borderRadius: 999,
          padding: '12px 20px',
          fontWeight: 900,
          fontSize: 16,
          boxShadow: '0 6px 0 rgba(0,0,0,.6)',
          maxWidth: '94vw',
        }}
      >
        🧠 Súboj mozgov {subojBanner.code}
        {subojBanner.phase === 'break'
          ? subojBreakLeft != null && subojBreakLeft <= 30
            ? ` — prestávka končí o ${subojBreakLeft} s, vráť sa!`
            : ' — prestávka, ťuknutím späť do kvízu'
          : subojBanner.phase === 'lobby'
            ? ' — čaká sa na štart, ťuknutím späť'
            : ' — ťuknutím späť do kvízu'}
      </button>
    ) : null

  if (!session) {
    // Mriežka hier má vždy fialovú tému ?BLIZKO!; farebná téma režimu patrí
    // stránke vybranej hry a obrazovkám Pravidlá/Viac (posledný režim).
    const effMode: HomeMode =
      homeTab === 'pravidla'
        ? rulesMode
        : homeTab === 'viac' || (homeTab === 'domov' && homeView === 'grid')
          ? 'blizko'
          : homeMode
    const homeClass =
      effMode === 'hadaj'
        ? 'app theme-hadaj'
        : effMode === 'chameleon'
          ? 'app theme-chameleon'
          : effMode === 'cmaranica'
            ? 'app theme-cmaranica'
            : effMode === 'hadajkto'
              ? 'app theme-hadajkto'
              : effMode === 'schody'
              ? 'app theme-schody'
              : effMode === 'asociacie'
                ? 'app theme-asociacie'
                : effMode === 'neprezrad'
                  ? 'app theme-neprezrad'
                  : effMode === 'kviz'
                    ? 'app theme-kviz'
                    : effMode === 'pesnicka'
                      ? 'app theme-pesnicka'
                      : effMode === 'obrazok'
                        ? 'app theme-obrazok'
                        : effMode === 'ktoznas'
                          ? 'app theme-ktoznas'
                          : effMode === 'blesk'
                            ? 'app theme-blesk'
                            : effMode === 'pripad'
                              ? 'app theme-pripad'
                              : effMode === 'bingo'
                                ? 'app theme-bingo'
                                : effMode === 'faraon'
                                  ? 'app theme-faraon'
                                  : effMode === 'sarady'
                                    ? 'app theme-sarady'
                                    : effMode === 'clovece'
                                      ? 'app theme-clovece'
                          : 'app'
    // D2: pripojenie kódom priamo na stránke režimu aj na domove.
    const joinForm = (
                    <section className="form-card">
                      <div className="panel-body">
                        <>
                        {/* Cez QR kód sa pýtame len na meno — kód už poznáme. */}
                        {!qrJoin && (
                        <>
                        <label>
                          Kód hry
                          <input
                            value={joinCode}
                            onChange={(e) =>
                              // Bez maxLength: vložený kód s medzerami okolo
                              // sa najprv vyčistí, až potom oreže na 6 znakov
                              // (13. 12. 2026; staré 4-znakové kódy platia tiež).
                              setJoinCode(
                                e.target.value
                                  .trim()
                                  .toUpperCase()
                                  .replace(/[^A-Z0-9]/g, '')
                                  .slice(0, 6),
                              )
                            }
                            placeholder="XXXXXX"
                            className="code-input"
                            autoCapitalize="characters"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                        </label>
                        <button type="button" className="btn ghost big" onClick={() => { setScanError(''); setScanOpen(true) }}>
                          📷 Naskenovať QR kód
                        </button>
                        <button type="button" className="btn ghost big" onClick={async () => {
                                try {
                                  const t = await navigator.clipboard.readText()
                                  // Kód zo schránky: z URL (?code=…/?suboj=…),
                                  // samotný kód, alebo posledný 4–6-znakový
                                  // token v texte (nové kódy 6, staré 4).
                                  const fromUrl = t.match(/[?&](?:code|suboj)=([A-Za-z0-9]{4,6})(?![A-Za-z0-9])/)
                                  const bare = t.trim().toUpperCase().replace(/[^A-Z0-9]/g, '')
                                  const tokens = t.toUpperCase().match(/[A-Z0-9]{4,6}/g) ?? []
                                  const c = fromUrl
                                    ? fromUrl[1].toUpperCase()
                                    : bare.length >= 4 && bare.length <= 6
                                      ? bare
                                      : (tokens[tokens.length - 1] ?? '')
                                  if (c.length >= 4) {
                                    setJoinCode(c)
                                    const saved = readLastName().trim()
                                    if (saved.length >= 2) {
                                      setJoinName(saved)
                                      performJoin(c, saved)
                                    }
                                  } else showToast('V schránke nie je kód hry.')
                                } catch {
                                  showToast('Schránka sa nedá prečítať — kód napíš ručne.')
                                }
                              }}>
                                📋 Vložiť kód zo schránky
                        </button>
                        {scanOpen && (
                          <div className="scanner">
                            <video ref={scanVideoRef} playsInline muted />
                            <canvas ref={scanCanvasRef} hidden />
                            <p className="muted small">Namier QR kód hry z hostiteľovho telefónu.</p>
                            <button type="button" className="btn ghost" onClick={stopScan}>
                              Zrušiť skenovanie
                            </button>
                          </div>
                        )}
                        {scanError && <p className="error">{scanError}</p>}
                        </>
                        )}
                        <label>
                          Tvoje meno
                          <input
                            value={joinName}
                            onChange={(e) => setJoinName(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleJoin() }}
                            placeholder="Napr. Ferko"
                            maxLength={20}
                            autoFocus={qrJoin}
                            autoCapitalize="words"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                          <span className="muted small char-count">{joinName.length}/20</span>
                        </label>
                        {!qrJoin && (
                        <p className="muted small">
                          Ak si v tejto hre už hral a vypadol si, zadaj rovnaké meno a kód — vrátiš
                          sa presne tam, kde si skončil.
                        </p>
                        )}
                        <button type="button" className="btn primary big" disabled={acting} onClick={handleJoin}>
                          Pripojiť sa ku hre
                        </button>
                        </>
                      </div>
                    </section>
                      )
    if (subojPage && !(subojOpen && subojSessionActive)) {
      return (
        <div className="app" style={{ background: 'linear-gradient(180deg,#1e1b4b,#312e81 55%,#4c1d95)', minHeight: '100dvh' }}>
          {connectionBanner}
          {introMode === 'suboj' && (<Suspense fallback={null}><GameIntro mode={introMode} onDone={closeIntro} /></Suspense>)}
          <main className="content" style={{ position: 'relative', maxWidth: 720, margin: '0 auto', padding: '32px 18px 48px', textAlign: 'center', color: '#fff' }}>
            {!subojOpen && (
              <details style={{ position: 'absolute', top: 18, right: 18, zIndex: 20, textAlign: 'left' }}>
                <summary
                  aria-label="Menu"
                  title="Menu"
                  style={{
                    width: 44, height: 44, display: 'grid', placeItems: 'center', cursor: 'pointer',
                    listStyle: 'none', borderRadius: 14, border: '2px solid rgba(255,255,255,.35)',
                    background: 'rgba(255,255,255,.12)', color: '#fff', fontSize: 24, fontWeight: 900,
                    userSelect: 'none', WebkitTapHighlightColor: 'transparent',
                  }}
                >
                  ☰
                </summary>
                <div
                  style={{
                    position: 'absolute', top: 52, right: 0, width: 260, maxWidth: 'calc(100vw - 36px)',
                    padding: 12, borderRadius: 18, border: '2px solid rgba(255,255,255,.35)',
                    background: '#171233', boxShadow: '0 18px 45px rgba(0,0,0,.45)',
                  }}
                >
                  <button
                    type="button"
                    className="btn big"
                    style={{ width: '100%' }}
                    onClick={() => { setSubojEntry('moderator'); setSubojOpen(true) }}
                  >
                    🎤 Vstup pre moderátora
                  </button>
                  <p style={{ margin: '10px 4px 2px', fontSize: 14, lineHeight: 1.4, opacity: .82 }}>
                    Len pre moderátora, vstup je chránený PIN-om.
                  </p>
                </div>
              </details>
            )}
            <p style={{ fontWeight: 900, letterSpacing: 2, margin: 0 }}>
              <span style={{ color: '#facc15' }}>?</span>BLIZKO<span style={{ color: '#ec4899' }}>!</span>
            </p>
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: 10 }}>
              <MascotImg mode="asociacie" file="mozog" size={150} />
            </div>
            <h1 style={{ fontSize: 'clamp(42px,11vw,72px)', lineHeight: 1.02, margin: '6px 0 10px', textShadow: '4px 4px 0 #ec4899' }}>
              SÚBOJ<br />MOZGOV
            </h1>
            <p style={{ fontSize: 20, lineHeight: 1.45, fontWeight: 700, margin: '0 auto 22px', maxWidth: 560 }}>
              Krčmový vedomostný kvíz pre tímy. Stačí telefón, nič neinštaluješ.
            </p>
            {subojLive?.live && (
              <p style={{ display: 'inline-block', background: '#dc2626', border: '3px solid #fff', borderRadius: 999, padding: '7px 16px', fontWeight: 900 }}>
                ● NAŽIVO{subojLive.teams ? ` · ${subojLive.teams} tímov` : ''}
              </p>
            )}
            {subojOpen ? (
              <div style={{ maxWidth: 560, margin: '18px auto 0' }}>
                {subojOverlay}
                <button
                  type="button"
                  className="btn big"
                  style={{ marginTop: 14 }}
                  onClick={() => { setSubojOpen(false); setSubojSessionActive(false) }}
                >
                  ← Späť
                </button>
              </div>
            ) : (
            <div style={{ display: 'grid', gap: 12, maxWidth: 440, margin: '18px auto 0' }}>
              <button type="button" className="btn primary big" onClick={() => { setSubojEntry('tim'); setSubojOpen(true) }}>
                👥 Hráči — pripojiť tím
              </button>
              <button
                type="button"
                className="btn big"
                onClick={() => {
                  setSubojPage(false)
                  window.history.replaceState(null, '', '/')
                }}
              >
                🎲 Všetky hry ?BLIZKO!
              </button>
            </div>
            )}
            <section style={{ marginTop: 34, textAlign: 'left', background: 'rgba(255,255,255,.12)', border: '2px solid rgba(255,255,255,.35)', borderRadius: 20, padding: 20 }}>
              <h2 style={{ marginTop: 0 }}>🧠 Čo je Súboj mozgov?</h2>
              <p style={{ lineHeight: 1.6 }}>
                Živý krčmový vedomostný kvíz pre tímy 2–6 ľudí. Jeden telefón na tím,
                moderátor číta otázky a spúšťa časomieru, celý podnik sleduje otázky
                a poradie na TV obrazovke. Nič sa neinštaluje — hrá sa priamo z telefónov.
              </p>
              <ul style={{ lineHeight: 1.65, paddingLeft: 20, marginBottom: 0 }}>
                <li>Predvolene 5 kôl × 10 otázok, bez pevných kategórií.</li>
                <li>Klasické, obrázkové, hudobné aj zoraďovacie otázky.</li>
                <li>Možnosti A–D sa ukážu až po spustení časomiery, prvá odpoveď je konečná.</li>
                <li>Celé body: správna odpoveď 10 b + bonus za rýchlosť, finále 20 b + bonus.</li>
                <li>Počas čakania a prestávok hráte hry z ?BLIZKO!.</li>
                <li>TV obrazovku ovláda iba moderátor zo svojej obrazovky.</li>
              </ul>
            </section>
            <section style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(180px,1fr))', gap: 12, marginTop: 16, textAlign: 'left' }}>
              {[
                ['👥 Tímy', 'Hrajte v tímoch, jeden telefón na tím.'],
                ['📺 TV obrazovka', 'Otázky a poradie vidí celý podnik na televízore.'],
                ['🎵 Obrázky a hudba', 'Klasické, obrázkové, hudobné aj zoraďovacie otázky.'],
                ['✨ Kvíz na mieru', 'Chcete špeciálne otázky alebo otázky na mieru na váš večer? Vytvoríme pre vás kvíz na mieru.'],
              ].map(([title, text]) => (
                <article key={title} style={{ background: 'rgba(255,255,255,.12)', border: '2px solid rgba(255,255,255,.35)', borderRadius: 18, padding: 16 }}>
                  <h2 style={{ margin: '0 0 6px', fontSize: 19 }}>{title}</h2>
                  <p style={{ margin: 0, lineHeight: 1.45 }}>{text}</p>
                </article>
              ))}
            </section>
            <section className="suboj-inquiry-card" style={{ marginTop: 16, textAlign: 'left', background: '#fff', color: '#1e1b4b', borderRadius: 20, padding: 20, position: 'relative', overflow: 'hidden' }}>
              {/* Červený vodoznak cez celý dopytový formulár (30. 12. 2026):
                  celé slovo musí byť viditeľné; odoslanie je zatiaľ vypnuté. */}
              <div
                aria-hidden="true"
                style={{
                  position: 'absolute', inset: 0, zIndex: 5, pointerEvents: 'none',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-around',
                  overflow: 'hidden', userSelect: 'none',
                }}
              >
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    style={{
                      transform: 'rotate(-18deg)', textAlign: 'center', whiteSpace: 'nowrap',
                      width: '100%', boxSizing: 'border-box', padding: '0 12px',
                      fontSize: 'clamp(26px, 6.8vw, 52px)', fontWeight: 900, letterSpacing: 1,
                      color: 'rgba(220, 38, 38, .48)', textTransform: 'uppercase', lineHeight: 1,
                      WebkitTextStroke: '2px rgba(185, 28, 28, .55)',
                      textShadow: '0 2px 0 rgba(255,255,255,.35)',
                    }}
                  >
                    Pripravujeme
                  </div>
                ))}
              </div>
              <h2 style={{ marginTop: 0 }}>📅 Objednanie / dopyt na kvízový večer</h2>
              <p style={{ lineHeight: 1.55 }}>
                Chcete Súboj mozgov vo vašom podniku? Formulár pripravujeme — odoslanie zatiaľ nie je možné.
              </p>
              {dopytSent ? (
                <p style={{ fontWeight: 900, fontSize: 18 }}>✅ Dopyt je odoslaný. Ďakujeme, ozveme sa.</p>
              ) : (
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    // Formulár sa pripravuje — odoslanie je vypnuté (30. 12. 2026).
                    showToast('Formulár pripravujeme — odoslanie zatiaľ nie je možné.')
                    return
                    if (dopytBusy) return
                    setDopytBusy(true)
                    try {
                      const msg = [
                        'DOPYT SÚBOJ MOZGOV (blizko.win/subojmozgov)',
                        `Podnik: ${dopyt.podnik}`,
                        `Meno: ${dopyt.meno}`,
                        `Kontakt: ${dopyt.kontakt}`,
                        `Termín: ${dopyt.datum || '—'}`,
                        `Čas začiatku: ${dopyt.cas || '—'}`,
                        `Počet tímov: ${dopyt.timy || '—'}`,
                        `Ľudí v tíme: ${dopyt.ludia || '—'}`,
                        `Typ akcie: ${dopyt.typ || '—'}`,
                        `Témy: ${dopytTemy.length ? dopytTemy.join(', ') : '—'}`,
                        `Obtiažnosť: ${dopyt.obtiaznost || '—'}`,
                        `Dĺžka večera: ${dopyt.dlzka || '—'}`,
                        `Ako často: ${dopyt.casto || '—'}`,
                        `Technika v podniku: ${dopytTechnika.length ? dopytTechnika.join(', ') : '—'}`,
                        `Ceny pre víťazov: ${dopyt.ceny || '—'}`,
                        `Otázky na mieru: ${dopyt.naMieru || '—'}`,
                        `Správa: ${dopyt.sprava || '—'}`,
                      ].join('\n')
                      await game.reportBug(null, dopyt.meno || null, msg, dopyt.kontakt.includes('@') ? dopyt.kontakt : null)
                      setDopytSent(true)
                    } catch {
                      showToast('Dopyt sa nepodarilo odoslať — skús to znova.')
                    } finally {
                      setDopytBusy(false)
                    }
                  }}
                >
                  <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                    <tbody>
                      {([
                        ['podnik', 'Podnik / miesto *', 'Napr. Krčma pod hrádzou, Krpeľany', 'text', true],
                        ['meno', 'Vaše meno *', 'Meno a priezvisko', 'text', true],
                        ['kontakt', 'Telefón alebo e-mail *', 'Aby sme sa vedeli ozvať', 'text', true],
                        ['datum', 'Preferovaný termín', '', 'date', false],
                        ['cas', 'Čas začiatku', '', 'time', false],
                        ['timy', 'Očakávaný počet tímov', 'Napr. 8', 'number', false],
                      ] as const).map(([key, label, ph, type, req]) => (
                        <tr key={key}>
                          <th style={{ textAlign: 'left', padding: '8px 10px 8px 0', verticalAlign: 'middle', width: '42%' }}>
                            <label htmlFor={`dopyt-${key}`}>{label}</label>
                          </th>
                          <td style={{ padding: '6px 0' }}>
                            <input
                              id={`dopyt-${key}`}
                              type={type}
                              required={req}
                              placeholder={ph}
                              value={dopyt[key]}
                              onChange={(e) => setDopyt((d) => ({ ...d, [key]: e.target.value }))}
                              style={{ width: '100%', boxSizing: 'border-box', padding: '11px 12px', borderRadius: 12, border: '2px solid #c7d2fe', fontSize: 16 }}
                            />
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <th style={{ textAlign: 'left', padding: '8px 10px 8px 0', verticalAlign: 'top' }}>
                          <label htmlFor="dopyt-sprava">Správa</label>
                        </th>
                        <td style={{ padding: '6px 0' }}>
                          <textarea
                            id="dopyt-sprava"
                            rows={3}
                            placeholder="Čo by ste chceli vedieť alebo dohodnúť?"
                            value={dopyt.sprava}
                            onChange={(e) => setDopyt((d) => ({ ...d, sprava: e.target.value }))}
                            style={{ width: '100%', boxSizing: 'border-box', padding: '11px 12px', borderRadius: 12, border: '2px solid #c7d2fe', fontSize: 16 }}
                          />
                        </td>
                      </tr>
                    </tbody>
                  </table>
                  <p style={{ lineHeight: 1.55, margin: '18px 0 4px', fontWeight: 800 }}>
                    🎯 Aký kvíz chcete? Zaklikajte, čo sa hodí — čím viac vieme, tým lepší večer pripravíme.
                  </p>
                  {([
                    ['typ', '🎉 Typ akcie', ['Pravidelný kvízový večer', 'Jednorazová akcia', 'Firemná akcia', 'Oslava / narodeniny', 'Iná akcia']],
                    ['ludia', '👥 Ľudí v tíme', ['2–3', '4–5', '6', 'Rôzne, podľa záujmu']],
                    ['obtiaznost', '🧠 Obtiažnosť otázok', ['Ľahká, pre každého', 'Stredná', 'Ťažká, pre znalcov', 'Mix všetkého']],
                    ['dlzka', '⏱️ Dĺžka večera', ['Asi 1 hodinu', '1,5–2 hodiny', 'Celý večer s prestávkami', 'Dohodneme spolu']],
                    ['casto', '🔁 Ako často', ['Jednorazovo', 'Každý týždeň', 'Raz mesačne', 'Dohodneme spolu']],
                    ['ceny', '🏆 Ceny pre víťazov', ['Zabezpečí podnik', 'Dohodneme spolu', 'Bez cien']],
                  ] as const).map(([key, label, options]) => (
                    <div key={key} style={{ marginTop: 14 }}>
                      <p style={{ margin: '0 0 8px', fontWeight: 800 }}>{label}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={dopyt[key] === opt}
                            onClick={() => setDopyt((d) => ({ ...d, [key]: d[key] === opt ? '' : opt }))}
                            style={{
                              padding: '9px 14px', borderRadius: 999, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                              border: dopyt[key] === opt ? '3px solid #ec4899' : '2px solid #c7d2fe',
                              background: dopyt[key] === opt ? '#4c1d95' : '#eef2ff',
                              color: dopyt[key] === opt ? '#fff' : '#1e1b4b',
                            }}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  {([
                    ['temy', '🧩 Témy otázok (môžete vybrať viac)', dopytTemy, setDopytTemy,
                      ['🌍 Všeobecné', '🇸🇰 Slovensko', '⚽ Šport', '🎬 Filmy a seriály', '🎵 Hudba', '🏛️ História', '🗺️ Geografia', '🔬 Veda a príroda', '🖼️ Obrázkové otázky', '🎧 Hudobné ukážky', '🎄 Sezónne / vianočné', '✨ Kvíz na mieru', '🎲 Necháme na vás']],
                    ['technika', '📺 Čo máte v podniku? (môžete vybrať viac)', dopytTechnika, setDopytTechnika,
                      ['TV / projektor s HDMI', 'Ozvučenie', 'Mikrofón', 'Wi-Fi', 'Neviem / nič z toho']],
                  ] as const).map(([key, label, selected, setSelected, options]) => (
                    <div key={key} style={{ marginTop: 14 }}>
                      <p style={{ margin: '0 0 8px', fontWeight: 800 }}>{label}</p>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                        {options.map((opt) => (
                          <button
                            key={opt}
                            type="button"
                            aria-pressed={selected.includes(opt)}
                            onClick={() => setSelected((s) => (s.includes(opt) ? s.filter((x) => x !== opt) : [...s, opt]))}
                            style={{
                              padding: '9px 14px', borderRadius: 999, fontSize: 15, fontWeight: 700, cursor: 'pointer',
                              border: selected.includes(opt) ? '3px solid #ec4899' : '2px solid #c7d2fe',
                              background: selected.includes(opt) ? '#4c1d95' : '#eef2ff',
                              color: selected.includes(opt) ? '#fff' : '#1e1b4b',
                            }}
                          >
                            {selected.includes(opt) ? '✓ ' : ''}{opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                  <div style={{ marginTop: 14 }}>
                    <label htmlFor="dopyt-naMieru" style={{ fontWeight: 800, display: 'block', marginBottom: 8 }}>
                      ✨ Otázky na mieru — o čom majú byť?
                    </label>
                    <input
                      id="dopyt-naMieru"
                      type="text"
                      placeholder="Napr. o našom meste, firme, oslávencovi… (nepovinné)"
                      value={dopyt.naMieru}
                      onChange={(e) => setDopyt((d) => ({ ...d, naMieru: e.target.value }))}
                      style={{ width: '100%', boxSizing: 'border-box', padding: '11px 12px', borderRadius: 12, border: '2px solid #c7d2fe', fontSize: 16 }}
                    />
                  </div>
                  <button type="submit" className="btn primary big" disabled style={{ width: '100%', marginTop: 12, opacity: .55, cursor: 'not-allowed' }}>
                    📨 Odoslanie zatiaľ nie je možné
                  </button>
                </form>
              )}
            </section>
            <p style={{ marginTop: 26, fontWeight: 800, opacity: .92 }}>blizko.win/subojmozgov</p>
          </main>
        </div>
      )
    }
    return (
      <div className={homeClass}>
        {subojOverlay}
        {subojBannerEl}
        {connectionBanner}
        {!(homeTab === 'domov' && homeView === 'grid') && <Doodles variant={effMode} />}
        {homeTab === 'domov' && homeView === 'grid' && <NeonDoodles />}
        {homeTab === 'domov' && homeView === 'game' && <MascotRunner mode={homeMode} />}
        <main
          className={
            homeTab === 'domov' && homeView === 'game'
              ? 'content home-content carousel-page'
              : 'content home-content'
          }
          onPointerDown={
            homeTab === 'domov' && homeView === 'game' && !schodyPlaying ? swipePointerDown : undefined
          }
          onPointerUp={
            homeTab === 'domov' && homeView === 'game' && !schodyPlaying
              ? (e) => swipePointerUp(e, stepHomeMode)
              : undefined
          }
          onPointerCancel={
            homeTab === 'domov' && homeView === 'game' && !schodyPlaying ? swipePointerCancel : undefined
          }
          onClickCapture={
            homeTab === 'domov' && homeView === 'game' && !schodyPlaying ? swipeClickCapture : undefined
          }
        >
          {homeTab === 'domov' && (
            <div
              key={homeView === 'game' ? homeMode : 'grid'}
              className={
                homeView === 'game'
                  ? `home-slide ${homeDir === 1 ? 'rules-slide-next' : 'rules-slide-prev'}`
                  : 'home-slide'
              }
            >
              <header className="hero home-hero">
                {effMode === 'hadaj' ? (
                  <h1 className="guess-logo">
                    <span className="guess-mark">💬</span>
                    <span className="w-hadaj">Hádaj</span>{' '}
                    <span className="w-slovo">slovo</span>
                    <span className="guess-mark">❓</span>
                  </h1>
                ) : effMode === 'chameleon' ? (
                  <h1 className="chameleon-logo">🦎 Chameleón</h1>
                ) : effMode === 'cmaranica' ? (
                  <h1 className="cmaranica-logo">
                    🎨 Čmáranica<span className="paint-dot dot-pink" /><span className="paint-dot dot-yellow" /><span className="paint-dot dot-blue" />
                  </h1>
                ) : effMode === 'hadajkto' ? (
                  <h1 className="hadajkto-logo">
                    🕵️ <span className="hk-logo-a">Hádaj</span>{' '}
                    <span className="hk-logo-b">kto</span>
                  </h1>
                ) : effMode === 'schody' ? (
                  <h1 className="schody-logo">🪜 Slovné schody</h1>
                ) : effMode === 'asociacie' ? (
                  <>
                    <div className="symbol-mascot-head"><MascotImg mode="asociacie" size={120} /></div>
                    <h1 className="asociacie-logo">🔥 Horúci symbol</h1>
                  </>
                ) : effMode === 'neprezrad' ? (
                  <h1 className="neprezrad-logo">🤐 Neprezraď!</h1>
                ) : effMode === 'kviz' ? (
                  <KvizLogoImg />
                ) : effMode === 'pesnicka' ? (
                  <h1 className="pesnicka-logo">🎵 Hádaj pesničku</h1>
                ) : effMode === 'obrazok' ? (
                  <h1 className="obrazok-logo">🤖📸 Čo je to?</h1>
                ) : effMode === 'ktoznas' ? (
                  <h1 className="ktoznas-logo">🍾 Kto z nás?</h1>
                ) : effMode === 'blesk' ? (
                  <h1 className="blesk-logo">⚡ Bleskové slová</h1>
                ) : effMode === 'pripad' ? (
                  <h1 className="pripad-logo">🗂️ Prípad večera</h1>
                ) : effMode === 'bingo' ? (
                  <h1 className="bingo-logo">🎱 Bingo</h1>
                ) : effMode === 'faraon' ? (
                  <h1 className="faraon-logo">👑 Faraón</h1>
                ) : effMode === 'sarady' ? (
                  <h1 className="sarady-logo">🎭 Šarády</h1>
                ) : effMode === 'clovece' ? (
                  <h1 className="clovece-logo">♟️ Človeče nehnevaj sa</h1>
                ) : (
                  <h1>
                    <span className="q-mark">?</span>BLIZKO<span className="q-excl">!</span>
                  </h1>
                )}
                <p className="tagline">
                  {effMode === 'hadaj'
                    ? 'Slovná párty hra pre partiu.'
                    : effMode === 'chameleon'
                      ? 'Impostor hra pre partiu pri stole.'
                      : effMode === 'cmaranica'
                        ? 'Kresliaca párty hra pre partiu pri stole.'
                        : effMode === 'hadajkto'
                          ? 'Duel pre dvoch — kto prvý uhádne tajnú postavu súpera?'
                          : effMode === 'schody'
                            ? 'Sólo slovná hra — jedno písmeno po druhom.'
                            : effMode === 'asociacie'
                              ? 'Rýchle prsty, horúce symboly a žiadne bomby.'
                              : effMode === 'neprezrad'
                                ? 'Opisuj, hádaj — a hlavne neprezraď zakázané slová.'
                                : effMode === 'kviz'
                                  ? 'Vedomostný kvíz pre partiu pri stole.'
                                  : effMode === 'pesnicka'
                                    ? 'Hudobná hádanka pre partiu pri stole.'
                                    : effMode === 'obrazok'
                                      ? 'Obrázková hádanka pre partiu pri stole.'
                                      : effMode === 'ktoznas'
                                        ? 'Hlasovacia párty hra o vašej partii.'
                                        : effMode === 'blesk'
                                          ? 'Rýchla slovná hra pre partiu pri stole.'
                                          : effMode === 'pripad'
                                            ? 'Detektívna hra pre partiu pri stole.'
                                            : effMode === 'bingo'
                                              ? 'Číselná klasika pre partiu pri stole.'
                                              : effMode === 'faraon'
                                                ? 'Kartová klasika so slovenským balíčkom.'
                                                : effMode === 'sarady'
                                                  ? 'Pantomíma, kreslenie a opis pre partiu pri stole.'
                                                  : effMode === 'clovece'
                                                    ? 'Figúrková klasika pre partiu pri stole.'
                                      : 'Zábava pre partiu kdekoľvek.'}
                </p>
              </header>

              {homeView === 'game' && (
                <>
                  <button
                    type="button"
                    className="btn ghost small back-to-grid"
                    onClick={() => setHomeView('grid')}
                  >
                    ← Všetky hry
                  </button>
                  <p className="mode-note">{modeNote}</p>
                  <p className="mode-players">👥 {RULES_META[homeMode].players}</p>
                  <div className="carousel-dots" role="group" aria-label="Hry">
                    {carouselOrder.map((m) => (
                      <button
                        key={m}
                        type="button"
                        className={`carousel-dot${m === homeMode ? ' active' : ''}`}
                        aria-label={RULES_META[m].title}
                        aria-pressed={m === homeMode}
                        onClick={() => {
                          if (m === homeMode) return
                          setHomeDir(
                            carouselOrder.indexOf(m) >= carouselOrder.indexOf(homeMode) ? 1 : -1,
                          )
                          setHomeMode(m)
                          setFaqOpen(null)
                        }}
                      />
                    ))}
                  </div>
                  <p className="carousel-hint">‹ Posuň prstom do boku pre ďalšiu hru ›</p>
                  {homeMode !== 'schody' && homeMode !== 'pripad' && (
                    <div className="quick-start">
                      {/* Jediný výber cieľa/dĺžky hry (30. 12. 2026) — predtým
                          bol duplicitne aj v Nastaveniach hry nižšie a pri
                          hrách, kde nič nemenil (pesnička, kvíz…), svietil
                          zbytočne. Body sú priamo v názve tlačidla. */}
                      {(homeMode === 'asociacie' ||
                        homeMode === 'blizko' ||
                        homeMode === 'hadaj' ||
                        homeMode === 'chameleon' ||
                        homeMode === 'cmaranica' ||
                        homeMode === 'hadajkto') && (
                        <div className="pills preset-pills" role="group" aria-label="Cieľové skóre">
                          {homeMode === 'asociacie'
                            ? ([
                                { label: '⚡ Rýchla · 3 kolá', v: 'rychla' as const },
                                { label: '🍺 Klasika · 5 kôl', v: 'klasika' as const },
                                { label: '🌪️ Chaos · 5 kôl', v: 'chaos' as const },
                              ]).map((pr) => (
                                <button key={pr.v} type="button" className={`pill${symbolPresetCreate === pr.v ? ' active' : ''}`} aria-pressed={symbolPresetCreate === pr.v} onClick={() => {
                                  setSymbolPresetCreate(pr.v)
                                  setPreField(
                                    'symbolToggles',
                                    pr.v === 'rychla'
                                      ? { golden: false, joker: false, freeze: false, bomb: true }
                                      : pr.v === 'klasika'
                                        ? { golden: true, joker: true, freeze: false, bomb: true }
                                        : { golden: true, joker: true, freeze: true, bomb: true },
                                  )
                                }}>{pr.label}</button>
                              ))
                            : homeMode === 'blizko'
                              ? ([
                                  { v: 'kratky' as const, label: '⚡ Krátky večer · cieľ 5', d: '900' },
                                  { v: 'klasika' as const, label: '🍺 Klasika · cieľ 10', d: 'none' },
                                  { v: 'cely' as const, label: '🌙 Celý večer · cieľ 15', d: 'none' },
                                ]).map((pr) => (
                                  <button key={pr.v} type="button" className={`pill${classicPreset === pr.v ? ' active' : ''}`} aria-pressed={classicPreset === pr.v} onClick={() => { setClassicPreset(pr.v); setDuration(pr.d) }}>{pr.label}</button>
                                ))
                              : [
                                  { label: '⚡ Rýchla hra · 5 bodov', v: 5 as number | null },
                                  { label: '🍺 Klasika · 10 bodov', v: 10 as number | null },
                                  { label: '🌙 Dlhý večer · 15 bodov', v: 15 as number | null },
                                  ...(homeMode === 'chameleon'
                                    ? [{ label: '20 bodov', v: 20 as number | null }]
                                    : homeMode === 'hadaj'
                                      ? [{ label: 'Bez cieľa', v: null as number | null }]
                                      : []),
                                ].map((pr) => (
                                  <button
                                    key={pr.label}
                                    type="button"
                                    className={`pill${targetScores[homeMode] === pr.v ? ' active' : ''}`}
                                    aria-pressed={targetScores[homeMode] === pr.v}
                                    onClick={() => {
                                      setTargetScores((t) => ({ ...t, [homeMode]: pr.v }))
                                      try {
                                        if (pr.v !== null) localStorage.setItem('blizko-preset', String(pr.v))
                                      } catch {}
                                    }}
                                  >
                                    {pr.label}
                                  </button>
                                ))}
                        </div>
                      )}
                      <button type="button" className="btn primary big quick-create" disabled={acting} onClick={handleCreate}>▶️ Rýchly štart — vytvoriť hru</button>
                      <button
                        type="button"
                        className="btn ghost big"
                        aria-expanded={joinOpen}
                        onClick={() => {
                          setQrJoin(false)
                          setJoinOpen((o) => !o)
                        }}
                      >
                        {joinOpen ? 'Zavrieť pripojenie' : '🔑 Pripojiť sa kódom'}
                      </button>
                      {joinOpen && joinForm}
                      <p className="muted small">Nastavenia nižšie sú voliteľné, hra sa vytvorí hneď.</p>
                    </div>
                  )}
                </>
              )}

              {homeView === 'game' && homeMode === 'chameleon' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="chameleon" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'cmaranica' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="cmaranica" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'hadajkto' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="hadajkto" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'asociacie' && (
                <div className="newgame-mascot mascot-bounce symbol-home-icon" aria-hidden="true">
                  🔥⭐💣
                </div>
              )}

              {homeView === 'game' && homeMode === 'neprezrad' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="neprezrad" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'kviz' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="kviz" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'pesnicka' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="pesnicka" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'pesnicka' && (() => {
                const daily = readPesnickaDaily()
                const today = new Intl.DateTimeFormat('en-CA', {
                  timeZone: 'Europe/Bratislava',
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                }).format(new Date())
                return (
                  <p className="pesnicka-daily-note">
                    📅 Denná výzva: jedna pesnička denne, rovnaká pre všetkých.
                    {daily && daily.day === today
                      ? ` Dnes si získal ${daily.points} ${bodWord(daily.points)} (${daily.title}).`
                      : ' Zapni si ju pri vytvorení hry a hraj sám.'}
                  </p>
                )
              })()}

              {homeView === 'game' && homeMode === 'obrazok' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="obrazok" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'ktoznas' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="ktoznas" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'blesk' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="blesk" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'bingo' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="bingo" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'faraon' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="faraon" size={110} fallback="👑" />
                </div>
              )}
              {homeView === 'game' && homeMode === 'sarady' && (
                <div className="newgame-mascot" aria-hidden="true">
                  <MascotImg mode="sarady" size={120} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'clovece' && (
                <div className="newgame-mascot" aria-hidden="true">
                  <MascotImg mode="clovece" size={120} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'blizko' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="blizko" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'obrazok' && (() => {
                const daily = readObrazokDaily()
                const today = new Intl.DateTimeFormat('en-CA', {
                  timeZone: 'Europe/Bratislava',
                  year: 'numeric',
                  month: '2-digit',
                  day: '2-digit',
                }).format(new Date())
                return (
                  <p className="obrazok-daily-note">
                    📅 Denná výzva: rovnakých 5 obrázkov denne pre všetkých.
                    {daily && daily.day === today
                      ? ` Dnes si získal ${daily.points} ${bodWord(daily.points)} (${daily.correct}/5 uhádnuté).`
                      : ' Zapni si ju pri vytvorení hry a hraj sám.'}
                  </p>
                )
              })()}

              {homeView === 'game' && homeMode === 'hadaj' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="hadaj" size={110} />
                </div>
              )}

              {homeView === 'game' && homeMode === 'schody' && (
                <div className="newgame-mascot mascot-bounce" aria-hidden="true">
                  <MascotImg mode="schody" size={110} />
                </div>
              )}
              {homeView === 'game' && homeMode === 'schody' && (
                <Suspense
                    fallback={
                      <p className="muted">
                        <span className="spinner" aria-hidden="true" /> Načítavam Slovné schody…
                      </p>
                    }
                  >
                  <SlovneSchody onPlayingChange={setSchodyPlaying} introPaused={introMode === 'schody'} />
                </Suspense>
              )}
              {homeView === 'game' && homeMode === 'pripad' && !pripadToken && !pripadRoom && (
                <section className="form-card pripad-pin-gate" aria-label="PIN pre Prípad večera">
                  <div className="panel-body">
                    <div className="pripad-pin-dog" aria-hidden="true"><MascotImg mode="pripad" size={130} /></div>
                    <h2>🔐 Prípad večera</h2>
                    <p className="muted">Sem sa dostane iba osoba s PIN-om.</p>
                    <label htmlFor="pripad-gate-pin">PIN</label>
                    <input
                      id="pripad-gate-pin"
                      type="password"
                      inputMode="numeric"
                      autoComplete="off"
                      autoFocus
                      value={pripadPin}
                      onChange={(e) => {
                        setPripadPin(e.target.value.replace(/\D/g, '').slice(0, 8))
                        setPripadPinError('')
                      }}
                      placeholder="Zadaj PIN"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void unlockPripad()
                      }}
                    />
                    {pripadPinError && <p className="pripad-pin-error" role="alert">{pripadPinError}</p>}
                    <button
                      id="pripad-gate-btn"
                      type="button"
                      className="btn primary big"
                      disabled={pripadPinBusy || pripadPin.length < 4}
                      onClick={() => void unlockPripad()}
                    >
                      {pripadPinBusy ? 'Overujem…' : '🔐 Odomknúť'}
                    </button>
                    <hr />
                    <h3>👥 Pripojiť sa k partii</h3>
                    <p className="muted">Hostiteľ ti ukáže kód miestnosti. PIN netreba — stačí kód a tvoje meno.</p>
                    <label htmlFor="pripad-join-code">Kód miestnosti</label>
                    <input
                      id="pripad-join-code"
                      autoComplete="off"
                      autoCapitalize="characters"
                      value={pripadJoinCode}
                      onChange={(e) => {
                        setPripadJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))
                        setPripadJoinError('')
                      }}
                      placeholder="Napr. ABCDEF"
                    />
                    <label htmlFor="pripad-join-name">Tvoje meno</label>
                    <input
                      id="pripad-join-name"
                      autoComplete="off"
                      value={pripadJoinName}
                      onChange={(e) => {
                        setPripadJoinName(e.target.value)
                        setPripadJoinError('')
                      }}
                      placeholder="Napr. Ferko"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void joinPripadParty(pripadJoinCode, pripadJoinName)
                      }}
                    />
                    {pripadJoinError && <p className="pripad-pin-error" role="alert">{pripadJoinError}</p>}
                    <button
                      type="button"
                      className="btn primary big"
                      disabled={pripadJoinBusy || pripadJoinCode.length < 4 || pripadJoinName.trim().length < 2}
                      onClick={() => void joinPripadParty(pripadJoinCode, pripadJoinName)}
                    >
                      {pripadJoinBusy ? 'Pripájam…' : '👥 Pripojiť sa k partii'}
                    </button>
                  </div>
                </section>
              )}
              {homeView === 'game' && homeMode === 'pripad' && (pripadToken || pripadRoom) && (
                <Suspense fallback={<p className="muted"><span className="spinner" aria-hidden="true" /> Otváram dôkazný spis…</p>}>
                  <PripadPanel
                    token={pripadToken}
                    roomSession={pripadRoom}
                    onRoomSession={setPripadRoom}
                    onTokenExpired={() => setPripadToken(null)}
                  />
                </Suspense>
              )}
              {homeView === 'game' && homeMode !== 'schody' && homeMode !== 'pripad' && (
                <>
                  <button
                    type="button"
                    className="btn ghost big home-cta"
                    aria-expanded={createOpen}
                    onClick={() => setCreateOpen((o) => !o)}
                  >
                    {createOpen ? '－ Nastavenia hry' : '⚙️ Nastavenia hry'}
                  </button>
                  {createOpen && (
                    <section className="form-card">
                      <div className="panel-body">
                        <>
                        <label>
                          Tvoje meno
                          <input
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            placeholder="Napr. Ferko"
                            maxLength={20}
                            autoCapitalize="words"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                          <span className="muted small char-count">{name.length}/20</span>
                        </label>
                        {homeMode === 'blizko' && (
                          <>
                            <p className="muted small">Dĺžku večera vyberieš tlačidlami hore. Každých 30 minút príde špeciálne kolo za 2 body.</p>
                            <PrePills
                              label="Kategória úloh"
                              options={[
                                { v: 'krcmove' as const, label: '🍺 Krčmové' },
                                { v: 'jemne' as const, label: '🕊️ Jemné' },
                                { v: 'odvazne' as const, label: '🔥 Odvážne' },
                                { v: 'rodinne' as const, label: '👨‍👩‍👧 Rodinné' },
                              ]}
                              value={pre.classicCategory}
                              onChange={(v) => setPreField('classicCategory', v)}
                            />
                            <div className="pills">
                              <button type="button" className={`pill ${pre.classicNoAlcohol ? 'active' : ''}`} aria-pressed={pre.classicNoAlcohol} onClick={() => setPreField('classicNoAlcohol', !pre.classicNoAlcohol)}>
                                🚫🍺 Bez alkoholu
                              </button>
                            </div>
                            <FamilyModeToggle
                              on={pre.classicCategory === 'rodinne' && pre.classicNoAlcohol}
                              disabled={false}
                              note="Rodinné úlohy bez alkoholu a nevhodných úloh — vhodné aj s deťmi. Vypnutím sa vrátia krčmové úlohy."
                              onToggle={(next) => {
                                setPreField('classicCategory', next ? 'rodinne' : 'krcmove')
                                setPreField('classicNoAlcohol', next)
                              }}
                            />
                          </>
                        )}
                        {(homeMode === 'blizko' || homeMode === 'hadaj') && (
                          <>
                            <p className="label">Dĺžka hry</p>
                            <div className="pills">
                              {[
                                { v: 'none', label: 'Bez limitu' },
                                { v: '900', label: '15 min' },
                                { v: '1800', label: '30 min' },
                                { v: '3600', label: '60 min' },
                              ].map((opt) => (
                                <button
                                  key={opt.v}
                                  type="button"
                                  className={`pill ${duration === opt.v ? 'active' : ''}`}
                                  aria-pressed={duration === opt.v}
                                  onClick={() => setDuration(opt.v)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                        {homeMode === 'chameleon' && (
                          <>
                            <PrePills label="Obtiažnosť slov" options={[
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'mix' as const, label: 'Mix' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                              ]} value={pre.chamDifficulty} onChange={(v) => setPreField('chamDifficulty', v)} />
                            <PrePills
                              label="Čas na nápovedu"
                              options={[{ v: 0, label: 'Bez limitu' }, { v: 20, label: '20 s' }]}
                              value={pre.chamClueSeconds}
                              onChange={(v) => setPreField('chamClueSeconds', v)}
                            />
                            <PrePills
                              label="Čas na hlasovanie"
                              options={[{ v: 0, label: 'Bez limitu' }, { v: 30, label: '30 s' }]}
                              value={pre.chamVoteSeconds}
                              onChange={(v) => setPreField('chamVoteSeconds', v)}
                            />
                            <FamilyModeToggle on={pre.chamFamily} disabled={false} note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi." onToggle={(next) => setPreField('chamFamily', next)} />
                            <p className="muted small">Dvaja chameleóni sa dajú zapnúť v lobby, keď je vás aspoň 8.</p>
                          </>
                        )}
                        {homeMode === 'cmaranica' && (
                          <>
                            <PrePills label="Čas na kolo" options={[45, 60, 90].map((v) => ({ v, label: `${v} s` }))} value={pre.kresliRoundSeconds} onChange={(v) => setPreField('kresliRoundSeconds', v)} />
                            <PrePills label="Obtiažnosť slov" options={[
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'mix' as const, label: 'Mix' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                              ]} value={pre.kresliDifficulty} onChange={(v) => setPreField('kresliDifficulty', v)} />
                            <PrePills
                              label="Nápoveda pre hádajúcich"
                              options={[
                                { v: 'none' as const, label: 'Žiadna' },
                                { v: 'categoryOnly' as const, label: 'Iba kategória' },
                                { v: 'category' as const, label: 'Kategória + písmená' },
                                { v: 'letters' as const, label: '+ prvé písmeno' },
                              ]}
                              value={pre.kresliHint}
                              onChange={(v) => setPreField('kresliHint', v)}
                            />
                            <PrePills
                              label="Tímy (od 6 hráčov)"
                              options={[{ v: false, label: 'Každý za seba' }, { v: true, label: 'Dva tímy' }]}
                              value={pre.kresliTeams}
                              onChange={(v) => setPreField('kresliTeams', v)}
                            />
                            <FamilyModeToggle on={pre.kresliFamily} disabled={false} note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi." onToggle={(next) => setPreField('kresliFamily', next)} />
                          </>
                        )}
                        {homeMode === 'hadajkto' && (
                          <>
                            <PrePills
                              label="Sada postáv"
                              options={[
                                { v: 'krcma' as const, label: '🍺 Krčmová partia' },
                                { v: 'sport' as const, label: '🏅 Športovci' },
                                { v: 'rozpravka' as const, label: '🧚 Rozprávkové' },
                                { v: 'pirati' as const, label: '🏴‍☠️ Piráti' },
                              ]}
                              value={pre.hadajktoTheme}
                              onChange={(v) => setPreField('hadajktoTheme', v)}
                            />
                            <p className="muted small">Hrajú presne dvaja.</p>
                          </>
                        )}
                        {homeMode === 'asociacie' && (
                          <>
                            <p className="label">Špeciálne symboly</p>
                            <div className="pills">
                              {[
                                { v: 'golden' as const, label: '⭐ Zlatý +3' },
                                { v: 'joker' as const, label: '🃏 Žolík +1' },
                                { v: 'freeze' as const, label: '❄️ Mráz' },
                                { v: 'bomb' as const, label: '💣 Bomba −3' },
                              ].map((opt) => {
                                const on = pre.symbolToggles[opt.v]
                                return (
                                  <button key={opt.v} type="button" className={`pill ${on ? 'active' : ''}`} aria-pressed={on} onClick={() => setPreField('symbolToggles', { ...pre.symbolToggles, [opt.v]: !on })}>
                                    {on ? '✅' : '⬜'} {opt.label}
                                  </button>
                                )
                              })}
                            </div>
                            <p className="muted small">Preset vyberieš tlačidlami hore. Treba aspoň 3 hráčov a telefóny na stole.</p>
                          </>
                        )}
                        {homeMode === 'neprezrad' && (
                          <>
                            <PrePills label="Cieľové skóre tímu" options={[15, 20, 30].map((v) => ({ v, label: `${v} bodov` }))} value={pre.neprezradTarget} onChange={(v) => setPreField('neprezradTarget', v)} />
                            <PrePills label="Čas ťahu" options={[45, 60, 90].map((v) => ({ v, label: `${v} s` }))} value={pre.neprezradTurnSeconds} onChange={(v) => setPreField('neprezradTurnSeconds', v)} />
                            <PrePills label="Obtiažnosť kariet" options={[
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'mix' as const, label: 'Mix' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                              ]} value={pre.neprezradDifficulty} onChange={(v) => setPreField('neprezradDifficulty', v)} />
                            <FamilyModeToggle on={pre.neprezradFamily} disabled={false} note="Bez kariet o alkohole a nevhodných kariet — vhodné aj s deťmi." onToggle={(next) => setPreField('neprezradFamily', next)} />
                            <p className="muted small">Tímy a názvy tímov sa rozdelia v lobby. Treba aspoň 4 hráčov.</p>
                          </>
                        )}
                        {homeMode === 'kviz' && (
                          <>
                            <PrePills
                              label="Dĺžka hry"
                              options={[{ v: 'questions' as const, label: 'Počet otázok' }, { v: 'target' as const, label: 'Cieľové skóre' }]}
                              value={pre.kvizLengthMode}
                              onChange={(v) => setPreField('kvizLengthMode', v)}
                            />
                            {pre.kvizLengthMode === 'questions' ? (
                              <PrePills label="Počet otázok" options={[10, 15, 20].map((v) => ({ v, label: `${v} otázok` }))} value={pre.kvizTotalQuestions} onChange={(v) => setPreField('kvizTotalQuestions', v)} />
                            ) : (
                              <PrePills label="Cieľové skóre" options={[5, 10, 15].map((v) => ({ v, label: `${v} bodov` }))} value={pre.kvizTarget} onChange={(v) => setPreField('kvizTarget', v)} />
                            )}
                            <PrePills label="Čas na odpoveď" options={[15, 20, 30].map((v) => ({ v, label: `${v} s` }))} value={pre.kvizQuestionSeconds} onChange={(v) => setPreField('kvizQuestionSeconds', v)} />
                            <PrePills
                              label="Obtiažnosť otázok"
                              options={[
                                { v: 'stupajuca' as const, label: '📈 Stúpajúca' },
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'mix' as const, label: 'Mix' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                              ]}
                              value={pre.kvizDifficulty}
                              onChange={(v) => setPreField('kvizDifficulty', v)}
                            />
                            <FamilyModeToggle on={pre.kvizFamily} disabled={false} note="Otázky bez alkoholu a nevhodných tém — vhodné aj s deťmi. Denná výzva ostáva rovnaká pre všetkých." onToggle={(next) => setPreField('kvizFamily', next)} />
                          </>
                        )}
                        {homeMode === 'pesnicka' && (
                          <>
                            <p className="label">Roky a žánre (vyber aj viac)</p>
                            <div className="pills">
                              <button
                                type="button"
                                className={`pill ${pre.pesnickaCategories.length === 0 || pre.pesnickaCategories.length >= game.PESNICKA_CATEGORIES.length ? 'active' : ''}`}
                                aria-pressed={pre.pesnickaCategories.length === 0 || pre.pesnickaCategories.length >= game.PESNICKA_CATEGORIES.length}
                                onClick={() => setPreField('pesnickaCategories', [])}
                              >
                                🎲 Mix
                              </button>
                              {game.PESNICKA_CATEGORIES.map((c) => {
                                const mix =
                                  pre.pesnickaCategories.length === 0 ||
                                  pre.pesnickaCategories.length >= game.PESNICKA_CATEGORIES.length
                                const on = !mix && pre.pesnickaCategories.includes(c)
                                return (
                                  <button
                                    key={c}
                                    type="button"
                                    className={`pill ${on ? 'active' : ''}`}
                                    aria-pressed={on}
                                    onClick={() => {
                                      // Z Mixu ťuknutie vyberie len tento žáner;
                                      // vypnutie posledného vráti Mix.
                                      const next = mix
                                        ? [c]
                                        : on
                                          ? pre.pesnickaCategories.filter((x) => x !== c)
                                          : [...pre.pesnickaCategories, c]
                                      setPreField('pesnickaCategories', next)
                                    }}
                                  >
                                    {c}
                                  </button>
                                )
                              })}
                            </div>
                            <p className="muted small">🎲 Mix = všetky roky a žánre. Ťuknutím vyberieš konkrétne roky a žánre. Obtiažnosť rastie sama počas hry.</p>
                            <PrePills
                              label="Dĺžka hry"
                              options={[{ v: 'rounds' as const, label: 'Počet kôl' }, { v: 'target' as const, label: 'Cieľové skóre' }]}
                              value={pre.pesnickaLengthMode}
                              onChange={(v) => setPreField('pesnickaLengthMode', v)}
                            />
                            {pre.pesnickaLengthMode === 'rounds' ? (
                              <PrePills label="Počet kôl" options={[10, 15, 20].map((v) => ({ v, label: `${v} kôl` }))} value={pre.pesnickaTotalRounds} onChange={(v) => setPreField('pesnickaTotalRounds', v)} />
                            ) : (
                              <PrePills label="Cieľové skóre" options={[20, 30, 50].map((v) => ({ v, label: `${v} bodov` }))} value={pre.pesnickaTarget} onChange={(v) => setPreField('pesnickaTarget', v)} />
                            )}
                          </>
                        )}
                        {homeMode === 'obrazok' && (
                          <>
                            <PrePills
                              label="Rýchlosť odkrývania"
                              options={[
                                { v: 'pomala' as const, label: '🐢 Pomalá' },
                                { v: 'stredna' as const, label: '🚶 Stredná' },
                                { v: 'rychla' as const, label: '🚀 Rýchla' },
                              ]}
                              value={pre.obrazokSpeed}
                              onChange={(v) => setPreField('obrazokSpeed', v)}
                            />
                            <PrePills
                              label="Obtiažnosť (rastie počas hry)"
                              options={[
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'stredne' as const, label: 'Stredné' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                                { v: 'miesane' as const, label: 'Miešané' },
                              ]}
                              value={pre.obrazokDifficulty}
                              onChange={(v) => setPreField('obrazokDifficulty', v)}
                            />
                            <p className="label">Kategórie</p>
                            <div className="pills">
                              {game.OBRAZOK_CATEGORIES.map((c) => {
                                const on = pre.obrazokCategories.includes(c.id)
                                return (
                                  <button
                                    key={c.id}
                                    type="button"
                                    className={`pill ${on ? 'active' : ''}`}
                                    aria-pressed={on}
                                    onClick={() => {
                                      const next = on ? pre.obrazokCategories.filter((x) => x !== c.id) : [...pre.obrazokCategories, c.id]
                                      if (next.length) setPreField('obrazokCategories', next)
                                    }}
                                  >
                                    {c.icon} {c.label}
                                  </button>
                                )
                              })}
                            </div>
                            <p className="muted small">Aspoň jedna kategória musí ostať zapnutá.</p>
                            <PrePills
                              label="Dĺžka hry"
                              options={[{ v: 'rounds' as const, label: 'Počet kôl' }, { v: 'target' as const, label: 'Cieľové skóre' }]}
                              value={pre.obrazokLengthMode}
                              onChange={(v) => setPreField('obrazokLengthMode', v)}
                            />
                            {pre.obrazokLengthMode === 'rounds' ? (
                              <PrePills label="Počet kôl" options={[5, 10, 15].map((v) => ({ v, label: `${v} kôl` }))} value={pre.obrazokTotalRounds} onChange={(v) => setPreField('obrazokTotalRounds', v)} />
                            ) : (
                              <PrePills label="Cieľové skóre" options={[10, 20, 30].map((v) => ({ v, label: `${v} bodov` }))} value={pre.obrazokTarget} onChange={(v) => setPreField('obrazokTarget', v)} />
                            )}
                          </>
                        )}
                        {homeMode === 'pesnicka' && (
                          <>
                            <p className="label">Denná výzva (sólo, jedna pesnička dňa)</p>
                            <div className="pills">
                              {[
                                { v: false, label: 'Bežná hra' },
                                { v: true, label: '📅 Denná výzva' },
                              ].map((opt) => (
                                <button
                                  key={opt.label}
                                  type="button"
                                  className={`pill ${pesnickaDailyCreate === opt.v ? 'active' : ''}`}
                                  aria-pressed={pesnickaDailyCreate === opt.v}
                                  onClick={() => setPesnickaDailyCreate(opt.v)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                          </>
                        )}
                        {homeMode === 'obrazok' && (
                          <>
                            <p className="label">Denná výzva (sólo, rovnakých 5 obrázkov pre všetkých)</p>
                            <div className="pills">
                              {[
                                { v: false, label: 'Bežná hra' },
                                { v: true, label: '📅 Denná výzva' },
                              ].map((opt) => (
                                <button
                                  key={opt.label}
                                  type="button"
                                  className={`pill ${obrazokDailyCreate === opt.v ? 'active' : ''}`}
                                  aria-pressed={obrazokDailyCreate === opt.v}
                                  onClick={() => setObrazokDailyCreate(opt.v)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            {obrazokDailyCreate && (
                              <p className="muted small">
                                Dnes majú všetci rovnaké obrázky — umiestnenie nájdeš vo
                                Viac → Rebríček → Čo je to?.
                              </p>
                            )}
                          </>
                        )}
                        {homeMode === 'kviz' && (
                          <>
                            <p className="label">Denná výzva (sólo, rovnakých 15 otázok pre všetkých)</p>
                            <div className="pills">
                              {[
                                { v: false, label: 'Bežná hra' },
                                { v: true, label: '📅 Denná výzva' },
                              ].map((opt) => (
                                <button
                                  key={opt.label}
                                  type="button"
                                  className={`pill ${kvizDailyCreate === opt.v ? 'active' : ''}`}
                                  aria-pressed={kvizDailyCreate === opt.v}
                                  onClick={() => setKvizDailyCreate(opt.v)}
                                >
                                  {opt.label}
                                </button>
                              ))}
                            </div>
                            {kvizDailyCreate && (
                              <p className="muted small">
                                Dnes majú všetci rovnaké otázky — umiestnenie nájdeš vo
                                Viac → Rebríček → Kvíz.
                              </p>
                            )}
                          </>
                        )}
                        {homeMode === 'hadaj' && (
                          <>
                            <PrePills label="Obtiažnosť slov" options={[
                                { v: 'lahke' as const, label: 'Ľahké' },
                                { v: 'mix' as const, label: 'Mix' },
                                { v: 'tazke' as const, label: 'Ťažké' },
                              ]} value={pre.guessDifficulty} onChange={(v) => setPreField('guessDifficulty', v)} />
                            <p className="label">Kategórie slov</p>
                            <div className="pills">
                              {([['zviera', '🐾 Zviera'], ['vec', '🧰 Vec'], ['jedlo', '🍽️ Jedlo'], ['miesto', '📍 Miesto'], ['osoba', '🧑 Osoba']] as const).map(([v, label]) => {
                                const on = pre.guessCategories.includes(v)
                                return (
                                  <button key={v} type="button" className={`pill ${on ? 'active' : ''}`} aria-pressed={on} onClick={() => {
                                    const next = on ? pre.guessCategories.filter((c) => c !== v) : [...pre.guessCategories, v]
                                    if (next.length) setPreField('guessCategories', next)
                                  }}>{label}</button>
                                )
                              })}
                            </div>
                            <PrePills
                              label="Čas na otázku"
                              options={[{ v: null as number | null, label: 'Bez limitu' }, { v: 30 as number | null, label: '30 s' }]}
                              value={pre.guessQuestionSeconds}
                              onChange={(v) => setPreField('guessQuestionSeconds', v)}
                            />
                            <PrePills
                              label="Limit otázok na slovo"
                              options={[
                                { v: null as number | null, label: 'Bez limitu' },
                                { v: 10 as number | null, label: '10' },
                                { v: 20 as number | null, label: '20' },
                                { v: 30 as number | null, label: '30' },
                              ]}
                              value={pre.guessQuestionLimit}
                              onChange={(v) => setPreField('guessQuestionLimit', v)}
                            />
                            <FamilyModeToggle on={pre.guessFamily} disabled={false} note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi." onToggle={(next) => setPreField('guessFamily', next)} />
                            <p className="muted small">Hra skončí, čo príde skôr — cieľ alebo čas.</p>
                          </>
                        )}
                        {homeMode === 'ktoznas' && (
                          <>
                            <PrePills label="Počet kôl" options={[5, 10, 15].map((v) => ({ v, label: `${v} kôl` }))} value={pre.ktoRounds} onChange={(v) => setPreField('ktoRounds', v)} />
                            <FamilyModeToggle on={pre.ktoFamily} disabled={false} note="Otázky bez alkoholu a nevhodných tém — vhodné aj s deťmi." onToggle={(next) => setPreField('ktoFamily', next)} />
                          </>
                        )}
                        {homeMode === 'blesk' && (
                          <PrePills label="Počet kôl" options={[5, 8, 12].map((v) => ({ v, label: `${v} kôl` }))} value={pre.bleskRounds} onChange={(v) => setPreField('bleskRounds', v)} />
                        )}
                        {homeMode === 'bingo' && (
                          <>
                            <PrePills
                              label="Dĺžka hry"
                              options={[{ v: 'rounds' as const, label: 'Na kolá' }, { v: 'target' as const, label: 'Na cieľové skóre' }]}
                              value={pre.bingoLengthMode}
                              onChange={(v) => setPreField('bingoLengthMode', v)}
                            />
                            {pre.bingoLengthMode === 'rounds' ? (
                              <PrePills label="Počet kôl" options={[1, 3, 5].map((v) => ({ v, label: v === 1 ? '1 kolo' : `${v} kolá` }))} value={pre.bingoRounds} onChange={(v) => setPreField('bingoRounds', v)} />
                            ) : (
                              <PrePills label="Cieľové skóre" options={[50, 100, 150].map((v) => ({ v, label: `Prvý na ${v} b` }))} value={pre.bingoTarget} onChange={(v) => setPreField('bingoTarget', v)} />
                            )}
                            <PrePills label="Karty na hráča" options={[{ v: 1 as const, label: '1 karta' }, { v: 2 as const, label: '2 karty' }]} value={pre.bingoCards} onChange={(v) => setPreField('bingoCards', v)} />
                            <PrePills label="Tempo losovania" options={[3, 5, 8, 12].map((v) => ({ v, label: `každých ${v} s` }))} value={pre.bingoTempo} onChange={(v) => setPreField('bingoTempo', v)} />
                            <PrePills
                              label="Víťazný vzor"
                              options={[
                                { v: 'any' as const, label: 'Čokoľvek' },
                                { v: 'row' as const, label: 'Rad' },
                                { v: 'column' as const, label: 'Stĺpec' },
                                { v: 'diagonal' as const, label: 'Diagonála' },
                                { v: 'corners' as const, label: 'Štyri rohy' },
                                { v: 'x' as const, label: 'X' },
                                { v: 'frame' as const, label: 'Rámik' },
                                { v: 'full' as const, label: 'Celá karta' },
                              ]}
                              value={pre.bingoPattern}
                              onChange={(v) => setPreField('bingoPattern', v)}
                            />
                          </>
                        )}
                        {homeMode === 'faraon' && (
                          <p className="muted small">Faraón nemá ďalšie nastavenia — hrá sa podľa pravidiel, sám proti 3 botom alebo v partii 2–5 hráčov.</p>
                        )}
                        {homeMode === 'sarady' && (
                          <>
                            <PrePills label="Režim" options={[{ v: 'teams' as const, label: '👥 Tímy (2 tímy)' }, { v: 'solo' as const, label: '🙋 Každý sám' }]} value={pre.saradyPlayMode} onChange={(v) => setPreField('saradyPlayMode', v)} />
                            <PrePills label="Ukončenie hry" options={[{ v: 'target' as const, label: 'Na cieľové skóre' }, { v: 'rounds' as const, label: 'Na počet kôl' }]} value={pre.saradyLengthMode} onChange={(v) => setPreField('saradyLengthMode', v)} />
                            {pre.saradyLengthMode === 'target' ? (
                              <PrePills label="Cieľové skóre" options={[10, 15, 20].map((v) => ({ v, label: `Prvý na ${v} b` }))} value={pre.saradyTarget} onChange={(v) => setPreField('saradyTarget', v)} />
                            ) : (
                              <PrePills label="Počet kôl (každý predvádza toľkokrát)" options={[1, 2, 3].map((v) => ({ v, label: v === 1 ? '1 kolo' : `${v} kolá` }))} value={pre.saradyRounds} onChange={(v) => setPreField('saradyRounds', v)} />
                            )}
                            <p className="label">Kategórie</p>
                            <div className="pills">
                              {game.SARADY_CATEGORIES.map((c) => {
                                const on = pre.saradyCategories.includes(c.id)
                                return (
                                  <button key={c.id} type="button" className={`pill ${on ? 'active' : ''}`} aria-pressed={on}
                                    onClick={() => {
                                      const next = on
                                        ? pre.saradyCategories.filter((x) => x !== c.id)
                                        : [...pre.saradyCategories, c.id]
                                      if (next.length > 0) setPreField('saradyCategories', next)
                                    }}>{c.label}</button>
                                )
                              })}
                            </div>
                            <FamilyModeToggle on={pre.saradyFamily} disabled={false} note="Bez alkoholu a dospeláckych fráz — vhodné aj s deťmi." onToggle={(next) => setPreField('saradyFamily', next)} />
                          </>
                        )}
                        {homeMode === 'clovece' && (
                          <>
                            <PrePills label="Počet botov (len sólo hra)" options={[1, 2, 3, 4, 5].map((v) => ({ v, label: v === 1 ? '1 bot' : `${v} boti` }))} value={pre.cloveceBots} onChange={(v) => setPreField('cloveceBots', v)} />
                            <PrePills label="Rýchlosť animácií" options={[{ v: 'slow' as const, label: '🐢 Pomalá' }, { v: 'normal' as const, label: 'Normálna' }, { v: 'fast' as const, label: '⚡ Rýchla' }]} value={pre.cloveceSpeed} onChange={(v) => setPreField('cloveceSpeed', v)} />
                            <p className="muted small">V partii 2–6 hráčov sa boti nepridávajú. Diváci si v lobby zapnú len pozeranie dosky.</p>
                          </>
                        )}
                        <button type="button" className="btn primary big" disabled={acting} onClick={handleCreate}>
                          Vytvoriť hru
                        </button>
                        </>
                      </div>
                    </section>
                  )}
                </>
              )}
              {homeView === 'game' && (
                <section className="card mode-rules" aria-label={`Pravidlá — ${RULES_META[homeMode].title}`}>
                  <button
                    type="button"
                    className="mode-rules-head"
                    aria-expanded={modeRulesOpen}
                    onClick={() => setModeRulesOpen((o) => !o)}
                  >
                    <span>
                      📖 Pravidlá — {RULES_META[homeMode].title}
                      <span className="mode-rules-players"> · {RULES_META[homeMode].players}</span>
                    </span>
                    <span>{modeRulesOpen ? '▲' : '▼'}</span>
                  </button>
                  {/* Pravidlá predvolene zatvorené (13. 12. 2026) —
                      rozbalia sa celé až po ťuknutí na hlavičku. */}
                  {modeRulesOpen && (
                    <RulesBody mode={homeMode} faqOpen={faqOpen} setFaqOpen={setFaqOpen} />
                  )}
                </section>
              )}
              {homeView === 'grid' && (
                <>
                  <button
                    type="button"
                    className="btn primary big home-cta"
                    aria-expanded={joinOpen}
                    onClick={() => { setQrJoin(false); setJoinOpen((o) => !o) }}
                  >
                    {joinOpen ? 'Zavrieť pripojenie' : 'Pripojiť sa kódom'}
                  </button>
                  {joinOpen && joinForm}
                </>
              )}

              {homeView === 'grid' && (
                <>
                  <p className="mode-note">Ťukni na hru</p>
                  {gameGrid}
                </>
              )}
            </div>
          )}

          {homeTab === 'pravidla' && (
            <section
              className="card rules-screen"
              aria-label={`Pravidlá — ${rulesTitle}`}
              onPointerDown={swipePointerDown}
              onPointerUp={(e) => swipePointerUp(e, stepRules)}
              onPointerCancel={swipePointerCancel}
              onClickCapture={swipeClickCapture}
            >
              <div className={`rules-banner rules-banner-${rulesMode}`}>
                <button
                  type="button"
                  className="rules-arrow"
                  aria-label="Predchádzajúca hra"
                  onClick={() => stepRules(-1)}
                >
                  ‹
                </button>
                <div className="rules-banner-center">
                  <p className="rules-eyebrow">📖 Pravidlá</p>
                  <h2 className="rules-logo" aria-label={rulesTitle}>
                    {rulesMode === 'blizko' && (
                      <span className="rules-logo-blizko">
                        <span className="q-mark">?</span>BLIZKO<span className="q-excl">!</span>
                      </span>
                    )}
                    {rulesMode === 'hadaj' && (
                      <span className="guess-logo">
                        <span className="guess-mark">💬</span>
                        <span className="w-hadaj">Hádaj</span>{' '}
                        <span className="w-slovo">slovo</span>
                        <span className="guess-mark">❓</span>
                      </span>
                    )}
                    {rulesMode === 'chameleon' && (
                      <span className="rules-logo-chameleon">
                        <ChameleonSvg variant={1} size={40} />
                        Chameleón
                      </span>
                    )}
                    {rulesMode === 'hadajkto' && (
                      <span className="hadajkto-logo rules-logo-hadajkto">
                        <DetectiveSvg size={44} />{' '}
                        <span className="hk-logo-a">Hádaj</span>{' '}
                        <span className="hk-logo-b">kto</span>
                      </span>
                    )}
                    {rulesMode === 'schody' && (
                      <span className="schody-logo rules-logo-schody">🪜 Slovné schody</span>
                    )}
                    {rulesMode === 'cmaranica' && (
                      <span className="cmaranica-logo rules-logo-cmaranica">
                        <BrushSvg size={36} /> Čmáranica
                        <span className="paint-dot dot-pink" />
                        <span className="paint-dot dot-yellow" />
                        <span className="paint-dot dot-blue" />
                      </span>
                    )}
                    {rulesMode === 'asociacie' && (
                      <span className="asociacie-logo rules-logo-new">
                        🔥 Horúci symbol
                      </span>
                    )}
                    {rulesMode === 'neprezrad' && (
                      <span className="neprezrad-logo rules-logo-new">
                        <LockEyesSvg size={44} /> Neprezraď!
                      </span>
                    )}
                    {rulesMode === 'kviz' && (
                      <span className="kviz-logo rules-logo-new">
                        <OwlBeerSvg size={44} /> Krčmový kvíz
                      </span>
                    )}
                    {rulesMode === 'pesnicka' && (
                      <span className="pesnicka-logo rules-logo-new">🎵 Hádaj pesničku</span>
                    )}
                    {rulesMode === 'obrazok' && (
                      <span className="obrazok-logo rules-logo-new">🤖📸 Čo je to?</span>
                    )}
                    {rulesMode === 'ktoznas' && (
                      <span className="ktoznas-logo rules-logo-new">🍾 Kto z nás?</span>
                    )}
                    {rulesMode === 'blesk' && (
                      <span className="blesk-logo rules-logo-new">⚡ Bleskové slová</span>
                    )}
                    {rulesMode === 'pripad' && (
                      <span className="pripad-logo rules-logo-new">🗂️ Prípad večera</span>
                    )}
                    {rulesMode === 'bingo' && (
                      <span className="bingo-logo rules-logo-new">🎱 Bingo</span>
                    )}
                    {rulesMode === 'clovece' && (
                      <span className="clovece-logo rules-logo-new">♟️ Človeče nehnevaj sa</span>
                    )}
                    {rulesMode === 'sarady' && (
                      <span className="sarady-logo rules-logo-new">🎭 Šarády</span>
                    )}
                    {rulesMode === 'faraon' && (
                      <span className="faraon-logo rules-logo-new">👑 Faraón</span>
                    )}
                  </h2>
                  <p className="rules-players">{RULES_META[rulesMode].players}</p>
                </div>
                <button
                  type="button"
                  className="rules-arrow"
                  aria-label="Ďalšia hra"
                  onClick={() => stepRules(1)}
                >
                  ›
                </button>
              </div>
              <div className="rules-pills" role="group" aria-label="Vyber hru">
                {rulesOrder.map((m) => (
                  <button
                    key={m}
                    type="button"
                    className={`rules-pill rules-pill-${m}${m === rulesMode ? ' active' : ''}`}
                    aria-pressed={m === rulesMode}
                    onClick={() =>
                      switchRules(m, rulesOrder.indexOf(m) >= rulesOrder.indexOf(rulesMode) ? 1 : -1)
                    }
                  >
                    <span aria-hidden="true">{RULES_META[m].icon}</span> {RULES_META[m].title}
                  </button>
                ))}
              </div>
              <p className="muted small rules-hint">
                Listuj posunutím prsta do boku, šípkami alebo ťuknutím na hru. Tri
                najdôležitejšie pravidlá sú zakrúžkované navrchu, zvyšok je pod nimi.
              </p>
              <div
                key={rulesMode}
                className={rulesDir === 1 ? 'rules-slide-next' : 'rules-slide-prev'}
              >
              {/* 3 zakrúžkované pravidlá viditeľné stále, zvyšok
                  (ďalšie pravidlá + FAQ) predvolene zatvorený. */}
              <RulesBody mode={rulesMode} faqOpen={faqOpen} setFaqOpen={setFaqOpen} part="top" />
              <button
                type="button"
                className="btn ghost big"
                aria-expanded={rulesRestOpen}
                onClick={() => setRulesRestOpen((o) => !o)}
              >
                {rulesRestOpen ? 'Skryť ďalšie pravidlá ▲' : 'Zobraziť všetky pravidlá ▼'}
              </button>
              {rulesRestOpen && (
                <RulesBody mode={rulesMode} faqOpen={faqOpen} setFaqOpen={setFaqOpen} part="rest" />
              )}
              </div>
            </section>
          )}

          {homeTab === 'viac' && (
            <section className="more-screen">
              <h2>Viac</h2>
              <div className="more-list">
                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'profil'}
                  onClick={() => setMoreOpen(moreOpen === 'profil' ? null : 'profil')}
                >
                  <span
                    className="profile-avatar"
                    style={{ background: profile.color }}
                    aria-hidden="true"
                  >
                    <ProfileAvatarFace avatar={profile.avatar} size={32} />
                  </span>
                  <span className="more-text">
                    <strong>Profil</strong>
                    <span>
                      {profile.name.trim()
                        ? `${profile.name.trim()} — uložené na tomto zariadení`
                        : 'Meno a avatar, uložené na tomto zariadení'}
                    </span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'profil' && (
                  <div className="more-body">
                    <section className="form-card">
                      <div className="panel-body">
                        <label>
                          Tvoje meno
                          <input
                            value={profile.name}
                            onChange={(e) => updateProfile({ name: e.target.value })}
                            placeholder="Napr. Ferko"
                            maxLength={20}
                            autoCapitalize="words"
                            autoCorrect="off"
                            spellCheck={false}
                          />
                          <span className="muted small char-count">{profile.name.length}/20</span>
                        </label>
                        <p className="label">Avatar — maskoti hier</p>
                        <div className="profile-pick">
                          {PROFILE_MASCOT_AVATARS.map((m) => (
                            <button
                              key={m.id}
                              type="button"
                              className={profile.avatar === m.id ? 'profile-opt active' : 'profile-opt'}
                              aria-label={`Avatar ${m.label}`}
                              aria-pressed={profile.avatar === m.id}
                              onClick={() => updateProfile({ avatar: m.id })}
                            >
                              <ProfileAvatarFace avatar={m.id} size={34} />
                            </button>
                          ))}
                        </div>
                        <p className="label">Avatar — emoji</p>
                        <div className="profile-pick">
                          {PROFILE_AVATARS.map((a) => (
                            <button
                              key={a}
                              type="button"
                              className={profile.avatar === a ? 'profile-opt active' : 'profile-opt'}
                              aria-label={`Avatar ${a}`}
                              aria-pressed={profile.avatar === a}
                              onClick={() => updateProfile({ avatar: a })}
                            >
                              {a}
                            </button>
                          ))}
                        </div>
                        <p className="label">Farba</p>
                        <div className="profile-pick">
                          {PROFILE_COLORS.map((c) => (
                            <button
                              key={c}
                              type="button"
                              className={profile.color === c ? 'profile-opt active' : 'profile-opt'}
                              style={{ background: c }}
                              aria-label={`Farba ${c}`}
                              aria-pressed={profile.color === c}
                              onClick={() => updateProfile({ color: c })}
                            />
                          ))}
                        </div>
                        <p className="muted">
                          Profil sa ukladá len na tomto zariadení. Meno sa použije pri
                          vytvorení hry aj pri pripojení kódom a QR kódom.
                        </p>

                        <p className="label">📊 Tvoje štatistiky</p>
                        <ProfileStats stats={playerStats} />
                        <ProfileBadges stats={playerStats} />
                        {(() => {
                          const ss = readSubojStats()
                          return ss && ss.evenings > 0 ? (
                            <p className="muted">
                              🧠 Súboj mozgov: {ss.evenings}× večer · {ss.wins}× výhra ·
                              najlepšie {ss.best} b · spolu {ss.points} b
                            </p>
                          ) : null
                        })()}
                        {playerStats.totalGames > 0 &&
                          (statsResetConfirm ? (
                            <span className="row">
                              <button
                                type="button"
                                className="btn danger small"
                                onClick={() => {
                                  setStatsResetConfirm(false)
                                  setPlayerStats(resetStats())
                                }}
                              >
                                Áno, vymazať štatistiky
                              </button>
                              <button
                                type="button"
                                className="btn ghost small"
                                onClick={() => setStatsResetConfirm(false)}
                              >
                                Zrušiť
                              </button>
                            </span>
                          ) : (
                            <button
                              type="button"
                              className="btn ghost small"
                              onClick={() => setStatsResetConfirm(true)}
                            >
                              Vymazať štatistiky
                            </button>
                          ))}

                        <p className="label">⚙️ Nastavenia</p>
                        <div className="profile-setting">
                          <span className="more-text">
                            <strong>Zvuky</strong>
                            <span>Zvukové efekty v hrách</span>
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={soundOn}
                            aria-label="Zvuky"
                            className={soundOn ? 'profile-switch on' : 'profile-switch'}
                            onClick={toggleSound}
                          >
                            <span className="profile-switch-knob" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="profile-setting">
                          <span className="more-text">
                            <strong>Intrá hier</strong>
                            <span>Úvodná animácia pri otvorení hry</span>
                          </span>
                          <button
                            type="button"
                            role="switch"
                            aria-checked={introOn}
                            aria-label="Intrá hier"
                            className={introOn ? 'profile-switch on' : 'profile-switch'}
                            onClick={toggleIntro}
                          >
                            <span className="profile-switch-knob" aria-hidden="true" />
                          </button>
                        </div>
                        <div className="profile-setting">
                          <span className="more-text">
                            <strong>Upozornenia</strong>
                            <span>
                              {pushState === 'subscribed'
                                ? 'Zapnuté — keď ťa niekto nachytá'
                                : pushState === 'unsupported'
                                  ? 'V tomto prehliadači nie sú dostupné'
                                  : pushState === 'denied'
                                    ? 'Vypnuté v prehliadači — povoľ ich v jeho nastaveniach'
                                    : 'Keď ťa niekto nachytá — aj pri zamknutej obrazovke'}
                            </span>
                          </span>
                          {pushState === 'subscribed' ? (
                            <button
                              type="button"
                              className="btn ghost small"
                              disabled={pushBusy}
                              onClick={disablePush}
                            >
                              Vypnúť
                            </button>
                          ) : pushState === 'unsupported' || pushState === 'denied' ? null : (
                            <button
                              type="button"
                              className="btn small"
                              disabled={pushBusy}
                              onClick={enablePush}
                            >
                              Zapnúť
                            </button>
                          )}
                        </div>
                        <div className="profile-setting profile-setting-col">
                          <span className="more-text">
                            <strong>Rozmazanie tajných kariet</strong>
                            <span>Ako silno sú skryté tajné úlohy a slová</span>
                          </span>
                          <div className="profile-pick" role="group" aria-label="Rozmazanie tajných kariet">
                            {(
                              [
                                ['strong', 'Silné'],
                                ['soft', 'Jemné'],
                                ['off', 'Žiadne'],
                              ] as [BlurLevel, string][]
                            ).map(([level, label]) => (
                              <button
                                key={level}
                                type="button"
                                className={
                                  blurLevel === level
                                    ? 'profile-choice active'
                                    : 'profile-choice'
                                }
                                aria-pressed={blurLevel === level}
                                onClick={() => {
                                  setBlurLevel(level)
                                  saveBlurLevel(level)
                                }}
                              >
                                {label}
                              </button>
                            ))}
                          </div>
                          {blurLevel === 'off' && (
                            <p className="muted small">
                              ⚠️ Bez rozmazania tajnú kartu uvidí každý, kto sa pozrie na
                              tvoj displej.
                            </p>
                          )}
                        </div>
                        <div className="profile-setting profile-setting-col">
                          <span className="more-text">
                            <strong>Sezónna téma</strong>
                            <span>
                              Vzhľad podľa obdobia — teraz {SEASON_LABELS[resolveSeason(seasonChoice)]}.
                              Vianočná téma je dočasná a dá sa vypnúť.
                            </span>
                          </span>
                          <div className="pills" role="group" aria-label="Sezónna téma">
                            {SEASON_OPTIONS.map((opt) => (
                              <button
                                key={opt.v}
                                type="button"
                                className={`pill ${seasonChoice === opt.v ? 'active' : ''}`}
                                aria-pressed={seasonChoice === opt.v}
                                onClick={() => setSeasonChoice(opt.v)}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </section>
                  </div>
                )}

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'upozornenia'}
                  onClick={() => setMoreOpen(moreOpen === 'upozornenia' ? null : 'upozornenia')}
                >
                  <span className="more-icon">🔔</span>
                  <span className="more-text">
                    <strong>Upozornenia</strong>
                    <span>Keď ťa niekto nachytá — aj pri zamknutej obrazovke</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'upozornenia' && (
                  <div className="more-body">
                    {pushState === 'subscribed' ? (
                      <p className="muted">Upozornenia sú zapnuté ✓</p>
                    ) : pushState === 'unsupported' ? (
                      <p className="muted">Upozornenia v tomto prehliadači nie sú dostupné.</p>
                    ) : (
                      <PushCard pushState={pushState} failStep={pushFailStep} busy={pushBusy} onEnable={enablePush} allowHide={false} />
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'plochu'}
                  onClick={() => setMoreOpen(moreOpen === 'plochu' ? null : 'plochu')}
                >
                  <span className="more-icon">📲</span>
                  <span className="more-text">
                    <strong>Pridať na plochu</strong>
                    <span>Lepší zážitok, hra ako appka</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'plochu' && (
                  <div className="more-body">
                    {isStandalone ? (
                      <p className="muted">Hra je už pridaná na plochu ✓</p>
                    ) : (
                      <InstallCard installPrompt={installPrompt} onInstall={installApp} onDismiss={() => setMoreOpen(null)} />
                    )}
                  </div>
                )}

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'statistiky'}
                  onClick={() => setMoreOpen(moreOpen === 'statistiky' ? null : 'statistiky')}
                >
                  <span className="more-icon">📊</span>
                  <span className="more-text">
                    <strong>Štatistiky</strong>
                    <span>Koľko partií a hráčov dnes</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'statistiky' && (
                  <div className="more-body">
                    {todayStats ? (
                      todayStats.games > 0 ? (
                        <p className="muted">
                          Dnes už{' '}
                          {todayStats.players === 1
                            ? 'hral'
                            : todayStats.players >= 2 && todayStats.players <= 4
                              ? 'hrali'
                              : 'hralo'}{' '}
                          <strong>{todayStats.players}</strong>{' '}
                          {todayStats.players === 1
                            ? 'hráč'
                            : todayStats.players >= 2 && todayStats.players <= 4
                              ? 'hráči'
                              : 'hráčov'}{' '}
                          v <strong>{todayStats.games}</strong>{' '}
                          {todayStats.games === 1 ? 'partii' : 'partiách'}.
                        </p>
                      ) : (
                        <p className="muted">Dnes zatiaľ nikto nehral — buďte prví! 🎉</p>
                      )
                    ) : statsFailed ? (
                      <p className="muted">
                        📡 Štatistiky sa nepodarilo načítať — skontroluj spojenie,
                        obnovia sa samy.
                      </p>
                    ) : (
                      <p className="muted">
                        <span className="spinner" aria-hidden="true" /> Načítavam štatistiky…
                      </p>
                    )}
                    {todayVisitors !== null && (
                      <p className="muted">
                        Dnes: <strong>{todayVisitors}</strong>{' '}
                        {todayVisitors === 1
                          ? 'návštevník'
                          : todayVisitors >= 2 && todayVisitors <= 4
                            ? 'návštevníci'
                            : 'návštevníkov'}
                      </p>
                    )}
                    <TrafficPanel showToast={showToast} />
                  </div>
                )}

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'rebricek'}
                  onClick={() => setMoreOpen(moreOpen === 'rebricek' ? null : 'rebricek')}
                >
                  <span className="more-icon">🏆</span>
                  <span className="more-text">
                    <strong>Rebríček</strong>
                    <span>Dnešné poradie hráčov a denné výzvy</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'rebricek' && (
                  <div className="more-body">
                    <Suspense fallback={panelFallback}><Rebricek myName={profile.name} /></Suspense>
                  </div>
                )}

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'ohre'}
                  onClick={() => setMoreOpen(moreOpen === 'ohre' ? null : 'ohre')}
                >
                  <span className="more-icon">ℹ️</span>
                  <span className="more-text">
                    <strong>O hre a podmienky</strong>
                    <span>Ako hra vznikla · © 2026 tím BLIZKO</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'ohre' && (
                  <div className="more-body">
                    <p className="muted">
                      ?BLIZKO! je párty hra pre partiu pri stole. Obsahuje viac hier pre
                      partiu aj krčmový kvíz Súboj mozgov. Vznikla v decembri 2026.
                    </p>
                    <p className="muted">
                      Hra, jej názov, logo a obsah patria tímu BLIZKO a nesmú sa kopírovať,
                      šíriť ani predávať bez predchádzajúceho povolenia.
                    </p>
                    <p className="muted">© 2026 tím BLIZKO · Všetky práva vyhradené</p>
                    <p className="muted small">blizko.win</p>
                  </div>
                )}

                <button type="button" className="more-row" onClick={openBugForm}>
                  <span className="more-icon">🐞</span>
                  <span className="more-text">
                    <strong>Nahlásiť chybu</strong>
                    <span>Niečo nefunguje? Daj vedieť</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>

                <button
                  type="button"
                  className="more-row"
                  aria-expanded={moreOpen === 'archiv'}
                  onClick={() => setMoreOpen(moreOpen === 'archiv' ? null : 'archiv')}
                >
                  <span className="more-icon">🗄️</span>
                  <span className="more-text">
                    <strong>Archív hier</strong>
                    <span>Len na tomto zariadení</span>
                  </span>
                  <span className="more-chevron">›</span>
                </button>
                {moreOpen === 'archiv' && (
                  <div className="more-body">
                    {archive.length > 0 ? (
                      <>
                        <ul className="archive">
                          {archive.map((entry) => (
                            <li key={entry.id} className="archive-item">
                              <div>
                                <p>
                                  <strong>{entry.code}</strong> · {fmtArchiveDate(entry.at)}
                                  {entry.mode && ` · ${archiveModeLabel(entry.mode)}`}
                                  {entry.round > 1 &&
                                    ` · ${entry.round} ${entry.round <= 4 ? 'hry' : 'hier'} za večer`}
                                </p>
                                <p className="muted small">
                                  {entry.winners.length > 0
                                    ? `🏆 ${entry.winners.join(', ')}`
                                    : 'Bez víťaza'}
                                </p>
                                <p className="muted small">
                                  {entry.players
                                    .map(
                                      (p) => {
                                        const pts = entry.round > 1 ? p.totalPoints : p.score
                                        return `${p.name}: ${pts} ${pointsLabel(pts)}`
                                      },
                                    )
                                    .join(' · ')}
                                </p>
                                {entry.gallery && entry.gallery.length > 0 && (
                                  <div className="kresli-gallery-grid archive-gallery">
                                    {entry.gallery.map((g, gi) => (
                                      <figure key={gi} className="kresli-gallery-item">
                                        <StrokeCanvas strokes={g.strokes} />
                                        <figcaption>
                                          <strong>{g.word}</strong>
                                          <span>
                                            kreslil/a {g.drawerName}
                                            {g.winnerName ? ` · uhádol/la ${g.winnerName}` : ' · nikto neuhádol'}
                                          </span>
                                        </figcaption>
                                      </figure>
                                    ))}
                                  </div>
                                )}
                              </div>
                              {archiveDeleteId === entry.id ? (
                                <span className="row">
                                  <button
                                    type="button"
                                    className="btn danger small"
                                    onClick={() => {
                                      setArchiveDeleteId(null)
                                      setArchive(game.removeArchiveEntry(entry.id))
                                    }}
                                  >
                                    Vymazať
                                  </button>
                                  <button
                                    type="button"
                                    className="btn ghost small"
                                    onClick={() => setArchiveDeleteId(null)}
                                  >
                                    Zrušiť
                                  </button>
                                </span>
                              ) : (
                                <button
                                  type="button"
                                  className="icon-btn"
                                  title="Vymazať záznam"
                                  onClick={() => setArchiveDeleteId(entry.id)}
                                >
                                  🗑️
                                </button>
                              )}
                            </li>
                          ))}
                        </ul>
                        {archiveClearConfirm ? (
                          <span className="row">
                            <button
                              type="button"
                              className="btn danger small"
                              onClick={() => {
                                setArchiveClearConfirm(false)
                                setArchive(game.clearArchive())
                              }}
                            >
                              Áno, vymazať celý archív
                            </button>
                            <button
                              type="button"
                              className="btn ghost small"
                              onClick={() => setArchiveClearConfirm(false)}
                            >
                              Zrušiť
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn ghost small"
                            onClick={() => setArchiveClearConfirm(true)}
                          >
                            Vymazať celý archív
                          </button>
                        )}
                      </>
                    ) : (
                      <p className="muted">Zatiaľ tu nie je žiadna dohraná hra.</p>
                    )}
                  </div>
                )}

                <div style={{ textAlign: 'center', marginTop: 18 }}>
                  <button
                    type="button"
                    aria-haspopup="dialog"
                    onTouchStart={() => void loadSupportMedia()}
                    onMouseEnter={() => void loadSupportMedia()}
                    onClick={() => setSupportOpen(true)}
                    style={{
                      border: 'none',
                      cursor: 'pointer',
                      padding: '14px 34px',
                      borderRadius: 999,
                      fontSize: 17,
                      fontWeight: 800,
                      color: '#4a2a00',
                      background: 'linear-gradient(180deg, #fff6dd 0%, #ffd968 38%, #f5a623 100%)',
                      boxShadow: '0 8px 22px rgba(245,166,35,0.45), inset 0 2px 0 rgba(255,255,255,0.9)',
                    }}
                  >
                    🍺 Páči sa ti hra?
                  </button>
                </div>

              </div>
            </section>
          )}
        </main>
        <nav className="bottom-nav" aria-label="Navigácia">
          <button
            type="button"
            className={homeTab === 'domov' ? 'active' : ''}
            aria-pressed={homeTab === 'domov'}
            onClick={() => { setHomeTab('domov'); setHomeView('grid') }}
          >
            <span className="nav-icon">🏠</span>
            <span>Domov</span>
          </button>
          <button
            type="button"
            className={homeTab === 'pravidla' ? 'active' : ''}
            aria-pressed={homeTab === 'pravidla'}
            onClick={() => {
              setRulesMode(homeMode)
              setFaqOpen(null)
              setHomeTab('pravidla')
            }}
          >
            <span className="nav-icon">📖</span>
            <span>Pravidlá</span>
          </button>
          <button
            type="button"
            className={homeTab === 'viac' ? 'active' : ''}
            aria-pressed={homeTab === 'viac'}
            onClick={() => setHomeTab('viac')}
          >
            <span className="nav-icon">⋯</span>
            <span>Viac</span>
          </button>
        </nav>
        {toast && (
          <div className="toast toast-above-nav" role="status" aria-live="polite">
            {toast}
          </div>
        )}
        {introMode && (<Suspense fallback={null}><GameIntro mode={introMode} onDone={closeIntro} /></Suspense>)}
        {supportOpen && <SupportOverlay onClose={() => setSupportOpen(false)} />}
        {bugModal}
      </div>
    )
  }

  // -+
  // Herná obrazovka
  // -------------------------------------------------------------------------
  const remainingMs =
    state?.status === 'playing' && state.endsAt ? Date.parse(state.endsAt) - now : null
  const introWaitOverlay = null
  const lastMinute = remainingMs != null && remainingMs <= 60000 && remainingMs > 0
  const expired = remainingMs != null && remainingMs <= 0
  // Aktívny rozstrel (výber / piškvorky / otázka) — vtedy sa namiesto
  // odhalenia a odvety ukazuje panel rozstrelu.
  const tbActive =
    !!state?.tiebreak &&
    (state.tiebreak.phase === 'choose' ||
      state.tiebreak.phase === 'tictactoe' ||
      state.tiebreak.phase === 'quiz')
  // Režim hry ako HomeMode (pre pravidlá v lobby).
  const lobbyHomeMode: HomeMode =
    state?.asociacie?.clovece
      ? 'clovece'
      : state?.asociacie?.sarady
      ? 'sarady'
      : state?.asociacie?.faraon
      ? 'faraon'
      : state?.asociacie?.bingo
      ? 'bingo'
      : state?.asociacie?.blesk
      ? 'blesk'
      : state?.asociacie?.kto
      ? 'ktoznas'
      : state?.mode === 'guess'
      ? 'hadaj'
      : state?.mode === 'kresli'
        ? 'cmaranica'
        : state?.mode === 'chameleon' ||
            state?.mode === 'hadajkto' ||
            state?.mode === 'asociacie' ||
            state?.mode === 'neprezrad' ||
            state?.mode === 'kviz' ||
            state?.mode === 'pesnicka' ||
            state?.mode === 'obrazok'
          ? state.mode
          : 'blizko'
  // C7: režimy s vlastným finále — generická karta ODHALENÉ a druhé
  // zdieľanie sa pri nich nezobrazujú (finále panelu stačí).
  const ownFinale =
    !!state &&
    state.status === 'finished' &&
    ((state.mode === 'chameleon' && state.chameleon?.phase === 'finished') ||
      (state.mode === 'kresli' && state.kresli?.phase === 'finished') ||
      (state.mode === 'hadajkto' && state.hadajkto?.phase === 'finished') ||
      (state.mode === 'asociacie' && state.asociacie?.phase === 'finished') ||
      (state.mode === 'neprezrad' && state.neprezrad?.phase === 'finished') ||
      (state.mode === 'kviz' && state.kviz?.phase === 'finished') ||
      (state.mode === 'pesnicka' && state.pesnicka?.phase === 'finished') ||
      (state.mode === 'obrazok' && state.obrazok?.phase === 'finished'))

  return (
    <div
      className={
        state?.mode === 'guess'
          ? 'app mode-guess'
          : state?.mode === 'chameleon'
            ? 'app mode-chameleon'
            : state?.mode === 'kresli'
              ? 'app mode-cmaranica'
              : state?.mode === 'hadajkto'
            ? 'app mode-hadajkto'
            : state?.asociacie?.clovece
              ? 'app mode-clovece'
            : state?.asociacie?.sarady
              ? 'app mode-sarady'
            : state?.asociacie?.faraon
              ? 'app mode-faraon'
            : state?.asociacie?.bingo
              ? 'app mode-bingo'
            : state?.asociacie?.blesk
              ? 'app mode-blesk'
            : state?.asociacie?.kto
              ? 'app mode-ktoznas'
              : state?.mode === 'asociacie'
              ? 'app mode-asociacie'
              : state?.mode === 'neprezrad'
                ? 'app mode-neprezrad'
                : state?.mode === 'kviz'
                  ? 'app mode-kviz'
                  : state?.mode === 'pesnicka'
                    ? 'app mode-pesnicka'
                    : state?.mode === 'obrazok'
                      ? 'app mode-obrazok'
                      : 'app'
      }
    >
      {subojOverlay}
      {subojBannerEl}
        {connectionBanner}
      <Doodles
        variant={
          state?.mode === 'guess'
            ? 'hadaj'
            : state?.mode === 'chameleon'
              ? 'chameleon'
              : state?.mode === 'kresli'
                ? 'cmaranica'
                : state?.mode === 'hadajkto'
                  ? 'hadajkto'
                  : state?.asociacie?.clovece
                    ? 'clovece'
                  : state?.asociacie?.sarady
                    ? 'sarady'
                  : state?.asociacie?.faraon
                    ? 'faraon'
                  : state?.asociacie?.bingo
                    ? 'bingo'
                  : state?.asociacie?.blesk
                    ? 'blesk'
                  : state?.asociacie?.kto
                    ? 'ktoznas'
                    : state?.mode === 'asociacie'
                    ? 'asociacie'
                    : state?.mode === 'neprezrad'
                      ? 'neprezrad'
                      : state?.mode === 'kviz'
                        ? 'kviz'
                        : state?.mode === 'pesnicka'
                          ? 'pesnicka'
                          : state?.mode === 'obrazok'
                            ? 'obrazok'
                            : 'blizko'
        }
      />
      {/* Maskot v hre nepoletuje cez tlačidlá (Daniel 14. 12. 2026). */}
      <main className="content">
        <header className="game-header">
          <span className="game-code">🎲 {state?.code ?? session.code}</span>
          <span className="header-actions">
            <button
              type="button"
              className="icon-btn"
              title={soundOn ? 'Vypnúť zvuky' : 'Zapnúť zvuky'}
              onClick={toggleSound}
            >
              {soundOn ? '🔊' : '🔇'}
            </button>
            <button type="button" className="icon-btn" title="Nahlásiť chybu alebo problém" onClick={openBugForm}>
              🐞
            </button>
            {state?.status === 'playing' && state.me.isHost && !state.pause && (
              <button type="button" className="btn ghost small" title="Pozastaviť hru pre všetkých" disabled={acting} onClick={pauseGameNow}>
                ⏸️ Pauza
              </button>
            )}
            {leaveConfirm ? (
              <>
                <span className="leave-confirm-text">
                  Naozaj odísť? Vrátiť sa môžeš kódom a rovnakým menom.
                </span>
                <button
                  type="button"
                  className="btn danger small"
                  onClick={() => {
                    if (!session) return
                    const s = session
                    void runAction(async () => {
                      try {
                        await game.leaveGame(s.code, s.token)
                      } catch (e) {
                        // Telefón už v hre nie je (miesto prevzal iný
                        // telefón / hra zanikla) — domov sa ide aj tak,
                        // inak by hráč ostal zaseknutý na starej obrazovke.
                        const msg = errMsg(e)
                        if (
                          !msg.includes('nie je prihlásený') &&
                          !msg.includes('neexistuje')
                        ) {
                          throw e
                        }
                      }
                      goHome()
                    })
                  }}
                >
                  Odísť
                </button>
                <button type="button" className="btn ghost small" onClick={() => setLeaveConfirm(false)}>
                  Zostať
                </button>
              </>
            ) : (
              <button type="button" className="btn ghost small" onClick={() => setLeaveConfirm(true)}>
                Odísť
              </button>
            )}
          </span>
        </header>

        {loading && !state && !loadError && (
          <p className="center muted">
            <span className="spinner" aria-hidden="true" /> Načítavam hru…
          </p>
        )}

        {loadError && (
          <section className="card center">
            <h2>Niečo sa nepodarilo</h2>
            <p>{loadError}</p>
            <p className="muted small">
              Ak ti len vypadlo pripojenie, nič nemusíš robiť — appka to skúša
              sama a po návrate signálu ťa vráti rovno do hry. Ak ťa hostiteľ
              vyhodil alebo tvoje miesto prevzal iný telefón s rovnakým menom,
              domovská obrazovka je správna cesta.
            </p>
            <div className="row center-row">
              <button type="button" className="btn primary" onClick={() => void refresh()}>
                Skúsiť znova
              </button>
              <button type="button" className="btn ghost" onClick={goHome}>
                Späť na domovskú obrazovku
              </button>
            </div>
          </section>
        )}

        {state && state.status === 'lobby' && (
          <>
            <section className="card center lobby-card">
              <p className="muted">Kód hry — ukáž ho partii</p>
              <p className="big-code">{state.code}</p>
              <div className="qr">
                <Suspense fallback={panelFallback}><QRCodeSVG
                  value={`https://blizko.win/?code=${state.code}`}
                  size={132}
                  fgColor="#171233"
                  bgColor="#ffffff"
                /></Suspense>
              </div>
              <p className="muted small">
                Naskenuj QR fotoaparátom — hra sa otvorí s predvyplneným kódom.
              </p>
              <div className="row center-row">
                <button type="button" className="btn" onClick={() => void shareGame()}>
                  📩 Pozvať odkazom
                </button>
                <button type="button" className="btn ghost" onClick={() => void copyInviteLink()}>
                  {inviteCopied ? 'Odkaz skopírovaný ✓' : '🔗 Kopírovať odkaz'}
                </button>
                <button type="button" className="btn ghost" onClick={() => void copyCode()}>
                  {copied ? 'Skopírované ✓' : 'Kopírovať kód'}
                </button>
              </div>
              <p className="muted small">
                Pošli partii odkaz — po otvorení stačí zadať meno, kód sa predvyplní sám.
              </p>
              {state.mode !== 'chameleon' && state.mode !== 'kresli' && state.mode !== 'hadajkto' && state.mode !== 'asociacie' && state.mode !== 'neprezrad' && state.mode !== 'kviz' && state.mode !== 'pesnicka' && state.mode !== 'obrazok' && (
                <p className="muted">⏱️ {durationLabel(state.durationSeconds)}</p>
              )}
              <p className="muted">
                {state.mode === 'guess'
                  ? '🔍 Režim: Hádaj slovo'
                  : state.mode === 'chameleon'
                    ? '🦎 Režim: Chameleón'
                    : state.mode === 'kresli'
                      ? '🎨 Režim: Čmáranica'
                      : state.mode === 'hadajkto'
                        ? '🕵️ Režim: Hádaj kto'
                        : state.mode === 'asociacie'
                          ? state.asociacie?.clovece
                            ? '♟️ Režim: Človeče nehnevaj sa'
                            : state.asociacie?.sarady
                            ? '🎭 Režim: Šarády'
                            : state.asociacie?.faraon
                            ? '👑 Režim: Faraón'
                            : state.asociacie?.bingo
                            ? '🎱 Režim: Bingo'
                            : state.asociacie?.blesk
                            ? '⚡ Režim: Bleskové slová'
                            : state.asociacie?.kto
                              ? '🍾 Režim: Kto z nás?'
                              : '🔥 Režim: Horúci symbol'
                          : state.mode === 'neprezrad'
                            ? '🤐 Režim: Neprezraď!'
                            : state.mode === 'kviz'
                              ? '🧠 Režim: Krčmový kvíz'
                              : state.mode === 'pesnicka'
                                ? '🎵 Režim: Hádaj pesničku'
                                : state.mode === 'obrazok'
                                  ? '🤖📸 Režim: Čo je to?'
                                  : '🎯 Režim: ?BLIZKO!'}
              </p>
            </section>

            <section className="card">
              {/* Faraón je pre 1–5 hráčov (sólo proti botom), Hádaj kto
                  presne pre 2 — menovateľ nesmie ukazovať 1/10. */}
              <h2>Pri stole ({state.players.length}/{state.mode === 'hadajkto' ? 2 : state.asociacie?.faraon ? 5 : 10})</h2>
              <ul className="players">
                {state.players.map((p) => (
                  <li key={p.id}>
                    <span>
                      {p.isMe && (
                        <span
                          className="profile-avatar"
                          style={{ background: profile.color, width: 28, height: 28, fontSize: 15, marginRight: 8, verticalAlign: 'middle' }}
                          aria-hidden="true"
                        >
                          <ProfileAvatarFace avatar={profile.avatar} size={24} />
                        </span>
                      )}
                      {p.name}
                      {p.isHost && <span className="badge">Hostiteľ</span>}
                      {p.isMe && <span className="badge you">Ty</span>}
                    </span>
                    {state.me.isHost && !p.isMe && !p.isBot && (
                      <>
                        {kickId === p.id ? (
                          <span className="row">
                            <button
                              type="button"
                              className="btn danger small"
                              onClick={() => {
                                if (!session) return
                                const s = session
                                const pid = p.id
                                setKickId(null)
                                void runAction(async () => {
                                  await game.kickPlayer(s.code, s.token, pid)
                                })
                              }}
                            >
                              Vyhodiť
                            </button>
                            <button type="button" className="btn ghost small" onClick={() => setKickId(null)}>
                              Zrušiť
                            </button>
                          </span>
                        ) : (
                          <button type="button" className="btn ghost small" onClick={() => setKickId(p.id)}>
                            Vyhodiť
                          </button>
                        )}
                      </>
                    )}
                  </li>
                ))}
              </ul>
              {state.mode === 'chameleon' && state.me.isHost && (
                <p className="center">
                  {state.players.some((p) => p.isBot) ? (
                    <button
                      type="button"
                      className="btn ghost small"
                      disabled={acting}
                      onClick={() => {
                        if (!session) return
                        const s = session
                        void runAction(async () => {
                          await game.removeChameleonBot(s.code, s.token)
                        })
                      }}
                    >
                      🤖 Odobrať bota
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn small"
                      disabled={acting}
                      onClick={() => {
                        if (!session) return
                        const s = session
                        void runAction(async () => {
                          await game.addChameleonBot(s.code, s.token)
                        })
                      }}
                    >
                      🤖 Pridať bota (keď ste len dvaja)
                    </button>
                  )}
                </p>
              )}
              {state.players.length === 2 && state.mode === 'classic' && (
                <p className="muted">
                  Hráte vo dvojici: lovíte jeden druhého — ale tajnú úlohu toho druhého
                  nepoznáte.
                </p>
              )}
              {state.mode === 'classic' && state.classic && (
                <div className="classic-settings">
                  <p className="label">Kategória úloh</p>
                  <div className="pills">
                    {([
                      { v: 'krcmove' as const, label: '🍺 Krčmové' },
                      { v: 'jemne' as const, label: '🕊️ Jemné' },
                      { v: 'odvazne' as const, label: '🔥 Odvážne' },
                      { v: 'rodinne' as const, label: '👨‍👩‍👧 Rodinné' },
                    ]).map((opt) => (
                      <button key={opt.v} type="button" className={`pill ${state.classic?.category === opt.v ? 'active' : ''}`}
                        aria-pressed={state.classic?.category === opt.v} disabled={!state.me.isHost || acting}
                        onClick={() => { if (session) void runAction(async () => { await game.updateClassicSettings(session.code, session.token, { category: opt.v }) }) }}>
                        {opt.label}
                      </button>
                    ))}
                  </div>
                  <div className="pills">
                    <button type="button" className={`pill ${state.classic.noAlcohol ? 'active' : ''}`} aria-pressed={state.classic.noAlcohol}
                      disabled={!state.me.isHost || acting}
                      onClick={() => { if (session) void runAction(async () => { await game.updateClassicSettings(session.code, session.token, { noAlcohol: !state.classic?.noAlcohol }) }) }}>
                      🚫🍺 Bez alkoholu
                    </button>
                  </div>
                  <FamilyModeToggle
                    on={state.classic.category === 'rodinne' && state.classic.noAlcohol}
                    disabled={!state.me.isHost || acting}
                    note="Rodinné úlohy bez alkoholu a nevhodných úloh — vhodné aj s deťmi. Vypnutím sa vrátia krčmové úlohy."
                    onToggle={(next) => {
                      if (session) void runAction(async () => {
                        await game.updateClassicSettings(session.code, session.token, next
                          ? { category: 'rodinne', noAlcohol: true }
                          : { category: 'krcmove', noAlcohol: false })
                      })
                    }}
                  />
                  {state.targetScore != null && <p className="muted small">Cieľ večera: {state.targetScore} {bodWord(state.targetScore)}. Ťažká misia = 2 body, špeciálne kolo každých 30 minút.</p>}
                </div>
              )}
              {state.mode === 'guess' && (
                <>
                  <p className="muted">
                    Režim Hádaj slovo: jeden z vás dostane slovo a ostatní ho budú hádať
                    za pomoci ústnych nápovedí.
                    {state.targetScore != null &&
                      ` Cieľ: ${state.targetScore} ${bodWord(state.targetScore)} — kto prvý dosiahne cieľ, vyhráva večer.`}
                  </p>
                  <p className="muted small">
                    <strong>Domáce pravidlá:</strong> opisujúci začne každé slovo tým,
                    že nahlas povie kategóriu — napríklad povolanie, vták, ovocie alebo príroda.
                    Opisujúci smie výnimočne odpovedať „neviem", keď na otázku naozaj
                    nevie odpoveď.
                  </p>
                </>
              )}
              {state.mode === 'guess' && state.guessSettings && (
                <div className="chameleon-settings">
                  <p className="label">Obtiažnosť slov</p>
                  <div className="pills">
                    {([['lahke','Ľahké'],['mix','Mix'],['tazke','Ťažké']] as const).map(([v,label]) => (
                      <button key={v} type="button" className={`pill ${state.guessSettings!.difficulty === v ? 'active' : ''}`} disabled={!state.me.isHost || acting} onClick={() => updateGuessSettings({ difficulty: v })}>{label}</button>
                    ))}
                  </div>
                  <p className="label">Kategórie slov</p>
                  <div className="pills">
                    {([['zviera','🐾 Zviera'],['vec','🧰 Vec'],['jedlo','🍽️ Jedlo'],['miesto','📍 Miesto'],['osoba','🧑 Osoba']] as const).map(([v,label]) => {
                      const on = state.guessSettings!.categories.includes(v)
                      return <button key={v} type="button" className={`pill ${on ? 'active' : ''}`} aria-pressed={on} disabled={!state.me.isHost || acting} onClick={() => {
                        const cats = on ? state.guessSettings!.categories.filter((c) => c !== v) : [...state.guessSettings!.categories, v]
                        if (cats.length) updateGuessSettings({ categories: cats })
                      }}>{label}</button>
                    })}
                  </div>
                  <p className="label">Čas na otázku</p>
                  <div className="pills">
                    {([[null,'Bez limitu'],[30,'30 s']] as const).map(([v,label]) => (
                      <button key={label} type="button" className={`pill ${state.guessSettings!.questionSeconds === v ? 'active' : ''}`} disabled={!state.me.isHost || acting} onClick={() => updateGuessSettings({ questionSeconds: v })}>{label}</button>
                    ))}
                  </div>
                  <p className="label">Limit otázok na slovo</p>
                  <div className="pills">
                    {([[null,'Bez limitu'],[10,'10'],[20,'20'],[30,'30']] as const).map(([v,label]) => (
                      <button key={label} type="button" className={`pill ${state.guessSettings!.questionLimit === v ? 'active' : ''}`} disabled={!state.me.isHost || acting} onClick={() => updateGuessSettings({ questionLimit: v })}>{label}</button>
                    ))}
                  </div>
                  <FamilyModeToggle
                    on={!!state.guessSettings.familyMode}
                    disabled={!state.me.isHost || acting}
                    note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi."
                    onToggle={(next) => updateGuessSettings({ familyMode: next })}
                  />
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              )}
              {state.mode === 'chameleon' && (
                <>
                  <p className="muted">
                    Jeden z vás je chameleón a ako jediný nevie tajné slovo. Ostatní ho musia
                    odhaliť skôr, ako slovo uhádne.
                    {state.targetScore != null &&
                      ` Cieľ: ${state.targetScore} ${bodWord(state.targetScore)} — kto prvý dosiahne cieľ, vyhráva večer.`}
                  </p>
                  {state.chameleon ? (
                    <div className="chameleon-settings">
                      <p className="label">Obtiažnosť slov</p>
                      <p className="muted small">
                        Ľahké = krátke slová, Mix = všetky slová, Ťažké = dlhé slová.
                      </p>
                      <div className="pills">
                        {(
                          [
                            { v: 'lahke' as ChameleonDifficulty, label: 'Ľahké' },
                            { v: 'mix' as ChameleonDifficulty, label: 'Mix' },
                            { v: 'tazke' as ChameleonDifficulty, label: 'Ťažké' },
                          ]
                        ).map((opt) => (
                          <button
                            key={opt.v}
                            type="button"
                            className={`pill ${state.chameleon?.difficulty === opt.v ? 'active' : ''}`}
                            aria-pressed={state.chameleon?.difficulty === opt.v}
                            disabled={!state.me.isHost || acting}
                            onClick={() => updateChameleonSettings({ difficulty: opt.v })}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                      <p className="label">Cieľové skóre</p>
                      <div className="pills">
                        {[5, 10, 15, 20].map((v) => (
                          <button
                            key={v}
                            type="button"
                            className={`pill ${state.targetScore === v ? 'active' : ''}`}
                            aria-pressed={state.targetScore === v}
                            disabled={!state.me.isHost || acting}
                            onClick={() => updateChameleonSettings({ targetScore: v })}
                          >
                            {v} bodov
                          </button>
                        ))}
                      </div>
                      {state.players.length >= 8 && (
                        <>
                          <p className="label">Počet chameleónov</p>
                          <div className="pills">
                            {[1, 2].map((v) => (
                              <button
                                key={v}
                                type="button"
                                className={`pill ${state.chameleon?.chameleonCount === v ? 'active' : ''}`}
                                aria-pressed={state.chameleon?.chameleonCount === v}
                                disabled={!state.me.isHost || acting}
                                onClick={() => updateChameleonSettings({ chameleonCount: v })}
                              >
                                {v === 1 ? '1 chameleón' : '2 chameleóni'}
                              </button>
                            ))}
                          </div>
                          <p className="muted small">Pri dvoch chameleónoch treba chytiť oboch.</p>
                        </>
                      )}
                      <p className="label">Čas na nápovedu</p>
                      <div className="pills">
                        {([[0,'Bez limitu'],[20,'20 s']] as const).map(([v,label]) => (
                          <button key={label} type="button" className={`pill ${state.chameleon?.clueSeconds === v ? 'active' : ''}`} disabled={!state.me.isHost || acting} onClick={() => updateChameleonSettings({ clueSeconds: v })}>{label}</button>
                        ))}
                      </div>
                      <p className="label">Čas na hlasovanie</p>
                      <div className="pills">
                        {([[0,'Bez limitu'],[30,'30 s']] as const).map(([v,label]) => (
                          <button key={label} type="button" className={`pill ${state.chameleon?.voteSeconds === v ? 'active' : ''}`} disabled={!state.me.isHost || acting} onClick={() => updateChameleonSettings({ voteSeconds: v })}>{label}</button>
                        ))}
                      </div>
                      <FamilyModeToggle
                        on={!!state.chameleon?.familyMode}
                        disabled={!state.me.isHost || acting}
                        note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi."
                        onToggle={(next) => updateChameleonSettings({ familyMode: next })}
                      />
                      {!state.me.isHost && (
                        <p className="muted small">Nastavenia mení hostiteľ.</p>
                      )}
                    </div>
                  ) : (
                    <p className="muted small">
                      Chameleón ešte nie je pripravený — v Supabase treba spustiť migráciu 0012
                      (pozri SPEC). Hra sa nedá spustiť, kým migrácia nie je aplikovaná.
                    </p>
                  )}
                </>
              )}
            </section>

            {state.mode === 'kresli' && (
              <section className="card">
                <p className="muted">
                  Jeden kreslí tajné slovo prstom na telefóne, kresba sa naživo ukazuje
                  ostatným a tí hádajú písaním v appke.
                  {state.targetScore != null &&
                    ` Cieľ: ${state.targetScore} ${bodWord(state.targetScore)} — kto prvý dosiahne cieľ, vyhráva večer.`}
                </p>
                {state.kresli ? (
                  <div className="chameleon-settings">
                    <p className="label">Čas na kolo</p>
                    <div className="pills">
                      {[45, 60, 90].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.kresli?.roundSeconds === v ? 'active' : ''}`}
                          aria-pressed={state.kresli?.roundSeconds === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKresliSettings({ roundSeconds: v })}
                        >
                          {v} s
                        </button>
                      ))}
                    </div>
                    <p className="label">Cieľové skóre</p>
                    <div className="pills">
                      {([5, 10, 15] as const).map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.targetScore === v ? 'active' : ''}`}
                          aria-pressed={state.targetScore === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKresliSettings({ targetScore: v })}
                        >
                          {v} bodov
                        </button>
                      ))}
                    </div>
                    <p className="label">Obtiažnosť slov</p>
                    <div className="pills">
                      {(
                        [
                          { v: 'lahke' as ChameleonDifficulty, label: 'Ľahké' },
                          { v: 'mix' as ChameleonDifficulty, label: 'Mix' },
                          { v: 'tazke' as ChameleonDifficulty, label: 'Ťažké' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.kresli?.difficulty === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kresli?.difficulty === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKresliSettings({ difficulty: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="label">Nápoveda pre hádajúcich</p>
                    <div className="pills">
                      {(
                        [
                          { v: 'none' as game.KresliHintLevel, label: 'Žiadna' },
                          { v: 'categoryOnly' as game.KresliHintLevel, label: 'Iba kategória' },
                          { v: 'category' as game.KresliHintLevel, label: 'Kategória + písmená' },
                          { v: 'letters' as game.KresliHintLevel, label: '+ prvé písmeno' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.kresli?.hintLevel === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kresli?.hintLevel === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKresliSettings({ hintLevel: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="muted small">
                      „+ prvé písmeno" odhalí prvé písmeno slova v polovici času kola.
                    </p>
                    <p className="label">Tímy (od 6 hráčov)</p>
                    <div className="pills">
                      {[
                        { v: false, label: 'Každý za seba' },
                        { v: true, label: 'Dva tímy' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className={`pill ${state.kresli?.teamsEnabled === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kresli?.teamsEnabled === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKresliSettings({ teamsEnabled: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="muted small">
                      V tímoch kreslí každý len pre svoj tím a tímy sa striedajú.
                      {state.kresli.teamsEnabled && state.players.length < 6
                        ? ' Zatiaľ vás je málo — hra pôjde bez tímov, kým vás nebude aspoň 6.'
                        : ''}
                    </p>
                    <FamilyModeToggle
                      on={!!state.kresli?.familyMode}
                      disabled={!state.me.isHost || acting}
                      note="Bez slov o alkohole a nevhodných slov — vhodné aj s deťmi. Vlastné slová partie sa v rodinnom režime nepoužijú."
                      onToggle={(next) => updateKresliSettings({ familyMode: next })}
                    />
                    {!state.me.isHost && (
                      <p className="muted small">Nastavenia mení hostiteľ.</p>
                    )}
                  </div>
                ) : (
                  <p className="muted small">
                    Čmáranica ešte nie je pripravená — v Supabase treba spustiť migráciu 0013
                    (pozri SPEC). Hra sa nedá spustiť, kým migrácia nie je aplikovaná.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'hadajkto' && (
              <section className="card">
                <p className="muted">
                  Duel pre dvoch: každý si tajne vyberie postavu a ústnymi áno/nie otázkami
                  háda postavu súpera. Nesprávne hádanie = prehra kola.
                  {state.targetScore != null &&
                    ` Cieľ: ${state.targetScore} {bodWord(state.targetScore)} — kto prvý dosiahne cieľ, vyhráva zápas.`}
                </p>
                {state.hadajkto ? (
                  <div className="chameleon-settings">
                    <p className="label">Sada postáv</p>
                    <div className="pills">
                      {(
                        [
                          { v: 'krcma' as game.HadajKtoTheme, label: '🍺 Krčmová partia' },
                          { v: 'sport' as game.HadajKtoTheme, label: '🏅 Športovci' },
                          { v: 'rozpravka' as game.HadajKtoTheme, label: '🧚 Rozprávkové' },
                          { v: 'pirati' as game.HadajKtoTheme, label: '🏴‍☠️ Piráti' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.hadajkto?.theme === opt.v ? 'active' : ''}`}
                          aria-pressed={state.hadajkto?.theme === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateHadajKtoSettings({ theme: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="muted small">
                      Zostava 24 postáv sa generuje nanovo každé kolo — vždy iná. Ukážka sady:
                    </p>
                    {state.hadajkto && <HadajKtoRosterPreview theme={state.hadajkto.theme} />}
                    <p className="label">Cieľové skóre</p>
                    <div className="pills">
                      {[5, 10, 15].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.targetScore === v ? 'active' : ''}`}
                          aria-pressed={state.targetScore === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateHadajKtoSettings({ targetScore: v })}
                        >
                          {v === 5 ? '⚡ Rýchle kolo · 5' : v === 10 ? '🍺 Klasika · 10' : '🌙 Dlhá partia · 15'}
                        </button>
                      ))}
                    </div>
                    {!state.me.isHost && (
                      <p className="muted small">Nastavenia mení hostiteľ.</p>
                    )}
                  </div>
                ) : (
                  <p className="muted small">
                    Hádaj kto ešte nie je pripravené — v Supabase treba spustiť migráciu 0014
                    (pozri SPEC). Hra sa nedá spustiť, kým migrácia nie je aplikovaná.
                  </p>
                )}
              </section>
            )}


            {state.mode === 'asociacie' && state.asociacie?.kto && (
              <section className="card">
                <p className="muted">🍾 Otázka o partii, tajné hlasovanie, fľaša ukáže na víťaza kola.</p>
                <div className="chameleon-settings">
                  <p className="label">Počet kôl</p>
                  <div className="pills">
                    {[5, 10, 15].map((v) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.kto?.totalRounds === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.kto?.totalRounds === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateKtoSettings({ totalRounds: v })}>{v} kôl</button>
                    ))}
                  </div>
                  <FamilyModeToggle
                    on={!!state.asociacie?.kto?.familyMode}
                    disabled={!state.me.isHost || acting}
                    note="Len slušné otázky bez alkoholu — vhodné aj s deťmi."
                    onToggle={(next) => updateKtoSettings({ familyMode: next })}
                  />
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              </section>
            )}
            {state.mode === 'asociacie' && state.asociacie?.blesk && (
              <section className="card">
                <p className="muted">⚡ Kategória a písmeno, 30 sekúnd na jedno slovo. Jedinečné slovo +3, rovnaké +1, najrýchlejšie jedinečné ešte +1.</p>
                <div className="chameleon-settings">
                  <p className="label">Počet kôl</p>
                  <div className="pills">
                    {[5, 8, 12].map((v) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.blesk?.totalRounds === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.blesk?.totalRounds === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateBleskSettings({ totalRounds: v })}>{v} kôl</button>
                    ))}
                  </div>
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              </section>
            )}
            {state.mode === 'asociacie' && state.asociacie?.bingo && (
              <section className="card">
                <p className="muted">🎱 Karta 5×5, čísla 1–75 padajú samé. Označuj si ich a zakrič BINGO! — falošné BINGO = vynecháš 3 losovania. Dá sa hrať aj sólo proti appke.</p>
                <div className="chameleon-settings">
                  <p className="label">Dĺžka hry</p>
                  <div className="pills">
                    <button type="button" className={`pill ${state.asociacie.bingo.lengthMode === 'rounds' ? 'active' : ''}`}
                      aria-pressed={state.asociacie.bingo.lengthMode === 'rounds'} disabled={!state.me.isHost || acting}
                      onClick={() => updateBingoSettings({ lengthMode: 'rounds' })}>Na kolá</button>
                    <button type="button" className={`pill ${state.asociacie.bingo.lengthMode === 'target' ? 'active' : ''}`}
                      aria-pressed={state.asociacie.bingo.lengthMode === 'target'} disabled={!state.me.isHost || acting}
                      onClick={() => updateBingoSettings({ lengthMode: 'target' })}>Na cieľové skóre</button>
                  </div>
                  {state.asociacie.bingo.lengthMode === 'rounds' ? (
                    <>
                      <p className="label">Počet kôl</p>
                      <div className="pills">
                        {[1, 3, 5].map((v) => (
                          <button key={v} type="button" className={`pill ${state.asociacie?.bingo?.totalRounds === v ? 'active' : ''}`}
                            aria-pressed={state.asociacie?.bingo?.totalRounds === v} disabled={!state.me.isHost || acting}
                            onClick={() => updateBingoSettings({ totalRounds: v })}>{v} {v === 1 ? 'kolo' : 'kolá'}</button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="label">Cieľové skóre</p>
                      <div className="pills">
                        {[50, 100, 150].map((v) => (
                          <button key={v} type="button" className={`pill ${state.asociacie?.bingo?.targetScore === v ? 'active' : ''}`}
                            aria-pressed={state.asociacie?.bingo?.targetScore === v} disabled={!state.me.isHost || acting}
                            onClick={() => updateBingoSettings({ targetScore: v })}>Prvý na {v} b</button>
                        ))}
                      </div>
                    </>
                  )}
                  <p className="label">Karty na hráča</p>
                  <div className="pills">
                    {([1, 2] as const).map((v) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.bingo?.cardsPerPlayer === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.bingo?.cardsPerPlayer === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateBingoSettings({ cardsPerPlayer: v })}>{v} {v === 1 ? 'karta' : 'karty'}</button>
                    ))}
                  </div>
                  <p className="label">Tempo losovania</p>
                  <div className="pills">
                    {[3, 5, 8, 12].map((v) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.bingo?.tempoSeconds === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.bingo?.tempoSeconds === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateBingoSettings({ tempoSeconds: v })}>každých {v} s</button>
                    ))}
                  </div>
                  <p className="label">Víťazný vzor</p>
                  <div className="pills">
                    {([
                      ['any', 'Čokoľvek'],
                      ['row', 'Rad'],
                      ['column', 'Stĺpec'],
                      ['diagonal', 'Diagonála'],
                      ['corners', 'Štyri rohy'],
                      ['x', 'X'],
                      ['frame', 'Rámik'],
                      ['full', 'Celá karta'],
                    ] as const).map(([v, label]) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.bingo?.pattern === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.bingo?.pattern === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateBingoSettings({ pattern: v })}>{label}</button>
                    ))}
                  </div>
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              </section>
            )}
            {state.mode === 'asociacie' && state.asociacie?.faraon && (
              <section className="card">
                <p className="muted">👑 Slovenský balíček, 5 kariet na ruku. Sedma znamená 3 karty pre ďalšieho hráča, eso zastaví ďalšieho hráča, horník mení farbu a zelený dolník je obrana. Hrá sa kolo za kolom, prehrávajúci má v ďalšom kole o kartu menej. Sám hráš proti 3 botom appky, v partii 2–5 hráčov.</p>
              </section>
            )}
            {state.mode === 'asociacie' && state.asociacie?.sarady && (
              <section className="card">
                <p className="muted">🎭 Predvádzajúci si vyberá z troch kariet (pantomíma / kreslenie / opis), partia háda nahlas, 60 sekúnd na ťah. Treba aspoň 3 hráčov, na tímy aspoň 4.</p>
                <div className="chameleon-settings">
                  <p className="label">Režim</p>
                  <div className="pills">
                    {([['teams', '👥 Tímy (2 tímy)'], ['solo', '🙋 Každý sám']] as const).map(([v, label]) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.sarady?.playMode === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.sarady?.playMode === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateSaradySettings({ playMode: v })}>{label}</button>
                    ))}
                  </div>
                  <p className="label">Ukončenie hry</p>
                  <div className="pills">
                    {([['target', 'Na cieľové skóre'], ['rounds', 'Na počet kôl']] as const).map(([v, label]) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.sarady?.lengthMode === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.sarady?.lengthMode === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateSaradySettings({ lengthMode: v })}>{label}</button>
                    ))}
                  </div>
                  {state.asociacie.sarady.lengthMode === 'target' ? (
                    <>
                      <p className="label">Cieľové skóre</p>
                      <div className="pills">
                        {[10, 15, 20].map((v) => (
                          <button key={v} type="button" className={`pill ${state.asociacie?.sarady?.targetScore === v ? 'active' : ''}`}
                            aria-pressed={state.asociacie?.sarady?.targetScore === v} disabled={!state.me.isHost || acting}
                            onClick={() => updateSaradySettings({ targetScore: v })}>Prvý na {v} b</button>
                        ))}
                      </div>
                    </>
                  ) : (
                    <>
                      <p className="label">Počet kôl (každý predvádza toľkokrát)</p>
                      <div className="pills">
                        {[1, 2, 3].map((v) => (
                          <button key={v} type="button" className={`pill ${state.asociacie?.sarady?.totalRounds === v ? 'active' : ''}`}
                            aria-pressed={state.asociacie?.sarady?.totalRounds === v} disabled={!state.me.isHost || acting}
                            onClick={() => updateSaradySettings({ totalRounds: v })}>{v} {v === 1 ? 'kolo' : 'kolá'}</button>
                        ))}
                      </div>
                    </>
                  )}
                  <p className="label">Kategórie</p>
                  <div className="pills">
                    {game.SARADY_CATEGORIES.map((c) => {
                      const on = state.asociacie?.sarady?.categories.includes(c.id)
                      return (
                        <button key={c.id} type="button" className={`pill ${on ? 'active' : ''}`} aria-pressed={!!on}
                          disabled={!state.me.isHost || acting}
                          onClick={() => {
                            const cur = state.asociacie?.sarady?.categories ?? []
                            const next = on ? cur.filter((x) => x !== c.id) : [...cur, c.id]
                            if (next.length > 0) updateSaradySettings({ categories: next })
                          }}>{c.label}</button>
                      )
                    })}
                  </div>
                  <FamilyModeToggle
                    on={!!state.asociacie?.sarady?.familyMode}
                    disabled={!state.me.isHost || acting}
                    note="Bez alkoholu a dospeláckych fráz — vhodné aj s deťmi."
                    onToggle={(next) => updateSaradySettings({ familyMode: next })}
                  />
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              </section>
            )}
            {state.mode === 'asociacie' && state.asociacie?.clovece && (
              <section className="card">
                <p className="muted">♟️ Klasika pre 2–6 hráčov, doska podľa počtu hráčov. Sám hráš proti botom, diváci len pozerajú dosku.</p>
                <div className="chameleon-settings">
                  <p className="label">Počet botov (len sólo hra)</p>
                  <div className="pills">
                    {[1, 2, 3, 4, 5].map((v) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.clovece?.botCount === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.clovece?.botCount === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateCloveceSettings({ botCount: v })}>{v === 1 ? '1 bot' : `${v} boti`}</button>
                    ))}
                  </div>
                  <p className="label">Rýchlosť animácií</p>
                  <div className="pills">
                    {([['slow', '🐢 Pomalá'], ['normal', 'Normálna'], ['fast', '⚡ Rýchla']] as const).map(([v, label]) => (
                      <button key={v} type="button" className={`pill ${state.asociacie?.clovece?.speed === v ? 'active' : ''}`}
                        aria-pressed={state.asociacie?.clovece?.speed === v} disabled={!state.me.isHost || acting}
                        onClick={() => updateCloveceSettings({ speed: v })}>{label}</button>
                    ))}
                  </div>
                  {!state.me.isHost && (
                    <button type="button" className="btn ghost" disabled={acting}
                      onClick={() => setCloveceSpectator(!state.asociacie?.clovece?.isSpectator)}>
                      {state.asociacie?.clovece?.isSpectator ? '🎲 Chcem hrať' : '👀 Som divák (len pozerám, napr. TV)'}
                    </button>
                  )}
                  {state.asociacie.clovece.spectatorNames.length > 0 && (
                    <p className="muted small">👀 Diváci: {state.asociacie.clovece.spectatorNames.join(', ')}</p>
                  )}
                  {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                </div>
              </section>
            )}
            {state.mode === 'asociacie' && !state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon && !state.asociacie?.sarady && !state.asociacie?.clovece && (
              <section className="card">
                <p className="muted">
                  📱 Položte telefóny na stôl obrazovkou hore. Symboly budú blikať
                  na rôznych telefónoch — každý kliká na svoj symbol kdekoľvek
                  na stole. Pozor na bomby! 💣
                </p>
                {state.asociacie?.symbol ? (
                  <div className="chameleon-settings">
                    <p className="label">Preset</p>
                    <div className="pills">
                      {[
                        { v: 'rychla' as const, label: '⚡ Rýchla · 3 kolá' },
                        { v: 'klasika' as const, label: '🍺 Klasika · 5 kôl' },
                        { v: 'chaos' as const, label: '🌪️ Chaos · 5 kôl' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.asociacie?.symbol?.preset === opt.v ? 'active' : ''}`}
                          aria-pressed={state.asociacie?.symbol?.preset === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateSymbolSettings({ preset: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="label">Špeciálne symboly</p>
                    <div className="pills">
                      {[
                        { v: 'golden' as const, label: '⭐ Zlatý +3' },
                        { v: 'joker' as const, label: '🃏 Žolík +1' },
                        { v: 'freeze' as const, label: '❄️ Mráz' },
                        { v: 'bomb' as const, label: '💣 Bomba −3' },
                      ].map((opt) => {
                        const on = !!state.asociacie?.symbol?.toggles[opt.v]
                        return (
                          <button
                            key={opt.v}
                            type="button"
                            className={`pill ${on ? 'active' : ''}`}
                            aria-pressed={on}
                            disabled={!state.me.isHost || acting}
                            onClick={() =>
                              updateSymbolSettings({ toggles: { [opt.v]: !on } })
                            }
                          >
                            {on ? '✅' : '⬜'} {opt.label}
                          </button>
                        )
                      })}
                    </div>
                    <p className="muted small">
                      Kolo trvá 60 sekúnd, pred hrou je 15-sekundové cvičné kolo.
                      Zvuky a vibrácie si vieš vypnúť ikonou 🔊 hore.
                    </p>
                    {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                  </div>
                ) : (
                  <p className="muted small">
                    Horúci symbol ešte nie je pripravený — server treba aktualizovať.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'neprezrad' && (
              <section className="card">
                <p className="muted">
                  Dva tímy: opisujúci opisuje slovo svojmu tímu, ale nesmie povedať 5
                  zakázaných slov. Kartu vidí aj strážca zo súperného tímu.
                </p>
                {state.neprezrad ? (
                  <div className="chameleon-settings">
                    <p className="label">Tímy — hostiteľ ťuknutím presúva hráčov</p>
                    <ul className="players">
                      {state.players.map((pl) => {
                        const team = state.neprezrad?.teamMembers[0].includes(pl.name)
                          ? 0
                          : state.neprezrad?.teamMembers[1].includes(pl.name)
                            ? 1
                            : null
                        return (
                          <li key={pl.id}>
                            <span>
                              {pl.name}
                              {pl.isMe && <span className="badge you">Ty</span>}
                            </span>
                            <span className="pills">
                              {[0, 1].map((t) => (
                                <button
                                  key={t}
                                  type="button"
                                  className={`pill ${team === t ? 'active' : ''}`}
                                  aria-pressed={team === t}
                                  disabled={!state.me.isHost || acting}
                                  onClick={() =>
                                    updateNeprezradSettings({
                                      assign: { playerId: pl.id, team: t },
                                    })
                                  }
                                >
                                  {state.neprezrad?.teamNames[t]}
                                </button>
                              ))}
                            </span>
                          </li>
                        )
                      })}
                    </ul>
                    {state.me.isHost && (
                      <>
                        <div className="row">
                          <label>
                            Názov tímu 1
                            <input
                              key={state.neprezrad.teamNames[0]}
                              defaultValue={state.neprezrad.teamNames[0]}
                              maxLength={20}
                              autoCapitalize="words"
                              autoCorrect="off"
                              spellCheck={false}
                              onBlur={(e) => {
                                const v = e.target.value.trim()
                                if (v && v !== state.neprezrad?.teamNames[0]) {
                                  updateNeprezradSettings({
                                    teamNames: [v, state.neprezrad?.teamNames[1] ?? 'Modrí'],
                                  })
                                }
                              }}
                            />
                          </label>
                          <label>
                            Názov tímu 2
                            <input
                              key={state.neprezrad.teamNames[1]}
                              defaultValue={state.neprezrad.teamNames[1]}
                              maxLength={20}
                              autoCapitalize="words"
                              autoCorrect="off"
                              spellCheck={false}
                              onBlur={(e) => {
                                const v = e.target.value.trim()
                                if (v && v !== state.neprezrad?.teamNames[1]) {
                                  updateNeprezradSettings({
                                    teamNames: [state.neprezrad?.teamNames[0] ?? 'Červení', v],
                                  })
                                }
                              }}
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          className="btn ghost small"
                          disabled={acting}
                          onClick={() => updateNeprezradSettings({ shuffleTeams: true })}
                        >
                          🎲 Rozdeliť tímy náhodne
                        </button>
                      </>
                    )}
                    <p className="label">Cieľové skóre tímu</p>
                    <div className="pills">
                      {[15, 20, 30].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.neprezrad?.targetScore === v ? 'active' : ''}`}
                          aria-pressed={state.neprezrad?.targetScore === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateNeprezradSettings({ targetScore: v })}
                        >
                          {v} bodov
                        </button>
                      ))}
                    </div>
                    <p className="label">Čas ťahu</p>
                    <div className="pills">
                      {[45, 60, 90].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.neprezrad?.turnSeconds === v ? 'active' : ''}`}
                          aria-pressed={state.neprezrad?.turnSeconds === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateNeprezradSettings({ turnSeconds: v })}
                        >
                          {v} s
                        </button>
                      ))}
                    </div>
                    <p className="label">Obtiažnosť kariet</p>
                    <div className="pills">
                      {(
                        [
                          { v: 'lahke' as ChameleonDifficulty, label: 'Ľahké' },
                          { v: 'mix' as ChameleonDifficulty, label: 'Mix' },
                          { v: 'tazke' as ChameleonDifficulty, label: 'Ťažké' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.neprezrad?.difficulty === opt.v ? 'active' : ''}`}
                          aria-pressed={state.neprezrad?.difficulty === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateNeprezradSettings({ difficulty: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <FamilyModeToggle
                      on={!!state.neprezrad?.familyMode}
                      disabled={!state.me.isHost || acting}
                      note="Karty bez alkoholu a nevhodných slov — vhodné aj s deťmi."
                      onToggle={(next) => updateNeprezradSettings({ familyMode: next })}
                    />
                    {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                  </div>
                ) : (
                  <p className="muted small">
                    Neprezraď! ešte nie je pripravené — v Supabase treba spustiť migráciu 0015
                    (pozri SPEC). Hra sa nedá spustiť, kým migrácia nie je aplikovaná.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'kviz' && (
              <section className="card">
                <p className="muted">
                  Vedomostné otázky pre všetkých naraz — správna odpoveď je za 1 bod,
                  raz za hru máš záchranné koleso 50:50.
                </p>
                {state.kviz ? (
                  <div className="chameleon-settings">
                    <p className="label">Denná výzva (sólo)</p>
                    <div className="pills">
                      {[
                        { v: false, label: 'Bežná hra' },
                        { v: true, label: '📅 Denná výzva' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className={`pill ${state.kviz?.daily === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kviz?.daily === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKvizSettings({ daily: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.kviz.daily && state.players.length > 1 && (
                      <p className="muted small">
                        Denná výzva platí len sólo — s partiou sa hrá bežný kvíz.
                      </p>
                    )}
                    {state.kviz.daily && state.players.length === 1 && (
                      <p className="muted small">
                        Rovnakých 15 otázok pre všetkých dnes — umiestnenie vo Viac →
                        Rebríček → Kvíz.
                      </p>
                    )}
                    <p className="label">Dĺžka hry</p>
                    <div className="pills">
                      {[
                        { v: 'questions' as const, label: 'Počet otázok' },
                        { v: 'target' as const, label: 'Cieľové skóre' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.kviz?.lengthMode === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kviz?.lengthMode === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKvizSettings({ lengthMode: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.kviz.lengthMode === 'questions' ? (
                      <>
                        <p className="label">Počet otázok</p>
                        <div className="pills">
                          {[10, 15, 20].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.kviz?.totalQuestions === v ? 'active' : ''}`}
                              aria-pressed={state.kviz?.totalQuestions === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updateKvizSettings({ totalQuestions: v })}
                            >
                              {v} otázok
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="label">Cieľové skóre</p>
                        <div className="pills">
                          {[5, 10, 15].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.kviz?.targetScore === v ? 'active' : ''}`}
                              aria-pressed={state.kviz?.targetScore === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updateKvizSettings({ targetScore: v })}
                            >
                              {v} bodov
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    <p className="label">Čas na odpoveď</p>
                    <div className="pills">
                      {[15, 20, 30].map((v) => (
                        <button
                          key={v}
                          type="button"
                          className={`pill ${state.kviz?.questionSeconds === v ? 'active' : ''}`}
                          aria-pressed={state.kviz?.questionSeconds === v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKvizSettings({ questionSeconds: v })}
                        >
                          {v} s
                        </button>
                      ))}
                    </div>
                    <p className="label">Obtiažnosť otázok</p>
                    <div className="pills">
                      {(
                        [
                          { v: 'stupajuca' as const, label: '📈 Stúpajúca' },
                          { v: 'lahke' as const, label: 'Ľahké' },
                          { v: 'mix' as const, label: 'Mix' },
                          { v: 'tazke' as const, label: 'Ťažké' },
                        ]
                      ).map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.kviz?.difficulty === opt.v ? 'active' : ''}`}
                          aria-pressed={state.kviz?.difficulty === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateKvizSettings({ difficulty: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <FamilyModeToggle
                      on={!!state.kviz?.familyMode}
                      disabled={!state.me.isHost || acting}
                      note="Otázky bez alkoholu a nevhodných tém — vhodné aj s deťmi. Denná výzva ostáva rovnaká pre všetkých."
                      onToggle={(next) => updateKvizSettings({ familyMode: next })}
                    />
                    {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                  </div>
                ) : (
                  <p className="muted small">
                    Krčmový kvíz ešte nie je pripravený — v Supabase treba spustiť migráciu
                    0015 (pozri SPEC). Hra sa nedá spustiť, kým migrácia nie je aplikovaná.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'pesnicka' && (
              <section className="card">
                <p className="muted">
                  Ukážka hrá na telefóne hostiteľa — najprv len 0,5 s za 10 bodov.
                  Kto vie, ťukne „Viem!" a má 30 sekúnd na tip vyhľadávaním.
                  Nesprávny tip −1 bod.
                </p>
                {state.pesnicka ? (
                  <div className="chameleon-settings">
                    <p className="label">Žánre (vyber aj viac)</p>
                    <div className="pills">
                      <button
                        type="button"
                        className={`pill ${
                          (state.pesnicka?.categories?.length ?? 0) >=
                          game.PESNICKA_CATEGORIES.length
                            ? 'active'
                            : ''
                        }`}
                        aria-pressed={
                          (state.pesnicka?.categories?.length ?? 0) >=
                          game.PESNICKA_CATEGORIES.length
                        }
                        disabled={!state.me.isHost || acting}
                        onClick={() =>
                          updatePesnickaSettings({
                            categories: [...game.PESNICKA_CATEGORIES],
                          })
                        }
                      >
                        🎲 Mix
                      </button>
                      {game.PESNICKA_CATEGORIES.map((c) => {
                        const mix =
                          (state.pesnicka?.categories?.length ?? 0) >=
                          game.PESNICKA_CATEGORIES.length
                        const on =
                          !mix &&
                          (state.pesnicka?.categories?.includes(c) ?? false)
                        return (
                          <button
                            key={c}
                            type="button"
                            className={`pill ${on ? 'active' : ''}`}
                            aria-pressed={on}
                            disabled={!state.me.isHost || acting}
                            onClick={() => {
                              // Z Mixu ťuknutie vyberie len tento žáner;
                              // vypnutie posledného vráti Mix (všetky).
                              const cur = state.pesnicka?.categories ?? []
                              const next = mix
                                ? [c]
                                : on
                                  ? cur.filter((x) => x !== c)
                                  : [...cur, c]
                              updatePesnickaSettings({
                                categories: next.length
                                  ? next
                                  : [...game.PESNICKA_CATEGORIES],
                              })
                            }}
                          >
                            {c}
                          </button>
                        )
                      })}
                    </div>
                    <p className="muted small">
                      🎲 Mix = všetky žánre. Ťuknutím vyberieš konkrétne
                      žánre.
                    </p>
                    <p className="label">Obtiažnosť</p>
                    <p className="muted small">
                      Rastie sama počas hry — prvé kolo Ľahké, posledné Nemožné
                      (pri ňom je najdlhšia ukážka 5 s).
                    </p>
                    <p className="label">Dĺžka hry</p>
                    <div className="pills">
                      {[
                        { v: 'rounds' as const, label: 'Počet kôl' },
                        { v: 'target' as const, label: 'Cieľové skóre' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.pesnicka?.lengthMode === opt.v ? 'active' : ''}`}
                          aria-pressed={state.pesnicka?.lengthMode === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updatePesnickaSettings({ lengthMode: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.pesnicka.lengthMode === 'rounds' ? (
                      <>
                        <p className="label">Počet kôl</p>
                        <div className="pills">
                          {[10, 15, 20].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.pesnicka?.totalRounds === v ? 'active' : ''}`}
                              aria-pressed={state.pesnicka?.totalRounds === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updatePesnickaSettings({ totalRounds: v })}
                            >
                              {v} kôl
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="label">Cieľové skóre</p>
                        <div className="pills">
                          {[20, 30, 50].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.pesnicka?.targetScore === v ? 'active' : ''}`}
                              aria-pressed={state.pesnicka?.targetScore === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updatePesnickaSettings({ targetScore: v })}
                            >
                              {v} bodov
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    <p className="label">Denná výzva (sólo)</p>
                    <div className="pills">
                      {[
                        { v: false, label: 'Bežná hra' },
                        { v: true, label: '📅 Denná výzva' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className={`pill ${state.pesnicka?.daily === opt.v ? 'active' : ''}`}
                          aria-pressed={state.pesnicka?.daily === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updatePesnickaSettings({ daily: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.pesnicka.daily && state.players.length > 1 && (
                      <p className="muted small">
                        Denná výzva platí len sólo — s partiou sa hrá bežná hra.
                      </p>
                    )}
                    {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                  </div>
                ) : (
                  <p className="muted small">
                    Hádaj pesničku ešte nie je pripravené — v Supabase treba spustiť migráciu
                    0021 a redeploynúť game-api (pozri SPEC). Hra sa nedá spustiť, kým migrácia
                    nie je aplikovaná.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'obrazok' && (
              <section className="card">
                <p className="muted">
                  Obrázok sa odkrýva po dlaždiciach — kategória je viditeľná od
                  začiatku. Kto vie, ťukne „Viem!" a tipuje písaním (10 sekúnd,
body 5→1 podľa odkrytia). Nesprávny tip je bez bodu, ale môžeš hádať ďalej.
                </p>
                {state.obrazok ? (
                  <div className="chameleon-settings">
                    <p className="label">Rýchlosť odkrývania</p>
                    <div className="pills">
                      {[
                        { v: 'pomala' as const, label: '🐢 Pomalá' },
                        { v: 'stredna' as const, label: '🚶 Stredná' },
                        { v: 'rychla' as const, label: '🚀 Rýchla' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.obrazok?.speed === opt.v ? 'active' : ''}`}
                          aria-pressed={state.obrazok?.speed === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateObrazokSettings({ speed: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="label">Obtiažnosť (rastie počas hry)</p>
                    <div className="pills">
                      {[
                        { v: 'lahke' as const, label: 'Ľahké' },
                        { v: 'stredne' as const, label: 'Stredné' },
                        { v: 'tazke' as const, label: 'Ťažké' },
                        { v: 'miesane' as const, label: 'Miešané' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.obrazok?.difficultyMode === opt.v ? 'active' : ''}`}
                          aria-pressed={state.obrazok?.difficultyMode === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateObrazokSettings({ difficultyMode: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    <p className="label">Kategórie</p>
                    <div className="pills">
                      {game.OBRAZOK_CATEGORIES.map((c) => {
                        const on = state.obrazok?.categories.includes(c.id) ?? false
                        return (
                          <button
                            key={c.id}
                            type="button"
                            className={`pill ${on ? 'active' : ''}`}
                            aria-pressed={on}
                            disabled={!state.me.isHost || acting}
                            onClick={() => {
                              const cur = state.obrazok?.categories ?? []
                              const next = on
                                ? cur.filter((x) => x !== c.id)
                                : [...cur, c.id]
                              if (next.length === 0) return
                              updateObrazokSettings({ categories: next })
                            }}
                          >
                            {c.icon} {c.label}
                          </button>
                        )
                      })}
                    </div>
                    <p className="muted small">Aspoň jedna kategória musí ostať zapnutá.</p>
                    <p className="label">Dĺžka hry</p>
                    <div className="pills">
                      {[
                        { v: 'rounds' as const, label: 'Počet kôl' },
                        { v: 'target' as const, label: 'Cieľové skóre' },
                      ].map((opt) => (
                        <button
                          key={opt.v}
                          type="button"
                          className={`pill ${state.obrazok?.lengthMode === opt.v ? 'active' : ''}`}
                          aria-pressed={state.obrazok?.lengthMode === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateObrazokSettings({ lengthMode: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.obrazok.lengthMode === 'rounds' ? (
                      <>
                        <p className="label">Počet kôl</p>
                        <div className="pills">
                          {[5, 10, 15].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.obrazok?.totalRounds === v ? 'active' : ''}`}
                              aria-pressed={state.obrazok?.totalRounds === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updateObrazokSettings({ totalRounds: v })}
                            >
                              {v} kôl
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <p className="label">Cieľové skóre</p>
                        <div className="pills">
                          {[10, 20, 30].map((v) => (
                            <button
                              key={v}
                              type="button"
                              className={`pill ${state.obrazok?.targetScore === v ? 'active' : ''}`}
                              aria-pressed={state.obrazok?.targetScore === v}
                              disabled={!state.me.isHost || acting}
                              onClick={() => updateObrazokSettings({ targetScore: v })}
                            >
                              {v} bodov
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    <p className="label">Denná výzva (sólo, rovnakých 5 obrázkov pre všetkých)</p>
                    <div className="pills">
                      {[
                        { v: false, label: 'Bežná hra' },
                        { v: true, label: '📅 Denná výzva' },
                      ].map((opt) => (
                        <button
                          key={opt.label}
                          type="button"
                          className={`pill ${state.obrazok?.daily === opt.v ? 'active' : ''}`}
                          aria-pressed={state.obrazok?.daily === opt.v}
                          disabled={!state.me.isHost || acting}
                          onClick={() => updateObrazokSettings({ daily: opt.v })}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                    {state.obrazok.daily && state.players.length > 1 && (
                      <p className="muted small">
                        Denná výzva platí len sólo — s partiou sa hrá bežná hra.
                      </p>
                    )}
                    {!state.me.isHost && <p className="muted small">Nastavenia mení hostiteľ.</p>}
                  </div>
                ) : (
                  <p className="muted small">
                    Čo je to? ešte nie je pripravené — v Supabase treba spustiť migráciu
                    0025 a redeploynúť game-api (pozri SPEC). Hra sa nedá spustiť, kým
                    migrácia nie je aplikovaná.
                  </p>
                )}
              </section>
            )}

            {state.mode === 'classic' && state.classic?.nextSpecialAt && (
              <p className="muted small center">⭐ Ďalšie špeciálne kolo o {fmtClock(state.classic.nextSpecialAt)} — všetci dostanú špeciálnu misiu za 2 body.</p>
            )}
            {state.mode === 'classic' && (
              <PushCard pushState={pushState} failStep={pushFailStep} busy={pushBusy} onEnable={enablePush} />
            )}

            {state.mode === 'classic' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} />
            )}

            {state.mode === 'chameleon' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} categoryMode />
            )}

            {state.mode === 'kresli' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} categoryMode excludeOsoba />
            )}

            {!state.me.isHost && (
              <section className="card lobby-waiting-rules">
                <button
                  type="button"
                  className="mode-rules-head"
                  aria-expanded={lobbyRulesOpen}
                  onClick={() => setLobbyRulesOpen((o) => !o)}
                >
                  <span>📖 Kým čakáš — pravidlá: {RULES_META[lobbyHomeMode].title}</span>
                  <span>{lobbyRulesOpen ? '▲' : '▼'}</span>
                </button>
                {lobbyRulesOpen && (
                  <ol className="rules-list">
                    {RULES[lobbyHomeMode].slice(0, 3).map((r, i) => (
                      <li key={r.title} className="rule-top">
                        <span className="rule-num">{i + 1}</span>
                        <span className="rule-text">
                          <strong>{r.title}</strong>
                          <span>{r.text}</span>
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </section>
            )}

            <div className="lobby-sticky-bar">
            {state.me.isHost ? (
              <button
                type="button"
                className="btn primary big"
                disabled={(state.mode === 'kviz' || state.mode === 'pesnicka' || state.mode === 'obrazok' || (state.mode === 'asociacie' && (state.asociacie?.bingo || state.asociacie?.faraon || state.asociacie?.clovece)) ? (state.mode === 'asociacie' && state.asociacie?.faraon ? state.players.length > 5 : false) : state.mode === 'chameleon' || (state.mode === 'asociacie' && (!state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon || state.asociacie?.sarady)) ? state.players.length < 3 : state.mode === 'neprezrad' ? state.players.length < 4 : state.mode === 'hadajkto' ? state.players.length !== 2 : state.players.length < 2) || acting}
                onClick={() => {
                  if (!session) return
                  const s = session
                  void runAction(async () => {
                    await game.startGame(s.code, s.token)
                  })
                }}
              >
                Spustiť hru
              </button>
            ) : (
              <p className="center muted">Čaká sa, kým hostiteľ spustí hru…</p>
            )}
            {state.me.isHost && state.mode === 'chameleon' && state.players.length < 3 && (
              <p className="center muted small">Na Chameleóna treba aspoň 3 hráčov.</p>
            )}
            {state.me.isHost && state.mode === 'hadajkto' && state.players.length !== 2 && (
              <p className="center muted small">
                Hádaj kto hrajú presne dvaja — počkaj na súpera s kódom hry.
              </p>
            )}
            {state.me.isHost && state.mode === 'asociacie' && !state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon && !state.asociacie?.sarady && !state.asociacie?.clovece && state.players.length < 3 && (
              <p className="center muted small">Na Horúci symbol treba aspoň 3 hráčov.</p>
            )}
            {state.me.isHost && state.mode === 'asociacie' && state.asociacie?.sarady && state.players.length < 3 && (
              <p className="center muted small">Na Šarády treba aspoň 3 hráčov.</p>
            )}
            {state.me.isHost && state.mode === 'asociacie' && state.asociacie?.faraon && state.players.length > 5 && (
              <p className="center muted small">Faraón je pre najviac 5 hráčov.</p>
            )}
            {state.me.isHost && state.mode === 'asociacie' && state.asociacie?.faraon && state.players.length === 1 && (
              <p className="center muted small">Sám hráš sólo proti 3 botom appky. Partiu pripojíš kódom alebo QR.</p>
            )}
            {state.me.isHost && state.mode === 'neprezrad' && state.players.length < 4 && (
              <p className="center muted small">Na Neprezraď! treba aspoň 4 hráčov (dva tímy).</p>
            )}
            {state.me.isHost && state.mode !== 'chameleon' && state.mode !== 'hadajkto' && !(state.mode === 'asociacie' && !state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon) && !(state.mode === 'asociacie' && (state.asociacie?.bingo || state.asociacie?.faraon || state.asociacie?.sarady || state.asociacie?.clovece)) && state.mode !== 'neprezrad' && state.mode !== 'kviz' && state.mode !== 'pesnicka' && state.mode !== 'obrazok' && state.players.length < 2 && (
              <p className="center muted small">Na hru treba aspoň 2 hráčov.</p>
            )}
            </div>
          </>
        )}

        {state && state.status === 'playing' && (
          <>
            {state.pause && (
              <section className="card center pause-overlay" role="status" aria-label="Pauza">
                <h2>⏸️ Pauza</h2>
                <p>
                  Hru pozastavil <strong>{state.pause.byName}</strong>. Časomiery stoja
                  a pokračovať sa bude presne tam, kde sa prestalo.
                </p>
                {state.me.isHost ? (
                  <button type="button" className="btn primary big" disabled={acting} onClick={resumeGameNow}>
                    ▶️ Pokračovať
                  </button>
                ) : (
                  <p className="muted">Pokračovať môže hostiteľ.</p>
                )}
              </section>
            )}
            {state.waitingForPlayers && (
              <section className="card center" role="status">
                <h2>⏸️ Hra je pozastavená</h2>
                <p>
                  Pri stole {state.waitingForPlayers.current === 1 ? 'je' : 'sú'} teraz{' '}
                  {state.waitingForPlayers.current}{' '}
                  {state.waitingForPlayers.current === 1 ? 'hráč' : 'hráči'} — na pokračovanie
                  treba aspoň {state.waitingForPlayers.min}. Hra neskončila: stačí, keď sa
                  odídený hráč vráti kódom <strong>{state.code}</strong> a rovnakým menom,
                  a pokračuje sa tam, kde sa prestalo.
                </p>
                {state.me.isHost &&
                  (!endConfirm ? (
                    <button
                      type="button"
                      className="btn danger small"
                      onClick={() => setEndConfirm(true)}
                    >
                      Ukončiť hru a odhaliť výsledky
                    </button>
                  ) : (
                    <div className="row center-row">
                      <button
                        type="button"
                        className="btn danger small"
                        disabled={acting}
                        onClick={() => {
                          if (!session) return
                          const sess = session
                          setEndConfirm(false)
                          void runAction(async () => {
                            await game.endGame(sess.code, sess.token)
                          })
                        }}
                      >
                        Áno, ukončiť
                      </button>
                      <button
                        type="button"
                        className="btn ghost small"
                        onClick={() => setEndConfirm(false)}
                      >
                        Ešte čakať
                      </button>
                    </div>
                  ))}
              </section>
            )}

            {state.mode === 'guess' &&
              (state.guess ? (
                <GuessModePanel
                  guess={state.guess}
                  acting={acting}
                  isHost={state.me.isHost}
                  onBuzz={buzzToGuess}
                  onCancelBuzz={cancelBuzz}
                  onJudge={judgeGuess}
                  onNextWord={nextGuessWord}
                  onSwap={swapGuessWord}
                  onNextQuestion={nextQuestion}
                  onNeviem={guessNeviem}
                  onHint={guessHint}
                />
              ) : (
                <p className="center muted">Slovo sa práve rozdáva…</p>
              ))}

            {state.mode === 'chameleon' &&
              (state.chameleon ? (
                <ChameleonPanel
                  chameleon={state.chameleon}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  onNextClue={nextChameleonClue}
                  onStartVoting={startChameleonVoting}
                  onVote={voteChameleon}
                  onGuess={guessChameleonWord}
                  onContinue={continueAfterChameleonGuess}
                  onNextRound={nextChameleonRound}
                  onCancelRound={cancelChameleonRound}
                />
              ) : (
                <section className="card center">
                  <h2>🦎 Chameleón ešte nie je pripravený</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0012 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0012_chameleon_state.sql → Run).
                  </p>
                </section>
              ))}

            {state.mode === 'kresli' &&
              (state.kresli ? (
                <KresliPanel
                  kresli={state.kresli}
                  players={state.players}
                  gameId={state.gameId}
                  myId={state.me.id}
                  acting={acting}
                  isHost={state.me.isHost}
                  onPick={pickKresliWord}
                  onGuess={submitKresliGuess}
                  onNext={nextKresliRound}
                  onCancel={cancelKresliRound}
                  onSaveStrokes={saveKresliStrokes}
                  onVoteFunny={voteKresliFunny}
                />
              ) : (
                <section className="card center">
                  <h2>🎨 Čmáranica ešte nie je pripravená</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0013 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0013_kresli_state.sql → Run).
                  </p>
                </section>
              ))}

            {state.mode === 'hadajkto' &&
              (state.hadajkto ? (
                <HadajKtoPanel
                  view={state.hadajkto}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  gameId={state.gameId}
                  myId={state.me.id}
                  targetScore={state.targetScore}
                  onPick={pickHadajKtoCharacter}
                  onAnswer={answerHadajKtoQuestion}
                  onGuess={guessHadajKtoCharacter}
                  onNextRound={nextHadajKtoRound}
                  onReact={reactHadajKto}
                  onRematch={rematchGame}
                />
              ) : (
                <section className="card center">
                  <h2>🕵️ Hádaj kto ešte nie je pripravené</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0014 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0014_hadajkto_state.sql → Run).
                  </p>
                </section>
              ))}


            {state.mode === 'asociacie' && state.asociacie?.kto && (
              <Suspense fallback={panelFallback}><KtoPanel view={state.asociacie.kto} players={state.players} acting={acting}
                isHost={state.me.isHost} onVote={voteKto} onNext={nextKtoRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.blesk && (
              <Suspense fallback={panelFallback}><BleskPanel view={state.asociacie.blesk} players={state.players} acting={acting}
                isHost={state.me.isHost} onSubmit={submitBleskWord} onReveal={revealBleskRound} onNext={nextBleskRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.bingo && (
              <Suspense fallback={panelFallback}><BingoPanel view={state.asociacie.bingo} players={state.players} myId={state.me.id} gameId={state.gameId} acting={acting}
                isHost={state.me.isHost} onDrawControl={bingoDrawControl} onMark={markBingoNumber} onClaim={claimBingo} onNext={nextBingoRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.faraon && (
              <Suspense fallback={panelFallback}><FaraonPanel view={state.asociacie.faraon} players={state.players} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onPlay={faraonPlay} onDraw={faraonDraw} onAccept={faraonAccept} onNext={nextFaraonRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.clovece && (
              <Suspense fallback={panelFallback}><ClovecePanel view={state.asociacie.clovece} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onRoll={cloveceRoll} onMove={cloveceMove} onBotStep={cloveceBotStep}
                onReact={reactClovece} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.sarady && (
              <Suspense fallback={panelFallback}><SaradyPanel view={state.asociacie.sarady} players={state.players} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onPick={pickSaradyCard} onSkip={skipSaradyWord} onConfirm={confirmSaradyGuess}
                onNext={nextSaradyTurn} onReact={reactSarady} onSaveStrokes={saveSaradyStrokes} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && !state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon && !state.asociacie?.sarady && !state.asociacie?.clovece &&
              (state.asociacie?.symbol ? (
                <Suspense fallback={panelFallback}><SymbolPanel
                  view={state.asociacie.symbol}
                  players={state.players}
                  myId={state.me.id}
                  acting={acting}
                  isHost={state.me.isHost}
                  serverNow={state.serverNow}
                  soundOn={soundOn}
                  onTap={tapSymbol}
                  onAdvance={advanceSymbol}
                  onRematch={rematchGame}
                /></Suspense>
              ) : (
                <section className="card center">
                  <h2>🔥 Horúci symbol ešte nie je pripravený</h2>
                  <p className="muted">Server treba aktualizovať na novú verziu hry.</p>
                </section>
              ))}

            {state.mode === 'neprezrad' &&
              (state.neprezrad ? (
                <Suspense fallback={panelFallback}><NeprezradPanel
                  view={state.neprezrad}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  onResult={neprezradCardResult}
                  onEndTurn={endNeprezradTurn}
                  onNextTurn={nextNeprezradTurn}
                  onReact={reactNeprezrad}
                  onRematch={rematchGame}
                /></Suspense>
              ) : (
                <section className="card center">
                  <h2>🤐 Neprezraď! ešte nie je pripravené</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0015 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0015_nove_hry_state.sql → Run).
                  </p>
                </section>
              ))}

            {state.mode === 'kviz' &&
              (state.kviz ? (
                <Suspense fallback={panelFallback}><KvizPanel
                  view={state.kviz}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  onAnswer={answerKviz}
                  onFifty={useKvizFifty}
                  onNext={nextKvizQuestion}
                  onRematch={rematchGame}
                /></Suspense>
              ) : (
                <section className="card center">
                  <h2>🧠 Krčmový kvíz ešte nie je pripravený</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0015 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0015_nove_hry_state.sql → Run).
                  </p>
                </section>
              ))}


            {state.mode === 'pesnicka' &&
              (state.pesnicka ? (
                <Suspense fallback={panelFallback}><PesnickaPanel
                  view={state.pesnicka}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  onBuzz={buzzPesnicka}
                  onCancelBuzz={cancelPesnickaBuzz}
                  onSkip={skipPesnickaSegment}
                  onReveal={revealPesnicka}
                  onSearch={searchPesnicka}
                  onGuess={guessPesnicka}
                  onNext={nextPesnickaRound}
                  onRematch={rematchGame}
                /></Suspense>
              ) : (
                <section className="card center">
                  <h2>🎵 Hádaj pesničku ešte nie je pripravené</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0021 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0021_pesnicka_state.sql → Run)
                    a redeploynúť game-api.
                  </p>
                </section>
              ))}

            {state.mode === 'obrazok' &&
              (state.obrazok ? (
                <Suspense fallback={panelFallback}><ObrazokPanel
                  view={state.obrazok}
                  players={state.players}
                  acting={acting}
                  isHost={state.me.isHost}
                  onBuzz={buzzObrazok}
                  onGuess={guessObrazok}
                  onConfirmTypo={confirmObrazokTypo}
                  onNext={nextObrazokRound}
                  onRematch={rematchGame}
                /></Suspense>
              ) : (
                <section className="card center">
                  <h2>🤖📸 Čo je to? ešte nie je pripravené</h2>
                  <p className="muted">
                    V Supabase chýba migrácia 0025 — Daniel ju musí spustiť v dashboarde
                    (SQL Editor → súbor supabase/migrations/0025_obrazok_state.sql → Run)
                    a redeploynúť game-api.
                  </p>
                </section>
              ))}

            {/* Pripnutý pásik ukazuje LEN časomieru. Bez časového limitu
                sa pásik vôbec nezobrazí. Meno cieľa je len v karte úlohy. */}
            {state.mode === 'classic' && state.endsAt && (
              <div className={`sticky-mission timer-only ${lastMinute ? 'pulse' : ''}`}>
                <div className="timer">
                  {expired ? (
                    <span>Čas vypršal — hra sa vyhodnocuje…</span>
                  ) : (
                    <span>⏱️ {fmtCountdown(remainingMs ?? 0)}</span>
                  )}
                </div>
              </div>
            )}


            {state.mode === 'classic' && showTips && (
              <section className="card tips-card">
                <h2>💡 Tipy pre nováčikov</h2>
                <p>Úlohu plň nenápadne — naveď rozhovor, nech cieľ urobí vec sám od seba. Ťažká misia je za 2 body a každých 30 minút príde špeciálne kolo. Nikto nevie, kto loví teba!</p>
                <button type="button" className="btn small" onClick={() => { setShowTips(false); try { localStorage.setItem('blizko-tips-seen', '1') } catch { /* ignore */ } }}>Rozumiem</button>
              </section>
            )}
            {state.mode === 'classic' &&
              state.incoming.map((inc) => (
              <section key={inc.missionId} className="card incoming-card">
                <h2>😱 Nachytal ťa?</h2>
                <p>
                  Niekto tvrdí, že sa mu podarilo nachytať ťa.
                </p>
                <p className="mission-text">{inc.text}</p>
                <div className="row">
                  <button
                    type="button"
                    className="btn primary"
                    disabled={acting}
                    onClick={() => respond(inc.missionId, true)}
                  >
                    Áno, je to pravda
                  </button>
                  <button
                    type="button"
                    className="btn ghost"
                    disabled={acting}
                    onClick={() => respond(inc.missionId, false)}
                  >
                    Nie, nestalo sa
                  </button>
                </div>
              </section>
            ))}

            {state.mode === 'classic' && (
            <section className={`card dossier envelope ${censored ? 'envelope-closed' : 'envelope-open'} ${state.myMission?.special ? 'special-mission' : ''}`}>
              <div className="envelope-flap" aria-hidden="true">✉️</div>
              <div className="dossier-head">
                <h2>{state.myMission?.special ? '⭐ Špeciálna misia' : '🕵️ Tvoja tajná úloha'}</h2>
                <button
                  type="button"
                  className="icon-btn"
                  title={censored ? 'Zobraziť úlohu' : 'Skryť úlohu'}
                  onClick={() => {
                    const next = !censored
                    setCensored(next)
                    try {
                      if (state.myMission) {
                        localStorage.setItem(
                          'blizko-mission-hidden',
                          JSON.stringify({ id: state.myMission.id, hidden: next }),
                        )
                      }
                    } catch {
                      /* ignore */
                    }
                  }}
                >
                  {censored ? '🙈' : '👁️'}
                </button>
              </div>
              {state.myMission ? (
                <>
                  <p className="dossier-target">
                    Cieľ: <strong className={`${censored ? 'blurred pulse-target' : ''}`}>{state.myMission.targetName}</strong>
                    {difficultyLabel(state.myMission.difficulty) && (
                      <span className="badge">{difficultyLabel(state.myMission.difficulty)}</span>
                    )}
                    {state.myMission.isCustom && (
                      <span className="badge custom">Vlastné slovo partie</span>
                    )}
                    <span className="badge points-badge">+{state.myMission.points ?? 1} {state.myMission.points === 2 ? 'body' : 'bod'}</span>
                    {state.myMission.special && <span className="badge">⭐ špeciálne kolo</span>}
                  </p>
                  <p className={`mission-text ${censored ? 'blurred' : ''}`}>{state.myMission.text}</p>
                  <p className="muted small">
                    {censored
                      ? 'Úloha je skrytá — ťukni na oko, aby si ju znova videl.'
                      : 'Nikomu ju neukazuj — ani cieľu!'}
                  </p>
                  {state.myMission.status === 'active' ? (
                    <>
                      <button
                        type="button"
                        className="btn primary big"
                        disabled={acting}
                        onClick={() => {
                          if (!session) return
                          const s = session
                          void runAction(async () => {
                            await game.claimMission(s.code, s.token)
                          })
                        }}
                      >
                        🎉 Podarilo sa mi to!
                      </button>
                      {state.canSwap &&
                        (swapConfirm ? (
                          <div className="judge-box">
                            <p>
                              <strong>Naozaj vymeniť úlohu?</strong> Výmena je len raz za večer —
                              dostaneš novú úlohu a táto sa zruší.
                            </p>
                            <div className="row">
                              <button
                                type="button"
                                className="btn primary"
                                disabled={acting}
                                onClick={() => {
                                  if (!session) return
                                  const s = session
                                  setSwapConfirm(false)
                                  void runAction(async () => {
                                    await game.swapMission(s.code, s.token)
                                  })
                                }}
                              >
                                Áno, vymeniť
                              </button>
                              <button type="button" className="btn ghost" onClick={() => setSwapConfirm(false)}>
                                Zrušiť
                              </button>
                            </div>
                          </div>
                        ) : (
                          <button
                            type="button"
                            className="btn ghost big"
                            disabled={acting}
                            onClick={() => setSwapConfirm(true)}
                          >
                            🔄 Vymeniť úlohu (ostáva 1×)
                          </button>
                        ))}
                    </>
                  ) : (
                    <div className="pending-box">
                      <p>
                        ⏳ Čaká sa na potvrdenie hráča <strong>{state.myMission.targetName}</strong>.
                      </p>
                      <button
                        type="button"
                        className="link-btn"
                        onClick={() => {
                          if (!session) return
                          const s = session
                          void runAction(async () => {
                            await game.withdrawClaim(s.code, s.token)
                          })
                        }}
                      >
                        Zrušiť žiadosť o potvrdenie
                      </button>
                    </div>
                  )}
                  {!giveUpConfirm ? (
                    <button type="button" className="link-btn danger-text" onClick={() => setGiveUpConfirm(true)}>
                      Vzdať sa úlohy — dostaneš novú
                    </button>
                  ) : (
                    <div className="giveup-box">
                      <p>
                        <strong>Naozaj sa vzdávaš?</strong> {state.myMission.targetName} bod
                        nedostane a ty dostaneš novú úlohu.
                      </p>
                      <div className="row">
                        <button
                          type="button"
                          className="btn danger"
                          disabled={acting}
                          onClick={() => {
                            if (!session) return
                            const s = session
                            setGiveUpConfirm(false)
                            void runAction(async () => {
                              await game.giveUpMission(s.code, s.token)
                            })
                          }}
                        >
                          Áno, vzdať sa
                        </button>
                        <button type="button" className="btn ghost" onClick={() => setGiveUpConfirm(false)}>
                          Ešte to skúsim
                        </button>
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <p className="muted">Tvoja úloha sa práve rozdáva…</p>
              )}
            </section>
            )}

            {state.mode === 'classic' && (
              <PushCard pushState={pushState} failStep={pushFailStep} busy={pushBusy} onEnable={enablePush} />
            )}

            {state.mode === 'classic' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} />
            )}
            {state.mode === 'chameleon' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} categoryMode />
            )}
            {state.mode === 'kresli' && (
              <CustomWordsPanel words={state.customWords} canAdd onAdd={addCustomWord} categoryMode excludeOsoba />
            )}
            {state.mode !== 'asociacie' && state.mode !== 'neprezrad' && state.mode !== 'kviz' && state.mode !== 'pesnicka' && state.mode !== 'obrazok' && (
              <Scoreboard players={state.players} title="🏆 Rebríček večera" hideStats={state.mode !== 'classic'} />
            )}
            {state.mode === 'classic' && (
              <Feed feed={state.feed} showRound={state.round > 1} onReact={onReact} />
            )}

            {/* B17: hostiteľ vie zaseknutého hráča vyhodiť aj počas
                klasickej hry (nielen v lobby). Vyhodený sa môže vrátiť
                kódom a menom (D1), história večera ostáva. */}
            {state.mode === 'classic' && state.me.isHost && state.players.length > 1 && (
              <section className="card">
                <h2>Pri stole ({state.players.length})</h2>
                <ul className="players">
                  {state.players.map((p) => (
                    <li key={p.id}>
                      <span>
                        {p.name}
                        {p.isHost && <span className="badge">Hostiteľ</span>}
                        {p.isMe && <span className="badge you">Ty</span>}
                      </span>
                      {!p.isMe &&
                        (kickId === p.id ? (
                          <span className="row">
                            <button
                              type="button"
                              className="btn danger small"
                              disabled={acting}
                              onClick={() => {
                                if (!session) return
                                const sess = session
                                const pid = p.id
                                setKickId(null)
                                void runAction(async () => {
                                  await game.kickPlayer(sess.code, sess.token, pid)
                                })
                              }}
                            >
                              Vyhodiť
                            </button>
                            <button
                              type="button"
                              className="btn ghost small"
                              onClick={() => setKickId(null)}
                            >
                              Zrušiť
                            </button>
                          </span>
                        ) : (
                          <button
                            type="button"
                            className="btn ghost small"
                            onClick={() => setKickId(p.id)}
                          >
                            Vyhodiť
                          </button>
                        ))}
                    </li>
                  ))}
                </ul>
                <p className="muted small">
                  Vyhodený hráč sa môže vrátiť kódom a rovnakým menom — body aj
                  história večera mu ostanú.
                </p>
              </section>
            )}

            {state.me.isHost && (
              <div className="card center">
                {!endConfirm ? (
                  <button type="button" className="btn danger" onClick={() => setEndConfirm(true)}>
                    Ukončiť hru a odhaliť výsledky
                  </button>
                ) : (
                  <div>
                    <p>
                      <strong>Naozaj ukončiť hru?</strong> Odhalia sa všetky úlohy a výsledky
                      večera.
                    </p>
                    <div className="row center-row">
                      <button
                        type="button"
                        className="btn danger"
                        disabled={acting}
                        onClick={() => {
                          if (!session) return
                          const s = session
                          setEndConfirm(false)
                          void runAction(async () => {
                            await game.endGame(s.code, s.token)
                          })
                        }}
                      >
                        Áno, ukončiť
                      </button>
                      <button type="button" className="btn ghost" onClick={() => setEndConfirm(false)}>
                        Ešte hrať
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {state && state.status === 'finished' && (
          <>
            {state.mode === 'chameleon' && state.chameleon?.phase === 'finished' && (
              <ChameleonPanel
                chameleon={state.chameleon}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                onNextClue={nextChameleonClue}
                onStartVoting={startChameleonVoting}
                onVote={voteChameleon}
                onGuess={guessChameleonWord}
                onContinue={continueAfterChameleonGuess}
                onNextRound={nextChameleonRound}
                onCancelRound={cancelChameleonRound}
              />
            )}
            {state.mode === 'kresli' && state.kresli?.phase === 'finished' && (
              <KresliPanel
                kresli={state.kresli}
                players={state.players}
                gameId={state.gameId}
                myId={state.me.id}
                acting={acting}
                isHost={state.me.isHost}
                onPick={pickKresliWord}
                onGuess={submitKresliGuess}
                onNext={nextKresliRound}
                onCancel={cancelKresliRound}
                onSaveStrokes={saveKresliStrokes}
                onVoteFunny={voteKresliFunny}
              />
            )}
            {state.mode === 'hadajkto' && state.hadajkto?.phase === 'finished' && (
              <HadajKtoPanel
                view={state.hadajkto}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                gameId={state.gameId}
                myId={state.me.id}
                onPick={pickHadajKtoCharacter}
                onAnswer={answerHadajKtoQuestion}
                onGuess={guessHadajKtoCharacter}
                onNextRound={nextHadajKtoRound}
                onReact={reactHadajKto}
                onRematch={rematchGame}
              />
            )}
            {state.mode === 'asociacie' && state.asociacie?.kto?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><KtoPanel view={state.asociacie.kto} players={state.players} acting={acting}
                isHost={state.me.isHost} onVote={voteKto} onNext={nextKtoRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.blesk?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><BleskPanel view={state.asociacie.blesk} players={state.players} acting={acting}
                isHost={state.me.isHost} onSubmit={submitBleskWord} onReveal={revealBleskRound} onNext={nextBleskRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.bingo?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><BingoPanel view={state.asociacie.bingo} players={state.players} myId={state.me.id} gameId={state.gameId} acting={acting}
                isHost={state.me.isHost} onDrawControl={bingoDrawControl} onMark={markBingoNumber} onClaim={claimBingo} onNext={nextBingoRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.faraon?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><FaraonPanel view={state.asociacie.faraon} players={state.players} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onPlay={faraonPlay} onDraw={faraonDraw} onAccept={faraonAccept} onNext={nextFaraonRound} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.clovece?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><ClovecePanel view={state.asociacie.clovece} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onRoll={cloveceRoll} onMove={cloveceMove} onBotStep={cloveceBotStep}
                onReact={reactClovece} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && state.asociacie?.sarady?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><SaradyPanel view={state.asociacie.sarady} players={state.players} myId={state.me.id} acting={acting}
                isHost={state.me.isHost} onPick={pickSaradyCard} onSkip={skipSaradyWord} onConfirm={confirmSaradyGuess}
                onNext={nextSaradyTurn} onReact={reactSarady} onSaveStrokes={saveSaradyStrokes} onRematch={rematchGame} /></Suspense>
            )}
            {state.mode === 'asociacie' && !state.asociacie?.kto && !state.asociacie?.blesk && !state.asociacie?.bingo && !state.asociacie?.faraon && !state.asociacie?.sarady && !state.asociacie?.clovece && state.asociacie?.symbol?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><SymbolPanel
                view={state.asociacie.symbol}
                players={state.players}
                myId={state.me.id}
                acting={acting}
                isHost={state.me.isHost}
                serverNow={state.serverNow}
                soundOn={soundOn}
                onTap={tapSymbol}
                onAdvance={advanceSymbol}
                onRematch={rematchGame}
              /></Suspense>
            )}
            {state.mode === 'neprezrad' && state.neprezrad?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><NeprezradPanel
                view={state.neprezrad}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                onResult={neprezradCardResult}
                onEndTurn={endNeprezradTurn}
                onNextTurn={nextNeprezradTurn}
                onReact={reactNeprezrad}
                onRematch={rematchGame}
              /></Suspense>
            )}
            {state.mode === 'kviz' && state.kviz?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><KvizPanel
                view={state.kviz}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                onAnswer={answerKviz}
                onFifty={useKvizFifty}
                onNext={nextKvizQuestion}
                onRematch={rematchGame}
              /></Suspense>
            )}
            {tbActive ? (
              <TiebreakPanel
                state={state}
                now={now}
                acting={acting}
                onChoose={chooseTiebreak}
                onMove={playTicTacToe}
                onNextRound={nextTicTacToeRound}
                onAnswer={answerQuiz}
              />
            ) : ownFinale ? null : (
              <section className="card center reveal-card">
                <ConfettiRain />
                <div className="stamp">ODHALENÉ</div>
                <h2>🎉 {winnersText(state)}</h2>
                {state.tiebreak?.phase === 'done' && state.tiebreak.winDetail && (
                  <p className="muted">
                    Rozstrel: {state.tiebreak.winDetail} — remíza bola{' '}
                    {state.tiebreak.tiedScore}{' '}
                    {state.tiebreak.tiedScore === 1
                      ? 'bod'
                      : state.tiebreak.tiedScore >= 2 && state.tiebreak.tiedScore <= 4
                        ? 'body'
                        : 'bodov'}
                    .
                  </p>
                )}
                {state.tiebreak?.phase === 'cancelled' && (
                  <p className="muted">Rozstrel sa zrušil — všetci remizujúci odišli.</p>
                )}
                {state.round > 1 && <p className="muted">To bola {state.round}. hra tohto večera…</p>}
              </section>
            )}

            {state.mode === 'pesnicka' && state.pesnicka?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><PesnickaPanel
                view={state.pesnicka}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                onBuzz={buzzPesnicka}
                onCancelBuzz={cancelPesnickaBuzz}
                onSkip={skipPesnickaSegment}
                  onReveal={revealPesnicka}
                onSearch={searchPesnicka}
                onGuess={guessPesnicka}
                onNext={nextPesnickaRound}
                onRematch={rematchGame}
              /></Suspense>
            )}
            {!tbActive && state.mode === 'obrazok' && state.obrazok?.phase === 'finished' && (
              <Suspense fallback={panelFallback}><ObrazokPanel
                view={state.obrazok}
                players={state.players}
                acting={acting}
                isHost={state.me.isHost}
                tiebreakWinnerName={
                  state.tiebreak?.phase === 'done' && state.tiebreak.winnerId
                    ? (state.players.find((p) => p.id === state.tiebreak?.winnerId)?.name ?? null)
                    : null
                }
                onBuzz={buzzObrazok}
                onGuess={guessObrazok}
                  onConfirmTypo={confirmObrazokTypo}
                onNext={nextObrazokRound}
                onRematch={rematchGame}
              /></Suspense>
            )}
            {!tbActive && !ownFinale && state.mode !== 'hadajkto' && state.mode !== 'asociacie' && state.mode !== 'neprezrad' && state.mode !== 'kviz' && state.mode !== 'pesnicka' && state.mode !== 'obrazok' && (
              <button type="button" className="btn primary big" onClick={() => void shareResults()}>
                {shareCopied ? 'Skopírované ✓' : '📤 Zdieľať výsledky večera'}
              </button>
            )}

            {finishedGuessWinners && (
              <section className="card center winner-banner">
                <ConfettiRain />
                <h2>
                  🏆 Víťaz večera: {finishedGuessWinners.names} — {finishedGuessWinners.points}{' '}
                  {bodWord(finishedGuessWinners.points)}!
                </h2>
                {state.targetScore != null && (
                  <p className="muted">Cieľ bol {state.targetScore} {bodWord(state.targetScore)}.</p>
                )}
                {state.guess?.bestGuesserName && (
                  <p className="muted">🏅 Najlepší hádač: {state.guess.bestGuesserName} ({state.guess.bestGuesserCount}×)
                    {state.guess.fewestQuestionsName && <> · ⚡ Najmenej otázok: {state.guess.fewestQuestionsName} ({state.guess.fewestQuestions})</>}
                  </p>
                )}
                <button type="button" className="btn primary big" onClick={() => void shareGuessImage()}>
                  📤 Zdieľať výsledok ako obrázok
                </button>
              </section>
            )}

            {state.mode !== 'asociacie' && state.mode !== 'neprezrad' && state.mode !== 'kviz' && state.mode !== 'pesnicka' && state.mode !== 'obrazok' && (
              <>
                <Scoreboard players={state.players} title="🏆 Poradie kola" detailed hideStats={state.mode !== 'classic'} />
                {state.round > 1 && (
                  <Scoreboard players={state.players} title="🌟 Celkové poradie večera" byTotal hideStats={state.mode !== 'classic'} />
                )}
              </>
            )}

            {state.mode === 'classic' && state.unfinished.length > 0 && (
              <section className="card">
                <h2>🕵️ Nedokončené úlohy</h2>
                <p className="muted small">Tieto úlohy ostali na konci večera neodhalené — až doteraz.</p>
                <ul className="feed">
                  {state.unfinished.map((u) => (
                    <li key={u.id} className="feed-item">
                      <p className="feed-head">
                        <strong>{u.hunterName}</strong> lovil/a hráča <strong>{u.targetName}</strong>
                        {u.status === 'pending' && <span className="badge">čakalo na potvrdenie</span>}
                      </p>
                      <p className="feed-text">{u.text}</p>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {state.mode === 'classic' && state.feed.length > 0 && (
              <section className="card">
                <h2>🎯 Kto koho lovil</h2>
                <ul className="feed">
                  {[...state.feed].reverse().map((f) => (
                    <li key={f.id} className="feed-item">
                      <p className="feed-head"><strong>{f.hunterName}</strong> {f.kind === 'catch' ? 'nachytal/a' : 'lovil/a'} hráča <strong>{f.targetName}</strong></p>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {state.mode === 'classic' && (
              <section className="card">
                <h2>📜 Ako to celé bolo</h2>
                <Feed feed={state.feed} showRound={state.round > 1} onReact={onReact} />
              </section>
            )}

            {!tbActive &&
              state.mode !== 'hadajkto' &&
              state.mode !== 'asociacie' &&
              state.mode !== 'neprezrad' &&
              state.mode !== 'kviz' &&
              state.mode !== 'pesnicka' &&
              state.mode !== 'obrazok' &&
              (state.me.isHost ? (
                <button
                  type="button"
                  className="btn primary big"
                  disabled={acting}
                  onClick={() => {
                    if (!session) return
                    const s = session
                    void runAction(async () => {
                      await game.rematch(s.code, s.token)
                    })
                  }}
                >
                  🔄 Hrať znova s tou istou partiou
                </button>
              ) : (
                <p className="center muted">
                  Ak chcete hrať znova, hostiteľ môže rozdávať nové úlohy.
                </p>
              ))}

            {!tbActive && (
              <div className="finale-actions">
                <button
                  type="button"
                  className="btn primary big"
                  disabled={acting}
                  onClick={() => leaveFinishedGame('new')}
                >
                  ＋ Nová hra
                </button>
                <button
                  type="button"
                  className="btn ghost big"
                  disabled={acting}
                  onClick={() => leaveFinishedGame('home')}
                >
                  🏠 Späť domov
                </button>
              </div>
            )}
          </>
        )}

        <p className="center">
          <button type="button" className="link-btn bug-link" onClick={openBugForm}>
            <span className="bug-emoji">🐞</span> Nahlásiť chybu alebo problém
          </button>
        </p>
      </main>
      {pointsFly != null && <div className="points-fly" aria-hidden="true">+{pointsFly} {pointsFly === 2 ? 'body' : 'bod'} 🎉</div>}
      {catchConfetti > 0 && <div key={catchConfetti} className="catch-confetti" aria-hidden="true">{'🎉✨🎊⭐🍺'.split('').map((e, i) => <span key={i} style={{ left: `${8 + i * 18}%`, animationDelay: `${i * 0.12}s` }}>{e}</span>)}</div>}
      {toast && (
        <div className="toast" role="status" aria-live="polite">
          {toast}
        </div>
      )}
      {introMode && (<Suspense fallback={null}><GameIntro mode={introMode} onDone={closeIntro} /></Suspense>)}
      {introWaitOverlay}
      {bugModal}
    </div>
  )
}
