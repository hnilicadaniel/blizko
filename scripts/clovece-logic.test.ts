// Jednotkové testy logiky Človeče (31. 12. 2026, brožúra 35/35).
// Spustenie: node scripts/clovece-logic.test.ts
// Vymyslené mená Zz…, len čistá logika — štatistiky sa nehýbu.
import {
  cloveceBotChoose,
  cloveceCurrentId,
  cloveceLegalMoves,
  cloveceMove,
  cloveceRoll,
  cloveceStart,
  cloveceTarget,
  emptyCloveceState,
} from '../supabase/functions/_shared/clovece-logic.ts'

let passed = 0
let failed = 0
function check(name: string, cond: boolean, detail = ''): void {
  if (cond) { passed++; console.log(`  ✓ ${name}`) }
  else { failed++; console.log(`  ✗ ${name}${detail ? ` — ${detail}` : ''}`) }
}

console.log('Doska podľa počtu hráčov')
for (const [humans, track] of [[2, 40], [3, 40], [4, 40], [5, 60], [6, 60]] as const) {
  const s = emptyCloveceState()
  cloveceStart(s, Array.from({ length: humans }, (_, i) => `ZzHrac${i}`))
  check(`${humans} hráči = ${track} políčok`, s.track === track && s.order.length === humans)
}
const solo = emptyCloveceState()
solo.botCount = 3
cloveceStart(solo, ['ZzSolo'])
check('sólo + 3 boti = 4 hráči, 40 políčok', solo.order.length === 4 && solo.track === 40 && solo.botIds.length === 3)
const party = emptyCloveceState()
party.botCount = 5
cloveceStart(party, ['ZzA', 'ZzB'])
check('v partii sa boti nedopĺňajú', party.botIds.length === 0 && party.order.length === 2)
const spec = emptyCloveceState()
spec.spectatorIds = ['ZzDivak']
cloveceStart(spec, ['ZzA', 'ZzB', 'ZzDivak'])
check('divák nehrá, len pozerá', !spec.order.includes('ZzDivak') && spec.order.length === 2)

console.log('Šestka, nasadenie, tri pokusy')
const s = emptyCloveceState()
cloveceStart(s, ['ZzA', 'ZzB', 'ZzC', 'ZzD'])
check('tri pokusy na šestku doma', s.attemptsLeft === 3)
cloveceRoll(s, 2)
check('nešestka doma: ostáva na ťahu, pokus ubudol', cloveceCurrentId(s) === 'ZzA' && s.attemptsLeft === 2 && s.dice === null)
cloveceRoll(s, 4)
cloveceRoll(s, 3)
check('po troch pokusoch ide ďalší', cloveceCurrentId(s) === 'ZzB')
cloveceRoll(s, 6)
check('šestka: nasadenie je legal ťah', s.dice === 6 && cloveceLegalMoves(s, 'ZzB', 6).length === 4)
cloveceMove(s, 0)
check('figúrka nasadená, hod navyše', s.pawns.ZzB[0] === 0 && cloveceCurrentId(s) === 'ZzB' && s.dice === null)
cloveceRoll(s, 5)
cloveceMove(s, 0)
check('po nešestke ide ďalší', s.pawns.ZzB[0] === 5 && cloveceCurrentId(s) === 'ZzC')

