// Jednotkové testy serverového Prípadu večera (26. 12. 2026):
// PIN token, redakcia prípadu bez riešenia, nápovedy, hodnotenie.
// Spustenie: node scripts/pripad-server.test.ts
// Beží len nad čistou logikou s vymysleným testovacím PIN-om,
// bez servera, databázy a štatistík.

// pripad-pin.ts číta secrety z Deno.env — v node ich nahradí stub.
// PIN aj podpisový secret sú vymyslené testovacie hodnoty; podpisový
// secret je oddelený od PIN-u (token sa PIN-om podpísať nedá).
const TEST_ENV: Record<string, string> = {
  PRIPAD_PIN: '1234',
  PRIPAD_SIGNING_SECRET: 'test-pripad-signing-secret',
  MAINTENANCE_PIN: '5678',
  MAINTENANCE_SIGNING_SECRET: 'test-maintenance-signing-secret',
}
;(globalThis as { Deno?: unknown }).Deno = {
  env: { get: (k: string) => TEST_ENV[k] },
}

const { pripadVerifyPin, assertPripadToken } =
  await import('../supabase/functions/_shared/pripad-pin.ts')
const { maintenanceVerifyPin, maintenanceTokenValid, maintenanceActive } =
  await import('../supabase/functions/_shared/maintenance-pin.ts')
const { pripadListCases, pripadGetCase, pripadHint, pripadJudge, pripadExpertAction } =
  await import('../supabase/functions/_shared/pripad.ts')
const { PRIPAD_CASES_BASE, CASE_EXTRA_BASE } =
  await import('../supabase/functions/_shared/data/pripadCasesBase.ts')
const { PRIPAD_CASES_11_50, PRIPAD_EXTRA_11_50 } =
  await import('../supabase/functions/_shared/data/pripadCasesExtra.ts')

const CASES = [...PRIPAD_CASES_BASE, ...PRIPAD_CASES_11_50] as typeof PRIPAD_CASES_BASE
const EXTRA = [...CASE_EXTRA_BASE, ...PRIPAD_EXTRA_11_50] as typeof CASE_EXTRA_BASE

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
async function throws(name: string, fn: () => Promise<unknown>, part = ''): Promise<void> {
  try {
    await fn()
    check(name, false, 'nevyhodilo chybu')
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e)
    check(name, !part || msg.includes(part), msg)
  }
}

console.log('Dáta prípadov')
check('50 prípadov a 50 doplnkov', CASES.length === 50 && EXTRA.length === 50,
  `${CASES.length}/${EXTRA.length}`)
check('každý prípad: 4 podozriví, 8 dôkazov, 4 výpovede, 4 followups',
  CASES.every((c, i) => c.suspects.length === 4 && c.evidence.length === 8 &&
    c.statements.length === 4 && EXTRA[i].followups.length === 4))
check('riešenie je vždy medzi možnosťami, lie/key v rozsahu',
  CASES.every((c, i) => c.methods.includes(c.method) && c.motives.includes(c.motive) &&
    c.places.includes(c.place) && c.times.includes(c.time) &&
    c.culprit >= 0 && c.culprit < 4 && EXTRA[i].lie >= 0 && EXTRA[i].lie < 4 &&
    EXTRA[i].key.every((k) => k >= 0 && k < 8)))

