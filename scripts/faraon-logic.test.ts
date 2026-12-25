// Jednotkové testy logiky Faraóna (25. 12. 2026, brožúra brozura-faraon).
// Spustenie: node scripts/faraon-logic.test.ts
// Testovacie mená sú vymyslené (Zz…), štatistiky sa testami nehýbu —
// test beží len nad čistou logikou, bez servera a databázy.
import {
  acceptFaraonPending,
  dealFaraonRound,
  drawFaraonCards,
  drawFaraonTurn,
  faraonBotTurn,
  faraonCardKey,
  faraonPlayable,
  isGreenDolnik,
  isRedSeven,
  makeFaraonDeck,
  playFaraonCards,
  removeFaraonPlayer,
  type FaraonCard,
  type FaraonRoundState,
} from '../supabase/functions/_shared/faraon-logic.ts'

let passed = 0
let failed = 0
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) {
    passed++
    console.log(`  ✓ ${name}`)
  } else {
    failed++
    console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`)
  }
}
function throws(name: string, fn: () => void): void {
  try {
    fn()
    check(name, false, 'nevyhodilo chybu')
  } catch {
    check(name, true)
  }
}
const C = (suit: FaraonCard['suit'], rank: FaraonCard['rank']): FaraonCard => ({ suit, rank })

function state(partial: Partial<FaraonRoundState>): FaraonRoundState {
  return {
    order: ['ZzAnna', 'ZzBoris', 'ZzCyril'],
    hands: { ZzAnna: [], ZzBoris: [], ZzCyril: [] },
    deck: [],
    pile: [C('srdce', '9')],
    activeSuit: 'srdce',
    turnId: 'ZzAnna',
    dealerId: 'ZzCyril',
    pending: null,
    finishedId: null,
    returnWindow: [],
    winnerId: null,
    startedAt: new Date().toISOString(),
    moves: [],
    moveSeq: 0,
    ...partial,
  }
}

console.log('Balíček a rozdanie')
const deck = makeFaraonDeck()
check('balíček má 32 kariet', deck.length === 32)
check('všetky karty unikátne', new Set(deck.map(faraonCardKey)).size === 32)
check(
  'farby a hodnoty podľa brožúry',
  deck.every((c) => ['srdce', 'gula', 'zalud', 'zelen'].includes(c.suit)) &&
    ['7', '8', '9', '10', 'dolnik', 'hornik', 'kral', 'eso'].every(
      (r) => deck.filter((c) => c.rank === r).length === 4,
    ),
)
const dealt = dealFaraonRound(['ZzAnna', 'ZzBoris', 'ZzCyril', 'ZzDana'], 'ZzBoris')
check('každý má 5 kariet', Object.values(dealt.hands).every((h) => h.length === 5))
check('kôpka má 1 kartu, balíček zvyšok', dealt.pile.length === 1 && dealt.deck.length === 32 - 20 - 1)
check('začína hráč po rozdávajúcom', dealt.turnId === 'ZzCyril')
check('platná farba = farba začiatočnej karty', dealt.activeSuit === dealt.pile[0].suit)
check('žiadny čakajúci účinok zo začiatočnej karty', dealt.pending === null)
const allDealt = [
  ...Object.values(dealt.hands).flat(),
  ...dealt.pile,
  ...dealt.deck,
]
check('rozdané karty sú unikátne a kompletné', new Set(allDealt.map(faraonCardKey)).size === 32)
// Začiatočná špeciálna karta nemá účinok:
const specialTop = dealFaraonRound(['ZzAnna', 'ZzBoris'], 'ZzAnna', [
  ...makeFaraonDeck().filter((c) => faraonCardKey(c) !== 'srdce:7'),
  C('srdce', '7'),
])
// deck.pop() berie z konca: posledná v poli je prvá rozdaná... vrchná kôpky
// je karta po rozdaní 5+5; overíme len to, že pending je vždy null.
check('začiatočná karta nikdy nespustí trest', specialTop.pending === null)

console.log('Prikladanie')
check('rovnaká farba ide', faraonPlayable(C('srdce', '8'), C('srdce', '9'), 'srdce'))
check('rovnaká hodnota ide', faraonPlayable(C('gula', '9'), C('srdce', '9'), 'srdce'))
check('iná farba aj hodnota nejde', !faraonPlayable(C('gula', '8'), C('srdce', '9'), 'srdce'))
check('horník ide na čokoľvek', faraonPlayable(C('zelen', 'hornik'), C('srdce', '9'), 'srdce'))
check('po horníkovi platí zvolená farba', faraonPlayable(C('gula', '8'), C('zelen', 'hornik'), 'gula'))
check('po horníkovi stará farba neplatí', !faraonPlayable(C('zelen', '8'), C('zelen', 'hornik'), 'gula'))

{
  const s = state({ hands: { ZzAnna: [C('gula', '8'), C('srdce', '10')], ZzBoris: [C('gula', '9')], ZzCyril: [C('zelen', '9')] } })
  throws('nehrateľná karta sa odmietne', () => playFaraonCards(s, 'ZzAnna', [C('gula', '8')]))
  throws('hráč mimo ťahu nemôže hrať', () => playFaraonCards(s, 'ZzBoris', [C('gula', '9')]))
  throws('karta, ktorú hráč nemá, sa odmietne', () => playFaraonCards(s, 'ZzAnna', [C('srdce', '8')]))
  playFaraonCards(s, 'ZzAnna', [C('srdce', '10')])
  check('po ťahu hrá ďalší', s.turnId === 'ZzBoris' && s.pile[s.pile.length - 1].rank === '10')
}
{
  // Viac kariet rovnakej hodnoty naraz; rôzne hodnoty naraz nie.
  const s = state({ hands: { ZzAnna: [C('srdce', '9'), C('gula', '9'), C('zelen', '8')], ZzBoris: [C('gula', '10')], ZzCyril: [C('zelen', '10')] } })
  throws('rôzne hodnoty naraz nejdú', () => playFaraonCards(s, 'ZzAnna', [C('srdce', '9'), C('zelen', '8')]))
  playFaraonCards(s, 'ZzAnna', [C('srdce', '9'), C('gula', '9')])
  check('dve deviny naraz prejdú, vrchná je posledná', s.hands.ZzAnna.length === 1 && s.activeSuit === 'gula')
}
{
  // Daniel 25. 12.: dve deviatky (srdcová + žaluďová) na žaluďového
  // kráľa — stačí, že jedna sedí farbou, druhá sa prikladá hodnotou.
  const s = state({
    hands: { ZzAnna: [C('srdce', '9'), C('zalud', '9'), C('gula', '8')], ZzBoris: [C('gula', '10')], ZzCyril: [C('zelen', '10')] },
    pile: [C('zalud', 'kral')],
    activeSuit: 'zalud',
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', '9'), C('zalud', '9')])
  check('dve deviatky na žaluďového kráľa prejdú, hoci prvá farbou nesedí', s.hands.ZzAnna.length === 1 && s.turnId === 'ZzBoris')
  const s2 = state({
    hands: { ZzAnna: [C('srdce', '9'), C('gula', '9'), C('gula', '8')], ZzBoris: [C('gula', '10')], ZzCyril: [C('zelen', '10')] },
    pile: [C('zalud', 'kral')],
    activeSuit: 'zalud',
  })
  throws('keď ani jedna karta nesedí farbou ani hodnotou, nejde to', () =>
    playFaraonCards(s2, 'ZzAnna', [C('srdce', '9'), C('gula', '9')]),
  )
  // Daniel 25. 12. večer: dve desiny (zeleň + žaluď) na žaluďovú osmu
  // musia prejsť v oboch poradiach označenia; sediaca žaluďová ide prvá,
  // vrchná ostane zeleňová desina a platí zeleň.
  for (const order of [
    [C('zelen', '10'), C('zalud', '10')],
    [C('zalud', '10'), C('zelen', '10')],
  ]) {
    const s3 = state({
      hands: { ZzAnna: [C('zelen', '10'), C('zalud', '10'), C('gula', '8')], ZzBoris: [C('gula', '9')], ZzCyril: [C('srdce', '9')] },
      pile: [C('zalud', '8')],
      activeSuit: 'zalud',
    })
    playFaraonCards(s3, 'ZzAnna', order)
    check(
      `dve desiny na žaluďovú osmu prejdú v poradí ${order[0].suit}+${order[1].suit}`,
      s3.hands.ZzAnna.length === 1 &&
        s3.pile[s3.pile.length - 2].suit === 'zalud' &&
        s3.pile[s3.pile.length - 1].suit === 'zelen' &&
        s3.activeSuit === 'zelen',
    )
  }
}
{
  // Horník: voľba farby povinná, okrem poslednej karty.
  const s = state({ hands: { ZzAnna: [C('zelen', 'hornik'), C('gula', '8')], ZzBoris: [C('gula', '10')], ZzCyril: [C('zelen', '10')] } })
  throws('horník bez voľby farby sa odmietne', () => playFaraonCards(s, 'ZzAnna', [C('zelen', 'hornik')]))
  const r = playFaraonCards(s, 'ZzAnna', [C('zelen', 'hornik')], 'gula')
  check('horník zmení platnú farbu', s.activeSuit === 'gula' && r.horniks === 1)
  const s2 = state({
    hands: { ZzAnna: [C('zelen', 'hornik')], ZzBoris: [C('gula', '10')], ZzCyril: [C('zelen', '10')] },
    deck: [C('srdce', '8')],
  })
  playFaraonCards(s2, 'ZzAnna', [C('zelen', 'hornik')])
  check(
    'posledná karta môže byť horník (bez voľby farby), hráč skončil a čaká na návrat',
    s2.finishedId === 'ZzAnna' && s2.winnerId === null && s2.returnWindow.length === 2,
  )
}

console.log('Sedma, reťaz a zelený dolník')
{
  const s = state({
    hands: {
      ZzAnna: [C('srdce', '7'), C('gula', '8')],
      ZzBoris: [C('zelen', '9'), C('zalud', '10')],
      ZzCyril: [C('zelen', '10')],
    },
    deck: [C('gula', 'kral'), C('zalud', 'kral'), C('zelen', 'kral'), C('srdce', 'kral')],
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', '7')])
  check('sedma: ďalší berie 3 a nehrá', s.pending?.kind === 'seven' && s.pending.count === 3 && s.turnId === 'ZzBoris')
  throws('na trest sa nedá položiť bežná karta', () => playFaraonCards(s, 'ZzBoris', [C('zelen', '9')]))
  throws('na trest sa nedá ťahať ako bežný ťah', () => drawFaraonTurn(s, 'ZzBoris'))
  const drew = acceptFaraonPending(s, 'ZzBoris')
  check('prijatý trest = 3 karty a ťah ide ďalej', drew === 3 && s.hands.ZzBoris.length === 5 && s.turnId === 'ZzCyril' && s.pending === null)
}
{
  // Reťaz: 3 → 6 → 9, viac sedmiel naraz sa sčítajú.
  const s = state({
    hands: {
      ZzAnna: [C('srdce', '7'), C('gula', '7'), C('gula', '8')],
      ZzBoris: [C('zelen', '7'), C('zalud', '10')],
      ZzCyril: [C('zalud', '9')],
    },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', '7'), C('gula', '7')])
  check('2 sedmy naraz = trest +6', s.pending?.count === 6)
  playFaraonCards(s, 'ZzBoris', [C('zelen', '7')])
  check('reťazenie sedmou zvýši trest na 9', s.pending?.count === 9 && s.turnId === 'ZzCyril')
}
{
  // Zelený dolník = obrana: trest padá, ďalší hrá normálne naň.
  const s = state({
    hands: {
      ZzAnna: [C('srdce', '7'), C('gula', '8')],
      ZzBoris: [C('zelen', 'dolnik'), C('zalud', '10')],
      ZzCyril: [C('zelen', '8'), C('srdce', '10')],
    },
  })
  check('zelený dolník sa pozná', isGreenDolnik(C('zelen', 'dolnik')) && !isGreenDolnik(C('srdce', 'dolnik')))
  playFaraonCards(s, 'ZzAnna', [C('srdce', '7')])
  const r = playFaraonCards(s, 'ZzBoris', [C('zelen', 'dolnik')])
  check('obrana zruší celý trest', r.defense && s.pending === null)
  check('po obrane hrá ďalší normálne na zeleného dolníka', s.turnId === 'ZzCyril' && s.activeSuit === 'zelen')
  playFaraonCards(s, 'ZzCyril', [C('zelen', '8')])
  check('na zeleného dolníka ide zeleň', s.turnId === 'ZzAnna')
  // Iný dolník obrana nie je.
  const s2 = state({
    hands: { ZzAnna: [C('srdce', '7'), C('gula', '8')], ZzBoris: [C('srdce', 'dolnik')], ZzCyril: [C('zelen', '8')] },
  })
  playFaraonCards(s2, 'ZzAnna', [C('srdce', '7')])
  throws('srdcový dolník nie je obrana', () => playFaraonCards(s2, 'ZzBoris', [C('srdce', 'dolnik')]))
}

console.log('Eso — každé zastaví iného hráča')
{
  const s = state({
    hands: {
      ZzAnna: [C('srdce', 'eso'), C('gula', '8')],
      ZzBoris: [C('zelen', '9')],
      ZzCyril: [C('zelen', '10')],
    },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', 'eso')])
  check('1 eso: stojí len ďalší hráč a hrá ten po ňom', s.pending === null && s.turnId === 'ZzCyril')
  check('1 eso: v logu stojí ZzBoris', s.moves.at(-1)?.skippedIds?.join(',') === 'ZzBoris')
}
{
  // Daniel: 2 esá = stoja dvaja hráči po mne, 3 esá = traja.
  const s = state({
    order: ['ZzAnna', 'ZzBoris', 'ZzCyril', 'ZzDana', 'ZzEmil'],
    hands: {
      ZzAnna: [C('srdce', 'eso'), C('gula', 'eso'), C('gula', '8')],
      ZzBoris: [C('zelen', 'eso'), C('zalud', '10')],
      ZzCyril: [C('zelen', '9')],
      ZzDana: [C('zelen', '10')],
      ZzEmil: [C('zalud', '9')],
    },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', 'eso'), C('gula', 'eso')])
  check('2 esá naraz: stoja dvaja hráči po hráčovi', s.moves.at(-1)?.skippedIds?.join(',') === 'ZzBoris,ZzCyril')
  check('2 esá naraz: hrá až štvrtý v poradí', s.turnId === 'ZzDana' && s.pending === null)
}
{
  const s = state({
    order: ['ZzAnna', 'ZzBoris', 'ZzCyril', 'ZzDana', 'ZzEmil'],
    hands: {
      ZzAnna: [C('srdce', 'eso'), C('gula', 'eso'), C('zelen', 'eso'), C('gula', '8')],
      ZzBoris: [C('zalud', '10')],
      ZzCyril: [C('zelen', '9')],
      ZzDana: [C('zelen', '10')],
      ZzEmil: [C('zalud', '9')],
    },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', 'eso'), C('gula', 'eso'), C('zelen', 'eso')])
  check('3 esá naraz: stoja traja hráči po hráčovi', s.moves.at(-1)?.skippedIds?.join(',') === 'ZzBoris,ZzCyril,ZzDana')
  check('3 esá naraz: hrá až piaty v poradí', s.turnId === 'ZzEmil')
}
{
  // Nikto nestojí viackrát: vo dvojici 2 esá zastavia súpera len raz.
  const s = state({
    order: ['ZzAnna', 'ZzBoris'],
    hands: { ZzAnna: [C('srdce', 'eso'), C('gula', 'eso'), C('gula', '8')], ZzBoris: [C('zelen', '9')] },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', 'eso'), C('gula', 'eso')])
  check('vo dvojici 2 esá: súper stojí len raz a hrá znova hráč s esami', s.moves.at(-1)?.skippedIds?.join(',') === 'ZzBoris' && s.turnId === 'ZzAnna')
}
{
  // V trojici 3 esá zastavia oboch ostatných len raz.
  const s = state({
    hands: {
      ZzAnna: [C('srdce', 'eso'), C('gula', 'eso'), C('zelen', 'eso'), C('gula', '8')],
      ZzBoris: [C('zalud', '10')],
      ZzCyril: [C('zelen', '9')],
    },
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', 'eso'), C('gula', 'eso'), C('zelen', 'eso')])
  check('v trojici 3 esá: nikto nestojí viackrát', s.moves.at(-1)?.skippedIds?.join(',') === 'ZzBoris,ZzCyril' && s.turnId === 'ZzAnna')
}

console.log('Ťahanie a premiešanie')
{
  const s = state({
    hands: { ZzAnna: [C('gula', '8')], ZzBoris: [C('zelen', '9')], ZzCyril: [C('zelen', '10')] },
    deck: [C('srdce', '8')],
  })
  const drawn = drawFaraonTurn(s, 'ZzAnna')
  check('potiahne 1 kartu a ťah končí', drawn.length === 1 && s.hands.ZzAnna.length === 2 && s.turnId === 'ZzBoris')
  throws('potiahnutú kartu hneď položiť nesmie (už nie je na ťahu)', () =>
    playFaraonCards(s, 'ZzAnna', [C('srdce', '8')]),
  )
}
{
  // Keď dôjde balíček, odhodené okrem vrchnej sa premiešajú.
  const s = state({
    deck: [],
    pile: [C('gula', '8'), C('zalud', '9'), C('zelen', '10'), C('srdce', '9')],
  })
  const drawn = drawFaraonCards(s, 3)
  check('premiešanie odhodených doplní balíček', drawn.length === 3)
  check('vrchná karta kôpky ostáva', s.pile.length === 1 && faraonCardKey(s.pile[0]) === 'srdce:9')
  const s2 = state({ deck: [], pile: [C('srdce', '9')] })
  check('keď už nie je čo ťahať, vráti menej', drawFaraonCards(s2, 3).length === 0)
}

console.log('Koniec kola a odchod hráča')
{
  // Posledná sedma: trest platí a skončená hráčka čaká na návrat;
  // keď okno prejde bez červenej sedmy, vyhráva kolo.
  const s = state({
    hands: { ZzAnna: [C('gula', '7')], ZzBoris: [C('zelen', '9')], ZzCyril: [C('zelen', '10')] },
    pile: [C('gula', '9')],
    activeSuit: 'gula',
    deck: [C('srdce', '8'), C('srdce', '10'), C('zalud', '8'), C('zalud', '10')],
  })
  playFaraonCards(s, 'ZzAnna', [C('gula', '7')])
  check(
    'posledná karta môže byť sedma, trest platí a hráč čaká na návrat',
    s.finishedId === 'ZzAnna' && s.pending?.count === 3 && s.turnId === 'ZzBoris',
  )
  acceptFaraonPending(s, 'ZzBoris')
  check('po prijatí trestu okno ešte beží', s.winnerId === null && s.turnId === 'ZzCyril')
  drawFaraonTurn(s, 'ZzCyril')
  check('keď okno prejde bez červenej sedmy, skončený vyhráva kolo', s.winnerId === 'ZzAnna')
  throws('po konci kola sa už nehrá', () => playFaraonCards(s, 'ZzBoris', [C('zelen', '9')]))
}

console.log('Červená sedma vracia do hry')
{
  check('červená sedma je srdcová sedma', isRedSeven(C('srdce', '7')) && !isRedSeven(C('gula', '7')))
  // Anna skončí, Boris ju červenou sedmou vráti (ide na čokoľvek),
  // Anna si berie 3 karty a hrá sa ďalej.
  const s = state({
    hands: {
      ZzAnna: [C('srdce', '9')],
      ZzBoris: [C('srdce', '7'), C('gula', '8')],
      ZzCyril: [C('zelen', '10'), C('zalud', '8')],
    },
    deck: [C('gula', 'kral'), C('zalud', 'kral'), C('zelen', 'kral'), C('srdce', 'kral')],
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', '9')])
  check('skončená hráčka čaká, hrá ďalší', s.finishedId === 'ZzAnna' && s.turnId === 'ZzBoris')
  const r = playFaraonCards(s, 'ZzBoris', [C('srdce', '7')])
  check('červená sedma vrátila Annu do hry', r.returnedId === 'ZzAnna' && s.finishedId === null)
  check('vrátená hráčka si vzala 3 karty', s.hands.ZzAnna.length === 3)
  check('po návrate hrá ďalší bez trestu', s.turnId === 'ZzCyril' && s.pending === null)
  check('ťah návratu je v logu', s.moves[s.moves.length - 1].kind === 'return')
}
{
  // Červená sedma bez skončeného hráča je obyčajná sedma (musí sedieť).
  const s = state({
    hands: { ZzAnna: [C('srdce', '7'), C('gula', '8')], ZzBoris: [C('zelen', '9')], ZzCyril: [C('zelen', '10')] },
    pile: [C('zelen', '9')],
    activeSuit: 'zelen',
  })
  throws('červená sedma bez návratu nejde na čokoľvek', () =>
    playFaraonCards(s, 'ZzAnna', [C('srdce', '7')]),
  )
}
{
  // Návrat aj cez čakajúci trest: Anna skončí sedmou, Boris namiesto
  // reťaze/trestu vráti Annu červenou sedmou.
  const s = state({
    hands: {
      ZzAnna: [C('gula', '7')],
      ZzBoris: [C('srdce', '7'), C('zalud', '8')],
      ZzCyril: [C('zelen', '10')],
    },
    pile: [C('gula', '9')],
    activeSuit: 'gula',
    deck: [C('gula', 'kral'), C('zalud', 'kral'), C('zelen', 'kral')],
  })
  playFaraonCards(s, 'ZzAnna', [C('gula', '7')])
  const r = playFaraonCards(s, 'ZzBoris', [C('srdce', '7')])
  check(
    'návrat červenou sedmou ruší čakajúci trest',
    r.returnedId === 'ZzAnna' && s.pending === null && s.hands.ZzAnna.length === 3,
  )
}
{
  // Vo dvojici: súper má jeden ťah na návrat, inak skončený vyhráva.
  const s = state({
    order: ['ZzAnna', 'ZzBoris'],
    hands: { ZzAnna: [C('srdce', '9')], ZzBoris: [C('gula', '8')] },
    deck: [C('zalud', '8')],
  })
  playFaraonCards(s, 'ZzAnna', [C('srdce', '9')])
  drawFaraonTurn(s, 'ZzBoris')
  check('vo dvojici po ťahu bez návratu vyhráva skončená', s.winnerId === 'ZzAnna')
}
{
  // Bot vráti skončeného človeka červenou sedmou.
  const s = state({
    order: ['ZzClovek', 'bot1', 'bot2'],
    turnId: 'ZzClovek',
    dealerId: 'bot2',
    hands: {
      ZzClovek: [C('srdce', '9')],
      bot1: [C('srdce', '7'), C('gula', '8')],
      bot2: [C('zelen', '10')],
    },
    deck: [C('gula', 'kral'), C('zalud', 'kral'), C('zelen', 'kral')],
  })
  playFaraonCards(s, 'ZzClovek', [C('srdce', '9')])
  const r = faraonBotTurn(s, 'bot1')
  check('bot vrátil človeka červenou sedmou', r.returnedId === 'ZzClovek' && s.hands.ZzClovek.length === 3)
}
{
  const s = state({
    hands: { ZzAnna: [C('gula', '8')], ZzBoris: [C('zelen', '9'), C('zalud', '10')], ZzCyril: [C('zelen', '10')] },
    pending: { kind: 'seven', count: 3 },
    turnId: 'ZzBoris',
  })
  removeFaraonPlayer(s, 'ZzBoris')
  check('odchod: karty vyradené, hra beží ďalej', !s.order.includes('ZzBoris') && s.hands.ZzBoris === undefined)
  check('odchod hráča na ťahu: trest zanikne, hrá ďalší', s.pending === null && s.turnId === 'ZzCyril')
  removeFaraonPlayer(s, 'ZzCyril')
  check('keď ostane jediný hráč, vyhráva kolo', s.winnerId === 'ZzAnna')
}

console.log('Boti (sólo proti 3 botom appky)')
{
  // Celé sólo kolo: človek hrá jednoducho (prvá hrateľná / ťahá),
  // boti cez faraonBotTurn — kolo musí skončiť víťazom.
  let finished = 0
  for (let game = 0; game < 30; game++) {
    const s = dealFaraonRound(['ZzClovek', 'bot1', 'bot2', 'bot3'], 'ZzClovek')
    let steps = 0
    while (!s.winnerId && steps < 5000) {
      steps++
      const turn = s.turnId
      if (turn.startsWith('bot')) {
        faraonBotTurn(s, turn)
      } else if (s.pending) {
        const answers = s.hands[turn].filter(
          (c) =>
            (s.pending!.kind === 'seven' && (c.rank === '7' || isGreenDolnik(c))) ||
            (s.pending!.kind === 'eso' && c.rank === 'eso'),
        )
        if (answers.length) playFaraonCards(s, turn, answers.filter((c) => c.rank === answers[0].rank))
        else acceptFaraonPending(s, turn)
      } else {
        const top = s.pile[s.pile.length - 1]
        const playable = s.hands[turn].filter((c) => faraonPlayable(c, top, s.activeSuit))
        if (playable.length) {
          const group = playable.filter((c) => c.rank === playable[0].rank)
          playFaraonCards(s, turn, group, group[0].rank === 'hornik' ? 'srdce' : null)
        } else {
          drawFaraonTurn(s, turn)
        }
      }
      // Invariant: karty sa nestratia ani nezdvojnásobia.
      const total = Object.values(s.hands).flat().length + s.deck.length + s.pile.length
      if (total !== 32) throw new Error(`počet kariet ${total} != 32`)
    }
    if (s.winnerId) finished++
  }
  check('30 sólo kôl proti botom sa dohrá do víťaza', finished === 30, `dohraných ${finished}/30`)
}

console.log(`\nVýsledok: ${passed} prešlo, ${failed} zlyhalo`)
if (failed > 0) process.exit(1)
