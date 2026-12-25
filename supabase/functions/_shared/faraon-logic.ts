// 👑 Faraón (25. 12. 2026) — čistá logika podľa zaklikanej brožúry
// brozura-faraon (66 rozhodnutí: 30 áno, 36 nie).
// Slovenský balíček 32 kariet: farby srdce/guľa/žaluď/zeleň, hodnoty
// 7, 8, 9, 10, dolník, horník, kráľ, eso. Bez žolíka. 5 kariet na ruku,
// prikladá sa rovnaká farba alebo hodnota, viac kariet rovnakej hodnoty
// naraz áno (účinky sa sčítajú). Špeciálne len: sedma (ďalší berie 3
// a nehrá, reťazí sa), eso (každé eso zastaví iného hráča po hráčovi,
// ktorý ho položil — 2 esá = stoja dvaja, 3 esá = traja; nikto nestojí
// viackrát), horník divoký (mení farbu — volí sa nová farba)
// a zelený dolník ako obrana proti sedmovému
// trestu (poznámka Daniela: trest celý padá). Červená (srdcová) sedma
// vracia do hry hráča, ktorý skončil v poslednom kole (zbavil sa kariet
// a ostatní ešte nemali všetci svoj ťah) — vrátený si berie 3 karty
// (Daniel, 25. 12. 2026). Žiadne body — víťaz kola je prvý bez kariet,
// ak ho nikto červenou sedmou nevráti; po zvolenom počte kôl vyhráva
// najviac víťazstiev kôl; pri remíze sa hrá ďalšie rozhodujúce kolo.

export type FaraonSuit = 'srdce' | 'gula' | 'zalud' | 'zelen'
export type FaraonRank = '7' | '8' | '9' | '10' | 'dolnik' | 'hornik' | 'kral' | 'eso'

export interface FaraonCard {
  suit: FaraonSuit
  rank: FaraonRank
}

export const FARAON_SUITS: FaraonSuit[] = ['srdce', 'gula', 'zalud', 'zelen']
export const FARAON_RANKS: FaraonRank[] = ['7', '8', '9', '10', 'dolnik', 'hornik', 'kral', 'eso']

export const FARAON_SUIT_LABELS: Record<FaraonSuit, string> = {
  srdce: 'srdce',
  gula: 'guľa',
  zalud: 'žaluď',
  zelen: 'zeleň',
}
export const FARAON_RANK_LABELS: Record<FaraonRank, string> = {
  '7': 'sedma',
  '8': 'osma',
  '9': 'devina',
  '10': 'desina',
  dolnik: 'dolník',
  hornik: 'horník',
  kral: 'kráľ',
  eso: 'eso',
}

export function faraonCardLabel(c: FaraonCard): string {
  return `${FARAON_SUIT_LABELS[c.suit]} ${FARAON_RANK_LABELS[c.rank]}`
}

export function faraonCardKey(c: FaraonCard): string {
  return `${c.suit}:${c.rank}`
}

/** Celý balíček: 4 farby × 8 hodnôt = 32 unikátnych kariet. */
export function makeFaraonDeck(): FaraonCard[] {
  const deck: FaraonCard[] = []
  for (const suit of FARAON_SUITS) {
    for (const rank of FARAON_RANKS) deck.push({ suit, rank })
  }
  return deck
}

export function shuffleFaraon<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export const FARAON_HAND_SIZE = 5
export const FARAON_SEVEN_PENALTY = 3

/** Zelený dolník — obrana proti sedmovému trestu (poznámka Daniela). */
export function isGreenDolnik(c: FaraonCard): boolean {
  return c.suit === 'zelen' && c.rank === 'dolnik'
}

/** Červená sedma = srdcová sedma — vracia skončeného hráča do hry. */
export function isRedSeven(c: FaraonCard): boolean {
  return c.suit === 'srdce' && c.rank === '7'
}

/** Koľko kariet si berie hráč vrátený červenou sedmou. */
export const FARAON_RETURN_CARDS = 3

/**
 * Dá sa karta položiť na kôpku v bežnom ťahu (bez čakajúceho trestu)?
 * Horník je divoký — položí sa na čokoľvek. Inak rovnaká farba
 * (po horníkovi platí zvolená farba) alebo rovnaká hodnota.
 */