console.log('PIN token')
await throws('nesprávny PIN neprejde', () => pripadVerifyPin('9999'), 'Nesprávny PIN')
await throws('prázdny PIN neprejde', () => pripadVerifyPin(''), 'Nesprávny PIN')
const { token } = await pripadVerifyPin('1234')
const [expRaw, sig] = token.split('.')
check('token má tvar expiry.podpis', /^\d+$/.test(expRaw) && sig.length > 20, token)
const ttlH = (Number(expRaw) - Date.now()) / 3600_000
check('platnosť tokenu je ~12 h', ttlH > 11.9 && ttlH <= 12, `${ttlH} h`)
await throws('bez tokenu zoznam neprejde', () => pripadListCases(''), 'vypršal')
await throws('falošný token neprejde', () => pripadListCases(`${expRaw}.AAAA`), 'vypršal')
// Expirovaný, ale správne podpísaný token (podpisovým secretom).
async function testSign(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  return btoa(String.fromCharCode(...new Uint8Array(
    await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))))
    .replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
}
const past = Date.now() - 1000
const pastSig = await testSign(TEST_ENV.PRIPAD_SIGNING_SECRET, `blizko-pripad:${past}`)
await throws('expirovaný token neprejde', () => pripadListCases(`${past}.${pastSig}`), 'vypršal')
// Token podpísaný samotným PIN-om (starý spôsob) už nesmie prejsť —
// inak by z jedného tokenu šiel offline nájsť PIN.
const future = Date.now() + 3600_000
const pinSig = await testSign('1234', `blizko-pripad:${future}`)
await throws('token podpísaný PIN-om neprejde', () => pripadListCases(`${future}.${pinSig}`), 'vypršal')
// Zmena PIN-u platný token nezneplatní (podpis je oddelený secret),
// ale starý PIN už neoverí.
TEST_ENV.PRIPAD_PIN = '9876'
await assertPripadToken(token)
check('token platí aj po zmene PIN-u', true)
await throws('starý PIN po zmene neprejde', () => pripadVerifyPin('1234'), 'Nesprávny PIN')
TEST_ENV.PRIPAD_PIN = '1234'

console.log('PIN údržby')
check('údržba je aktívna s nastaveným PIN-om', maintenanceActive())
await throws('nesprávny PIN údržby neprejde', () => maintenanceVerifyPin('0000'), 'Nesprávny PIN')
const maint = await maintenanceVerifyPin('5678')
check('token údržby platí', await maintenanceTokenValid(maint.token))
const maintPinSig = await testSign('5678', `blizko-maintenance:${future}`)
check('token údržby podpísaný PIN-om neplatí',
  !(await maintenanceTokenValid(`${future}.${maintPinSig}`)))
check('token Prípadu neplatí pre údržbu', !(await maintenanceTokenValid(token)))

console.log('Zoznam a prípad bez riešenia')
const list = await pripadListCases(token)
check('zoznam má 52 spisov (50 archív + Expert + Čaj o ôsmej)', list.length === 52 && list[50].expert === true && list[51].flagship === 'chata')
check('zoznam nesie len metadata',
  list.every((m) => Object.keys(m).sort().join(',') === 'expert,flagship,index,intro,premium,scene,title'))
const FORBIDDEN = ['culprit', 'method', 'motive', 'place', 'time', 'reveal', 'lie', 'key']
let redacted = true
for (let i = 0; i < 52; i++) {
  const view = await pripadGetCase(token, i)
  if (FORBIDDEN.some((f) => f in view)) redacted = false
  if (view.methods.length !== 4 || view.motives.length !== 4 ||
    view.places.length !== 4 || view.times.length !== 4 ||
    view.followups.length !== (i < 50 ? 4 : 0) || view.keyCount !== (i < 50 ? EXTRA[i].key.length : 5) ||
    view.hintCount !== 3 || !view.scene) redacted = false
}
check('getCase všetkých 52: bez riešenia; vlajkové followups nevydáva', redacted)
await throws('getCase mimo rozsahu', () => pripadGetCase(token, 52), 'neexistuje')
await throws('getCase záporný index', () => pripadGetCase(token, -1), 'neexistuje')

console.log('Nápovedy')
const h1 = await pripadHint(token, 0, 1)
const h2 = await pripadHint(token, 0, 2)
const h3 = await pripadHint(token, 0, 3)
check('nápoveda 1 a 3 sú všeobecné texty zo servera',
  h1.text.includes('časovú os') && h3.text.includes('klame'))