console.log('Vyhadzovanie a domček súpera')
const cap = emptyCloveceState()
cloveceStart(cap, ['ZzA', 'ZzB'])
cap.pawns.ZzA = [5, -1, -1, -1]
cap.pawns.ZzB = [35, -1, -1, -1] // abs: A 5, B (10+35)%40=5 — rovnaké políčko
cap.currentIdx = 0
cap.attemptsLeft = 1
cloveceRoll(cap, 1)
cloveceMove(cap, 0)
check('stúpenie vedľa nevyhodí', cap.pawns.ZzB[0] === 35)
cap.pawns.ZzA[0] = 4
cap.currentIdx = 0
cloveceRoll(cap, 1)
const capMove = cloveceLegalMoves(cap, 'ZzA', 1)[0]
check('ťah na súpera je vyhodenie', capMove.captures === 'ZzB')
cloveceMove(cap, 0)
check('súper ide domov', cap.pawns.ZzB[0] === -1)
// Na domček súpera sa nestáva: ťah končiaci na B štarte (abs 10)
// nie je dovolený, ani keď tam B figúrka nestojí.
const safe = emptyCloveceState()
cloveceStart(safe, ['ZzA', 'ZzB'])
safe.pawns.ZzA = [9, 20, -1, -1]
safe.pawns.ZzB = [0, -1, -1, -1] // B na svojom štarte abs 10
safe.currentIdx = 0
check('na domček súpera sa nestáva', cloveceLegalMoves(safe, 'ZzA', 1).every((m) => m.pawn !== 0))
check('iná figúrka ťahať smie (cez domček sa prechádza)', cloveceLegalMoves(safe, 'ZzA', 2).some((m) => m.pawn === 0 && m.to === 11))
safe.pawns.ZzB = [-1, -1, -1, -1]
check('ani na prázdny súperov štart sa nestáva', cloveceLegalMoves(safe, 'ZzA', 1).every((m) => m.pawn !== 0))
check('vlastný štart je dovolený (nasadenie šestkou)',
  cloveceLegalMoves(safe, 'ZzB', 6).length === 4)

console.log('Blokáda vlastných figúrok')
const block = emptyCloveceState()
cloveceStart(block, ['ZzA', 'ZzB'])
block.pawns.ZzA = [4, 6, -1, -1]
block.currentIdx = 0
check('na vlastnú figúrku sa nedá stúpiť', cloveceLegalMoves(block, 'ZzA', 2).every((m) => m.pawn !== 0))
check('cez vlastnú figúrku sa nedá prejsť', cloveceLegalMoves(block, 'ZzA', 3).every((m) => m.pawn !== 0))
check('iná figúrka ťahať smie', cloveceLegalMoves(block, 'ZzA', 3).some((m) => m.pawn === 1))

console.log('Odraz od konca cieľa a výhra')
const bounce = emptyCloveceState()
cloveceStart(bounce, ['ZzA', 'ZzB', 'ZzC', 'ZzD'])
check('prehodenie cieľa = odraz naspäť', cloveceTarget(bounce, 42, 4) === 40, String(cloveceTarget(bounce, 42, 4)))
check('presný koniec cieľa platí', cloveceTarget(bounce, 40, 3) === 43)
bounce.pawns.ZzA = [40, 41, 42, 39]
bounce.currentIdx = 0
cloveceRoll(bounce, 4)
cloveceMove(bounce, 3)
check('všetky 4 v cieli = 1. miesto, dohráva sa ďalej',
  bounce.placements[0] === 'ZzA' && bounce.phase === 'playing' && cloveceCurrentId(bounce) === 'ZzB')
bounce.pawns.ZzB = [40, 41, 42, 39]
bounce.currentIdx = 1
cloveceRoll(bounce, 4)
cloveceMove(bounce, 3)
check('2. miesto určené, hra pokračuje o 3.', bounce.placements[1] === 'ZzB' && bounce.phase === 'playing')
bounce.pawns.ZzC = [40, 41, 42, 39]
bounce.currentIdx = 2
cloveceRoll(bounce, 4)
cloveceMove(bounce, 3)
check('3. miesto = finále', bounce.placements[2] === 'ZzC' && bounce.phase === 'finished' && bounce.winnerIds[0] === 'ZzA')

console.log('Bot')
const bot = emptyCloveceState()
bot.botCount = 1
cloveceStart(bot, ['ZzSolo'])
bot.currentIdx = 1
check('bot na šestku nasadí', cloveceBotChoose(bot, 'bot:1', 6) === 0)
bot.pawns['bot:1'] = [5, -1, -1, -1]
bot.pawns.ZzSolo = [15, -1, -1, -1]
check('bot vyhodí, keď môže', cloveceBotChoose(bot, 'bot:1', 1) === 0)

console.log(`\nČloveče logika: ${passed} ✓, ${failed} ✗`)
if (failed > 0) process.exit(1)
