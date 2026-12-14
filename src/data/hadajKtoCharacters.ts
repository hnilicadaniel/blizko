// Postavy režimu 🕵️ Hádaj kto (11. 12. 2026).
//
// Rozhodnutia z brožúry brozurka-hadaj-kto:
// - F1 B + C: zostava 24 postáv sa generuje z kombinácií čŕt pri každom
//   kole (vždy iná), hostiteľ si v lobby vyberá tematickú sadu
//   (Krčmová partia / Športovci / Rozprávkové postavy). Obaja hráči majú
//   tú istú zostavu — roster sa ukladá do stavu hry (hadajkto_state).
// - Generovanie je vyvážené kvótami (návrh v1 kap. 2.2): každá črta má
//   pevné rozdelenie z 24, každá postava je jedinečná kombinácia čŕt.
// - Mená sú vymyslené a tematicky vhodné; kreslenie je parametrické SVG
//   v App.tsx (CharacterFace), žiadne externé obrázky.

export type HadajKtoTheme = 'krcma' | 'sport' | 'rozpravka' | 'pirati'

export const HADAJKTO_THEME_LABELS: Record<HadajKtoTheme, string> = {
  krcma: '🍺 Krčmová partia',
  sport: '🏅 Športovci',
  rozpravka: '🧚 Rozprávkové postavy',
  pirati: '🏴‍☠️ Piráti',
}

export type HairColor = 'cierne' | 'hnede' | 'blond' | 'rysave' | 'sive' | 'plesaty'
export type HairLength = 'dlhe' | 'kratke' | 'ziadne'
export type HatKind = 'ziadna' | 'klobuk' | 'ciapka' | 'siltovka'
/** Tematický doplnok: význam a kresba závisia od sady (pozri EXTRA_LABELS). */
export type ExtraKind = 'ziadny' | 'a' | 'b' | 'c'

export interface HadajKtoCharacter {
  id: string
  name: string
  gender: 'zena' | 'muz'
  hairColor: HairColor
  hairLength: HairLength
  glasses: boolean
  hat: HatKind
  beard: boolean
  mustache: boolean
  earrings: boolean
  /** Odtieň pleti: svetlý / tmavší. */
  skin: 'svetla' | 'tmavsia'
  /** Farba trička — kľúč do palety sady (SHIRT_COLORS). */
  shirt: string
  freckles: boolean
  /** Úsmev so zubami. */
  teeth: boolean
  extra: ExtraKind
}

/** Palety tričiek podľa sady: kľúč -> [hex, slovenský názov]. */
export const HADAJKTO_SHIRTS: Record<HadajKtoTheme, Record<string, [string, string]>> = {
  krcma: {
    cervene: ['#dc2626', 'červené tričko'],
    modre: ['#2563eb', 'modré tričko'],
    zelene: ['#16a34a', 'zelené tričko'],
    zlte: ['#eab308', 'žlté tričko'],
    fialove: ['#9333ea', 'fialové tričko'],
  },
  sport: {
    cervene: ['#dc2626', 'červený dres'],
    modre: ['#2563eb', 'modrý dres'],
    zelene: ['#16a34a', 'zelený dres'],
    zlte: ['#eab308', 'žltý dres'],
    fialove: ['#9333ea', 'fialový dres'],
  },
  rozpravka: {
    cervene: ['#e11d48', 'ružovočervený odev'],
    modre: ['#0ea5e9', 'nebeskomodrý odev'],
    zelene: ['#059669', 'smaragdový odev'],
    zlte: ['#f59e0b', 'zlatý odev'],
    fialove: ['#7c3aed', 'fialový odev'],
  },
  pirati: {
    cervene: ['#b91c1c', 'červený kabát'],
    modre: ['#1e3a8a', 'tmavomodrý kabát'],
    zelene: ['#065f46', 'zelený kabát'],
    zlte: ['#b45309', 'hnedozlatý kabát'],
    fialove: ['#581c87', 'fialový kabát'],
  },
}

/** Názvy tematických doplnkov (a/b/c) podľa sady. */
export const HADAJKTO_EXTRA_LABELS: Record<HadajKtoTheme, Record<Exclude<ExtraKind, 'ziadny'>, string>> = {
  krcma: { a: 'motýlik', b: 'šál', c: 'retiazka' },
  sport: { a: 'čelenka', b: 'medaila', c: 'číslo na drese' },
  rozpravka: { a: 'koruna', b: 'mašľa vo vlasoch', c: 'špicaté uši' },
  pirati: { a: 'páska cez oko', b: 'papagáj na ramene', c: 'šatka na hlave' },
}

