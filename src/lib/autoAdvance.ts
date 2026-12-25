import { useEffect, useRef, useState } from 'react'

/**
 * Automatický posun hry (ďalšie kolo/otázka/nápoveda po čase) s retry.
 *
 * Predtým sa automatický posun vystrelil raz: keď volanie zlyhalo
 * (slabý signál v krčme), hra ostala visieť na odhalení/expired
 * časomiere, kým niekto ručne neťukol. Tento hook posun opakuje,
 * kým sa nepodarí alebo kým sa stav hry nezmení (vtedy efekt
 * zanikne cez cleanup — napr. kolo medzitým posunul druhý telefón,
 * takže ďalší pokus by už posúval nové kolo).
 *
 * Akcia má vrátiť chybovú hlášku (string) pri zlyhaní a null/void
 * pri úspechu — presne tak sa správa runAction v App. Hodenie
 * výnimky sa berie tiež ako zlyhanie.
 */
export function useAutoAdvance(opts: {
  /** Posun je práve relevantný (fáza, hostiteľ, uplynutý čas…). */
  active: boolean
  /** Identita posunu (kolo/fáza/idx) — zmena reštartuje odpočet. */
  key: string
  /** Prvý pokus po tomto čase (0 = hneď, čas už uplynul). */
  delayMs: number
  action: () => Promise<string | null | void> | string | null | void
  /** Pauza pred ďalším pokusom po zlyhaní. */
  retryMs?: number
  /** Strop pokusov, nech sa pri trvalej chybe nevolá donekonečna. */
  maxAttempts?: number
}): { msLeft: number | null; attempts: number } {
  const { active, key, delayMs } = opts
  const retryMs = opts.retryMs ?? 3000
  const maxAttempts = opts.maxAttempts ?? 6
  const actionRef = useRef(opts.action)
  actionRef.current = opts.action
  const [msLeft, setMsLeft] = useState<number | null>(null)
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (!active) {
      setMsLeft(null)
      setAttempts(0)
      return
    }
    let alive = true
    let timer: number | null = null
    let ticker: number | null = null
    let tries = 0
    const fireAt = Date.now() + delayMs
    setAttempts(0)
    setMsLeft(delayMs > 0 ? delayMs : null)
    if (delayMs > 0) {
      ticker = window.setInterval(() => {
        if (alive) setMsLeft(Math.max(0, fireAt - Date.now()))
      }, 100)
    }

    const attempt = async () => {
      if (!alive) return
      if (ticker !== null) {
        window.clearInterval(ticker)
        ticker = null
      }
      setMsLeft(null)
      tries += 1
      if (alive) setAttempts(tries)
      let error: string | null = null
      try {
        const result = await actionRef.current()
        if (typeof result === 'string' && result) error = result
      } catch (e) {
        error = e instanceof Error ? e.message : 'Automatický posun zlyhal.'
      }
      if (!alive || !error) return
      if (tries >= maxAttempts) return
      // Mierne rastúca pauza (3 s, 5 s, 8 s…), strop 15 s — slabý
      // signál sa často chytí, server sa medzitým nezahlcuje.
      const wait = Math.min(15_000, retryMs + (tries - 1) * 2000)
      timer = window.setTimeout(() => void attempt(), wait)
    }

    timer = window.setTimeout(() => void attempt(), delayMs)
    return () => {
      alive = false
      if (timer !== null) window.clearTimeout(timer)
      if (ticker !== null) window.clearInterval(ticker)
    }
  }, [active, key, delayMs, retryMs, maxAttempts])

  return { msLeft, attempts }
}
