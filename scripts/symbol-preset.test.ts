// Jednotkové testy presetu Horúceho symbolu (26. 12. 2026).
// Spustenie: node scripts/symbol-preset.test.ts
// Čistá logika bez servera a databázy — preset vybraný pri vytvorení
// hry sa musí do lobby preniesť presne tak, ako keby ho hostiteľ
// klikol až v lobby (applySymbolPreset používa createGame aj
// updateSymbolSettings).
import {
  applySymbolPreset,
  emptySymbolState,
  isSymbolPreset,
} from '../supabase/functions/_shared/symbol-logic.ts'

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

console.log('Preset Horúceho symbolu')
const rychla = applySymbolPreset(emptySymbolState(), 'rychla')
check('rýchla: preset + 3 kolá', rychla.preset === 'rychla' && rychla.totalRounds === 3)
check(
  'rýchla: len bomba zo špeciálov',
  rychla.toggles.bomb && !rychla.toggles.golden && !rychla.toggles.joker && !rychla.toggles.freeze,
)

const klasika = applySymbolPreset(emptySymbolState(), 'klasika')
check('klasika: preset + 5 kôl', klasika.preset === 'klasika' && klasika.totalRounds === 5)
check(
  'klasika: zlatý + žolík + bomba, bez mrazu',
  klasika.toggles.golden && klasika.toggles.joker && klasika.toggles.bomb && !klasika.toggles.freeze,
)

const chaos = applySymbolPreset(emptySymbolState(), 'chaos')
check('chaos: preset + 5 kôl', chaos.preset === 'chaos' && chaos.totalRounds === 5)
check(
  'chaos: všetky špeciály vrátane mrazu',
  chaos.toggles.golden && chaos.toggles.joker && chaos.toggles.bomb && chaos.toggles.freeze,
)

// Prepnutie presetu v lobby prepíše kolá aj prepínače bez zvyškov.
const switched = applySymbolPreset(applySymbolPreset(emptySymbolState(), 'chaos'), 'rychla')
check(
  'chaos → rýchla: žiadne zvyšky chaosu',
  switched.preset === 'rychla' && switched.totalRounds === 3 && !switched.toggles.freeze && !switched.toggles.golden,
)

// Predvolený stav lobby = Klasika vrátane prepínačov (mráz len v chaose).
const fresh = emptySymbolState()
check(
  'prázdny stav sedí s presetom klasika',
  fresh.preset === 'klasika' &&
    fresh.totalRounds === klasika.totalRounds &&
    JSON.stringify(fresh.toggles) === JSON.stringify(klasika.toggles),
)

// Validácia vstupu z API: neplatný preset nesmie spadnúť do chaosu.
check('isSymbolPreset: platné hodnoty', isSymbolPreset('rychla') && isSymbolPreset('klasika') && isSymbolPreset('chaos'))
check(
  'isSymbolPreset: neplatné hodnoty',
  !isSymbolPreset('dlhy-vecer') && !isSymbolPreset(15) && !isSymbolPreset(null) && !isSymbolPreset(undefined),
)

console.log(`\n${passed} prešlo, ${failed} zlyhalo`)
if (failed > 0) process.exit(1)
