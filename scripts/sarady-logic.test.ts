// Jednotkové testy logiky Šarad (31. 12. 2026, brožúra 38/38).
// Spustenie: node scripts/sarady-logic.test.ts
// Testovacie mená sú vymyslené (Zz…), štatistiky sa testami nehýbu —
// test beží len nad čistou logikou a bankou, bez servera a databázy.
import {
  emptySaradyState,
  saradyBestPerformers,
  saradyCanGuess,
  saradyChoose,
  saradyConfirmGuess,
  saradyNextTurn,
  saradyPerformerId,
  saradyRemovePlayer,
  saradySkip,
  saradyStart,
  saradyTimeout,
} from '../supabase/functions/_shared/sarady-logic.ts'
import { SARADY_WORDS } from '../supabase/functions/_shared/data/saradyWords.ts'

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

console.log('Banka')
check('banka má aspoň 1000 slov/fráz', SARADY_WORDS.length >= 1000, String(SARADY_WORDS.length))
for (const cat of ['zvierata', 'povolania', 'filmy', 'jedla', 'sporty', 'krcmove', 'prislovia']) {
  const inCat = SARADY_WORDS.filter((w) => w.category === cat)
  check(
    `kategória ${cat} má všetky obtiažnosti`,
    inCat.length >= 40 && [1, 2, 3].every((d) => inCat.some((w) => w.difficulty === d)),
    `${inCat.length}`,
  )
}
check(
  'rodinný režim má dosť slov bez alkoholu',
  SARADY_WORDS.filter((w) => !w.adult).length >= 1000 &&
    !SARADY_WORDS.some((w) => !w.adult && w.word === 'pivo'),
)
check('žiadne duplicity v kategórii', (() => {
  const seen = new Set<string>()
  for (const w of SARADY_WORDS) {
    const k = `${w.category}:${w.word.toLowerCase()}`
    if (seen.has(k)) return false
    seen.add(k)
  }
  return true
})())

const ids = ['ZzAnna', 'ZzBoris', 'ZzCyril', 'ZzDana']

console.log('Tímy: štart, výber, body')
const s = emptySaradyState()
saradyStart(s, ids)
check('fáza picking, predvádza prvý v poradí', s.phase === 'picking' && saradyPerformerId(s) === 'ZzAnna')
check('tímy striedavo 2+2', s.teamOf.ZzAnna === 0 && s.teamOf.ZzBoris === 1 && s.teamOf.ZzCyril === 0 && s.teamOf.ZzDana === 1)
check('tri karty, každý spôsob raz, body 1/2/3', (() => {
  const c = s.choices ?? []
  return c.length === 3 &&
    new Set(c.map((x) => x.method)).size === 3 &&
    c.map((x) => x.points).join(',') === '1,2,3'
})())
check('v tímoch háda len tím predvádzajúceho',
  saradyCanGuess(s, 'ZzCyril') && !saradyCanGuess(s, 'ZzBoris') && !saradyCanGuess(s, 'ZzAnna'))
saradyChoose(s, 2)
check('po výbere performing a časomiera ~60 s',
  s.phase === 'performing' && !!s.endsAt &&
  Math.abs(Date.parse(s.endsAt) - Date.now() - 60000) < 2000)
const wordBeforeSkip = s.current!.word
saradySkip(s)
check('preskok bez trestu: nové slovo, tie isté body, čas beží',
  s.current!.word !== wordBeforeSkip && s.current!.points === 3 && s.phase === 'performing')
let threw = false
try { saradyConfirmGuess(s, 'ZzBoris') } catch { threw = true }
check('súperný tím potvrdiť nejde', threw)
const pts = saradyConfirmGuess(s, 'ZzCyril')
check('body hádajúcemu aj predvádzajúcemu + tímu',
  pts.ZzCyril === 3 && pts.ZzAnna === 3 && s.teamScores[0] === 3 && s.phase === 'reveal')
check('štatistiky ťahu', s.stats.ZzCyril.guessed === 1 && s.stats.ZzAnna.success === 1)
check('ďalší ťah: predvádza ďalší v poradí',
  saradyNextTurn(s) === false && saradyPerformerId(s) === 'ZzBoris' && s.phase === 'picking')

console.log('Každý sám + cieľové skóre')
const solo = emptySaradyState()
solo.playMode = 'solo'
solo.lengthMode = 'target'
solo.targetScore = 10
saradyStart(solo, ids.slice(0, 3))
solo.scores.ZzAnna = 8
saradyChoose(solo, 2)
saradyConfirmGuess(solo, 'ZzBoris')
check('sólo: body obom, bez tímov', solo.scores.ZzAnna === 11 && solo.scores.ZzBoris === 3 && solo.teamScores[0] === 0)
check('cieľ dosiahnutý = finále', saradyNextTurn(solo) === true && solo.phase === 'finished' && solo.winnerIds.join() === 'ZzAnna')

console.log('Počet kôl: všetci rovnako vystriedaní')
const rounds = emptySaradyState()
rounds.playMode = 'solo'
rounds.lengthMode = 'rounds'
rounds.totalRounds = 1
saradyStart(rounds, ids.slice(0, 3))
for (let turn = 0; turn < 3; turn++) {
  saradyChoose(rounds, 0)
  const performer = saradyPerformerId(rounds)!
  const guesser = rounds.order.find((id) => saradyCanGuess(rounds, id))!
  check(`ťah ${turn + 1}: predvádza ${performer}`, !!guesser)
  saradyConfirmGuess(rounds, guesser)
  const done = saradyNextTurn(rounds)
  check(`ťah ${turn + 1}: ${turn < 2 ? 'hra pokračuje' : 'finále po všetkých'}`, done === (turn === 2))
}
check('každý predvádzal raz', rounds.order.every((id) => rounds.stats[id].performed === 1))
check('najlepší predvádzajúci existuje', saradyBestPerformers(rounds).length >= 1)

console.log('Timeout a odchod hráča')
const t = emptySaradyState()
saradyStart(t, ids)
saradyChoose(t, 1)
t.endsAt = new Date(Date.now() - 1000).toISOString()
check('po 60 s ťah končí bez bodov', saradyTimeout(t) && t.phase === 'reveal' && t.lastResult?.guessed === false && t.teamScores[0] === 0)
const leave = emptySaradyState()
saradyStart(leave, ids)
saradyChoose(leave, 0)
saradyRemovePlayer(leave, 'ZzAnna')
check('odchod predvádzajúceho: vyberá ďalší', saradyPerformerId(leave) === 'ZzBoris' && leave.phase === 'picking' && leave.order.length === 3)

console.log('Rodinný režim a kategórie')
const fam = emptySaradyState()
fam.playMode = 'solo'
fam.familyMode = true
fam.categories = ['krcmove']
saradyStart(fam, ids.slice(0, 3))
check('len zapnutá kategória, bez alkoholových fráz',
  (fam.choices ?? []).every((c) => c.category === 'krcmove') &&
  !(fam.choices ?? []).some((c) => c.word.toLowerCase().includes('piv')))

console.log(`\nŠarády logika: ${passed} ✓, ${failed} ✗`)
if (failed > 0) process.exit(1)