export function faraonPlayable(
  card: FaraonCard,
  top: FaraonCard,
  activeSuit: FaraonSuit,
): boolean {
  if (card.rank === 'hornik') return true
  return card.suit === activeSuit || card.rank === top.rank
}

/**
 * Dá sa karta položiť ako odpoveď na čakajúci účinok?
 * Sedmový trest: ďalšia sedma (reťaz) alebo zelený dolník (obrana).
 * Staršie rozbehnuté eso státie: len ďalšie eso. Nové esá státie
 * uplatnia hneď na nasledujúcich hráčov, bez čakajúceho účinku.
 */
export function faraonPlayableVsPending(
  card: FaraonCard,
  pending: { kind: 'seven' | 'eso'; count: number } | null,
): boolean {
  if (!pending) return false
  if (pending.kind === 'seven') return card.rank === '7' || isGreenDolnik(card)
  return card.rank === 'eso'
}

/** Štatistiky večera jedného hráča (brožúra: štatistiky áno). */
export interface FaraonPlayerStats {
  /** Koľko sedmiel hráč položil. */
  sevens: number
  /** Najväčší prijatý sedmový trest (počet kariet naraz). */
  biggestPenalty: number
  /** Koľko horníkov hráč položil. */
  horniks: number
}

export function emptyFaraonStats(): FaraonPlayerStats {
  return { sevens: 0, biggestPenalty: 0, horniks: 0 }
}

/** Jeden záznam v logu ťahov pre UI (boti aj ľudia). */
export interface FaraonMove {
  seq: number
  playerId: string
  kind: 'play' | 'draw' | 'penalty' | 'stand' | 'defense' | 'leave' | 'return'
  cards: FaraonCard[]
  /** Počet potiahnutých kariet (draw/penalty/return). */
  drew?: number
  /** Hráč vrátený červenou sedmou (kind 'return'). */
  returnedId?: string
  /** Zvolená farba po horníkovi. */
  chosenSuit?: FaraonSuit | null
  /** Trest po ťahu (sedma: koľko berie ďalší; eso: koľko hráčov stojí). */
  pendingCount?: number
  /** Hráči, ktorí kvôli esám stoja (každý najviac raz). */
  skippedIds?: string[]
  at: string
}

/**
 * Stav jedného kola Faraóna. Poradie hráčov (order) je poradie pri stole;
 * v sólo hre sú v ňom aj boti appky (id 'bot1'..'bot3'). Ruky a balíček
 * žijú len na serveri — klientovi sa posiela len vlastná ruka a počty.
 */
export interface FaraonRoundState {
  order: string[]
  hands: Record<string, FaraonCard[]>
  /** Ťahací balíček (vrch = koniec poľa). */
  deck: FaraonCard[]
  /** Odhadzovacia kôpka (vrch = koniec poľa). */
  pile: FaraonCard[]
  /** Platná farba (po horníkovi zvolená, inak farba vrchnej karty). */
  activeSuit: FaraonSuit
  turnId: string
  dealerId: string
  /** Čakajúci účinok na hráča na ťahu: sedmový trest alebo eso státie. */
  pending: { kind: 'seven' | 'eso'; count: number } | null
  /**
   * Hráč, ktorý sa zbavil všetkých kariet, ale kolo ešte neskončilo:
   * ostatní majú ešte po jednom ťahu a červená sedma ho môže vrátiť
   * do hry s 3 kartami. Keď okno prejde bez návratu, je víťazom kola.
   */
  finishedId: string | null
  /** Hráči, ktorí ešte majú ťah na vrátenie skončeného červenou sedmou. */
  returnWindow: string[]
  /** Víťaz kola (prvý bez kariet, nevrátený), inak null. */
  winnerId: string | null
  startedAt: string
  moves: FaraonMove[]
  moveSeq: number
}

/**
 * Rozdá nové kolo: zamiešaný balíček, 5 kariet každému, vrchná karta
 * na kôpku (ak je špeciálna, účinok nemá — platí jej farba/hodnota).
 * Začína hráč po rozdávajúcom.
 */
