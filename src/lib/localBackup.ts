// Automatická záloha dát na zariadení (dávka 4, 18. 12. 2026).
//
// Profil, štatistiky, archív hier a nastavenia žijú len v localStorage
// telefónu — keď sa localStorage poškodí/vymaže, hráč o ne príde.
// Preto appka sama (pri štarte a potom raz denne) ukladá snímku týchto
// kľúčov do samostatného kľúča a drží posledných 7 snímok. Keď hlavné
// dáta chýbajú a snímka existuje, obnovia sa samy. Vo Viac → Záloha
// sa dá snímka aj stiahnuť ako súbor a na inom telefóne obnoviť.
//
// Zámerne sa NEzálohuje: session hry ani Súboja (tokeny), testovací
// režim, ID návštevníka ani rozpracovaná tajná úloha.

const BACKUP_KEY = 'blizko.zaloha.v1'
const MAX_SNAPSHOTS = 7

/** Kľúče, ktoré tvoria hráčove dáta na zariadení. */
export const BACKED_UP_KEYS = [
  'blizko-profile',
  'blizko-last-name',
  'blizko-stats-v1',
  'blizko.archive.v1',
  'blizko-suboj-stats',
  'blizko.schody.history.v1',
  'blizko.schody.settings.v1',
  'blizko.schody.daily.v1',
  'blizko.kviz.seen.v1',
  'blizko.pesnicka.daily.v1',
  'blizko.obrazok.daily.v1',
  'blizko-season-theme',
  'blizko-home-mode',
  'blizko-blur-secret',
  'blizko-preset',
  'blizko.sound.v1',
] as const

export interface LocalSnapshot {
  at: string
  data: Record<string, string>
}

function readSnapshots(): LocalSnapshot[] {
  try {
    const raw = localStorage.getItem(BACKUP_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as LocalSnapshot[]
    return Array.isArray(parsed)
      ? parsed.filter((s) => s && typeof s.at === 'string' && s.data && typeof s.data === 'object')
      : []
  } catch {
    return []
  }
}

function currentData(): Record<string, string> {
  const data: Record<string, string> = {}
  for (const key of BACKED_UP_KEYS) {
    try {
      const value = localStorage.getItem(key)
      if (value !== null) data[key] = value
    } catch {
      /* ignore */
    }
  }
  return data
}

/**
 * Urobí snímku, ak je dnešná ešte chýba alebo sa dáta od poslednej
 * snímky zmenili a posledná je staršia než hodinu. Vracia počet snímok.
 */
export function autoLocalBackup(now = new Date()): number {
  try {
    const data = currentData()
    if (Object.keys(data).length === 0) return readSnapshots().length
    const snapshots = readSnapshots()
    const last = snapshots[0]
    const today = now.toISOString().slice(0, 10)
    const sameData = last && JSON.stringify(last.data) === JSON.stringify(data)
    if (sameData) return snapshots.length
    const lastAgeMs = last ? now.getTime() - Date.parse(last.at) : Infinity
    const hasToday = snapshots.some((s) => s.at.slice(0, 10) === today)
    if (hasToday && lastAgeMs < 60 * 60 * 1000) return snapshots.length
    const next = [{ at: now.toISOString(), data }, ...snapshots].slice(0, MAX_SNAPSHOTS)
    try {
      localStorage.setItem(BACKUP_KEY, JSON.stringify(next))
    } catch {
      // Kvóta: skús len najnovšiu snímku bez archívu kresieb.
      const slim = { ...data }
      delete slim['blizko.archive.v1']
      localStorage.setItem(
        BACKUP_KEY,
        JSON.stringify([{ at: now.toISOString(), data: slim }]),
      )
      return 1
    }
    return next.length
  } catch {
    return 0
  }
}

export function localSnapshots(): { at: string; keys: number }[] {
  return readSnapshots().map((s) => ({ at: s.at, keys: Object.keys(s.data).length }))
}

/** Obnoví snímku (predvolene najnovšiu). Vracia počet obnovených kľúčov. */
export function restoreLocalSnapshot(at?: string): number {
  const snapshots = readSnapshots()
  const snap = at ? snapshots.find((s) => s.at === at) : snapshots[0]
  if (!snap) return 0
  let restored = 0
  for (const [key, value] of Object.entries(snap.data)) {
    if (!(BACKED_UP_KEYS as readonly string[]).includes(key)) continue
    try {
      localStorage.setItem(key, value)
      restored++
    } catch {
      /* ignore */
    }
  }
  return restored
}

/**
 * Samoobnova pri štarte: keď profil aj štatistiky chýbajú (vymazané
 * localStorage), ale snímka existuje, vráť dáta späť. Nový hráč bez
 * snímky sa nedotkne.
 */
export function autoRestoreIfMissing(): boolean {
  try {
    const hasProfile = localStorage.getItem('blizko-profile')
    const hasStats = localStorage.getItem('blizko-stats-v1')
    if (hasProfile || hasStats) return false
    return restoreLocalSnapshot() > 0
  } catch {
    return false
  }
}

/** Export na stiahnutie (presun na iný telefón). */
export function exportLocalBackup(): { at: string; data: Record<string, string> } {
  return { at: new Date().toISOString(), data: currentData() }
}

/** Import zo súboru stiahnutého cez exportLocalBackup. */
export function importLocalBackup(parsed: unknown): number {
  const data = (parsed as { data?: Record<string, unknown> } | null)?.data
  if (!data || typeof data !== 'object') return 0
  let restored = 0
  for (const key of BACKED_UP_KEYS) {
    const value = data[key]
    if (typeof value !== 'string') continue
    try {
      localStorage.setItem(key, value)
      restored++
    } catch {
      /* ignore */
    }
  }
  return restored
}
