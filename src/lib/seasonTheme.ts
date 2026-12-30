// Sezónne témy (dávka 3, 18. 12. 2026): vzhľad podľa obdobia.
// Voľba hráča sa ukladá len na zariadení; „auto“ prepína podľa dátumu.
// Silvestrovská téma platí 30. 12. – 2. 1., vianočná 1. – 29. 12. a dá sa kedykoľvek vypnúť
// voľbou „Bez sezónnej témy“ alebo inou témou. Rovnaká logika je aj
// v inline skripte v index.html (nastaví tému ešte pred vykreslením).

export type SeasonChoice = 'auto' | 'silvester' | 'xmas' | 'winter' | 'spring' | 'summer' | 'autumn' | 'none'
export type SeasonTheme = 'silvester' | 'xmas' | 'winter' | 'spring' | 'summer' | 'autumn' | 'none'

export const SEASON_KEY = 'blizko-season-theme'

export const SEASON_OPTIONS: { v: SeasonChoice; label: string }[] = [
  { v: 'auto', label: '🔄 Automaticky' },
  { v: 'silvester', label: '🎆 Silvestrovská' },
  { v: 'xmas', label: '🎄 Vianočná' },
  { v: 'winter', label: '❄️ Zimná' },
  { v: 'spring', label: '🌸 Jarná' },
  { v: 'summer', label: '☀️ Letná' },
  { v: 'autumn', label: '🍂 Jesenná' },
  { v: 'none', label: '🚫 Bez témy' },
]

export const SEASON_LABELS: Record<SeasonTheme, string> = {
  silvester: '🎆 silvestrovská',
  xmas: '🎄 vianočná',
  winter: '❄️ zimná',
  spring: '🌸 jarná',
  summer: '☀️ letná',
  autumn: '🍂 jesenná',
  none: 'bez sezónnej témy',
}

const SEASON_THEME_COLORS: Record<SeasonTheme, string> = {
  silvester: '#0a0a12',
  xmas: '#07351f',
  winter: '#164e63',
  spring: '#14532d',
  summer: '#9a3412',
  autumn: '#7c2d12',
  none: '#4c1d95',
}

/** Téma podľa dátumu (automatický režim). */
export function seasonForDate(date: Date): SeasonTheme {
  const m = date.getMonth() + 1
  const d = date.getDate()
  if ((m === 12 && d >= 30) || (m === 1 && d <= 2)) return 'silvester'
  if (m === 12) return 'xmas'
  if (m === 1 || m === 2) return 'winter'
  if (m >= 3 && m <= 5) return 'spring'
  if (m >= 6 && m <= 8) return 'summer'
  return 'autumn'
}

export function readSeasonChoice(): SeasonChoice {
  try {
    const v = localStorage.getItem(SEASON_KEY)
    if (v === 'silvester' || v === 'xmas' || v === 'winter' || v === 'spring' || v === 'summer' || v === 'autumn' || v === 'none') {
      return v
    }
  } catch {
    /* ignore */
  }
  return 'auto'
}

export function resolveSeason(choice: SeasonChoice, date = new Date()): SeasonTheme {
  // Okolo Silvestra vianočná téma neplatí ani pri ručnej voľbe (Daniel 30. 12. 2026).
  if (choice === 'xmas' && seasonForDate(date) === 'silvester') return 'silvester'
  return choice === 'auto' ? seasonForDate(date) : choice
}

/** Uloží voľbu a hneď ju použije (data-season na <html> + theme-color). */
export function applySeasonChoice(choice: SeasonChoice): SeasonTheme {
  try {
    if (choice === 'auto') localStorage.removeItem(SEASON_KEY)
    else localStorage.setItem(SEASON_KEY, choice)
  } catch {
    /* ignore */
  }
  const season = resolveSeason(choice)
  try {
    document.documentElement.dataset.season = season
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', SEASON_THEME_COLORS[season])
  } catch {
    /* ignore */
  }
  return season
}