export function dealFaraonRound(
  order: string[],
  dealerId: string,
  deck: FaraonCard[] = shuffleFaraon(makeFaraonDeck()),
): FaraonRoundState {
  const hands: Record<string, FaraonCard[]> = {}
  for (const id of order) hands[id] = []
  const rest = [...deck]
  for (let i = 0; i < FARAON_HAND_SIZE; i++) {
    for (const id of order) {
      const c = rest.pop()
      if (c) hands[id].push(c)
    }
  }
  const top = rest.pop() as FaraonCard
  const dealerIdx = Math.max(0, order.indexOf(dealerId))
  return {
    order: [...order],
    hands,
    deck: rest,
    pile: [top],
    activeSuit: top.suit,
    turnId: order[(dealerIdx + 1) % order.length],
    dealerId,
    pending: null,
    finishedId: null,
    returnWindow: [],
    winnerId: null,
    startedAt: new Date().toISOString(),
    moves: [],
    moveSeq: 0,
  }
}

function logMove(
  s: FaraonRoundState,
  playerId: string,
  kind: FaraonMove['kind'],
  cards: FaraonCard[],
  extra?: Partial<FaraonMove>,
): void {
  s.moveSeq += 1
  s.moves = [
    ...s.moves.slice(-29),
    { seq: s.moveSeq, playerId, kind, cards, at: new Date().toISOString(), ...extra },
  ]
}

/**
 * Potiahne n kariet z balíčka; keď dôjde, odhodené (okrem vrchnej)
 * sa premiešajú do nového balíčka (brožúra: áno). Keď už nie je
 * čo ťahať ani po premiešaní, vráti menej kariet.
 */
export function drawFaraonCards(s: FaraonRoundState, n: number): FaraonCard[] {
  const out: FaraonCard[] = []
  while (out.length < n) {
    if (s.deck.length === 0) {
      if (s.pile.length <= 1) break
      const top = s.pile[s.pile.length - 1]
      s.deck = shuffleFaraon(s.pile.slice(0, -1))
      s.pile = [top]
    }
    const c = s.deck.pop()
    if (!c) break
    out.push(c)
  }
  return out
}

/** Staršie rozbehnuté kolá nemajú finishedId/returnWindow — doplní ich. */
function normalizeFaraonRound(s: FaraonRoundState): void {
  if (s.finishedId === undefined) s.finishedId = null
  if (!Array.isArray(s.returnWindow)) s.returnWindow = []
}

/** Ďalší hráč v poradí, ktorý ešte hrá (skončený sa preskakuje). */
function nextTurnId(s: FaraonRoundState, fromId: string): string {
  const idx = s.order.indexOf(fromId)
  for (let i = 1; i <= s.order.length; i++) {
    const cand = s.order[(idx + i) % s.order.length]
    if (cand !== s.finishedId) return cand
  }
  return fromId
}

/**
 * Hráči po hráčovi, ktorí kvôli esám stoja: každé eso zastaví iného
 * nasledujúceho hráča (2 esá = dvaja, 3 esá = traja). Nikto nestojí
 * viackrát — pri menšom počte hráčov sa zastavia len všetci ostatní.
 * Skončený hráč čakajúci na návrat sa do státia nepočíta.
 */
function standingPlayersAfter(s: FaraonRoundState, fromId: string, count: number): string[] {
  const out: string[] = []
  let cursor = fromId
  while (out.length < count) {
    const cand = nextTurnId(s, cursor)
    if (cand === fromId || out.includes(cand)) break
    out.push(cand)
    cursor = cand
  }
  return out
}

/**
 * Hráč sa zbavil kariet: kolo ešte nekončí — ostatní majú po jednom
 * ťahu a červená sedma ho môže vrátiť do hry s 3 kartami. Bez ďalších
 * hráčov (alebo keď už niekto skončený čaká) sa rozhodne hneď.
 */
function markFinished(s: FaraonRoundState, playerId: string): void {
  const others = s.order.filter((id) => id !== playerId)
  if (others.length === 0) {
    s.winnerId = playerId
    s.pending = null
    s.finishedId = null
    s.returnWindow = []
    s.turnId = playerId
    return
  }
  s.finishedId = playerId
  // Okno v poradí ťahov od hráča po skončenom.
  const idx = s.order.indexOf(playerId)
  s.returnWindow = s.order
    .slice(idx + 1)
    .concat(s.order.slice(0, idx))
    .filter((id) => id !== playerId)
}