// Vymyslené mená — aspoň 14 na pohlavie a sadu, aby sa zostavy líšili.
const NAMES: Record<HadajKtoTheme, { zena: string[]; muz: string[] }> = {
  krcma: {
    zena: ['Anna', 'Bianka', 'Dana', 'Ema', 'Hana', 'Jana', 'Katka', 'Lucia', 'Marta', 'Nina', 'Oľga', 'Zuzana', 'Viera', 'Simona', 'Alica', 'Božena', 'Cecília', 'Drahoslava', 'Ester', 'Františka'],
    muz: ['Adam', 'Boris', 'Cyril', 'Dušan', 'Emil', 'Fero', 'Gustáv', 'Hugo', 'Jozef', 'Karol', 'Laco', 'Milan', 'Rudo', 'Štefan', 'Anton', 'Branislav', 'Ctibor', 'Dezider', 'Ernest', 'František'],
  },
  sport: {
    zena: ['Beáta', 'Cilka', 'Diana', 'Elena', 'Filipa', 'Gabika', 'Helena', 'Ivana', 'Jarmila', 'Klaudia', 'Lenka', 'Monika', 'Natália', 'Petra', 'Renáta', 'Silvia', 'Tamara', 'Valéria', 'Zdenka', 'Žaneta'],
    muz: ['Arpád', 'Bronislav', 'Ctibor', 'Dalibor', 'Eugen', 'Florián', 'Gregor', 'Henrich', 'Igor', 'Július', 'Kamil', 'Ľuboš', 'Marek', 'Norbert', 'Oto', 'Pavol', 'Rastislav', 'Slavomír', 'Tibor', 'Vladimír'],
  },
  rozpravka: {
    zena: ['Amálka', 'Berta', 'Cecília', 'Dorotka', 'Elvíra', 'Fialka', 'Gertrúda', 'Hedviga', 'Ildikó', 'Jolanka', 'Kvetka', 'Lujza', 'Malvína', 'Rozália', 'Snehulienka', 'Terezka', 'Uliana', 'Vilma', 'Zlatica', 'Želmíra'],
    muz: ['Ambróz', 'Baltazár', 'Celestín', 'Dobromil', 'Erazmus', 'Ferdinand', 'Gašpar', 'Hubert', 'Ignác', 'Jaromír', 'Kazimír', 'Leopold', 'Melichar', 'Oldrich', 'Pravoslav', 'Radovan', 'Svatopluk', 'Teodor', 'Veleslav', 'Zdenko'],
  },
  pirati: {
    zena: ['Adela', 'Brigita', 'Delfína', 'Emerencia', 'Františka', 'Genovéva', 'Hortenzia', 'Izabela', 'Jolana', 'Kornélia', 'Leokádia', 'Melánia', 'Ofélia', 'Petronela', 'Salomé', 'Teodora'],
    muz: ['Alfonz', 'Barnabáš', 'Cyprián', 'Damián', 'Ezechiel', 'Faustín', 'Gedeón', 'Hieroným', 'Inocent', 'Jonáš', 'Krištof', 'Longin', 'Mojžiš', 'Nikodém', 'Ondrej', 'Prokop'],
  },
}

// ---------------------------------------------------------------------------
// Deterministický generátor (seedovaný) — rovnaký seed = rovnaká zostava,
// takže obaja hráči aj po obnovení stránky vidia tú istú dosku.
// ---------------------------------------------------------------------------