check('nápoveda 2 menuje kľúčové dôkazy',
  EXTRA[0].key.every((k) => h2.text.includes(CASES[0].evidence[k].kind)), h2.text)
await throws('nápoveda 0 neexistuje', () => pripadHint(token, 0, 0), 'neexistuje')
await throws('nápoveda 4 neexistuje', () => pripadHint(token, 0, 4), 'neexistuje')

console.log('Hodnotenie')
let allFull = true
for (let i = 0; i < 50; i++) {
  const c = CASES[i]
  const verdict = await pripadJudge(token, i, {
    culprit: c.suspects[c.culprit], method: c.method, motive: c.motive,
    place: c.place, time: c.time,
  })
  if (verdict.baseScore !== 100 || !verdict.parts.every((p) => p.ok) ||
    verdict.reveal !== c.reveal || verdict.lie !== EXTRA[i].lie ||
    verdict.key.join() !== EXTRA[i].key.join() ||
    verdict.solution.culprit !== c.suspects[c.culprit]) allFull = false
}
check('správne obvinenie všetkých 50: 100 bodov + riešenie/reveal/lie/key', allFull)
const wrong = await pripadJudge(token, 0, {
  culprit: 'ZzNikto', method: 'ZzNič', motive: 'ZzNič', place: 'ZzNikde', time: '00:00',
})
check('celé zlé obvinenie: −25 bodov, žiadna časť nesedí',
  wrong.baseScore === -25 && wrong.parts.every((p) => !p.ok), String(wrong.baseScore))
const c0 = CASES[0]
const partial = await pripadJudge(token, 0, {
  culprit: c0.suspects[c0.culprit], method: 'ZzNič', motive: 'ZzNič',
  place: 'ZzNikde', time: '00:00',
})
check('len páchateľ správne: 40 − 4×5 = 20 bodov', partial.baseScore === 20,
  String(partial.baseScore))
await throws('neúplné obvinenie neprejde',
  () => pripadJudge(token, 0, { culprit: 'ZzNikto', method: '', motive: '', place: '', time: '' }),
  '5 častí')
await throws('judge bez tokenu neprejde',
  () => pripadJudge('', 0, { culprit: 'ZzNikto', method: 'x', motive: 'x', place: 'x', time: 'x' }),
  'vypršal')

console.log('Expert akcie (server)')
const expertView = await pripadGetCase(token, 50)
check('Expert: 12 dôkazov, 4 výpovede, followups prázdne',
  expertView.evidence.length === 12 && expertView.statements.length === 4 &&
  expertView.followups.length === 0)
const evasive = await pripadExpertAction(token, 'followup', 2)
check('Expert: páchateľ na otázku uhýba, bez priznania',
  evasive.ok && evasive.clip === 'expert-otazka-2b' && !evasive.text.includes('v kancelárii som bol'))
const martaAnswer = await pripadExpertAction(token, 'followup', 0)
check('Expert: Marta odpovie o zámku a jazve',
  martaAnswer.ok && martaAnswer.text.includes('jazvu'))
const broken = await pripadExpertAction(token, 'confront', 2, 2)
check('Expert: konfrontácia páchateľa s kamerou zlomí výpoveď',
  broken.ok && broken.text.includes('v kancelárii som bol'))
const wrongConfront = await pripadExpertAction(token, 'confront', 2, 3)
check('Expert: zlá konfrontácia neprejde', !wrongConfront.ok)
const goodCode = await pripadExpertAction(token, 'code', '1947')
const badCode = await pripadExpertAction(token, 'code', '1974')
check('Expert: kód skladu z kalendára sedí, rok samotný nie', goodCode.ok && !badCode.ok)
const lab = await pripadExpertAction(token, 'lab')
const phone = await pripadExpertAction(token, 'phone')
check('Expert: lab aj telefón vydajú text zo servera',
  lab.ok && lab.text.includes('jazv') && phone.ok && phone.text.includes('Zámok'))