/**
 * Ťah hráča v návratovom okne prebehol bez červenej sedmy. Keď okno
 * vyprší, skončený hráč vyhráva kolo. Vráti true, ak kolo skončilo.
 */
function consumeReturnWindow(s: FaraonRoundState, playerIds: string[]): boolean {
  if (!s.finishedId) return false
  s.returnWindow = s.returnWindow.filter((id) => !playerIds.includes(id))
  if (s.returnWindow.length > 0) return false
  s.winnerId = s.finishedId
  s.finishedId = null
  s.pending = null
  s.turnId = s.winnerId
  return true
}

/**
 * Položí karty hráča na kôpku. Všetky musia mať rovnakú hodnotu
 * (viac kariet naraz len rovnakej hodnoty, účinky sa sčítajú).
 * Pri čakajúcom treste smie hráč položiť len odpoveď (sedmu/zeleného
 * dolníka na sedmu, eso na eso); zelený dolník trest celý ruší.
 * Červená sedma v návratovom okne ide na čokoľvek a vracia skončeného
 * hráča do hry s 3 kartami (trest/státie tým padá).
 * chosenSuit je povinná pri horníkovi (okrem poslednej karty kola).
 * Vráti popis účinku pre štatistiky, alebo vyhodí Error so slovenskou
 * hláškou pre hráča.
 */