function hashSeed(s: string): number {
  let h = 2166136261
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Kvótový balíček: hodnoty v daných počtoch, premiešané generátorom. */
function deck<T>(rng: () => number, quotas: [T, number][]): T[] {
  const out: T[] = []
  for (const [value, count] of quotas) {
    for (let i = 0; i < count; i++) out.push(value)
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const SHIRT_KEYS = ['cervene', 'modre', 'zelene', 'zlte', 'fialove']

function generateOnce(rng: () => number, theme: HadajKtoTheme): HadajKtoCharacter[] {
  const chars: HadajKtoCharacter[] = []
  // Kvóty z návrhu v1 kap. 2.2, rozdelené na ženy a mužov (12 + 12):
  // vlasy čierne 6 / hnedé 6 / blond 5 / ryšavé 3 / sivé 2 / plešatí 2,
  // dlhé vlasy 8, okuliare 8, pokrývka žiadna 17 / klobúk 2 / čiapka 2 /
  // šiltovka 3, brada 5, fúzy 5, náušnice 6, tmavšia pleť 6,
  // tričká 5/5/5/4/5, pehy 6, úsmev so zubami 8, doplnok 8 (3/3/2).
  const womenHair = deck<HairColor>(rng, [['cierne', 3], ['hnede', 3], ['blond', 3], ['rysave', 2], ['sive', 1]])
  const menHair = deck<HairColor>(rng, [['cierne', 3], ['hnede', 3], ['blond', 2], ['rysave', 1], ['sive', 1], ['plesaty', 2]])
  const womenLength = deck<HairLength>(rng, [['dlhe', 7], ['kratke', 5]])
  // Dĺžka mužských vlasov sa rozdáva len neplešatým (10), inak by dlhé
  // vlasy mohli padnúť na plešatého a kvóta dlhých vlasov by klesla na 7.
  const menLength = deck<HairLength>(rng, [['dlhe', 1], ['kratke', 9]])
  const womenGlasses = deck(rng, [[true, 4], [false, 8]])
  const menGlasses = deck(rng, [[true, 4], [false, 8]])
  const womenHat = deck<HatKind>(rng, [['ziadna', 9], ['klobuk', 1], ['ciapka', 1], ['siltovka', 1]])
  const menHat = deck<HatKind>(rng, [['ziadna', 8], ['klobuk', 1], ['ciapka', 1], ['siltovka', 2]])
  const beard = deck(rng, [[true, 5], [false, 7]])
  const mustache = deck(rng, [[true, 5], [false, 7]])
  const womenEarrings = deck(rng, [[true, 5], [false, 7]])
  const menEarrings = deck(rng, [[true, 1], [false, 11]])
  const womenSkin = deck<'svetla' | 'tmavsia'>(rng, [['tmavsia', 3], ['svetla', 9]])
  const menSkin = deck<'svetla' | 'tmavsia'>(rng, [['tmavsia', 3], ['svetla', 9]])
  const womenFreckles = deck(rng, [[true, 3], [false, 9]])
  const menFreckles = deck(rng, [[true, 3], [false, 9]])
  const womenTeeth = deck(rng, [[true, 4], [false, 8]])
  const menTeeth = deck(rng, [[true, 4], [false, 8]])
  const shirts = deck(rng, SHIRT_KEYS.map((k, i) => [k, i === 3 ? 4 : 5] as [string, number]))
  const extras = deck<ExtraKind>(rng, [['a', 3], ['b', 3], ['c', 2], ['ziadny', 16]])
  const womenNames = deck(rng, NAMES[theme].zena.map((n) => [n, 1] as [string, number])).slice(0, 12)
  const menNames = deck(rng, NAMES[theme].muz.map((n) => [n, 1] as [string, number])).slice(0, 12)

  for (let i = 0; i < 12; i++) {
    chars.push({
      id: `z${i}`,
      name: womenNames[i],
      gender: 'zena',
      hairColor: womenHair[i],
      hairLength: womenLength[i],
      glasses: womenGlasses[i],
      hat: womenHat[i],
      beard: false,
      mustache: false,
      earrings: womenEarrings[i],
      skin: womenSkin[i],
      shirt: shirts[i],
      freckles: womenFreckles[i],
      teeth: womenTeeth[i],
      extra: extras[i],
    })
  }
  let menLengthIdx = 0
  for (let i = 0; i < 12; i++) {
    const bald = menHair[i] === 'plesaty'
    chars.push({
      id: `m${i}`,
      name: menNames[i],
      gender: 'muz',
      hairColor: menHair[i],
      hairLength: bald ? 'ziadne' : menLength[menLengthIdx++],
      glasses: menGlasses[i],
      hat: menHat[i],
      beard: beard[i],
      mustache: mustache[i],
      earrings: menEarrings[i],
      skin: menSkin[i],
      shirt: shirts[12 + i],
      freckles: menFreckles[i],
      teeth: menTeeth[i],
      extra: extras[12 + i],
    })
  }
  // Nekonzistentné kombinácie doplnkov (audit 13. 12. 2026):
  // - mašľa vo vlasoch (rozprávka, doplnok b) nemôže padnúť na plešatého —
  //   vymeň doplnok s postavou bez doplnku, ktorá vlasy má;
  // - koruna a mašľa (rozprávka a/b) ani čelenka (šport a) sa nekreslia
  //   cez pokrývku hlavy (čelenka by pod ňou nebola vidieť, mašľa by
  //   sedela na pokrývke, nie vo vlasoch) — vymeň pokrývku s postavou
  //   bez doplnku a bez pokrývky.
  // Výmeny zachovávajú všetky kvóty, jedinečnosť kombinácií overí volajúci.
  if (theme === 'rozpravka') {
    for (const c of chars) {
      if (c.extra === 'b' && c.hairColor === 'plesaty') {
        const donors = chars.filter((o) => o.extra === 'ziadny' && o.hairColor !== 'plesaty')
        const donor = donors[Math.floor(rng() * donors.length)]
        if (donor) {
          donor.extra = 'b'
          c.extra = 'ziadny'
        }
      }
    }
  }
  const hatConflict = (c: HadajKtoCharacter) =>
    (theme === 'rozpravka' && (c.extra === 'a' || c.extra === 'b')) ||
    (theme === 'sport' && c.extra === 'a') ||
    (theme === 'pirati' && c.extra === 'c')
  for (const c of chars) {
    if (hatConflict(c) && c.hat !== 'ziadna') {
      const donors = chars.filter((o) => o.extra === 'ziadny' && o.hat === 'ziadna')
      const donor = donors[Math.floor(rng() * donors.length)]
      if (donor) {
        donor.hat = c.hat
        c.hat = 'ziadna'
      }
    }
  }
  return chars
}

function traitKey(c: HadajKtoCharacter): string {
  return [
    c.gender, c.hairColor, c.hairLength, c.glasses, c.hat, c.beard, c.mustache,
    c.earrings, c.skin, c.shirt, c.freckles, c.teeth, c.extra,
  ].join('|')
}

/** Zostava 24 postáv pre kolo: vyvážená kvótami, každá postava jedinečná.
 *  Pri kolízii kombinácií sa generuje znova s posunutým seedom (stále
 *  deterministicky), takže výsledok je pre daný seed vždy rovnaký. */
export function generateHadajKtoRoster(theme: HadajKtoTheme, seed: string): HadajKtoCharacter[] {
  for (let attempt = 0; attempt < 200; attempt++) {
    const rng = mulberry32(hashSeed(`${theme}:${seed}:${attempt}`))
    const roster = generateOnce(rng, theme)
    const keys = new Set(roster.map(traitKey))
    const names = new Set(roster.map((c) => c.name))
    if (keys.size === 24 && names.size === 24) return roster
  }
  // Prakticky nedosiahnuteľné (kvóty dávajú tisíce kombinácií) — posledný pokus.
  return generateOnce(mulberry32(hashSeed(`${theme}:${seed}:final`)), theme)
}

const HAIR_LABELS: Record<HairColor, string> = {
  cierne: 'čierne vlasy',
  hnede: 'hnedé vlasy',
  blond: 'blond vlasy',
  rysave: 'ryšavé vlasy',
  sive: 'sivé vlasy',
  plesaty: 'plešatý',
}

const HAT_LABELS: Record<HatKind, string> = {
  ziadna: 'bez pokrývky hlavy',
  klobuk: 'klobúk',
  ciapka: 'čiapka',
  siltovka: 'šiltovka',
}

/** Črty postavy textom (F12 A — podržanie tváre). */
export function describeHadajKtoCharacter(c: HadajKtoCharacter, theme: HadajKtoTheme): string {
  const parts: string[] = [c.gender === 'zena' ? 'žena' : 'muž']
  if (c.hairColor === 'plesaty') {
    parts.push(HAIR_LABELS.plesaty)
  } else {
    parts.push(`${c.hairLength === 'dlhe' ? 'dlhé' : 'krátke'} ${HAIR_LABELS[c.hairColor]}`)
  }
  parts.push(c.glasses ? 'okuliare' : 'bez okuliarov')
  parts.push(HAT_LABELS[c.hat])
  if (c.beard) parts.push('brada')
  if (c.mustache) parts.push('fúzy')
  if (c.earrings) parts.push('náušnice')
  parts.push(c.skin === 'tmavsia' ? 'tmavšia pleť' : 'svetlá pleť')
  parts.push(HADAJKTO_SHIRTS[theme][c.shirt]?.[1] ?? c.shirt)
  if (c.freckles) parts.push('pehy')
  parts.push(c.teeth ? 'úsmev so zubami' : 'úsmev bez viditeľných zubov')
  if (c.extra !== 'ziadny') parts.push(HADAJKTO_EXTRA_LABELS[theme][c.extra])
  return parts.join(' · ')
}