await throws('Expert akcia bez tokenu neprejde',
  () => pripadExpertAction('', 'lab'), 'vypršal')
await throws('Expert neznáma akcia neprejde',
  () => pripadExpertAction(token, 'hack'), 'neexistuje')
const expertHints = [await pripadHint(token, 50, 1), await pripadHint(token, 50, 2), await pripadHint(token, 50, 3)]
check('Expert nápovedy sedia s časovou osou',
  expertHints[0].text.includes('21:35') && expertHints[1].text.includes('Marty a Eleny'))
const expertVerdict = await pripadJudge(token, 50, {
  culprit: expertView.suspects[2], method: expertView.methods[0],
  motive: expertView.motives[0], place: expertView.places[0], time: expertView.times[2],
})
check('Expert správne obvinenie: 100 bodov', expertVerdict.baseScore === 100)

console.log(`\n${passed} prešlo, ${failed} zlyhalo`)
if (failed > 0) process.exit(1)

console.log('Čaj o ôsmej (druhý prípad)')
const chataView = await pripadGetCase(token, 51)
check('Chata: 5 podozrivých, 16 dôkazov, 5 výpovedí, followups prázdne',
  chataView.suspects.length === 5 && chataView.evidence.length === 16 &&
  chataView.statements.length === 5 && chataView.followups.length === 0 &&
  chataView.flagship === 'chata' && chataView.scene === 'chata-scena')
const ninaEvasive = await pripadExpertAction(token, 'followup', 0, undefined, 51)
check('Chata: Nina na otázku uhýba, bez priznania',
  ninaEvasive.ok && ninaEvasive.clip === 'chata-otazka-0b' && !ninaEvasive.text.includes('kvapky'))
const tomasAnswer = await pripadExpertAction(token, 'followup', 1, undefined, 51)
check('Chata: Tomáš prizná menšiu lož s bundou',
  tomasAnswer.ok && tomasAnswer.text.includes('bundu'))
const ninaBroken = await pripadExpertAction(token, 'confront', 0, 11, 51)
check('Chata: konfrontácia Niny s podkrovím zlomí výpoveď',
  ninaBroken.ok && ninaBroken.text.includes('kvapky na spanie'))
const chataWrongConfront = await pripadExpertAction(token, 'confront', 0, 3, 51)
check('Chata: zlá konfrontácia neprejde', !chataWrongConfront.ok)
const chataCode = await pripadExpertAction(token, 'code', '2691', undefined, 51)
const chataBadCode = await pripadExpertAction(token, 'code', '1962', undefined, 51)
check('Chata: kód pivnice je rok odzadu, rok samotný nie', chataCode.ok && !chataBadCode.ok)
const chataLab = await pripadExpertAction(token, 'lab', undefined, undefined, 51)
const chataPhone = await pripadExpertAction(token, 'phone', undefined, undefined, 51)
check('Chata: lab aj telefón vydajú text zo servera',
  chataLab.ok && chataLab.text.includes('pod vrstvou medu') && chataLab.text.includes('19:39') &&
  !chataLab.text.includes('zamestnankyne') && !chataLab.text.includes('Nine') &&
  chataPhone.ok && chataPhone.text.includes('Developer'))
await throws('Chata akcia na archívnom prípade neprejde',
  () => pripadExpertAction(token, 'lab', undefined, undefined, 0), 'neexistuje')
const chataHints = [await pripadHint(token, 51, 1), await pripadHint(token, 51, 2), await pripadHint(token, 51, 3)]
check('Chata nápovedy sú stlmené a neprezrádzajú riešenie',
  chataHints.every((h) => !h.text.includes('Nina') && !h.text.includes('Tomáš')) &&
  chataHints[2].text.includes('jedálni'))