export function playFaraonCards(
  s: FaraonRoundState,
  playerId: string,
  cards: FaraonCard[],
  chosenSuit?: FaraonSuit | null,
): { sevens: number; horniks: number; defense: boolean; returnedId: string | null } {
  normalizeFaraonRound(s)
  if (s.winnerId) throw new Error('Kolo už skončilo.')
  if (s.turnId !== playerId) throw new Error('Teraz nie si na ťahu.')
  if (cards.length === 0) throw new Error('Vyber aspoň jednu kartu.')
  const rank = cards[0].rank
  if (!cards.every((c) => c.rank === rank)) {
    throw new Error('Naraz sa dajú položiť len karty rovnakej hodnoty.')
  }
  const hand = s.hands[playerId] ?? []
  const keys = cards.map(faraonCardKey)
  if (new Set(keys).size !== keys.length) throw new Error('Tú istú kartu nemôžeš položiť dvakrát.')
  for (const k of keys) {
    if (!hand.some((c) => faraonCardKey(c) === k)) throw new Error('Túto kartu v ruke nemáš.')
  }
  const top = s.pile[s.pile.length - 1]
  // Návrat červenou sedmou: len kým skončený hráč čaká v okne;
  // vtedy ide na čokoľvek, aj na čakajúci trest či státie.
  const returnPlay = !!s.finishedId && cards.some(isRedSeven)
  let defense = false
  if (returnPlay) {
    // Bez kontroly farby/hodnoty aj trestu — návrat má prednosť.
  } else if (s.pending) {
    // Odpoveď na trest/státie: všetky karty musia byť platnou odpoveďou.
    if (!cards.every((c) => faraonPlayableVsPending(c, s.pending))) {
      throw new Error(
        s.pending.kind === 'seven'
          ? `Na sedmový trest (+${s.pending.count}) môžeš položiť len sedmu alebo zeleného dolníka — inak berieš karty.`
          : 'Na eso môžeš odpovedať len ďalším esom — inak stojíš.',
      )
    }
    defense = s.pending.kind === 'seven' && isGreenDolnik(cards[0])
  } else {
    // Pri viacerých kartách rovnakej hodnoty stačí, aby jedna z nich
    // sedela farbou alebo hodnotou (napr. zeleň + žaluď desina na
    // žaluďovú osmu) — ostatné sa prikladajú k nej. Na poradí, v akom
    // ich hráč označil, nezáleží: sediacu kartu dáme na kôpku prvú.
    const playableIdx = cards.findIndex((c) => faraonPlayable(c, top, s.activeSuit))
    if (playableIdx < 0) {
      throw new Error(
        `Na ${faraonCardLabel(top)} (platí ${FARAON_SUIT_LABELS[s.activeSuit]}) sa tieto karty položiť nedajú — aspoň jedna musí mať rovnakú farbu alebo hodnotu, horník ide na čokoľvek.`,
      )
    }
    if (playableIdx > 0) {
      cards = [cards[playableIdx], ...cards.filter((_, i) => i !== playableIdx)]
    }
  }
  const isLast = hand.length === cards.length
  if (rank === 'hornik' && !isLast) {
    if (!chosenSuit || !FARAON_SUITS.includes(chosenSuit)) {
      throw new Error('Po horníkovi vyber novú farbu.')
    }
  }

  // Odober z ruky a polož na kôpku (posledná položená je vrchná).
  s.hands[playerId] = hand.filter((c) => !keys.includes(faraonCardKey(c)))
  s.pile = [...s.pile, ...cards]
  const newTop = cards[cards.length - 1]
  s.activeSuit = rank === 'hornik' && chosenSuit ? chosenSuit : newTop.suit

  const sevens = rank === '7' ? cards.length : 0
  const horniks = rank === 'hornik' ? cards.length : 0
  const emptied = s.hands[playerId].length === 0

  if (returnPlay) {
    // Vrátený hráč si berie 3 karty a hrá ďalej; čakajúci trest/státie
    // padá a sedmový trest sa na ďalšieho neprenáša.
    const returnedId = s.finishedId as string
    const drawn = drawFaraonCards(s, FARAON_RETURN_CARDS)
    s.hands[returnedId] = [...(s.hands[returnedId] ?? []), ...drawn]
    s.finishedId = null
    s.returnWindow = []
    s.pending = null
    logMove(s, playerId, 'return', cards, { drew: drawn.length, returnedId })
    if (emptied) {
      // Červenou sedmou sa hráč sám zbavil kariet — teraz čaká on.
      markFinished(s, playerId)
    }
    s.turnId = s.winnerId ?? nextTurnId(s, playerId)
    return { sevens, horniks, defense, returnedId }
  }

  if (emptied && s.finishedId) {
    // Ďalší hráč sa zbavil kariet bez návratu prvého — kolo vyhráva
    // ten, čo skončil prvý.
    const winnerId = s.finishedId
    logMove(s, playerId, defense ? 'defense' : 'play', cards, {
      chosenSuit: rank === 'hornik' ? (chosenSuit ?? null) : null,
    })
    s.winnerId = winnerId
    s.finishedId = null
    s.returnWindow = []
    s.pending = null
    s.turnId = winnerId
    return { sevens, horniks, defense, returnedId: null }
  }

  // Účinky: sedmy sa sčítajú s čakajúcim trestom (reťaz), zelený
  // dolník trest ruší celý a ďalší hrá normálne naň. Esá sa neuplatnia
  // ako viacnásobné státie jedného hráča: každé eso hneď zastaví iného
  // nasledujúceho hráča (2 esá = stoja dvaja po hráčovi, 3 esá = traja).
  // Účinok platí aj vtedy, keď hráč práve skončil (posledná sedma/eso).
  if (emptied) markFinished(s, playerId)
  let skippedIds: string[] = []
  if (defense) {
    s.pending = null
  } else if (rank === '7') {
    const before = s.pending?.kind === 'seven' ? s.pending.count : 0
    s.pending = { kind: 'seven', count: before + FARAON_SEVEN_PENALTY * cards.length }
  } else if (rank === 'eso') {
    s.pending = null
    skippedIds = standingPlayersAfter(s, playerId, cards.length)
  } else {
    s.pending = null
  }
  logMove(s, playerId, defense ? 'defense' : 'play', cards, {
    chosenSuit: rank === 'hornik' ? (chosenSuit ?? null) : null,
    pendingCount: rank === 'eso' ? skippedIds.length : (s.pending?.count ?? 0),
    skippedIds: rank === 'eso' ? skippedIds : undefined,
  })
  if (s.winnerId) {
    s.turnId = s.winnerId
  } else if (rank === 'eso') {
    // Ťah dostane prvý hráč po všetkých stojacich; ak stoja všetci
    // ostatní, hrá znova ten, čo esá položil (alebo skončený vyhráva).
    const lastSkipped = skippedIds[skippedIds.length - 1]
    s.turnId = lastSkipped ? nextTurnId(s, lastSkipped) : nextTurnId(s, playerId)
    if (emptied) {
      consumeReturnWindow(s, skippedIds)
    } else {
      consumeReturnWindow(s, [playerId, ...skippedIds])
    }
  } else if (emptied) {
    s.turnId = nextTurnId(s, playerId)
  } else {
    s.turnId = nextTurnId(s, playerId)
    consumeReturnWindow(s, [playerId])
  }
  return { sevens, horniks, defense, returnedId: null }
}

/**
 * Hráč na ťahu bez čakajúceho trestu potiahne 1 kartu a ťah končí
 * (potiahnutú hneď položiť nesmie — brožúra: nie).
 */
export function drawFaraonTurn(s: FaraonRoundState, playerId: string): FaraonCard[] {
  normalizeFaraonRound(s)
  if (s.winnerId) throw new Error('Kolo už skončilo.')
  if (s.turnId !== playerId) throw new Error('Teraz nie si na ťahu.')
  if (s.pending) {
    throw new Error(
      s.pending.kind === 'seven'
        ? 'Najprv vyrieš sedmový trest — polož sedmu, zeleného dolníka, alebo ber karty.'
        : 'Najprv vyrieš eso — polož ďalšie eso, alebo stoj.',
    )
  }
  const drawn = drawFaraonCards(s, 1)
  s.hands[playerId] = [...(s.hands[playerId] ?? []), ...drawn]
  logMove(s, playerId, 'draw', [], { drew: drawn.length })
  s.turnId = nextTurnId(s, playerId)
  consumeReturnWindow(s, [playerId])
  return drawn
}

/**
 * Hráč prijme čakajúci účinok: pri sedme berie karty a nehrá,
 * pri ese stojí (preskočia sa mu ťahy podľa počtu es) a nehrá.
 * Vráti počet potiahnutých kariet (0 pri státí) pre štatistiky.
 */
export function acceptFaraonPending(s: FaraonRoundState, playerId: string): number {
  normalizeFaraonRound(s)
  if (s.winnerId) throw new Error('Kolo už skončilo.')
  if (s.turnId !== playerId) throw new Error('Teraz nie si na ťahu.')
  if (!s.pending) throw new Error('Žiadny trest ani státie na teba nečaká.')
  const pending = s.pending
  s.pending = null
  if (pending.kind === 'seven') {
    const drawn = drawFaraonCards(s, pending.count)
    s.hands[playerId] = [...(s.hands[playerId] ?? []), ...drawn]
    logMove(s, playerId, 'penalty', [], { drew: drawn.length, pendingCount: pending.count })
    s.turnId = nextTurnId(s, playerId)
    consumeReturnWindow(s, [playerId])
    return drawn.length
  }
  // Staršie rozbehnuté eso státie: hráč na ťahu stojí a každé ďalšie
  // eso zastaví iného nasledujúceho hráča — nikto nestojí viackrát.
  const skipped = [playerId, ...standingPlayersAfter(s, playerId, pending.count - 1)]
  logMove(s, playerId, 'stand', [], { pendingCount: skipped.length, skippedIds: skipped })
  const lastSkipped = skipped[skipped.length - 1]
  s.turnId = nextTurnId(s, lastSkipped)
  consumeReturnWindow(s, skipped)
  return 0
}

/**
 * Odchod hráča z kola: karty sa vyradia (neidú do balíčka ani kôpky),
 * hra beží ďalej pre zvyšok. Ak bol na ťahu, ťah prejde na ďalšieho
 * a čakajúci trest/státie zanikne s ním. Ak ostane jediný hráč,
 * vyhráva kolo.
 */
export function removeFaraonPlayer(s: FaraonRoundState, playerId: string): void {
  normalizeFaraonRound(s)
  if (!s.order.includes(playerId)) return
  const wasTurn = s.turnId === playerId
  const idx = s.order.indexOf(playerId)
  s.order = s.order.filter((id) => id !== playerId)
  delete s.hands[playerId]
  logMove(s, playerId, 'leave', [])
  if (s.winnerId) return
  if (s.finishedId === playerId) {
    // Skončený hráč odišiel — návratové okno zaniká, hrá sa ďalej.
    s.finishedId = null
    s.returnWindow = []
  }
  if (s.order.length === 1) {
    s.winnerId = s.order[0]
    s.pending = null
    s.finishedId = null
    s.returnWindow = []
    s.turnId = s.order[0]
    return
  }
  if (s.order.length === 0) return
  if (wasTurn) {
    s.pending = null
    // Ďalší v poradí, ktorý ešte hrá (skončený sa preskakuje).
    let next = s.order[idx % s.order.length]
    if (next === s.finishedId) next = nextTurnId(s, next)
    s.turnId = next
  }
  // Odídený hráč už skončeného nevráti — okno sa môže vyprázdniť.
  consumeReturnWindow(s, [playerId])
}