const chataVerdict = await pripadJudge(token, 51, {
  culprit: chataView.suspects[0], method: chataView.methods[0],
  motive: chataView.motives[0], place: chataView.places[0], time: chataView.times[1],
})
check('Chata správne obvinenie: 100 bodov', chataVerdict.baseScore === 100)
check('Vlajkové dôkazy nemenujú páchateľa (dedukcia z nepriamych stôp)',
  !expertView.evidence.map((e) => e.text).join(' ').includes('Jozef') &&
  !chataView.evidence.map((e) => e.text).join(' ').includes('Nina') &&
  !chataView.evidence.map((e) => e.text).join(' ').includes('Tomáš') &&
  !phone.text.includes('Jozef'))
check('Časové osi vlajkových prípadov sedia minúta po minúte',
  expertView.evidence[3].text.includes('21:10 Marta kód v trezore prestaví') &&
  chataView.evidence[3].text.includes('zobudí sa najskôr predpoludním'))
console.log('Opravy príbehov (31. 12. 2026)')
check('Archívny prípad 1 je premenovaný, expert názov sa neopakuje',
  CASES[0].title !== 'Zmiznutý poklad krčmy' &&
  new Set(CASES.map((c) => c.title)).size === 50)
check('Followupy archívu bez verdiktu „nevie vysvetliť“',
  EXTRA.every((e) => e.followups.every((f) => !/nevie (však )?vysvetliť/i.test(f))))
const suspectNames = CASES.flatMap((c) => c.suspects.map((x) => x.split(' – ')[0]))
check('Mená podozrivých sa v archíve neopakujú',
  new Set(suspectNames).size === suspectNames.length)
check('Prípad 49 je o ľalii, nie o orchidei (39 orchidea zostáva)',
  CASES[48].title.includes('ľalia') && !JSON.stringify(CASES[48]).includes('rchide') &&
  CASES[38].title.includes('orchidea'))
check('Časové osi 11–30 uvádzajú aj kryciu aktivitu štvrtej osoby',
  CASES.slice(10, 30).every((c) => c.evidence.some((e) => e.text.includes('Štvrtá osoba uvádza'))))
const shuffleOrders = new Set<string>()
let shuffleSetsOk = true
for (let k = 0; k < 30; k++) {
  const v = await pripadGetCase(token, 0)
  shuffleOrders.add(v.methods.join('|'))
  if ([...v.methods].sort().join('|') !== [...CASES[0].methods].sort().join('|') ||
    [...v.motives].sort().join('|') !== [...CASES[0].motives].sort().join('|')) shuffleSetsOk = false
}
check('Možnosti obvinenia archívu sa pri vydaní miešajú, množina sedí',
  shuffleSetsOk && shuffleOrders.size > 1, `${shuffleOrders.size} poradí`)
check('Expert: radiátor pred mesiacom, Martin telefón, Marta v sále o 21:37',
  expertView.evidence[5].text.includes('radiátor') &&
  expertView.evidence[6].text.includes('Martin telefón') &&
  expertView.evidence[2].text.includes('Marta o 21:37') &&
  expertView.methods[0].startsWith('Otvoriť trezor'))
check('Čaj: Petra telefonuje na nahrávke, fľaštička takmer prázdna',
  chataView.evidence[7].text.includes('telefonuje Petra') &&
  chataView.evidence[11].text.includes('takmer prázdna'))
const ninaWrong1 = await pripadExpertAction(token, 'confront', 0, 1, 51)
const ninaWrong7 = await pripadExpertAction(token, 'confront', 0, 7, 51)
check('Čaj: Ninu zlomí len konfrontácia s podkrovím, nie odtlačok/nahrávka',
  !ninaWrong1.ok && !ninaWrong7.ok && ninaBroken.ok)
console.log(`\nCelkom ${passed} prešlo, ${failed} zlyhalo (vrátane Chaty a opráv)`)
if (failed > 0) process.exit(1)