/**
 * Ťah bota appky (sólo hra): jednoduchá, ale férová stratégia.
 * Na trest odpovie sedmou/zeleným dolníkom, ak môže; na eso esom.
 * Inak položí hrateľnú kartu (všetky rovnakej hodnoty naraz),
 * prednostne špeciálne, horníka si šetrí; keď nemá čo, ťahá.
 * Vráti popis pre štatistiky rovnako ako playFaraonCards.
 */
export function faraonBotTurn(
  s: FaraonRoundState,
  botId: string,
): {
  sevens: number
  horniks: number
  defense: boolean
  drewPenalty: number
  returnedId: string | null
} {
  const none = { sevens: 0, horniks: 0, defense: false, drewPenalty: 0, returnedId: null }
  normalizeFaraonRound(s)
  if (s.winnerId || s.turnId !== botId) return none
  const hand = s.hands[botId] ?? []
  // Skončeného hráča bot červenou sedmou vráti do hry, ak ju má.
  if (s.finishedId) {
    const red = hand.find(isRedSeven)
    if (red) {
      const r = playFaraonCards(s, botId, [red])
      return { ...r, drewPenalty: 0 }
    }
  }
  if (s.pending) {
    const answers = hand.filter((c) => faraonPlayableVsPending(c, s.pending))
    if (answers.length > 0) {
      // Zeleného dolníka si bot nechá, kým má sedmu na reťaz.
      const sevens = answers.filter((c) => c.rank === '7')
      const pick =
        s.pending.kind === 'seven' && sevens.length > 0
          ? sevens
          : answers.filter((c) => c.rank === answers[0].rank)
      const r = playFaraonCards(s, botId, pick)
      return { ...r, drewPenalty: 0 }
    }
    const drew = acceptFaraonPending(s, botId)
    return { ...none, drewPenalty: drew }
  }
  const top = s.pile[s.pile.length - 1]
  const playable = hand.filter((c) => faraonPlayable(c, top, s.activeSuit))
  if (playable.length === 0) {
    drawFaraonTurn(s, botId)
    return none
  }
  // Výber hodnoty: sedma/eso prednostne, potom bežné, horník naposledy
  // (šetrí si ho), zelený dolník si necháva na obranu, ak má inú možnosť.
  const byRank = new Map<FaraonRank, FaraonCard[]>()
  for (const c of playable) byRank.set(c.rank, [...(byRank.get(c.rank) ?? []), c])
  const preference: FaraonRank[] = ['7', 'eso', 'kral', '10', '9', '8', 'dolnik', 'hornik']
  let pick: FaraonCard[] | null = null
  for (const rank of preference) {
    const group = byRank.get(rank)
    if (!group) continue
    if (rank === 'dolnik') {
      const nonGreen = group.filter((c) => !isGreenDolnik(c))
      if (nonGreen.length > 0) {
        pick = nonGreen
        break
      }
      // Len zelený dolník: použije ho, len keď nemá horníka.
      if (!byRank.has('hornik')) {
        pick = group
        break
      }
      continue
    }
    pick = group
    break
  }
  if (!pick) pick = playable.filter((c) => c.rank === playable[0].rank)
  let chosenSuit: FaraonSuit | null = null
  if (pick[0].rank === 'hornik') {
    // Zvolí farbu, ktorej má v ruke najviac (po položení horníkov).
    const rest = hand.filter((c) => c.rank !== 'hornik')
    const counts = new Map<FaraonSuit, number>()
    for (const c of rest) counts.set(c.suit, (counts.get(c.suit) ?? 0) + 1)
    chosenSuit = FARAON_SUITS.reduce((best, suit) =>
      (counts.get(suit) ?? 0) > (counts.get(best) ?? 0) ? suit : best,
    )
  }
  const r = playFaraonCards(s, botId, pick, chosenSuit)
  return { ...r, drewPenalty: 0 }
}
