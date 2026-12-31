// Súboj mozgov — krčmový kvízový večer implementovaný do ?BLIZKO!
// (brožúra „Súboj mozgov 100 návrhov", zaklikaná Danielom 16. 12. 2026).
//
// Architektúra: večer je riadok v tabuľke games s mode='kviz' a celý stav
// (tímy, otázky vrátane správnych odpovedí, tokeny hashované; PIN sa
// v stave vôbec neukladá, overuje sa priamo proti serverovému secretu)
// žije v kviz_state JSONB s príznakom suboj:true — rovnaký vzor ako
// Kto z nás? v režime asociacie. Netreba žiadnu migráciu. Bežné akcie
// Blizka na takýto kód game-core odmietne (isSubojGame guard), aby sa
// večer nedal pokaziť cez normálne pripojenie do Krčmového kvízu.
//
// Pravidlá z brožúry (poznámky majú prednosť):
// - vstup dlaždicou „Súboj mozgov" na domovskej obrazovke, adresa blizko.win,
//   QR kód priamo do kvízu (?suboj=KÓD);
// - kolá a finále ostávajú (predvolene 5 kôl × 10), ale kategórie kôl
//   nie sú pevné a typy otázok (klasická/obrázková/hudobná/zoraďovačka)
//   sa miešajú kdekoľvek; finále = posledné kolo, dvojnásobné body;
// - 20 s časomieru spúšťa moderátor po prečítaní otázky, možnosti A–D
//   sa zobrazia až po spustení časomiery (zoraďovačka má 45 s);
// - prvá odpoveď je konečná, body sú vždy celé čísla (Daniel 16. 12.
//   2026: žiadne desatinné čísla); základ 10 b, bonus za rýchlosť podľa
//   poradia správnych odpovedí +5/+4/+3/+2/+1, ostatní správni +0;
//   finále základ 20 b + rovnaký bonus, maximum 850 b;
// - bez žolíka, štartovné zatiaľ zadarmo (žiadna platobná brána);
// - prestávky: tímy hlasujú o frekvencii, moderátor môže zmeniť;
//   počas čakania/prestávok hry z ?BLIZKO!, počas otázky zamknuté;
//   prestávkové body sa vôbec nerátajú, len minihra (Čmáranica na TV);
// - moderátor/TV zamknuté PIN-om (nastaví sa pri vytvorení večera),
//   hráči vidia len tímovú obrazovku; správna odpoveď sa medzi A–D
//   mieša úplne náhodne na serveri.
// deno-lint-ignore-file no-explicit-any
import {
  supabase,
  generateGameCode,
  generateToken,
  hashToken,
  isValidGameCode,
  type Game,
} from './db.ts'
import { newMediaKey, subojAudioUrl, subojImageUrl } from './media-proxy.ts'
import { envGet } from './env.ts'
import {
  cleanEditorQuestion,
  customPackRounds,
  customPackUnfilled,
  editorOverrideKey,
  editorTemplateQuestion,
  emptyEditorStore,
  fixedPackCategory,
  isCustomPackId,
  normalizeEditorStore,
  EDITOR_LIMITS,
  EDITOR_TEMPLATE_MARK,
  type SubojEditorCustomPack,
  type SubojEditorQuestion,
  type SubojEditorStore,
  type SubojEditorStoredQuestion,
} from './suboj-editor.ts'
import { KVIZ_QUESTIONS } from './data/kvizQuestions.ts'
import { KVIZ_FACT_IMAGES } from './data/kvizFactImages.ts'
import { OBRAZKY, OBRAZOK_KATEGORIE } from './data/obrazky.ts'
import { PESNICKY } from './data/pesnicky.ts'
import { KRESLI_WORDS } from './data/kresliWords.ts'
import { CHAMELEON_CATEGORY_LABELS } from './data/chameleonWords.ts'
import { SUBOJ_ZORADOVACKY } from './data/subojZoradovacka.ts'
import {
  SUBOJ_BALIK1_PRACTICE,
  SUBOJ_BALIK1_QUESTIONS,
  type SubojBalikPolozka,
} from './data/subojBalik1.ts'
import { SUBOJ_BALIK2_PRACTICE, SUBOJ_BALIK2_QUESTIONS } from './data/subojBalik2.ts'
import { SUBOJ_BALIK3_PRACTICE, SUBOJ_BALIK3_QUESTIONS } from './data/subojBalik3.ts'
import { SUBOJ_BALIK4_PRACTICE, SUBOJ_BALIK4_QUESTIONS } from './data/subojBalik4.ts'
import { SUBOJ_BALIK5_PRACTICE, SUBOJ_BALIK5_QUESTIONS } from './data/subojBalik5.ts'
import { SUBOJ_BALIK6_PRACTICE, SUBOJ_BALIK6_QUESTIONS } from './data/subojBalik6.ts'
import { SUBOJ_BALIK7_PRACTICE, SUBOJ_BALIK7_QUESTIONS } from './data/subojBalik7.ts'
import { SUBOJ_BALIK8_PRACTICE, SUBOJ_BALIK8_QUESTIONS } from './data/subojBalik8.ts'
import { SUBOJ_BALIK9_PRACTICE, SUBOJ_BALIK9_QUESTIONS } from './data/subojBalik9.ts'
import { SUBOJ_BALIK10_PRACTICE, SUBOJ_BALIK10_QUESTIONS } from './data/subojBalik10.ts'
import { SUBOJ_BALIK_M1_PRACTICE, SUBOJ_BALIK_M1_QUESTIONS } from './data/subojBalikM1.ts'
import { SUBOJ_BALIK_M2_PRACTICE, SUBOJ_BALIK_M2_QUESTIONS } from './data/subojBalikM2.ts'
import { SUBOJ_BALIK_M3_PRACTICE, SUBOJ_BALIK_M3_QUESTIONS } from './data/subojBalikM3.ts'
import { SUBOJ_BALIK_M4_PRACTICE, SUBOJ_BALIK_M4_QUESTIONS } from './data/subojBalikM4.ts'
import { SUBOJ_BALIK_M5_PRACTICE, SUBOJ_BALIK_M5_QUESTIONS } from './data/subojBalikM5.ts'
import { SUBOJ_BALIK_M6_PRACTICE, SUBOJ_BALIK_M6_QUESTIONS } from './data/subojBalikM6.ts'
import { SUBOJ_BALIK_M7_PRACTICE, SUBOJ_BALIK_M7_QUESTIONS } from './data/subojBalikM7.ts'
import { SUBOJ_BALIK_M8_PRACTICE, SUBOJ_BALIK_M8_QUESTIONS } from './data/subojBalikM8.ts'
import { SUBOJ_BALIK_M9_PRACTICE, SUBOJ_BALIK_M9_QUESTIONS } from './data/subojBalikM9.ts'
import { SUBOJ_BALIK_M10_PRACTICE, SUBOJ_BALIK_M10_QUESTIONS } from './data/subojBalikM10.ts'
import { SUBOJ_BALIK_F1_PRACTICE, SUBOJ_BALIK_F1_QUESTIONS } from './data/subojBalikF1.ts'
import { SUBOJ_BALIK_F2_PRACTICE, SUBOJ_BALIK_F2_QUESTIONS } from './data/subojBalikF2.ts'
import { SUBOJ_BALIK_F3_PRACTICE, SUBOJ_BALIK_F3_QUESTIONS } from './data/subojBalikF3.ts'
import { SUBOJ_BALIK_F4_PRACTICE, SUBOJ_BALIK_F4_QUESTIONS } from './data/subojBalikF4.ts'
import { SUBOJ_BALIK_F5_PRACTICE, SUBOJ_BALIK_F5_QUESTIONS } from './data/subojBalikF5.ts'
import { SUBOJ_BALIK_F6_PRACTICE, SUBOJ_BALIK_F6_QUESTIONS } from './data/subojBalikF6.ts'
import { SUBOJ_BALIK_F7_PRACTICE, SUBOJ_BALIK_F7_QUESTIONS } from './data/subojBalikF7.ts'
import { SUBOJ_BALIK_F8_PRACTICE, SUBOJ_BALIK_F8_QUESTIONS } from './data/subojBalikF8.ts'
import { SUBOJ_BALIK_F9_PRACTICE, SUBOJ_BALIK_F9_QUESTIONS } from './data/subojBalikF9.ts'
import { SUBOJ_BALIK_F10_PRACTICE, SUBOJ_BALIK_F10_QUESTIONS } from './data/subojBalikF10.ts'
import { SUBOJ_BALIK11_PRACTICE, SUBOJ_BALIK11_QUESTIONS } from './data/subojBalik11.ts'
import { SUBOJ_BALIK12_PRACTICE, SUBOJ_BALIK12_QUESTIONS } from './data/subojBalik12.ts'
import { SUBOJ_BALIK13_PRACTICE, SUBOJ_BALIK13_QUESTIONS } from './data/subojBalik13.ts'
import { SUBOJ_BALIK14_PRACTICE, SUBOJ_BALIK14_QUESTIONS } from './data/subojBalik14.ts'
import { SUBOJ_BALIK15_PRACTICE, SUBOJ_BALIK15_QUESTIONS } from './data/subojBalik15.ts'
import { SUBOJ_BALIK16_PRACTICE, SUBOJ_BALIK16_QUESTIONS } from './data/subojBalik16.ts'
import { SUBOJ_BALIK17_PRACTICE, SUBOJ_BALIK17_QUESTIONS } from './data/subojBalik17.ts'
import { SUBOJ_BALIK18_PRACTICE, SUBOJ_BALIK18_QUESTIONS } from './data/subojBalik18.ts'
import { SUBOJ_BALIK19_PRACTICE, SUBOJ_BALIK19_QUESTIONS } from './data/subojBalik19.ts'
import { SUBOJ_BALIK20_PRACTICE, SUBOJ_BALIK20_QUESTIONS } from './data/subojBalik20.ts'
import { SUBOJ_BALIK_SK1_PRACTICE, SUBOJ_BALIK_SK1_QUESTIONS } from './data/subojBalikSK1.ts'
import { SUBOJ_BALIK_SK2_PRACTICE, SUBOJ_BALIK_SK2_QUESTIONS } from './data/subojBalikSK2.ts'
import { SUBOJ_BALIK_SK3_PRACTICE, SUBOJ_BALIK_SK3_QUESTIONS } from './data/subojBalikSK3.ts'
import { SUBOJ_BALIK_SK4_PRACTICE, SUBOJ_BALIK_SK4_QUESTIONS } from './data/subojBalikSK4.ts'
import { SUBOJ_BALIK_SK5_PRACTICE, SUBOJ_BALIK_SK5_QUESTIONS } from './data/subojBalikSK5.ts'
import { SUBOJ_BALIK_SK6_PRACTICE, SUBOJ_BALIK_SK6_QUESTIONS } from './data/subojBalikSK6.ts'
import { SUBOJ_BALIK_SK7_PRACTICE, SUBOJ_BALIK_SK7_QUESTIONS } from './data/subojBalikSK7.ts'
import { SUBOJ_BALIK_SK8_PRACTICE, SUBOJ_BALIK_SK8_QUESTIONS } from './data/subojBalikSK8.ts'
import { SUBOJ_BALIK_SK9_PRACTICE, SUBOJ_BALIK_SK9_QUESTIONS } from './data/subojBalikSK9.ts'
import { SUBOJ_BALIK_SK10_PRACTICE, SUBOJ_BALIK_SK10_QUESTIONS } from './data/subojBalikSK10.ts'
import { SUBOJ_BALIK_V1_PRACTICE, SUBOJ_BALIK_V1_QUESTIONS } from './data/subojBalikV1.ts'
import { SUBOJ_BALIK_V2_PRACTICE, SUBOJ_BALIK_V2_QUESTIONS } from './data/subojBalikV2.ts'
import { SUBOJ_BALIK_V3_PRACTICE, SUBOJ_BALIK_V3_QUESTIONS } from './data/subojBalikV3.ts'
import { SUBOJ_BALIK_V4_PRACTICE, SUBOJ_BALIK_V4_QUESTIONS } from './data/subojBalikV4.ts'
import { SUBOJ_BALIK_V5_PRACTICE, SUBOJ_BALIK_V5_QUESTIONS } from './data/subojBalikV5.ts'
import { SUBOJ_BALIK_V6_PRACTICE, SUBOJ_BALIK_V6_QUESTIONS } from './data/subojBalikV6.ts'
import { SUBOJ_BALIK_V7_PRACTICE, SUBOJ_BALIK_V7_QUESTIONS } from './data/subojBalikV7.ts'
import { SUBOJ_BALIK_V8_PRACTICE, SUBOJ_BALIK_V8_QUESTIONS } from './data/subojBalikV8.ts'
import { SUBOJ_BALIK_V9_PRACTICE, SUBOJ_BALIK_V9_QUESTIONS } from './data/subojBalikV9.ts'
import { SUBOJ_BALIK_V10_PRACTICE, SUBOJ_BALIK_V10_QUESTIONS } from './data/subojBalikV10.ts'
import { SUBOJ_BALIK_O1_PRACTICE, SUBOJ_BALIK_O1_QUESTIONS } from './data/subojBalikO1.ts'
import { SUBOJ_BALIK_O2_PRACTICE, SUBOJ_BALIK_O2_QUESTIONS } from './data/subojBalikO2.ts'
import { SUBOJ_BALIK_O3_PRACTICE, SUBOJ_BALIK_O3_QUESTIONS } from './data/subojBalikO3.ts'
import { SUBOJ_BALIK_O4_PRACTICE, SUBOJ_BALIK_O4_QUESTIONS } from './data/subojBalikO4.ts'
import { SUBOJ_BALIK_O5_PRACTICE, SUBOJ_BALIK_O5_QUESTIONS } from './data/subojBalikO5.ts'
import { SUBOJ_BALIK_O6_PRACTICE, SUBOJ_BALIK_O6_QUESTIONS } from './data/subojBalikO6.ts'
import { SUBOJ_BALIK_O7_PRACTICE, SUBOJ_BALIK_O7_QUESTIONS } from './data/subojBalikO7.ts'
import { SUBOJ_BALIK_O8_PRACTICE, SUBOJ_BALIK_O8_QUESTIONS } from './data/subojBalikO8.ts'
import { SUBOJ_BALIK_O9_PRACTICE, SUBOJ_BALIK_O9_QUESTIONS } from './data/subojBalikO9.ts'
import { SUBOJ_BALIK_O10_PRACTICE, SUBOJ_BALIK_O10_QUESTIONS } from './data/subojBalikO10.ts'

export const SUBOJ_MAX_TEAMS = 15
export const SUBOJ_QUESTION_SECONDS = 20
export const SUBOJ_ORDER_SECONDS = 45
// Hudobná otázka (Daniel 18. 12. 2026): ukážka hrá automaticky od
// spustenia časomiery na TV a moderátorovi, časomiera je 30 s.
export const SUBOJ_MUSIC_SECONDS = 30
// Poistka pre odpovede na ceste: tím ťukne v čase, ale pomalá sieť alebo
// vyťažený server pri 15 tímoch doručí odpoveď až po konci časomiery.
// Odhalenie preto čaká ešte túto dobu a odpoveď doručená v nej sa zapíše
// (čas sa zastropuje na dĺžku časomiery). Klient po konci časomiery nové
// ťuknutie nepovolí, takže sa nedá odpovedať až po odhalení.
// RPC suboj_answer má v DB kratšiu poistku (2 s); odpoveď medzi 2 s a
// touto hranicou zapíše záložný verziou strážený zápis nižšie.
const ANSWER_GRACE_MS = 8000
// Predvolený moderátorský PIN je tajné nastavenie servera (Supabase
// secret SUBOJ_DEFAULT_PIN), nie je v kóde ani v klientovi. Prázdne pole
// pri vytváraní večera znamená tento PIN; pri odomykaní moderátora aj TV
// ho treba zadať, prázdne pole nestačí (Daniel, 17. 12. 2026).
/** Porovnanie PIN-u v konštantnom čase (dĺžka ani prefix neprezradia,
 *  koľko znakov sedí). PIN sa nikde neukladá — ani jeho hash v stave
 *  večera, odkiaľ by šiel offline prebrať (4–8 číslic). */
function samePin(a: string, b: string): boolean {
  let diff = a.length ^ b.length
  const len = Math.max(a.length, b.length)
  for (let i = 0; i < len; i++) {
    diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0)
  }
  return diff === 0
}

function defaultSubojPin(): string {
  const pin = envGet('SUBOJ_DEFAULT_PIN').trim()
  if (!/^\d{4,8}$/.test(pin)) {
    throw new Error('Predvolený PIN nie je nastavený na serveri. Zadaj vlastný PIN.')
  }
  return pin
}
const TIEBREAK_ANSWER = 2494 // výška Kriváňa v metroch
// Starý nedokončený večer sa po 2 hodinách bez skutočnej aktivity
// (akcia moderátora/tímu, nie polling ani heartbeat) sám ukončí a
// odznak NAŽIVO svieti len pri aktivite v tomto okne (Daniel, 22. 12. 2026).
const SUBOJ_INACTIVITY_MS = 2 * 60 * 60_000

export type SubojPhase =
  | 'lobby'
  | 'practice'
  | 'question'
  | 'reveal'
  | 'standings'
  | 'break'
  | 'tiebreak'
  | 'finished'

export type SubojQType = 'klasicka' | 'obrazkova' | 'hudobna' | 'zoradovacka'
export type SubojBreakMode = 'kazde' | 'dve-styri' | 'polovica' | 'ziadne'

export interface SubojQuestion {
  key: string
  type: SubojQType
  category: string
  question: string
  /** Možnosti v pôvodnom poradí (správna = correct). Server ich pri
   *  otvorení otázky náhodne premieša (current.order). */
  options: string[]
  correct: number
  /** Zoraďovačka: položky v správnom poradí + poznámky (roky/hodnoty),
   *  poznámky sa ukážu až pri odhalení. */
  items?: string[]
  notes?: string[]
  /** Obrázková: id obrázka z banky Čo je to?. Klientovi ide len
   *  media proxy URL s kľúčom otázky (suboj-img), nikdy id ani
   *  priama Wikimedia URL s názvom v ceste. */
  imageId?: number
  /** Obrázkové balíčky O01–O10 (Daniel 17. 12. 2026): obrázok je
   *  najprv rozmazaný a počas časomiery sa postupne odkrýva. */
  imageReveal?: boolean
  /** Zaujímavosť + obrázok k nej — až po odhalení. */
  fact: string
  factImage?: string | null
  /** Hudobná: iTunes preview — len serverový stav; klientovi ide
   *  media proxy URL s kľúčom otázky (suboj-audio), nikdy priama
   *  Apple URL. */
  previewUrl?: string | null
  artist?: string
  difficulty: 1 | 2 | 3
  source: 'banka' | 'podnik' | 'tim' | 'moderator'
}

export interface SubojTeam {
  id: string
  name: string
  color: string
  avatar: string
  captain: string
  members: number
  tokenHash: string
  score: number
  roundScores: number[]
  correct: number
  fastestMs: number | null
  joinedAt: string
  lastSeenAt: string
  removed?: boolean
  /** Testovací tím (?test=1 alebo názov „Zz…“) — celý večer potom
   *  patrí len do testovacieho archívu, nikdy do skutočnej ligy. */
  test?: boolean
}

export interface SubojCurrent {
  /** Index do questions (resp. practice pri cvičných). */
  index: number
  practice: boolean
  /** Permutácia možností/položiek, ako ich vidia telefóny a TV. */
  order: number[]
  /** Časomiera: null = moderátor ešte číta otázku, možnosti skryté. */
  startedAt: string | null
  endsAt: string | null
  seconds: number
  answers: Record<string, { choice: number | number[]; at: string; ms: number }>
  revealed: boolean
  /** Neuhádnuteľný kľúč média tejto otázky (media-proxy.ts): view ho
   *  posiela len v imageUrl/previewUrl proxy URL a endpoint ho overí
   *  voči kviz_state. Rotuje pri každom openQuestion, takže URL
   *  predchádzajúcej otázky prestane platiť. Staré večery bez kľúča
   *  médium nedostanú, kým sa neotvorí ďalšia otázka. */
  mediaKey?: string | null
  points: Record<string, number>
  /** Automatická kontrola bodovania (Daniel 16. 12. 2026 večer):
   *  server po odhalení prepočíta body z odpovedí a časov a nesúlad
   *  sám opraví — moderátor pri 12 tímoch nemusí nič sledovať. */
  audit?: { at: string; ok: boolean; fixes: string[] }
  auditCorrectIds?: string[]
}

export interface SubojCmaranica {
  drawerTeamId: string
  drawerTeamName: string
  word: string
  category: string
  strokes: unknown[]
  buzzes: { teamId: string; teamName: string; at: string }[]
  state: 'drawing' | 'revealed'
  roundNo: number
  usedWords: string[]
}

export interface SubojState {
  suboj: true
  version: number
  phase: SubojPhase
  createdAt: string
  test: boolean
  hostTokenHash: string
  tvTokenHashes: string[]
  tvEnded?: boolean
  tvDisplay?: 'auto' | 'standings' | 'break' | 'league'
  /** Jedna hra v rámci večera (nová hra v tom istom večeri = nové id) —
   *  kľúč záznamu v histórii/lige, aby sa večer nezapísal dvakrát. */
  gameId?: string
  /** Kedy hra skončila (finále/tipovačka/ukončenie moderátorom). */
  finishedAt?: string | null
  /** Posledná skutočná aktivita (nie polling/heartbeat). */
  lastActivityAt?: string | null
  /** Večer ukončený automaticky pre nečinnosť — nepatrí do histórie/ligy. */
  expired?: boolean
  /** Inštruktážne video na TV (Daniel 18. 12. 2026): koniec prehrávania.
   *  Moderátor ho spustí tlačidlom v lobby, vie ho zastaviť; po skončení
   *  sa TV sama vráti do lobby. */
  introVideoEndsAt?: string | null
  /** Heartbeat TV obrazovky — moderátor vidí, či je TV pripojená. */
  tvLastSeenAt?: string | null
  /** Začiatočný odpočet 60 s (Daniel 16. 12. 2026): koniec odpočtu. */
  countdownEndsAt?: string | null
  /** Pozastavený večer (dávka 1, 18. 12. 2026): čas pozastavenia.
   *  Kým je nastavený, časomiera/prestávka/odpočet stoja (lenivé
   *  prechody aj odpovede sú zablokované) a pri pokračovaní sa všetky
   *  časovače posunú o dĺžku pauzy. Tímy aj TV ostávajú pripojené. */
  pausedAt?: string | null
  /** Posledné preskočenie otázky moderátorom (bez bodov) — klient
   *  podľa neho krátko ukáže oznam tímom aj na TV. */
  lastSkippedAt?: string | null
  venue: string
  theme: string
  /** Názov balíčka tak, ako ho moderátor pozná (pevný label / názov
   *  vlastného balíčka z editora); pri témach chýba. Ukladá sa pri
   *  vytvorení večera, aby premenovanie/zmazanie balíčka v editore
   *  nezmenilo bežiaci večer ani zápis do histórie. */
  themeLabel?: string
  settings: { rounds: number; perRound: number; breakMinutes: number }
  breakVote: { open: boolean; votes: Record<string, SubojBreakMode>; result: SubojBreakMode | null }
  teams: SubojTeam[]
  questions: SubojQuestion[]
  practice: SubojQuestion[]
  /** Ďalšia otázka na otvorenie (0-based do questions). */
  nextIndex: number
  current: SubojCurrent | null
  breakEndsAt: string | null
  breakAfterRound: number | null
  cmaranica: SubojCmaranica | null
  ratings: Record<string, { sum: number; count: number; ratedBy?: string[] }>
  teamQuestions: {
    id: string
    /** Id tímu (strop 3 otázky/tím/večer); staré záznamy ho nemajú. */
    teamId?: string
    teamName: string
    text: string
    options: string[]
    correct: number
    at: string
    status: 'nova' | 'schvalena' | 'zamietnuta'
  }[]
  tieGuesses: Record<string, number>
  /** Tipovačka skutočne bežala (remíza o víťaza) — inak sa vo finále neukazuje. */
  tiebreakRan?: boolean
  winnerIds: string[]
  log: string[]
  /** Súhrnné upozornenia pre moderátora z automatických poistiek —
   *  len informácia, zásah moderátora netreba. */
  hostAlerts?: string[]
  lastAudit?: { questionIndex: number; practice: boolean; at: string; ok: boolean; fixes: string[] } | null
}

export function isSubojGame(game: Game): boolean {
  if (game.mode !== 'kviz') return false
  const raw = game.kviz_state as { suboj?: unknown } | null
  return !!raw && typeof raw === 'object' && raw.suboj === true
}

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)]
}

function uid(): string {
  return generateToken().slice(0, 12)
}

// ---------------------------------------------------------------------------
// Zoštíhlenie stavu (zrýchlenie pre 15 tímov, 16. 12. 2026): otázky z bánk
// sa v DB ukladajú len ako odkaz (key) + to, čo sa z banky nedá odvodiť
// (náhodné možnosti obrázkovej/hudobnej, previewUrl). Texty, správne
// odpovede, zaujímavosti a obrázky sa pri čítaní doplnia z bánk v kóde.
// Stav večera tak klesne z ~35 kB na ~10 kB a každý zápis/čítanie pri
// 15 tímoch je výrazne lacnejšie. Staré večery s plnými otázkami fungujú
// ďalej — pri prvom zápise sa zoštíhlia.
// ---------------------------------------------------------------------------

const KVIZ_BY_ID = new Map(KVIZ_QUESTIONS.map((q) => [q.id, q]))
const OBRAZOK_BY_ID = new Map(OBRAZKY.map((o) => [o.id, o]))
const ZORADOVACKA_BY_ID = new Map(SUBOJ_ZORADOVACKY.map((z) => [z.id, z]))

// Vlastné otázky balíčkov F/M (kľúče mv-/mz-/ov-/hv-) nie sú v bankách,
// takže sa nesmú zoštíhľovať na odkaz — text, možnosti, správna odpoveď
// ani zaujímavosť by sa nedali obnoviť (moderátor ich v Kontrole setu
// nevidel). Ukladajú sa celé; už zoštíhlené večery sa obnovia z balíčka.
function isCustomPackQuestion(q: SubojQuestion): boolean {
  return /^(mv|mz|ov|hv)-/.test(String(q?.key ?? ''))
}

let customSpecByKey: Map<string, SubojBalikPolozka> | null = null
function customPackSpec(key: string): SubojBalikPolozka | null {
  if (!customSpecByKey) {
    customSpecByKey = new Map()
    for (const pack of Object.values(FIXED_PACKS)) {
      for (const spec of [...pack.practice, ...pack.questions]) {
        if (spec.type === 'klasicka-vlastna') customSpecByKey.set(`mv-${pack.label}-${spec.question}`, spec)
        else if (spec.type === 'zoradovacka-vlastna') customSpecByKey.set(`mz-${pack.label}-${spec.prompt}-${spec.items[0]}`, spec)
        else if (spec.type === 'obrazkova-vlastna') customSpecByKey.set(`ov-${pack.label}-${spec.id}-${spec.question}`, spec)
        else if (spec.type === 'hudobna-vlastna') customSpecByKey.set(`hv-${pack.label}-${spec.id}`, spec)
      }
    }
  }
  return customSpecByKey.get(key) ?? null
}

function hydrateCustomQuestion(q: SubojQuestion): SubojQuestion {
  const spec = customPackSpec(q.key)
  if (!spec) return q
  if (spec.type === 'klasicka-vlastna') {
    return { ...q, category: spec.category ?? 'Hudobné kvízy', question: spec.question, options: [...spec.options], correct: spec.correct, fact: spec.fact, difficulty: spec.difficulty }
  }
  if (spec.type === 'zoradovacka-vlastna') {
    return { ...q, category: spec.category ?? 'Hudobné kvízy', question: spec.prompt, options: [], correct: -1, items: [...spec.items], notes: [...spec.notes], fact: spec.fact, difficulty: spec.difficulty }
  }
  if (spec.type === 'obrazkova-vlastna') {
    return { ...q, category: spec.category, question: spec.question, options: [...spec.options], correct: 0, imageId: spec.id, fact: spec.fact, difficulty: spec.difficulty }
  }
  if (spec.type === 'hudobna-vlastna') {
    return { ...q, category: spec.category, question: 'Ktorá pesnička hrá?', options: [...spec.options], correct: 0, fact: spec.fact, artist: spec.artist, difficulty: spec.difficulty }
  }
  return q
}

function hydrateQuestion(q: SubojQuestion): SubojQuestion {
  if (!q || q.source !== 'banka') return q
  if (isCustomPackQuestion(q)) return q.question && q.fact ? q : hydrateCustomQuestion(q)
  if (q.question) return q
  const id = Number(String(q.key).slice(1))
  if (q.type === 'klasicka') {
    const b = KVIZ_BY_ID.get(id)
    if (!b) return q
    return {
      ...q,
      category: b.category,
      question: b.question,
      options: [...b.options],
      correct: b.correct,
      fact: b.fact ?? `Správna odpoveď: ${b.options[b.correct]}.`,
      factImage: KVIZ_FACT_IMAGES[b.id] ?? null,
      difficulty: b.difficulty,
    }
  }
  if (q.type === 'zoradovacka') {
    const z = ZORADOVACKA_BY_ID.get(id)
    if (!z) return q
    return {
      ...q,
      category: 'Zoraďovačka',
      question: z.prompt,
      options: [],
      correct: -1,
      items: [...z.items],
      notes: [...z.notes],
      fact: z.fact,
      difficulty: z.difficulty,
    }
  }
  if (q.type === 'obrazkova') {
    const img = q.imageId != null ? OBRAZOK_BY_ID.get(q.imageId) : undefined
    return {
      ...q,
      category: img ? OBRAZOK_KATEGORIE[img.category] : q.category,
      question: 'Čo je na obrázku?',
      fact: img
        ? `Na obrázku je ${img.name} (kategória ${OBRAZOK_KATEGORIE[img.category]}).`
        : q.fact,
    }
  }
  if (q.type === 'hudobna') {
    return {
      ...q,
      question: 'Ktorá pesnička hrá?',
      fact: `Hrala skladba „${q.options[q.correct] ?? ''}" od ${q.artist ?? ''}.`,
    }
  }
  return q
}

function slimQuestion(q: SubojQuestion): SubojQuestion {
  if (!q || q.source !== 'banka' || isCustomPackQuestion(q)) return q
  if (q.type === 'klasicka' || q.type === 'zoradovacka') {
    return { key: q.key, type: q.type, difficulty: q.difficulty, source: q.source } as SubojQuestion
  }
  if (q.type === 'obrazkova') {
    return {
      key: q.key, type: q.type, options: q.options, correct: q.correct,
      imageId: q.imageId, imageReveal: q.imageReveal,
      difficulty: q.difficulty, source: q.source,
    } as SubojQuestion
  }
  // hudobna: možnosti (náhodní distraktori), preview a interpret ostanú
  return {
    key: q.key, type: q.type, category: q.category, options: q.options,
    correct: q.correct, previewUrl: q.previewUrl ?? null, artist: q.artist,
    difficulty: q.difficulty, source: q.source,
  } as SubojQuestion
}

function hydrateState(state: SubojState): SubojState {
  state.questions = (state.questions ?? []).map(hydrateQuestion)
  state.practice = (state.practice ?? []).map(hydrateQuestion)
  return state
}

/** Hydratácia len aktuálnej otázky (polling): pohľad tímu/TV/moderátora
 *  počas večera nepotrebuje texty všetkých 54 otázok, stačí bežiaca.
 *  Moderátor v lobby (kontrola setu) dostáva hydratáciu celú. */
function hydrateCurrentOnly(state: SubojState): SubojState {
  const cur = state.current
  if (cur) {
    const arr = cur.practice ? state.practice : state.questions
    if (arr && arr[cur.index]) arr[cur.index] = hydrateQuestion(arr[cur.index])
  }
  return state
}

function slimState(state: SubojState): SubojState {
  // Staré večery majú v stave ešte pinHash — pri každom zápise sa
  // zahodí, aby hash PIN-u v DB nezostával (PIN platí len secret).
  const { pinHash: _legacyPinHash, ...rest } = state as SubojState & { pinHash?: unknown }
  return {
    ...rest,
    questions: (state.questions ?? []).map(slimQuestion),
    practice: (state.practice ?? []).map(slimQuestion),
    // Log rastie celý večer — v DB stačí posledných 60 záznamov.
    log: (state.log ?? []).slice(-60),
  }
}

async function fetchSubojGame(
  code: string,
  hydrate: 'all' | 'current' = 'current',
): Promise<{ game: Game; state: SubojState }> {
  if (!isValidGameCode(code)) {
    throw new Error('Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.')
  }
  const { data, error } = await supabase
    .from('games')
    .select('id, code, status, mode, kviz_state')
    .eq('code', code.trim().toUpperCase())
    .maybeSingle()
  if (error || !data) throw new Error('Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.')
  const game = data as Game
  if (!isSubojGame(game)) {
    throw new Error('Tento kód patrí bežnej hre ?BLIZKO!, nie Súboju mozgov.')
  }
  const raw = game.kviz_state as SubojState
  return { game, state: hydrate === 'current' ? hydrateCurrentOnly(raw) : hydrateState(raw) }
}

/** Verziou strážený zápis stavu večera (vzor updateModeState).
 *  opts.initial: už načítaný stav z akcie (ušetrí jedno čítanie; verzia
 *  stráži, pri konflikte sa načítava znova). opts.bumpVersion=false:
 *  zápis bez zvýšenia verzie (heartbeat) — súbežné odpovede potom
 *  nemusia opakovať pokus, lebo ich verzia stále sedí. */
async function updateSuboj(
  code: string,
  mutate: (s: SubojState) => SubojState | null,
  opts: { initial?: { game: Game; state: SubojState }; bumpVersion?: boolean; touchActivity?: boolean; tries?: number } = {},
): Promise<{ game: Game; state: SubojState; changed: boolean }> {
  const tries = opts.tries ?? 30
  let pending = opts.initial ?? null
  for (let attempt = 0; attempt < tries; attempt++) {
    const { game, state } = pending ?? (await fetchSubojGame(code))
    pending = null
    // Bez hlbokého klonu celého stavu pri každom pokuse: mutate pracuje
    // na čerstvo načítanom stave, pri konflikte sa načítava znova.
    // Očakávanú verziu treba zachytiť pred mutáciou (next === state).
    const expectedVersion = state.version
    const next = mutate(state)
    if (!next) return { game, state, changed: false }
    if (opts.touchActivity !== false && opts.bumpVersion !== false) {
      next.lastActivityAt = new Date().toISOString()
    }
    next.version = opts.bumpVersion === false ? expectedVersion : expectedVersion + 1
    const { data: updated, error } = await supabase
      .from('games')
      .update({ kviz_state: slimState(next), status: next.phase === 'finished' ? 'finished' : next.phase === 'lobby' ? 'lobby' : 'playing' })
      .eq('id', game.id)
      .eq('kviz_state->>version', String(expectedVersion))
      .select('id')
      .maybeSingle()
    if (error) throw new Error('Stav večera sa nepodarilo uložiť — skús to znova.')
    if (updated) {
      return { game, state: next, changed: true }
    }
    if (attempt + 1 < tries) {
      // Rozptýlený backoff: 15 tímov naraz sa nebije v rovnakom rytme.
      await new Promise((r) => setTimeout(r, Math.random() * Math.min(180, 12 * 2 ** attempt)))
    }
  }
  throw new Error('Stav večera sa nepodarilo aktualizovať — skús to znova.')
}


// ---------------------------------------------------------------------------
// Atomické zápisy cez Postgres RPC (migrácia 0027_suboj_atomicke_zapisy):
// odpoveď, hlas a pripojenie tímu sa zapíšu jedným UPDATE s row lockom
// priamo v databáze, takže 15 súbežných tímov sa nebije o verziu celého
// stavu cez HTTP retry. Kým migrácia nie je aplikovaná, RPC neexistuje
// a kód padá späť na verziou strážený zápis (updateSuboj) — funkčnosť
// ostáva, len rýchlosť je stará. Chýbajúce RPC sa znovu skúša po 5 min.
// ---------------------------------------------------------------------------

let rpcMissingUntil = 0

async function subojRpc(
  fn: string,
  args: Record<string, unknown>,
): Promise<Record<string, unknown> | null> {
  if (Date.now() < rpcMissingUntil) return null
  const { data, error } = await supabase.rpc(fn, args)
  if (error) {
    const msg = String(error.message ?? '')
    if (
      error.code === 'PGRST202' ||
      error.code === '42883' ||
      msg.includes('Could not find the function') ||
      msg.includes('does not exist')
    ) {
      rpcMissingUntil = Date.now() + 5 * 60_000
      return null
    }
    throw new Error('Stav večera sa nepodarilo uložiť — skús to znova.')
  }
  return (data ?? {}) as Record<string, unknown>
}

function rpcError(result: Record<string, unknown>): void {
  if (typeof result.error === 'string' && result.error) throw new Error(result.error)
}

async function assertHost(state: SubojState, token: string): Promise<void> {
  if (!token || (await hashToken(token)) !== state.hostTokenHash) {
    throw new Error('Moderátorská verzia je zamknutá PIN-om.')
  }
}

function assertNotPaused(state: SubojState): void {
  if (state.pausedAt) {
    throw new Error('Večer je pozastavený — moderátor ho musí najprv pokračovať.')
  }
}

async function assertTvOrHost(state: SubojState, token: string): Promise<void> {
  const h = token ? await hashToken(token) : ''
  if (h !== state.hostTokenHash && !state.tvTokenHashes.includes(h)) {
    throw new Error('TV obrazovka je zamknutá moderátorským PIN-om.')
  }
}

async function findTeam(state: SubojState, token: string): Promise<SubojTeam> {
  const h = token ? await hashToken(token) : ''
  const team = state.teams.find((t) => !t.removed && t.tokenHash === h)
  if (!team) throw new Error('Tento telefón nie je pripojený ako tím. Pripoj sa kódom večera.')
  return team
}

function activeTeams(state: SubojState): SubojTeam[] {
  return state.teams.filter((t) => !t.removed)
}

function roundOf(state: SubojState, index: number): number {
  return Math.floor(index / state.settings.perRound) + 1
}

function isFinaleRound(state: SubojState, index: number): boolean {
  return roundOf(state, index) >= state.settings.rounds
}

function breakDueAfterRound(state: SubojState, round: number): boolean {
  if (round >= state.settings.rounds) return false
  const mode = state.breakVote.result ?? 'dve-styri'
  if (mode === 'kazde') return true
  if (mode === 'dve-styri') return round === 2 || round === 4
  if (mode === 'polovica') return round === Math.ceil(state.settings.rounds / 2)
  return false
}

// ---------------------------------------------------------------------------
// Generovanie setu otázok: typy sa miešajú kdekoľvek, kategórie kôl nie sú
// pevné. Obtiažnosť mix 30 % ľahké / 50 % stredné / 20 % ťažké.
// Banka: Krčmový kvíz 1010 + Čo je to? 1222 obrázkov + Hádaj pesničku 615
// + zoraďovačky — spolu výrazne nad cieľom 400–500 otázok pre Súboj mozgov.
// ---------------------------------------------------------------------------

const THEMES: Record<string, string | null> = {
  balik1: null,
  balik2: null,
  balik3: null,
  balik4: null,
  balik5: null,
  balik6: null,
  balik7: null,
  balik8: null,
  balik9: null,
  balik10: null,
  balikM1: null,
  balikM2: null,
  balikM3: null,
  balikM4: null,
  balikM5: null,
  balikM6: null,
  balikM7: null,
  balikM8: null,
  balikM9: null,
  balikM10: null,
  balikF1: null,
  balikF2: null,
  balikF3: null,
  balikF4: null,
  balikF5: null,
  balikF6: null,
  balikF7: null,
  balikF8: null,
  balikF9: null,
  balikF10: null,
  balik11: null,
  balik12: null,
  balik13: null,
  balik14: null,
  balik15: null,
  balik16: null,
  balik17: null,
  balik18: null,
  balik19: null,
  balik20: null,
  balikSK1: null,
  balikSK2: null,
  balikSK3: null,
  balikSK4: null,
  balikSK5: null,
  balikSK6: null,
  balikSK7: null,
  balikSK8: null,
  balikSK9: null,
  balikSK10: null,
  balikV1: null,
  balikV2: null,
  balikV3: null,
  balikV4: null,
  balikV5: null,
  balikV6: null,
  balikV7: null,
  balikV8: null,
  balikV9: null,
  balikV10: null,
  balikO1: null,
  balikO2: null,
  balikO3: null,
  balikO4: null,
  balikO5: null,
  balikO6: null,
  balikO7: null,
  balikO8: null,
  balikO9: null,
  balikO10: null,
  mix: null,
  slovensko: 'Slovensko',
  sport: 'Šport',
  film: 'Film a TV',
  hudba: 'Hudba',
  veda: 'Veda',
  historia: 'História',
  priroda: 'Príroda a zvieratá',
}

function difficultyPlan(total: number): (1 | 2 | 3)[] {
  const easy = Math.round(total * 0.3)
  const hard = Math.round(total * 0.2)
  const mid = total - easy - hard
  return shuffle([
    ...Array<1>(easy).fill(1),
    ...Array<2>(mid).fill(2),
    ...Array<3>(hard).fill(3),
  ])
}

function classicQuestion(difficulty: 1 | 2 | 3, theme: string, used: Set<string>): SubojQuestion | null {
  const themeCat = THEMES[theme] ?? null
  let pool = KVIZ_QUESTIONS.filter((q) => q.difficulty === difficulty && !used.has(`k${q.id}`))
  // Tematický večer: zhruba polovica klasických otázok z témy.
  if (themeCat && Math.random() < 0.55) {
    const themed = pool.filter((q) => q.category === themeCat)
    if (themed.length > 0) pool = themed
  }
  if (pool.length === 0) pool = KVIZ_QUESTIONS.filter((q) => !used.has(`k${q.id}`))
  if (pool.length === 0) return null
  const q = pick(pool)
  used.add(`k${q.id}`)
  return {
    key: `k${q.id}`,
    type: 'klasicka',
    category: q.category,
    question: q.question,
    options: [...q.options],
    correct: q.correct,
    fact: q.fact ?? `Správna odpoveď: ${q.options[q.correct]}.`,
    factImage: KVIZ_FACT_IMAGES[q.id] ?? null,
    difficulty: q.difficulty,
    source: 'banka',
  }
}

function pictureQuestion(difficulty: 1 | 2 | 3, used: Set<string>): SubojQuestion | null {
  let pool = OBRAZKY.filter((o) => o.difficulty === difficulty && !used.has(`o${o.id}`))
  if (pool.length === 0) pool = OBRAZKY.filter((o) => !used.has(`o${o.id}`))
  if (pool.length === 0) return null
  const img = pick(pool)
  used.add(`o${img.id}`)
  const distractors = shuffle(
    OBRAZKY.filter((o) => o.category === img.category && o.id !== img.id && o.name !== img.name),
  ).slice(0, 3)
  if (distractors.length < 3) return null
  const options = shuffle([img.name, ...distractors.map((d) => d.name)])
  return {
    key: `o${img.id}`,
    type: 'obrazkova',
    category: OBRAZOK_KATEGORIE[img.category],
    question: 'Čo je na obrázku?',
    options,
    correct: options.indexOf(img.name),
    imageId: img.id,
    fact: `Na obrázku je ${img.name} (kategória ${OBRAZOK_KATEGORIE[img.category]}).`,
    difficulty: img.difficulty,
    source: 'banka',
  }
}

async function musicPreview(songId: number): Promise<string | null> {
  try {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 6000)
    try {
      const res = await fetch(`https://itunes.apple.com/lookup?id=${songId}&country=SK`, {
        signal: ctrl.signal,
        headers: { 'User-Agent': 'Blizko/1.0 (blizko.win)' },
      })
      if (!res.ok) return null
      const data = (await res.json()) as { results?: { trackId?: number; previewUrl?: string }[] }
      const hit = (data.results ?? []).find((r) => r.trackId === songId) ?? data.results?.[0]
      return hit?.previewUrl ?? null
    } finally {
      clearTimeout(timer)
    }
  } catch {
    return null
  }
}

async function musicQuestion(
  difficulty: 1 | 2 | 3,
  used: Set<string>,
): Promise<SubojQuestion | null> {
  // Hudobná ukážka: známe skladby (obtiažnosť 1–3 z banky Hádaj pesničku),
  // možnosti sú názvy skladieb, ukážka sa streamuje z Apple.
  for (let attempt = 0; attempt < 6; attempt++) {
    const pool = PESNICKY.filter(
      (s) =>
        (difficulty === 3 ? s.difficulty === 3 : s.difficulty === difficulty) &&
        !used.has(`p${s.id}`),
    )
    if (pool.length === 0) return null
    const song = pick(pool)
    const previewUrl = await musicPreview(song.id)
    if (!previewUrl) {
      used.add(`p${song.id}`)
      continue
    }
    used.add(`p${song.id}`)
    const distractors = shuffle(
      PESNICKY.filter((s) => s.category === song.category && s.id !== song.id && s.title !== song.title),
    ).slice(0, 3)
    if (distractors.length < 3) continue
    const options = shuffle([song.title, ...distractors.map((d) => d.title)])
    return {
      key: `p${song.id}`,
      type: 'hudobna',
      category: song.category,
      question: 'Ktorá pesnička hrá?',
      options,
      correct: options.indexOf(song.title),
      fact: `Hrala skladba „${song.title}" od ${song.artist}.`,
      previewUrl,
      artist: song.artist,
      difficulty: song.difficulty <= 1 ? 1 : song.difficulty === 2 ? 2 : 3,
      source: 'banka',
    }
  }
  return null
}

function orderingQuestion(difficulty: 1 | 2 | 3, used: Set<string>): SubojQuestion | null {
  let pool = SUBOJ_ZORADOVACKY.filter((z) => z.difficulty === difficulty && !used.has(`z${z.id}`))
  if (pool.length === 0) pool = SUBOJ_ZORADOVACKY.filter((z) => !used.has(`z${z.id}`))
  if (pool.length === 0) return null
  const z = pick(pool)
  used.add(`z${z.id}`)
  return {
    key: `z${z.id}`,
    type: 'zoradovacka',
    category: 'Zoraďovačka',
    question: z.prompt,
    options: [],
    correct: -1,
    items: [...z.items],
    notes: [...z.notes],
    fact: z.fact,
    difficulty: z.difficulty,
    source: 'banka',
  }
}

async function generateQuestion(
  type: SubojQType,
  difficulty: 1 | 2 | 3,
  theme: string,
  used: Set<string>,
): Promise<SubojQuestion | null> {
  if (type === 'obrazkova') return pictureQuestion(difficulty, used) ?? classicQuestion(difficulty, theme, used)
  if (type === 'zoradovacka') return orderingQuestion(difficulty, used) ?? classicQuestion(difficulty, theme, used)
  if (type === 'hudobna') return (await musicQuestion(difficulty, used)) ?? classicQuestion(difficulty, theme, used)
  return classicQuestion(difficulty, theme, used)
}

/**
 * Rozlíši položku pevného balíčka na plnú otázku z bánk.
 * `media=false` je pre editor balíčkov: hudobná otázka sa rozlíši
 * len z banky (text, možnosti, interpret) a NEvolá iTunes — editor
 * nesmie závisieť od siete a previewUrl nepotrebuje.
 */
async function balikQuestion(
  spec: SubojBalikPolozka,
  label: string,
  media = true,
): Promise<SubojQuestion> {
  if (spec.type === 'klasicka-vlastna') {
    return {
      key: `mv-${label}-${spec.question}`, type: 'klasicka', category: spec.category ?? 'Hudobné kvízy', question: spec.question,
      options: [...spec.options], correct: spec.correct, fact: spec.fact,
      difficulty: spec.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'zoradovacka-vlastna') {
    return {
      key: `mz-${label}-${spec.prompt}-${spec.items[0]}`, type: 'zoradovacka', category: spec.category ?? 'Hudobné kvízy', question: spec.prompt,
      options: [], correct: -1, items: [...spec.items], notes: [...spec.notes], fact: spec.fact,
      difficulty: spec.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'obrazkova-vlastna') {
    const img = OBRAZOK_BY_ID.get(spec.id)
    if (!img) throw new Error(`${label}: obrázok ${spec.id} chýba.`)
    return {
      key: `ov-${label}-${spec.id}-${spec.question}`, type: 'obrazkova', category: spec.category,
      question: spec.question, options: [...spec.options], correct: 0, imageId: img.id,
      imageReveal: /^O\d/.test(label) || undefined,
      fact: spec.fact, difficulty: spec.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'hudobna-vlastna') {
    let previewUrl: string | null = null
    for (let attempt = 0; media && attempt < 3 && !previewUrl; attempt++) previewUrl = await musicPreview(spec.id)
    if (media && !previewUrl) throw new Error(`${label}: ukážka skladby „${spec.title}“ sa nepodarila načítať. Skús vytvoriť večer znova.`)
    return {
      key: `hv-${label}-${spec.id}`, type: 'hudobna', category: spec.category, question: 'Ktorá pesnička hrá?',
      options: [...spec.options], correct: 0,
      fact: spec.fact, previewUrl, artist: spec.artist,
      difficulty: spec.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'klasicka') {
    const q = KVIZ_BY_ID.get(spec.id)
    if (!q) throw new Error(`${label}: klasická otázka ${spec.id} chýba.`)
    return {
      key: `k${q.id}`, type: 'klasicka', category: q.category, question: q.question,
      options: [...q.options], correct: q.correct,
      fact: q.fact ?? `Správna odpoveď: ${q.options[q.correct]}.`,
      factImage: KVIZ_FACT_IMAGES[q.id] ?? null, difficulty: q.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'obrazkova') {
    const img = OBRAZOK_BY_ID.get(spec.id)
    if (!img || spec.options[0] !== img.name) throw new Error(`${label}: obrázok ${spec.id} nesedí.`)
    return {
      key: `o${img.id}`, type: 'obrazkova', category: OBRAZOK_KATEGORIE[img.category],
      question: 'Čo je na obrázku?', options: [...spec.options], correct: 0, imageId: img.id,
      fact: `Na obrázku je ${img.name} (kategória ${OBRAZOK_KATEGORIE[img.category]}).`,
      difficulty: img.difficulty, source: 'banka',
    }
  }
  if (spec.type === 'zoradovacka') {
    const z = ZORADOVACKA_BY_ID.get(spec.id)
    if (!z) throw new Error(`${label}: zoraďovačka ${spec.id} chýba.`)
    return {
      key: `z${z.id}`, type: 'zoradovacka', category: 'Zoraďovačka', question: z.prompt,
      options: [], correct: -1, items: [...z.items], notes: [...z.notes], fact: z.fact,
      difficulty: z.difficulty, source: 'banka',
    }
  }
  const song = PESNICKY.find((s) => s.id === spec.id)
  if (!song || spec.options[0] !== song.title) throw new Error(`${label}: pesnička ${spec.id} nesedí.`)
  let previewUrl: string | null = null
  for (let attempt = 0; media && attempt < 3 && !previewUrl; attempt++) previewUrl = await musicPreview(song.id)
  if (media && !previewUrl) throw new Error(`${label}: ukážka skladby „${song.title}“ sa nepodarila načítať. Skús vytvoriť večer znova.`)
  return {
    key: `p${song.id}`, type: 'hudobna', category: song.category, question: 'Ktorá pesnička hrá?',
    options: [...spec.options], correct: 0,
    fact: `Hrala skladba „${song.title}" od ${song.artist}.`, previewUrl, artist: song.artist,
    difficulty: song.difficulty <= 1 ? 1 : song.difficulty === 2 ? 2 : 3, source: 'banka',
  }
}

const FIXED_PACKS: Record<string, { label: string; practice: SubojBalikPolozka[]; questions: SubojBalikPolozka[] }> = {
  balik1: { label: '01 test', practice: SUBOJ_BALIK1_PRACTICE, questions: SUBOJ_BALIK1_QUESTIONS },
  balik2: { label: '02', practice: SUBOJ_BALIK2_PRACTICE, questions: SUBOJ_BALIK2_QUESTIONS },
  balik3: { label: '03', practice: SUBOJ_BALIK3_PRACTICE, questions: SUBOJ_BALIK3_QUESTIONS },
  balik4: { label: '04', practice: SUBOJ_BALIK4_PRACTICE, questions: SUBOJ_BALIK4_QUESTIONS },
  balik5: { label: '05', practice: SUBOJ_BALIK5_PRACTICE, questions: SUBOJ_BALIK5_QUESTIONS },
  balik6: { label: '06', practice: SUBOJ_BALIK6_PRACTICE, questions: SUBOJ_BALIK6_QUESTIONS },
  balik7: { label: '07', practice: SUBOJ_BALIK7_PRACTICE, questions: SUBOJ_BALIK7_QUESTIONS },
  balik8: { label: '08', practice: SUBOJ_BALIK8_PRACTICE, questions: SUBOJ_BALIK8_QUESTIONS },
  balik9: { label: '09', practice: SUBOJ_BALIK9_PRACTICE, questions: SUBOJ_BALIK9_QUESTIONS },
  balik10: { label: '10', practice: SUBOJ_BALIK10_PRACTICE, questions: SUBOJ_BALIK10_QUESTIONS },
  balikM1: { label: 'M01', practice: SUBOJ_BALIK_M1_PRACTICE, questions: SUBOJ_BALIK_M1_QUESTIONS },
  balikM2: { label: 'M02', practice: SUBOJ_BALIK_M2_PRACTICE, questions: SUBOJ_BALIK_M2_QUESTIONS },
  balikM3: { label: 'M03', practice: SUBOJ_BALIK_M3_PRACTICE, questions: SUBOJ_BALIK_M3_QUESTIONS },
  balikM4: { label: 'M04', practice: SUBOJ_BALIK_M4_PRACTICE, questions: SUBOJ_BALIK_M4_QUESTIONS },
  balikM5: { label: 'M05', practice: SUBOJ_BALIK_M5_PRACTICE, questions: SUBOJ_BALIK_M5_QUESTIONS },
  balikM6: { label: 'M06', practice: SUBOJ_BALIK_M6_PRACTICE, questions: SUBOJ_BALIK_M6_QUESTIONS },
  balikM7: { label: 'M07', practice: SUBOJ_BALIK_M7_PRACTICE, questions: SUBOJ_BALIK_M7_QUESTIONS },
  balikM8: { label: 'M08', practice: SUBOJ_BALIK_M8_PRACTICE, questions: SUBOJ_BALIK_M8_QUESTIONS },
  balikM9: { label: 'M09', practice: SUBOJ_BALIK_M9_PRACTICE, questions: SUBOJ_BALIK_M9_QUESTIONS },
  balikM10: { label: 'M10', practice: SUBOJ_BALIK_M10_PRACTICE, questions: SUBOJ_BALIK_M10_QUESTIONS },
  balikF1: { label: 'F01', practice: SUBOJ_BALIK_F1_PRACTICE, questions: SUBOJ_BALIK_F1_QUESTIONS },
  balikF2: { label: 'F02', practice: SUBOJ_BALIK_F2_PRACTICE, questions: SUBOJ_BALIK_F2_QUESTIONS },
  balikF3: { label: 'F03', practice: SUBOJ_BALIK_F3_PRACTICE, questions: SUBOJ_BALIK_F3_QUESTIONS },
  balikF4: { label: 'F04', practice: SUBOJ_BALIK_F4_PRACTICE, questions: SUBOJ_BALIK_F4_QUESTIONS },
  balikF5: { label: 'F05', practice: SUBOJ_BALIK_F5_PRACTICE, questions: SUBOJ_BALIK_F5_QUESTIONS },
  balikF6: { label: 'F06', practice: SUBOJ_BALIK_F6_PRACTICE, questions: SUBOJ_BALIK_F6_QUESTIONS },
  balikF7: { label: 'F07', practice: SUBOJ_BALIK_F7_PRACTICE, questions: SUBOJ_BALIK_F7_QUESTIONS },
  balikF8: { label: 'F08', practice: SUBOJ_BALIK_F8_PRACTICE, questions: SUBOJ_BALIK_F8_QUESTIONS },
  balikF9: { label: 'F09', practice: SUBOJ_BALIK_F9_PRACTICE, questions: SUBOJ_BALIK_F9_QUESTIONS },
  balikF10: { label: 'F10', practice: SUBOJ_BALIK_F10_PRACTICE, questions: SUBOJ_BALIK_F10_QUESTIONS },
  balik11: { label: '11 test', practice: SUBOJ_BALIK11_PRACTICE, questions: SUBOJ_BALIK11_QUESTIONS },
  balik12: { label: '12', practice: SUBOJ_BALIK12_PRACTICE, questions: SUBOJ_BALIK12_QUESTIONS },
  balik13: { label: '13', practice: SUBOJ_BALIK13_PRACTICE, questions: SUBOJ_BALIK13_QUESTIONS },
  balik14: { label: '14', practice: SUBOJ_BALIK14_PRACTICE, questions: SUBOJ_BALIK14_QUESTIONS },
  balik15: { label: '15', practice: SUBOJ_BALIK15_PRACTICE, questions: SUBOJ_BALIK15_QUESTIONS },
  balik16: { label: '16', practice: SUBOJ_BALIK16_PRACTICE, questions: SUBOJ_BALIK16_QUESTIONS },
  balik17: { label: '17', practice: SUBOJ_BALIK17_PRACTICE, questions: SUBOJ_BALIK17_QUESTIONS },
  balik18: { label: '18', practice: SUBOJ_BALIK18_PRACTICE, questions: SUBOJ_BALIK18_QUESTIONS },
  balik19: { label: '19', practice: SUBOJ_BALIK19_PRACTICE, questions: SUBOJ_BALIK19_QUESTIONS },
  balik20: { label: '20', practice: SUBOJ_BALIK20_PRACTICE, questions: SUBOJ_BALIK20_QUESTIONS },
  balikSK1: { label: 'SK01 test', practice: SUBOJ_BALIK_SK1_PRACTICE, questions: SUBOJ_BALIK_SK1_QUESTIONS },
  balikSK2: { label: 'SK02', practice: SUBOJ_BALIK_SK2_PRACTICE, questions: SUBOJ_BALIK_SK2_QUESTIONS },
  balikSK3: { label: 'SK03', practice: SUBOJ_BALIK_SK3_PRACTICE, questions: SUBOJ_BALIK_SK3_QUESTIONS },
  balikSK4: { label: 'SK04', practice: SUBOJ_BALIK_SK4_PRACTICE, questions: SUBOJ_BALIK_SK4_QUESTIONS },
  balikSK5: { label: 'SK05', practice: SUBOJ_BALIK_SK5_PRACTICE, questions: SUBOJ_BALIK_SK5_QUESTIONS },
  balikSK6: { label: 'SK06', practice: SUBOJ_BALIK_SK6_PRACTICE, questions: SUBOJ_BALIK_SK6_QUESTIONS },
  balikSK7: { label: 'SK07', practice: SUBOJ_BALIK_SK7_PRACTICE, questions: SUBOJ_BALIK_SK7_QUESTIONS },
  balikSK8: { label: 'SK08', practice: SUBOJ_BALIK_SK8_PRACTICE, questions: SUBOJ_BALIK_SK8_QUESTIONS },
  balikSK9: { label: 'SK09', practice: SUBOJ_BALIK_SK9_PRACTICE, questions: SUBOJ_BALIK_SK9_QUESTIONS },
  balikSK10: { label: 'SK10', practice: SUBOJ_BALIK_SK10_PRACTICE, questions: SUBOJ_BALIK_SK10_QUESTIONS },
  balikV1: { label: 'V01 test', practice: SUBOJ_BALIK_V1_PRACTICE, questions: SUBOJ_BALIK_V1_QUESTIONS },
  balikV2: { label: 'V02', practice: SUBOJ_BALIK_V2_PRACTICE, questions: SUBOJ_BALIK_V2_QUESTIONS },
  balikV3: { label: 'V03', practice: SUBOJ_BALIK_V3_PRACTICE, questions: SUBOJ_BALIK_V3_QUESTIONS },
  balikV4: { label: 'V04', practice: SUBOJ_BALIK_V4_PRACTICE, questions: SUBOJ_BALIK_V4_QUESTIONS },
  balikV5: { label: 'V05', practice: SUBOJ_BALIK_V5_PRACTICE, questions: SUBOJ_BALIK_V5_QUESTIONS },
  balikV6: { label: 'V06', practice: SUBOJ_BALIK_V6_PRACTICE, questions: SUBOJ_BALIK_V6_QUESTIONS },
  balikV7: { label: 'V07', practice: SUBOJ_BALIK_V7_PRACTICE, questions: SUBOJ_BALIK_V7_QUESTIONS },
  balikV8: { label: 'V08', practice: SUBOJ_BALIK_V8_PRACTICE, questions: SUBOJ_BALIK_V8_QUESTIONS },
  balikV9: { label: 'V09', practice: SUBOJ_BALIK_V9_PRACTICE, questions: SUBOJ_BALIK_V9_QUESTIONS },
  balikV10: { label: 'V10', practice: SUBOJ_BALIK_V10_PRACTICE, questions: SUBOJ_BALIK_V10_QUESTIONS },
  balikO1: { label: 'O01 test', practice: SUBOJ_BALIK_O1_PRACTICE, questions: SUBOJ_BALIK_O1_QUESTIONS },
  balikO2: { label: 'O02', practice: SUBOJ_BALIK_O2_PRACTICE, questions: SUBOJ_BALIK_O2_QUESTIONS },
  balikO3: { label: 'O03', practice: SUBOJ_BALIK_O3_PRACTICE, questions: SUBOJ_BALIK_O3_QUESTIONS },
  balikO4: { label: 'O04', practice: SUBOJ_BALIK_O4_PRACTICE, questions: SUBOJ_BALIK_O4_QUESTIONS },
  balikO5: { label: 'O05', practice: SUBOJ_BALIK_O5_PRACTICE, questions: SUBOJ_BALIK_O5_QUESTIONS },
  balikO6: { label: 'O06', practice: SUBOJ_BALIK_O6_PRACTICE, questions: SUBOJ_BALIK_O6_QUESTIONS },
  balikO7: { label: 'O07', practice: SUBOJ_BALIK_O7_PRACTICE, questions: SUBOJ_BALIK_O7_QUESTIONS },
  balikO8: { label: 'O08', practice: SUBOJ_BALIK_O8_PRACTICE, questions: SUBOJ_BALIK_O8_QUESTIONS },
  balikO9: { label: 'O09', practice: SUBOJ_BALIK_O9_PRACTICE, questions: SUBOJ_BALIK_O9_QUESTIONS },
  balikO10: { label: 'O10', practice: SUBOJ_BALIK_O10_PRACTICE, questions: SUBOJ_BALIK_O10_QUESTIONS },
}

function fixedPackLabel(theme: string): string | null {
  return FIXED_PACKS[theme]?.label ?? null
}

// ---------------------------------------------------------------------------
// Editor balíčkov (28. 12. 2026): moderátor vo Windows programe upravuje
// otázky pevných balíčkov a vytvára vlastné balíčky. Úpravy žijú v
// samostatnom zázname BLIZKO-SUBOJ-EDITOR (vzor BLIZKO-ADMIN / archív,
// bez migrácie): {blizkoSubojEditor:true, version, overrides:{},
// customPacks:[]}. Pevné balíčky v kóde sa nikdy nemenia — prepis
// (override) sa aplikuje až pri generovaní setu večera. Čistá logika
// (validácia, šablóny, kategórie) je v suboj-editor.ts.
// ---------------------------------------------------------------------------

const EDITOR_CODE = 'BLIZKO-SUBOJ-EDITOR'
const EDITOR_MAX_CUSTOM_PACKS = 50
const EDITOR_MAX_PRACTICE = 20
const EDITOR_MAX_QUESTIONS = 200
const EDITOR_MIN_PRACTICE = 1
const EDITOR_MIN_QUESTIONS = 10

/**
 * Načíta úložisko editora. `create=false` je len čítanie pre hru
 * (prepisy / vlastný balíček pri vytváraní večera) — chýbajúci záznam
 * znamená prázdny editor a nič sa nezapisuje. Editor akcie používajú
 * `create=true`, záznam sa vytvorí pri prvom použití.
 */
async function fetchEditorStore(
  create = false,
): Promise<{ id: string; store: SubojEditorStore }> {
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await supabase
      .from('games')
      .select('id, kviz_state')
      .eq('code', EDITOR_CODE)
      .maybeSingle()
    if (!error && data) {
      return { id: data.id as string, store: normalizeEditorStore(data.kviz_state) }
    }
    if (error && (error as { code?: string }).code !== 'PGRST116') {
      throw new Error('Editor balíčkov sa nepodarilo načítať.')
    }
    if (!create) return { id: '', store: emptyEditorStore() }
    const store = emptyEditorStore()
    const { data: inserted, error: insertError } = await supabase
      .from('games')
      .insert({
        code: EDITOR_CODE,
        status: 'finished',
        mode: 'kviz',
        duration_seconds: null,
        ends_at: null,
        round: 1,
        target_score: null,
        kviz_state: store,
        is_test: true,
      })
      .select('id')
      .maybeSingle()
    if (!insertError && inserted) return { id: inserted.id as string, store }
    // Súbežné vytvorenie záznamu — načítaj ten, čo vyhral.
    if ((insertError as { code?: string } | null)?.code !== '23505') {
      throw new Error('Editor balíčkov sa nepodarilo vytvoriť.')
    }
  }
  throw new Error('Editor balíčkov sa nepodarilo načítať.')
}

/** Verziou strážený zápis editora (rovnaký vzor ako updateArchive).
 *  Mutátor môže vyhodiť validačnú chybu — tá sa propaguje bez opakovania. */
async function updateEditorStore(
  mutate: (s: SubojEditorStore) => SubojEditorStore | null,
): Promise<SubojEditorStore> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { id, store } = await fetchEditorStore(true)
    const expectedVersion = store.version
    const next = mutate(store)
    if (!next) return store
    next.version = expectedVersion + 1
    const { data: updated, error } = await supabase
      .from('games')
      .update({ kviz_state: next })
      .eq('id', id)
      .eq('kviz_state->>version', String(expectedVersion))
      .select('id')
      .maybeSingle()
    if (error) throw new Error('Úpravu balíčka sa nepodarilo uložiť — skús to znova.')
    if (updated) return next
    if (attempt + 1 < 30) {
      await new Promise((r) => setTimeout(r, Math.random() * Math.min(180, 12 * 2 ** attempt)))
    }
  }
  throw new Error('Úpravu balíčka sa nepodarilo uložiť — skús to znova.')
}

function toEditorQuestion(q: SubojQuestion, edited: boolean): SubojEditorQuestion {
  return {
    type: q.type,
    category: q.category,
    question: q.question,
    options: [...(q.options ?? [])],
    correct: q.correct,
    items: [...(q.items ?? [])],
    notes: [...(q.notes ?? [])],
    fact: q.fact,
    difficulty: q.difficulty,
    artist: q.artist ?? '',
    edited,
  }
}

/**
 * Rozlíšené otázky pevného balíčka pre editor (bez siete — hudobné
 * bez iTunes) s aplikovanými prepismi. Prepis s iným typom, než má
 * originál, sa ignoruje (uloženie typ meniť nedovolí; poistka pre
 * poškodený záznam).
 */
async function resolveFixedPackEditor(
  packId: string,
  store: SubojEditorStore,
): Promise<{ practice: SubojEditorQuestion[]; questions: SubojEditorQuestion[] }> {
  const pack = FIXED_PACKS[packId]
  const resolveList = async (
    specs: SubojBalikPolozka[],
    practice: boolean,
  ): Promise<SubojEditorQuestion[]> => {
    const out: SubojEditorQuestion[] = []
    for (let i = 0; i < specs.length; i++) {
      const base = await balikQuestion(specs[i], pack.label, false)
      const override = store.overrides[editorOverrideKey(packId, practice, i)]
      if (override && override.type === base.type) {
        out.push({ ...override, options: [...override.options], items: [...override.items], notes: [...override.notes], edited: true })
      } else {
        out.push(toEditorQuestion(base, false))
      }
    }
    return out
  }
  return {
    practice: await resolveList(pack.practice, true),
    questions: await resolveList(pack.questions, false),
  }
}

/**
 * Aplikuje prepis editora na vygenerovanú otázku večera. Prepísané
 * polia vyhrávajú, médium originálu (imageId / previewUrl /
 * imageReveal) ostáva — obrázok ani ukážka sa v editore nemenia.
 * source='moderator' bráni zoštíhleniu na odkaz do banky, takže
 * upravené texty prežijú uloženie stavu. factImage z banky sa zahodí,
 * k upravenej zaujímavosti by nemusel sedieť.
 */
function applyEditorOverride(
  q: SubojQuestion,
  override: SubojEditorStoredQuestion,
): SubojQuestion {
  return {
    ...q,
    type: override.type,
    category: override.category,
    question: override.question,
    options: [...override.options],
    correct: override.correct,
    items: override.type === 'zoradovacka' ? [...override.items] : undefined,
    notes: override.type === 'zoradovacka' ? [...override.notes] : undefined,
    fact: override.fact,
    factImage: null,
    difficulty: override.difficulty,
    artist: override.type === 'hudobna' ? override.artist : q.artist,
    source: 'moderator',
  }
}

async function generateFixedPack(
  theme: string,
): Promise<{ questions: SubojQuestion[]; practice: SubojQuestion[]; label: string }> {
  const pack = FIXED_PACKS[theme]
  const practice: SubojQuestion[] = []
  for (const spec of pack.practice) practice.push(await balikQuestion(spec, pack.label))
  const questions: SubojQuestion[] = []
  for (const spec of pack.questions) questions.push(await balikQuestion(spec, pack.label))
  // Prepisy editora: pri chybe načítania sa hrá originál (fail-open
  // len pre prepisy — večer nesmie padnúť kvôli editoru).
  try {
    const { store } = await fetchEditorStore(false)
    const applyList = (list: SubojQuestion[], isPractice: boolean) => {
      list.forEach((q, i) => {
        const override = store.overrides[editorOverrideKey(theme, isPractice, i)]
        if (override && override.type === q.type) list[i] = applyEditorOverride(q, override)
      })
    }
    applyList(practice, true)
    applyList(questions, false)
  } catch (e) {
    console.error('Prepisy editora sa nepodarilo načítať, hrá sa originál:', e)
  }
  return { questions, practice, label: pack.label }
}

/** Otázky vlastného balíčka ako set večera. Balíček nesie len textové
 *  otázky (klasická / zoraďovačka) — obrázková a hudobná bez média
 *  sa doň uložiť nedajú a nevyplnená šablóna večer odmietne. */
function generateCustomPack(pack: SubojEditorCustomPack): {
  questions: SubojQuestion[]
  practice: SubojQuestion[]
  label: string
} {
  const unfilled = customPackUnfilled(pack)
  if (unfilled) {
    throw new Error(
      `Vlastný balíček „${pack.label}“ ešte nie je vyplnený: ` +
        `doplniť treba ${unfilled.count} ${unfilled.count === 1 ? 'otázku' : 'otázok'} ` +
        `(prvá: ${unfilled.first}). Doplň ich v editore balíčkov a skús znova.`,
    )
  }
  const toQuestion = (
    q: SubojEditorStoredQuestion,
    practice: boolean,
    i: number,
  ): SubojQuestion => ({
    key: `vlastny-${pack.id}-${practice ? 'p' : 'q'}-${i}`,
    type: q.type,
    category: q.category,
    question: q.question,
    options: [...q.options],
    correct: q.correct,
    items: q.type === 'zoradovacka' ? [...q.items] : undefined,
    notes: q.type === 'zoradovacka' ? [...q.notes] : undefined,
    fact: q.fact,
    factImage: null,
    difficulty: q.difficulty,
    source: 'moderator',
  })
  return {
    questions: pack.questions.map((q, i) => toQuestion(q, false, i)),
    practice: pack.practice.map((q, i) => toQuestion(q, true, i)),
    label: pack.label,
  }
}

async function lookupCustomPack(packId: string): Promise<SubojEditorCustomPack | null> {
  const { store } = await fetchEditorStore(false)
  return store.customPacks.find((p) => p.id === packId) ?? null
}

/**
 * Téma z požiadavky na platnú tému večera: pevný balíček / téma
 * z THEMES, existujúci vlastný balíček (theme = jeho id, kolá podľa
 * počtu otázok, 10 na kolo), inak 'mix'. `rounds/perRound` null =
 * rozhodne volajúci (predvolené nastavenie večera).
 */
async function resolveSubojTheme(theme: string): Promise<{
  theme: string
  label: string | null
  rounds: number | null
  perRound: number | null
}> {
  if (FIXED_PACKS[theme]) {
    return { theme, label: FIXED_PACKS[theme].label, rounds: 5, perRound: 10 }
  }
  if (THEMES[theme] !== undefined) {
    return { theme, label: null, rounds: null, perRound: null }
  }
  if (isCustomPackId(theme)) {
    const pack = await lookupCustomPack(theme)
    if (pack) {
      return {
        theme,
        label: pack.label,
        rounds: customPackRounds(pack.questions.length),
        perRound: 10,
      }
    }
  }
  return { theme: 'mix', label: null, rounds: null, perRound: null }
}

async function generateSet(
  rounds: number,
  perRound: number,
  theme: string,
): Promise<{ questions: SubojQuestion[]; practice: SubojQuestion[]; label: string | null }> {
  if (FIXED_PACKS[theme]) return generateFixedPack(theme)
  if (isCustomPackId(theme)) {
    const pack = await lookupCustomPack(theme)
    if (!pack) {
      throw new Error('Vlastný balíček už v editore nie je — vyber iný balíček alebo tému.')
    }
    return generateCustomPack(pack)
  }
  const total = rounds * perRound
  const used = new Set<string>()
  // Typy kdekoľvek: ~60 % klasické, 15 % obrázkové, 10 % hudobné, 15 % zoraďovačky.
  const nPicture = Math.max(1, Math.round(total * 0.15))
  const nMusic = Math.max(1, Math.round(total * 0.1))
  const nOrder = Math.max(1, Math.round(total * 0.15))
  const types = shuffle<SubojQType>([
    ...Array<SubojQType>(total - nPicture - nMusic - nOrder).fill('klasicka'),
    ...Array<SubojQType>(nPicture).fill('obrazkova'),
    ...Array<SubojQType>(nMusic).fill('hudobna'),
    ...Array<SubojQType>(nOrder).fill('zoradovacka'),
  ])
  const difficulties = difficultyPlan(total)
  const questions: SubojQuestion[] = []
  for (let i = 0; i < total; i++) {
    const q = await generateQuestion(types[i], difficulties[i], theme, used)
    if (q) questions.push(q)
  }
  // Cvičné otázky: z každého typu jedna, bez bodov.
  const practice: SubojQuestion[] = []
  for (const t of ['klasicka', 'obrazkova', 'hudobna', 'zoradovacka'] as SubojQType[]) {
    const q = await generateQuestion(t, 1, theme, used)
    if (q) practice.push(q)
  }
  return { questions, practice, label: null }
}

// ---------------------------------------------------------------------------
// Pohľad pre rolu — tajné dáta sa cudzím telefónom neposielajú:
// tím/TV pred spustením časomiery nevidia možnosti, správnu odpoveď
// nevidia nikdy pred odhalením, cudzie odpovede až po odhalení.
// ---------------------------------------------------------------------------

export type SubojRole = 'host' | 'tv' | 'team' | 'guest'

function standings(state: SubojState) {
  return activeTeams(state)
    .map((t) => ({
      id: t.id,
      name: t.name,
      color: t.color,
      avatar: t.avatar,
      captain: t.captain,
      members: t.members,
      score: Math.round(t.score),
      roundScores: Array.from(
        { length: Math.max(t.roundScores.length, state.phase === 'finished' || state.phase === 'tiebreak' ? state.settings.rounds : 0) },
        (_, i) => Math.round(t.roundScores[i] ?? 0),
      ),
      correct: t.correct,
      fastestMs: t.fastestMs,
      joinedAt: t.joinedAt,
    }))
    .sort((a, b) => b.score - a.score || a.joinedAt.localeCompare(b.joinedAt))
}

function currentQuestion(state: SubojState): SubojQuestion | null {
  if (!state.current) return null
  const arr = state.current.practice ? state.practice : state.questions
  const q = arr[state.current.index] ?? null
  if (!q) return null
  // Hydratácia na požiadanie: stav sa bežne číta zoštíhlený (len bežiaca
  // otázka), odhalenie/pohľad si texty dotiahne z banky až tu.
  const hydrated = hydrateQuestion(q)
  if (hydrated !== q) arr[state.current.index] = hydrated
  return hydrated
}

// Poistka obrázkových otázok (Daniel 18. 12. 2026): obrázok patrí na
// TV, ale keď TV nie je pripojená alebo počas večera vypadne, tímy by
// ho nevideli vôbec — vtedy ho server pošle aj na telefóny. TV počas
// obrázkovej otázky posiela heartbeat každé ~3 s (klient si vtedy pýta
// plný stav), takže 8 s ticha znamená výpadok, nie pomalú sieť.
const TV_PICTURE_FALLBACK_MS = 8_000

function tvSeenRecently(state: SubojState, withinMs: number): boolean {
  return (
    state.tvEnded !== true &&
    !!state.tvLastSeenAt &&
    Date.now() - Date.parse(state.tvLastSeenAt) < withinMs
  )
}

function questionView(code: string, state: SubojState, role: SubojRole, myTeamId: string | null) {
  const cur = state.current
  const q = currentQuestion(state)
  if (!cur || !q) return null
  const isHost = role === 'host'
  const timerRunning = !!cur.startedAt
  const showOptions = isHost || timerRunning || cur.revealed
  const displayOptions =
    q.type === 'zoradovacka'
      ? cur.order.map((i) => (q.items ?? [])[i])
      : cur.order.map((i) => q.options[i])
  const correctDisplay =
    q.type === 'zoradovacka' ? null : cur.order.indexOf(q.correct)
  const myAnswer = myTeamId ? (cur.answers[myTeamId] ?? null) : null
  const imageOnPhones =
    q.type === 'obrazkova' && !tvSeenRecently(state, TV_PICTURE_FALLBACK_MS)
  return {
    index: cur.index,
    practice: cur.practice,
    round: cur.practice ? 0 : roundOf(state, cur.index),
    rounds: state.settings.rounds,
    perRound: state.settings.perRound,
    numberInRound: cur.practice ? cur.index + 1 : (cur.index % state.settings.perRound) + 1,
    total: state.questions.length,
    finale: !cur.practice && isFinaleRound(state, cur.index),
    type: q.type,
    category: q.category,
    question: q.question,
    difficulty: q.difficulty,
    imageReveal: q.type === 'obrazkova' && !!q.imageReveal,
    // Obrázok patrí na TV a moderátorovi (Daniel 18. 12. 2026 večer):
    // keď TV beží, tímu sa imageUrl vôbec neposiela a na telefóne má
    // len otázku a možnosti A–D. Bez TV (poistka) ho dostanú aj tímy
    // a verejný ping — inak by obrázok nevideli vôbec.
    imageOnPhones,
    // Len media proxy s kľúčom otázky — starý ?img=<id> je mŕtvy
    // (404) a priama Wikimedia URL by prezradila názov v ceste.
    imageUrl:
      q.type === 'obrazkova' &&
      q.imageId != null &&
      cur.mediaKey &&
      (role === 'host' || role === 'tv' || imageOnPhones)
        ? subojImageUrl(code, cur.mediaKey)
        : null,
    // Hudobná ukážka až po spustení časomiery (moderátor najprv
    // povie, čo sa bude diať) a len cez media proxy — priama Apple
    // URL sa neposiela. Ani moderátor ju pred časomierou nedostane:
    // endpoint rolu nepozná, kľúč ide aj do verejného guest pingu
    // a pred časomierou audio nevydá nikomu, takže skoršia URL by
    // bola len 403 pri preload-e audio elementu.
    previewUrl:
      q.type === 'hudobna' && q.previewUrl && cur.mediaKey && (timerRunning || cur.revealed)
        ? subojAudioUrl(code, cur.mediaKey)
        : null,
    options: showOptions ? displayOptions : [],
    optionsHidden: !showOptions,
    startedAt: cur.startedAt,
    endsAt: cur.endsAt,
    seconds: cur.seconds,
    revealed: cur.revealed,
    correct: cur.revealed || isHost ? correctDisplay : null,
    correctOrder: cur.revealed || isHost ? (q.type === 'zoradovacka' ? cur.order.map((_, pos) => cur.order.indexOf(pos)) : null) : null,
    correctItems: cur.revealed || isHost ? (q.items ?? null) : null,
    notes: cur.revealed || isHost ? (q.notes ?? null) : null,
    fact: cur.revealed || isHost ? q.fact : null,
    factImage: cur.revealed ? (q.factImage ?? null) : null,
    artist: cur.revealed || isHost ? (q.artist ?? null) : null,
    answeredCount: Object.keys(cur.answers).length,
    teamCount: activeTeams(state).length,
    myAnswer: myAnswer ? myAnswer.choice : null,
    myPoints: myTeamId && cur.revealed ? (cur.points[myTeamId] ?? 0) : null,
    // Najrýchlejší správny tím (oslavná animácia po odhalení, Daniel
    // 16. 12. 2026): určuje server z časov odpovedí, pri zoraďovačke
    // len úplne správne poradie. Nikto správne = null, animácia sa preskočí.
    fastestCorrect: (() => {
      if (!cur.revealed) return null
      let best: { teamId: string; teamName: string; avatar: string; color: string; ms: number; points: number } | null = null
      for (const [teamId, a] of Object.entries(cur.answers)) {
        const team = state.teams.find((t) => t.id === teamId)
        if (!team || team.removed) continue
        let ok = false
        if (q.type === 'zoradovacka') {
          const chosen = Array.isArray(a.choice) ? a.choice : []
          ok = chosen.length === 4 && chosen.every((displayIdx, pos) => cur.order[displayIdx] === pos)
        } else {
          ok = a.choice === correctDisplay
        }
        if (ok && (!best || a.ms < best.ms)) {
          best = { teamId, teamName: team.name, avatar: team.avatar, color: team.color, ms: a.ms, points: cur.points[teamId] ?? 0 }
        }
      }
      return best
    })(),
    // Živé odpovede vidí len moderátor; ostatní až po odhalení.
    answers:
      isHost || cur.revealed
        ? Object.entries(cur.answers).map(([teamId, a]) => {
            const team = state.teams.find((t) => t.id === teamId)
            return {
              teamId,
              teamName: team?.name ?? '?',
              color: team?.color ?? '#fff',
              choice: a.choice,
              ms: a.ms,
              points: cur.revealed ? (cur.points[teamId] ?? 0) : null,
            }
          })
        : [],
    points: cur.revealed
      ? Object.entries(cur.points).map(([teamId, points]) => ({
          teamId,
          teamName: state.teams.find((t) => t.id === teamId)?.name ?? '?',
          points,
        }))
      : [],
  }
}

function cmaranicaView(state: SubojState, role: SubojRole, myTeamId: string | null) {
  const c = state.cmaranica
  if (!c) return null
  const isDrawer = myTeamId === c.drawerTeamId
  return {
    drawerTeamId: c.drawerTeamId,
    drawerTeamName: c.drawerTeamName,
    category:
      (CHAMELEON_CATEGORY_LABELS as Record<string, string>)[c.category] ?? c.category,
    // Tajné slovo vidí len kresliaci tím a moderátor.
    word: isDrawer || role === 'host' || c.state === 'revealed' ? c.word : null,
    strokes: c.strokes,
    buzzes: c.buzzes,
    state: c.state,
    roundNo: c.roundNo,
    isDrawer,
  }
}

export function subojView(code: string, state: SubojState, role: SubojRole, myTeamId: string | null) {
  const isHost = role === 'host'
  const voteCounts: Record<string, number> = {}
  for (const v of Object.values(state.breakVote.votes)) voteCounts[v] = (voteCounts[v] ?? 0) + 1
  return {
    code,
    serverNow: new Date().toISOString(),
    version: state.version,
    phase: state.phase,
    venue: state.venue,
    theme: state.theme,
    themeLabel: state.themeLabel ?? null,
    test: state.test,
    settings: state.settings,
    breakVote: {
      open: state.breakVote.open,
      result: state.breakVote.result,
      counts: voteCounts,
      myVote: myTeamId ? (state.breakVote.votes[myTeamId] ?? null) : null,
      votedCount: Object.keys(state.breakVote.votes).length,
    },
    // Hosť (bez tokenu) nedostane mená kapitánov — rovnako ako broadcast.
    teams:
      role === 'guest'
        ? standings(state).map((t) => ({ ...t, captain: '' }))
        : standings(state),
    myTeamId,
    question: questionView(code, state, role, myTeamId),
    nextIndex: state.nextIndex,
    totalQuestions: state.questions.length,
    breakEndsAt: state.breakEndsAt,
    breakAfterRound: state.breakAfterRound,
    cmaranica: cmaranicaView(state, role, myTeamId),
    winnerIds: state.winnerIds,
    tvEnded: state.tvEnded === true,
    tvDisplay: state.tvDisplay ?? 'auto',
    // Video po vypršaní času zmizne samo (TV sa vráti do lobby aj bez
    // ďalšieho zápisu); predĺžený čas kryje načítanie videa na TV.
    introVideoEndsAt:
      state.introVideoEndsAt &&
      (state.pausedAt || Date.parse(state.introVideoEndsAt) > Date.now())
        ? state.introVideoEndsAt
        : null,
    paused: !!state.pausedAt,
    pausedAt: state.pausedAt ?? null,
    lastSkippedAt: state.lastSkippedAt ?? null,
    tvConnected: tvSeenRecently(state, 45_000),
    countdownEndsAt: state.countdownEndsAt ?? null,
    tiebreak:
      state.phase === 'tiebreak' || (state.phase === 'finished' && state.tiebreakRan)
        ? {
            question: 'Aká je výška Kriváňa v metroch nad morom?',
            tiedIds: standings(state)
              .filter((t) => t.score === Math.max(0, ...standings(state).map((x) => x.score)))
              .map((t) => t.id),
            guesses: isHost || state.phase === 'finished' ? state.tieGuesses : {},
            myGuess: myTeamId ? (state.tieGuesses[myTeamId] ?? null) : null,
            answer: state.phase === 'finished' ? TIEBREAK_ANSWER : null,
          }
        : null,
    // Moderátor: celý set na kontrolu pred večerom (kontrola-otazok,
    // moderator-schvaluje), scenár, otázky od tímov, hodnotenia, log.
    host: isHost
      ? {
          // Celý set posielame len v lobby (kontrola pred večerom) —
          // počas večera by zbytočne nafukoval každý polling moderátora.
          questions: (state.phase === 'lobby' ? state.questions : []).map((q, i) => ({
            index: i,
            round: roundOf(state, i),
            type: q.type,
            category: q.category,
            question: q.question,
            options: q.options,
            correct: q.correct,
            items: q.items ?? null,
            notes: q.notes ?? null,
            fact: q.fact,
            difficulty: q.difficulty,
            source: q.source,
            rating: state.ratings[q.key] ?? null,
          })),
          practice: (state.phase === 'lobby' ? state.practice : []).map((q) => ({
            type: q.type,
            question: q.question,
            options: q.options,
            correct: q.correct,
            items: q.items ?? null,
          })),
          teamQuestions: state.teamQuestions,
          log: state.log.slice(-25),
          alerts: (state.hostAlerts ?? []).slice(-5),
          lastAudit: state.lastAudit ?? null,
        }
      : null,
  }
}


/** Broadcast ping nesie len prázdny payload {} (26. 12. 2026): kanál
 *  nie je autentifikovaný, takže snapshot stavu (otázka, body, tímy)
 *  doň nepatrí — klient ping aj tak ignoroval a stav si dotiahne
 *  overenou akciou subojGetState. Parametre ostávajú kvôli volajúcim. */
function subojPingResult(_code: string, _state: SubojState) {
  return { __subojPing: {} as Record<string, unknown> }
}

// ---------------------------------------------------------------------------
// Lenivé prechody: vypršaná časomiera → odhalenie, koniec prestávky →
// poradie (čakacia obrazovka), všetci odpovedali → odhalenie.
// ---------------------------------------------------------------------------

/** Očakávané body z odpovedí a časov — čistý prepočet pre odhalenie
 *  aj automatickú kontrolu. Moderátor nič nepočíta ani nepridáva. */
function expectedPoints(state: SubojState): Map<string, { points: number; correct: boolean }> {
  const cur = state.current
  const q = currentQuestion(state)
  const out = new Map<string, { points: number; correct: boolean }>()
  if (!cur || !q) return out
  const finale = !cur.practice && isFinaleRound(state, cur.index)
  const base = finale ? 20 : 10
  // Najprv zisti správne tímy a ich časy. Bonus je celočíselný podľa
  // poradia správnych odpovedí: najrýchlejší +5, ďalší +4, +3, +2, +1,
  // ostatní správni +0. Žiadne desatinné body nikde.
  const raw = new Map<string, { correct: boolean; right: number; ms: number }>()
  for (const team of activeTeams(state)) {
    const ans = cur.answers[team.id]
    let correct = false
    let right = 0
    if (ans) {
      if (q.type === 'zoradovacka') {
        const chosen = Array.isArray(ans.choice) ? ans.choice : []
        chosen.forEach((displayIdx, pos) => {
          if (cur.order[displayIdx] === pos) right++
        })
        correct = right === 4
      } else if (ans.choice === cur.order.indexOf(q.correct)) {
        correct = true
        right = 4
      }
    }
    raw.set(team.id, { correct, right, ms: ans?.ms ?? Number.MAX_SAFE_INTEGER })
  }
  const correctSorted = [...raw.entries()]
    .filter(([, v]) => v.correct)
    .sort((a, b) => a[1].ms - b[1].ms)
  const bonusByTeam = new Map<string, number>()
  correctSorted.forEach(([teamId, v], i) => {
    // Rovnaký čas = rovnaký bonus.
    const rank = correctSorted.findIndex(([, x]) => x.ms === v.ms)
    bonusByTeam.set(teamId, Math.max(0, 5 - rank))
    void i
  })
  for (const team of activeTeams(state)) {
    const v = raw.get(team.id) ?? { correct: false, right: 0, ms: 0 }
    let points = 0
    if (q.type === 'zoradovacka') {
      // Čiastočné body tiež celé: 0/3/5/8/10, vo finále 0/5/10/15/20.
      points = Math.round((base * v.right) / 4) + (v.correct ? (bonusByTeam.get(team.id) ?? 0) : 0)
    } else if (v.correct) {
      points = base + (bonusByTeam.get(team.id) ?? 0)
    }
    out.set(team.id, { points: cur.practice ? 0 : Math.round(points), correct: v.correct })
  }
  return out
}

/** Automatická kontrola bodovania po každej otázke: prepočíta body
 *  z odpovedí a časov, nesúlad sám opraví v skóre aj súčtoch kôl a
 *  moderátorovi nechá len súhrnnú informáciu. Idempotentná — dá sa
 *  zavolať aj znova pred ďalšou otázkou. */
function auditCurrent(state: SubojState): string[] {
  const cur = state.current
  if (!cur || !cur.revealed) return []
  const expected = expectedPoints(state)
  const fixes: string[] = []
  const prevCorrect = new Set(cur.auditCorrectIds ?? [])
  const nowCorrect: string[] = []
  for (const team of activeTeams(state)) {
    const exp = expected.get(team.id) ?? { points: 0, correct: false }
    if (exp.correct && !cur.practice) nowCorrect.push(team.id)
    const stored = cur.points[team.id] ?? 0
    if (!cur.practice && stored !== exp.points) {
      const delta = exp.points - stored
      team.score = Math.max(0, Math.round(team.score + delta))
      const r = roundOf(state, cur.index) - 1
      while (team.roundScores.length <= r) team.roundScores.push(0)
      team.roundScores[r] = Math.max(0, Math.round(team.roundScores[r] + delta))
      fixes.push(`${team.name}: ${stored} → ${exp.points} b`)
    }
    cur.points[team.id] = exp.points
    if (!cur.practice) {
      const was = prevCorrect.has(team.id)
      if (exp.correct && !was && cur.audit) team.correct += 1
      if (!exp.correct && was) team.correct = Math.max(0, team.correct - 1)
      const ans = cur.answers[team.id]
      if (exp.correct && exp.points > 0 && ans && (team.fastestMs == null || ans.ms < team.fastestMs)) {
        team.fastestMs = ans.ms
      }
    }
  }
  cur.auditCorrectIds = nowCorrect
  const at = new Date().toISOString()
  cur.audit = { at, ok: fixes.length === 0, fixes }
  state.lastAudit = { questionIndex: cur.index, practice: cur.practice, at, ok: fixes.length === 0, fixes }
  if (fixes.length > 0) {
    const msg = `Automatická kontrola opravila body pri otázke ${cur.index + 1}: ${fixes.join(', ')}. Netreba nič robiť.`
    state.hostAlerts = [...(state.hostAlerts ?? []), msg].slice(-10)
    state.log.push(msg)
  }
  return fixes
}

function revealCurrent(state: SubojState): void {
  const cur = state.current
  const q = currentQuestion(state)
  if (!cur || !q) return
  if (cur.revealed) {
    // Opakované odhalenie = len automatická kontrola a prípadná oprava.
    auditCurrent(state)
    return
  }
  cur.revealed = true
  const expected = expectedPoints(state)
  for (const team of activeTeams(state)) {
    const exp = expected.get(team.id) ?? { points: 0, correct: false }
    const ans = cur.answers[team.id]
    cur.points[team.id] = exp.points
    if (!cur.practice && exp.correct) team.correct += 1
    if (!cur.practice && exp.points > 0) {
      team.score = Math.round(team.score + exp.points)
      const r = roundOf(state, cur.index) - 1
      while (team.roundScores.length <= r) team.roundScores.push(0)
      team.roundScores[r] = Math.round(team.roundScores[r] + exp.points)
      if (ans && (team.fastestMs == null || ans.ms < team.fastestMs)) team.fastestMs = ans.ms
    }
  }
  cur.auditCorrectIds = activeTeams(state)
    .filter((t) => !cur.practice && expected.get(t.id)?.correct)
    .map((t) => t.id)
  if (!cur.practice) {
    state.phase = 'reveal'
    state.log.push(
      `Otázka ${cur.index + 1}/${state.questions.length} odhalená (${q.type}, ${q.category}).`,
    )
  }
  // Poistka hneď po odhalení: prepočet z odpovedí a časov.
  auditCurrent(state)
}


type ActivitySource = Pick<
  SubojState,
  'createdAt' | 'lastActivityAt' | 'pausedAt' | 'lastSkippedAt' | 'teams' | 'current' | 'teamQuestions'
>

/** Posledná skutočná aktivita večera. RPC zápisy (pripojenie tímu,
 *  odpoveď) lastActivityAt nenastavujú, preto sa berie aj čas pripojenia
 *  tímu a čas odpovedí. Polling a heartbeaty (lastSeenAt) sa zámerne
 *  nepočítajú — zabudnutý otvorený telefón večer neživí. */
function lastActivityMs(state: Partial<ActivitySource>): number {
  const times = [
    state.lastActivityAt,
    state.createdAt,
    state.pausedAt,
    state.lastSkippedAt,
    ...(state.teams ?? []).map((t) => t.joinedAt),
    ...Object.values(state.current?.answers ?? {}).map((a) => a.at),
    ...(state.teamQuestions ?? []).map((q) => q.at),
  ]
  let latest = 0
  for (const t of times) {
    const ms = t ? Date.parse(t) : NaN
    if (Number.isFinite(ms) && ms > latest) latest = ms
  }
  return latest
}

function subojInactive(state: Partial<ActivitySource> & { phase?: string }, now = Date.now()): boolean {
  if (state.phase === 'finished') return false
  const last = lastActivityMs(state)
  return last > 0 && now - last > SUBOJ_INACTIVITY_MS
}

/** Automatické ukončenie pre nečinnosť. Bez víťaza a bez zápisu do
 *  histórie/ligy — nedohraný večer nie je výsledok. */
function expireInactiveEvening(state: SubojState): boolean {
  if (!subojInactive(state)) return false
  state.phase = 'finished'
  state.finishedAt = new Date().toISOString()
  state.expired = true
  state.winnerIds = []
  state.pausedAt = null
  state.breakEndsAt = null
  state.countdownEndsAt = null
  state.log.push('Večer automaticky ukončený pre nečinnosť (2 hodiny).')
  return true
}

function lazyTransitions(state: SubojState): boolean {
  if (expireInactiveEvening(state)) return true
  if (state.pausedAt) return false
  let changed = false
  const cur = state.current
  if (
    (state.phase === 'question' || state.phase === 'practice') &&
    cur &&
    !cur.revealed &&
    cur.endsAt &&
    Date.now() >= Date.parse(cur.endsAt) + ANSWER_GRACE_MS
  ) {
    revealCurrent(state)
    changed = true
  }
  if (state.phase === 'break' && state.breakEndsAt && Date.now() >= Date.parse(state.breakEndsAt)) {
    // Po prestávke čakacia obrazovka s poradím — ďalšiu otázku spúšťa
    // moderátor, nie automaticky priamo otázka.
    state.phase = 'standings'
    state.breakEndsAt = null
    state.breakAfterRound = null
    state.cmaranica = null
    state.log.push('Prestávka skončila, čaká sa na moderátora.')
    changed = true
  }
  return changed
}

/** Je splnená podmienka lenivého prechodu? Čistá kontrola bez klonu
 *  celého stavu (predtým sa pri každom pollingu klonoval celý večer). */
function lazyDue(state: SubojState): boolean {
  if (subojInactive(state)) return true
  if (state.pausedAt) return false
  const cur = state.current
  if (
    (state.phase === 'question' || state.phase === 'practice') &&
    cur &&
    !cur.revealed &&
    cur.endsAt &&
    Date.now() >= Date.parse(cur.endsAt) + ANSWER_GRACE_MS
  ) return true
  if (state.phase === 'break' && state.breakEndsAt && Date.now() >= Date.parse(state.breakEndsAt)) {
    return true
  }
  return false
}

async function withLazy(
  code: string,
  hydrate: 'all' | 'current' = 'current',
): Promise<{ game: Game; state: SubojState }> {
  const first = await fetchSubojGame(code, hydrate)
  if (!lazyDue(first.state)) return first
  const { game, state } = await updateSuboj(code, (s) => (lazyTransitions(s) ? s : null), { initial: first, touchActivity: false })
  return { game, state }
}

function openQuestion(state: SubojState, index: number, practice: boolean): void {
  const arr = practice ? state.practice : state.questions
  if (arr[index]) arr[index] = hydrateQuestion(arr[index])
  const q = arr[index]
  if (!q) throw new Error('Otázka neexistuje.')
  const count = q.type === 'zoradovacka' ? (q.items ?? []).length : q.options.length
  state.current = {
    index,
    practice,
    order: shuffle(Array.from({ length: count }, (_, i) => i)),
    startedAt: null,
    endsAt: null,
    seconds: q.type === 'zoradovacka' ? SUBOJ_ORDER_SECONDS : q.type === 'hudobna' ? SUBOJ_MUSIC_SECONDS : SUBOJ_QUESTION_SECONDS,
    answers: {},
    revealed: false,
    // Nový kľúč média pri každej otázke — proxy URL predchádzajúcej
    // otázky (aj z guest pingu) tým prestane platiť.
    mediaKey: newMediaKey(),
    points: {},
  }
  state.phase = practice ? 'practice' : 'question'
  if (!practice) state.nextIndex = index + 1
  // Čmáranica patrí do prestávky/čakania — s otázkou končí.
  state.cmaranica = null
}


// ---------------------------------------------------------------------------
// Archív moderátora (dávka 2, 18. 12. 2026): história večerov, vlastné
// otázky moderátora a liga/sezóna tímov. Uložené v jednom skrytom riadku
// tabuľky games (dlhý kód, is_test, status finished — do štatistík ani
// medzi hry sa neráta, netreba migráciu). Vidí ho len moderátor s PIN-om
// (resp. host tokenom bežiaceho večera); ligu navyše TV obrazovka.
// Testovacie večery (?test=1) majú vlastný testovací archív, aby Zz tímy
// nikdy nepošpinili skutočnú históriu ani ligu.
// ---------------------------------------------------------------------------

export interface SubojHistoryTeam {
  name: string
  avatar: string
  color: string
  members: number
  score: number
  correct: number
  roundScores: number[]
  place: number
  winner: boolean
}
export interface SubojHistoryEntry {
  id: string
  code: string
  /** Dátum večera = koniec hry (ISO). */
  date: string
  venue: string
  theme: string
  /** Balíček/téma tak, ako ho moderátor pozná (napr. „01 test“, „Mix“). */
  pack: string
  seasonId: string
  teams: SubojHistoryTeam[]
  winners: string[]
}
export interface SubojCustomQuestion {
  id: string
  question: string
  options: string[]
  correct: number
  fact: string
  category: string
  createdAt: string
  updatedAt: string
  usedCount: number
  lastUsedAt: string | null
}
interface SubojArchive {
  subojArchive: true
  version: number
  season: { id: string; number: number; startedAt: string }
  history: SubojHistoryEntry[]
  customQuestions: SubojCustomQuestion[]
}

const ARCHIVE_CODE = 'SUBOJ-ARCHIV'
const ARCHIVE_TEST_CODE = 'SUBOJ-ARCHIV-TEST'
const ARCHIVE_MAX_HISTORY = 200
const ARCHIVE_MAX_CUSTOM = 200

function emptyArchive(): SubojArchive {
  return {
    subojArchive: true,
    version: 1,
    season: { id: uid(), number: 1, startedAt: new Date().toISOString() },
    history: [],
    customQuestions: [],
  }
}

function normalizeArchive(raw: unknown): SubojArchive {
  const a = (raw ?? {}) as Partial<SubojArchive>
  const base = emptyArchive()
  return {
    subojArchive: true,
    version: typeof a.version === 'number' ? a.version : 1,
    season:
      a.season && typeof a.season.id === 'string'
        ? {
            id: a.season.id,
            number: Math.max(1, Math.round(Number(a.season.number) || 1)),
            startedAt: typeof a.season.startedAt === 'string' ? a.season.startedAt : base.season.startedAt,
          }
        : base.season,
    history: Array.isArray(a.history) ? (a.history as SubojHistoryEntry[]) : [],
    customQuestions: Array.isArray(a.customQuestions)
      ? (a.customQuestions as SubojCustomQuestion[])
      : [],
  }
}

async function fetchArchive(
  test: boolean,
): Promise<{ id: string; archive: SubojArchive }> {
  const code = test ? ARCHIVE_TEST_CODE : ARCHIVE_CODE
  for (let attempt = 0; attempt < 4; attempt++) {
    const { data, error } = await supabase
      .from('games')
      .select('id, code, kviz_state')
      .eq('code', code)
      .maybeSingle()
    if (!error && data) {
      return { id: data.id as string, archive: normalizeArchive(data.kviz_state) }
    }
    if (error && (error as { code?: string }).code !== 'PGRST116') {
      throw new Error('Archív moderátora sa nepodarilo načítať.')
    }
    const archive = emptyArchive()
    const { data: inserted, error: insertError } = await supabase
      .from('games')
      .insert({
        code,
        status: 'finished',
        mode: 'kviz',
        duration_seconds: null,
        ends_at: null,
        round: 1,
        target_score: null,
        kviz_state: archive,
        is_test: true,
      })
      .select('id')
      .maybeSingle()
    if (!insertError && inserted) return { id: inserted.id as string, archive }
    // Súbežné vytvorenie archívu — načítaj ten, čo vyhral.
    if ((insertError as { code?: string } | null)?.code !== '23505') {
      throw new Error('Archív moderátora sa nepodarilo vytvoriť.')
    }
  }
  throw new Error('Archív moderátora sa nepodarilo načítať.')
}

/** Verziou strážený zápis archívu (rovnaký vzor ako updateSuboj). */
async function updateArchive(
  test: boolean,
  mutate: (a: SubojArchive) => SubojArchive | null,
): Promise<SubojArchive> {
  for (let attempt = 0; attempt < 30; attempt++) {
    const { id, archive } = await fetchArchive(test)
    const expectedVersion = archive.version
    const next = mutate(archive)
    if (!next) return archive
    next.version = expectedVersion + 1
    next.history = next.history.slice(0, ARCHIVE_MAX_HISTORY)
    next.customQuestions = next.customQuestions.slice(0, ARCHIVE_MAX_CUSTOM)
    const { data: updated, error } = await supabase
      .from('games')
      .update({ kviz_state: next })
      .eq('id', id)
      .eq('kviz_state->>version', String(expectedVersion))
      .select('id')
      .maybeSingle()
    if (error) throw new Error('Archív moderátora sa nepodarilo uložiť — skús to znova.')
    if (updated) return next
    if (attempt + 1 < 30) {
      await new Promise((r) => setTimeout(r, Math.random() * Math.min(180, 12 * 2 ** attempt)))
    }
  }
  throw new Error('Archív moderátora sa nepodarilo aktualizovať — skús to znova.')
}

/** Názov balíčka/témy do histórie. Pri vlastnom balíčku je názov
 *  uložený vo večeri (themeLabel) — balíček sa medzitým mohol
 *  premenovať alebo zmazať. */
function packLabel(theme: string, themeLabel?: string): string {
  if (themeLabel) return themeLabel
  const fixed = fixedPackLabel(theme)
  if (fixed) return fixed
  if (theme === 'mix') return 'Mix všetkého'
  return THEMES[theme] ?? theme
}

/** Kľúč tímu v lige: názov bez ohľadu na veľkosť písmen a diakritiku. */
function leagueTeamKey(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
}

export interface SubojLeagueRow {
  name: string
  avatar: string
  color: string
  points: number
  evenings: number
  wins: number
  best: number
  lastDate: string
}

function isTestTeamName(name: string): boolean {
  return /^zz/i.test(name.trim())
}

function stateHasTestTeam(state: SubojState): boolean {
  return state.teams.some((t) => t.test === true || isTestTeamName(t.name))
}

function isTestEvening(state: SubojState): boolean {
  return state.test === true || stateHasTestTeam(state)
}

/** Liga aktuálnej sezóny: body tímov sčítané cez večery sezóny.
 *  V skutočnom archíve sa záznam s testovacím tímom nikdy nepočíta,
 *  ani keby vznikol pred touto poistkou. */
function leagueOf(archive: SubojArchive, includeTest = false): {
  season: { id: string; number: number; startedAt: string }
  rows: SubojLeagueRow[]
  evenings: number
} {
  const byKey = new Map<string, SubojLeagueRow>()
  let evenings = 0
  // Od najstaršieho, aby meno/avatar/farba boli z posledného večera.
  const entries = archive.history
    .filter(
      (h) =>
        h.seasonId === archive.season.id &&
        (includeTest || !h.teams.some((t) => isTestTeamName(t.name))),
    )
    .slice()
    .sort((a, b) => a.date.localeCompare(b.date))
  for (const entry of entries) {
    evenings++
    for (const t of entry.teams) {
      const key = leagueTeamKey(t.name)
      if (!key) continue
      const row = byKey.get(key) ?? {
        name: t.name, avatar: t.avatar, color: t.color,
        points: 0, evenings: 0, wins: 0, best: 0, lastDate: entry.date,
      }
      row.name = t.name
      row.avatar = t.avatar
      row.color = t.color
      row.points += Math.round(t.score)
      row.evenings += 1
      if (t.winner) row.wins += 1
      row.best = Math.max(row.best, Math.round(t.score))
      row.lastDate = entry.date
      byKey.set(key, row)
    }
  }
  const rows = [...byKey.values()].sort(
    (a, b) => b.points - a.points || b.wins - a.wins || a.evenings - b.evenings || a.name.localeCompare(b.name, 'sk'),
  )
  return { season: archive.season, rows, evenings }
}

function archiveView(archive: SubojArchive, test = false) {
  return {
    season: archive.season,
    history: test
      ? archive.history
      : archive.history.filter((h) => !h.teams.some((t) => isTestTeamName(t.name))),
    customQuestions: archive.customQuestions,
    league: leagueOf(archive, test),
  }
}

/**
 * Zapíše skončenú hru do histórie (a tým aj do ligy). Idempotentné podľa
 * code+gameId — opakované volanie (úprava bodov po finále, samooprava pri
 * načítaní) záznam len prepíše, sezóna a dátum pôvodného zápisu ostávajú.
 * Testovací večer ide do testovacieho archívu. Nikdy nevyhodí chybu:
 * archív nesmie pokaziť finále večera.
 */
async function archiveFinishedEvening(code: string, state: SubojState): Promise<void> {
  try {
    if (state.phase !== 'finished' || !state.finishedAt || state.expired) return
    const teams = standings(state)
    if (teams.length === 0) return
    if (state.winnerIds.length === 0 && state.nextIndex === 0) return
    const entryId = `${code.trim().toUpperCase()}:${state.gameId ?? state.createdAt}`
    await updateArchive(isTestEvening(state), (a) => {
      const prev = a.history.find((h) => h.id === entryId)
      const entry: SubojHistoryEntry = {
        id: entryId,
        code: code.trim().toUpperCase(),
        date: prev?.date ?? state.finishedAt ?? new Date().toISOString(),
        venue: state.venue,
        theme: state.theme,
        pack: packLabel(state.theme, state.themeLabel),
        seasonId: prev?.seasonId ?? a.season.id,
        teams: teams.map((t, i) => ({
          name: t.name,
          avatar: t.avatar,
          color: t.color,
          members: t.members,
          score: Math.round(t.score),
          correct: t.correct,
          roundScores: t.roundScores.map((n) => Math.round(n)),
          place: i + 1,
          winner: state.winnerIds.includes(t.id),
        })),
        winners: teams.filter((t) => state.winnerIds.includes(t.id)).map((t) => t.name),
      }
      a.history = [entry, ...a.history.filter((h) => h.id !== entryId)].sort((x, y) =>
        y.date.localeCompare(x.date),
      )
      return a
    })
  } catch (e) {
    console.error('archiveFinishedEvening zlyhal:', e)
  }
}

/**
 * Overí moderátora pre archív: buď PIN (vstupná obrazovka pred večerom),
 * alebo host token bežiaceho večera (panel moderátora). Vráti, či ide
 * o testovací archív.
 */
async function assertArchiveHost(
  pin: string,
  code: string,
  hostToken: string,
  testMode?: boolean,
): Promise<boolean> {
  if (code && hostToken) {
    const { state } = await fetchSubojGame(code)
    await assertHost(state, hostToken)
    return isTestEvening(state)
  }
  if (!samePin(String(pin ?? '').trim(), defaultSubojPin())) {
    throw new Error('Nesprávny moderátorský PIN.')
  }
  return testMode === true
}

// ---------------------------------------------------------------------------
// Akcie
// ---------------------------------------------------------------------------

// Brána pred kartou moderátora aj TV (Daniel, 17. 12. 2026): hneď po
// stlačení záložky sa pýta PIN a bez správneho PIN-u sa karta vôbec
// neukáže. Overuje sa na serveri proti secretu, PIN nie je v klientovi.
export async function subojVerifyPin(pin: string): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  return { ok: true }
}

/** Overí moderátorský PIN (dávka 4: prehľad návštevnosti a zálohy
 *  pre Daniela používajú ten istý PIN ako moderátor Súboja mozgov). */
export function assertModeratorPin(pin: string): void {
  if (!samePin(String(pin ?? '').trim(), defaultSubojPin())) {
    throw new Error('Nesprávny moderátorský PIN.')
  }
}

export async function subojCreateEvening(
  pin: string,
  venue: string,
  theme: string,
  testMode?: boolean,
): Promise<{ code: string; hostToken: string }> {
  // Večer vie vytvoriť iba osoba s predvoleným PIN-om (Daniel,
  // 17. 12. 2026) — vlastný PIN sa už nastaviť nedá, inak by si
  // ktokoľvek vytvoril večer s vlastným PIN-om a dostal sa dnu.
  assertModeratorPin(pin)
  // Vlastný balíček z editora: theme = jeho id, overí sa existencia
  // v DB (neexistujúci padne na 'mix'), kolá podľa počtu otázok.
  const resolved = await resolveSubojTheme(String(theme ?? ''))
  const cleanTheme = resolved.theme
  const rounds = resolved.rounds ?? 5
  const perRound = resolved.perRound ?? 10
  const { questions, practice, label } = await generateSet(rounds, perRound, cleanTheme)
  const hostToken = generateToken()
  const state: SubojState = {
    suboj: true,
    version: 1,
    phase: 'lobby',
    gameId: uid(),
    finishedAt: null,
    createdAt: new Date().toISOString(),
    lastActivityAt: new Date().toISOString(),
    test: testMode === true,
    hostTokenHash: await hashToken(hostToken),
    tvTokenHashes: [],
    venue: String(venue ?? '').trim().slice(0, 60),
    theme: cleanTheme,
    themeLabel: label ?? resolved.label ?? undefined,
    settings: { rounds, perRound, breakMinutes: 5 },
    breakVote: { open: false, votes: {}, result: null },
    teams: [],
    questions,
    practice,
    nextIndex: 0,
    current: null,
    breakEndsAt: null,
    breakAfterRound: null,
    cmaranica: null,
    ratings: {},
    teamQuestions: [],
    tieGuesses: {},
    winnerIds: [],
    log: ['Večer vytvorený. Set otázok čaká na kontrolu moderátora.'],
  }
  for (let attempt = 0; attempt < 8; attempt++) {
    const code = generateGameCode()
    const { error } = await supabase.from('games').insert({
      code,
      status: 'lobby',
      mode: 'kviz',
      duration_seconds: null,
      ends_at: null,
      round: 1,
      target_score: null,
      kviz_state: slimState(state),
      ...(state.test ? { is_test: true } : {}),
    })
    if (!error) return { code, hostToken }
    if ((error as { code?: string }).code !== '23505') {
      console.error('subojCreateEvening insert zlyhal:', JSON.stringify(error))
      throw new Error('Večer sa nepodarilo vytvoriť.')
    }
  }
  throw new Error('Večer sa nepodarilo vytvoriť.')
}

export async function subojUnlock(
  code: string,
  pin: string,
  role: string,
): Promise<{ token: string; role: 'host' | 'tv' }> {
  // Odomknutie moderátora aj TV vyžaduje zadaný PIN; prázdne pole
  // nestačí, aby sa tam dostal iba Daniel (17. 12. 2026). PIN sa
  // porovnáva priamo so serverovým secretom (konštantný čas) a to
  // ešte pred čítaním večera — nesprávny PIN tak neprezradí, či
  // kód večera vôbec existuje. V stave večera sa PIN ani jeho hash
  // neukladá, takže platí pre všetky večery rovnaký secret.
  assertModeratorPin(pin)
  const initial = await fetchSubojGame(code)
  const token = generateToken()
  const h = await hashToken(token)
  await updateSuboj(code, (s) => {
    if (role === 'tv') {
      s.tvTokenHashes = [...s.tvTokenHashes.slice(-4), h]
      s.tvEnded = false
    } else {
      s.hostTokenHash = h
    }
    return s
  }, { initial })
  return { token, role: role === 'tv' ? 'tv' : 'host' }
}

const TEAM_COLORS = [
  '#ff4fa3', '#ffd23f', '#4fc3f7', '#7be495', '#b388ff', '#ff8a65',
  '#ff5252', '#ff9800', '#69f0ae', '#26c6da', '#42a5f5', '#ec407a',
  '#d4e157', '#ab47bc', '#26a69a',
]

export async function subojJoinTeam(
  code: string,
  name: string,
  color: string,
  avatar: string,
  captain: string,
  members: number,
  testMode?: boolean,
): Promise<{ teamId: string; token: string }> {
  const clean = String(name ?? '').trim()
  if (clean.length < 2 || clean.length > 24) {
    throw new Error('Názov tímu musí mať 2–24 znakov.')
  }
  const size = Math.round(Number(members) || 0)
  if (size < 2 || size > 6) throw new Error('Tím má 2–6 ľudí (jeden telefón na tím).')
  if (!isValidGameCode(code)) {
    throw new Error('Večer s týmto kódom neexistuje. Skontroluj kód na TV obrazovke.')
  }
  const token = generateToken()
  const teamId = uid()
  const tokenHash = await hashToken(token)
  const rpc = await subojRpc('suboj_join_team', {
    p_code: code.trim().toUpperCase(),
    p_team: {
      id: teamId,
      name: clean,
      avatar: String(avatar ?? '🧠').slice(0, 40) || '🧠',
      captain: String(captain ?? '').trim().slice(0, 20),
      members: size,
      tokenHash,
      test: testMode === true || isTestTeamName(clean),
    },
    p_color: typeof color === 'string' ? color : '',
    p_palette: TEAM_COLORS,
  })
  if (rpc) {
    rpcError(rpc)
    return { teamId, token }
  }
  await updateSuboj(code, (s) => {
    if (s.phase === 'finished') throw new Error('Tento večer už skončil.')
    const teams = activeTeams(s)
    if (teams.length >= SUBOJ_MAX_TEAMS) {
      throw new Error(`Večer je plný (najviac ${SUBOJ_MAX_TEAMS} tímov).`)
    }
    if (teams.some((t) => t.name.toLowerCase() === clean.toLowerCase())) {
      throw new Error('Tím s týmto názvom už hrá. Vyberte si iný názov.')
    }
    const usedColors = new Set(teams.map((t) => t.color))
    const teamColor =
      typeof color === 'string' && /^#[0-9a-f]{6}$/i.test(color) && !usedColors.has(color)
        ? color
        : (TEAM_COLORS.find((c) => !usedColors.has(c)) ?? TEAM_COLORS[teams.length % TEAM_COLORS.length])
    s.teams.push({
      id: teamId,
      name: clean,
      color: teamColor,
      avatar: String(avatar ?? '🧠').slice(0, 40) || '🧠',
      captain: String(captain ?? '').trim().slice(0, 20),
      members: size,
      tokenHash,
      score: 0,
      roundScores: [],
      correct: 0,
      fastestMs: null,
      joinedAt: new Date().toISOString(),
      lastSeenAt: new Date().toISOString(),
      test: testMode === true || isTestTeamName(clean),
    })
    s.log.push(`Tím „${clean}" sa pripojil (${size} ľudí).`)
    return s
  })
  return { teamId, token }
}

/** Odovzdanie telefónu / návrat tímu kódom a názvom (nový token). */
export async function subojRejoinTeam(
  code: string,
  name: string,
  testMode?: boolean,
): Promise<{ teamId: string; token: string }> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = activeTeams(state).find(
    (t) => t.name.toLowerCase() === String(name ?? '').trim().toLowerCase(),
  )
  if (!team) throw new Error('Žiadny tím s týmto názvom v tomto večeri nie je.')
  if (Date.now() - Date.parse(team.lastSeenAt) < 30_000) {
    throw new Error(
      `Tím „${team.name}" je práve pripojený na inom telefóne. Ak je to váš telefón, počkajte chvíľu a skúste znova.`,
    )
  }
  const token = generateToken()
  const h = await hashToken(token)
  // Kontroly aj vnútri CAS mutácie: dva súbežné návraty vydali token
  // obom a odstránený/skončený večer sa dal prevziať.
  await updateSuboj(code, (s) => {
    if (s.phase === 'finished' || s.expired) {
      throw new Error('Tento večer už skončil.')
    }
    const t = s.teams.find((x) => x.id === team.id && !x.removed)
    if (!t) throw new Error('Žiadny tím s týmto názvom v tomto večeri nie je.')
    if (Date.now() - Date.parse(t.lastSeenAt) < 30_000) {
      throw new Error(
        `Tím „${t.name}" je práve pripojený na inom telefóne. Ak je to váš telefón, počkajte chvíľu a skúste znova.`,
      )
    }
    t.tokenHash = h
    if (testMode === true || isTestTeamName(t.name)) t.test = true
    t.lastSeenAt = new Date().toISOString()
    s.log.push(`Tím „${team.name}" sa vrátil (nový telefón).`)
    return s
  }, { initial })
  return { teamId: team.id, token }
}

export async function subojGetState(
  code: string,
  role: string,
  token: string,
  knownVersion?: number,
) {
  const cleanCode = code.trim().toUpperCase()
  // Rýchla cesta „bez zmeny“: klient pošle verziu, ktorú už má. Ak sa
  // stav odvtedy nezmenil a nečaká lenivý prechod, vrátime len pár
  // bajtov namiesto celého pohľadu — 17 obrazoviek tak server takmer
  // nezaťažuje. Neposielame žiadne dáta, takže netreba overovať token;
  // klient si pravidelne (každých ~20 s) pýta plný stav aj s overením
  // a heartbeat-om.
  if (typeof knownVersion === 'number' && knownVersion > 0) {
    const { data, error } = await supabase
      .from('games')
      .select(
        'ver:kviz_state->version, phase:kviz_state->>phase, endsAt:kviz_state->current->>endsAt, revealed:kviz_state->current->revealed, breakEndsAt:kviz_state->>breakEndsAt, pausedAt:kviz_state->>pausedAt',
      )
      .eq('code', cleanCode)
      .eq('kviz_state->>suboj', 'true')
      .maybeSingle()
    if (!error && data && Number(data.ver) === knownVersion) {
      const now = Date.now()
      const lazyPending =
        !data.pausedAt &&
        (((data.phase === 'question' || data.phase === 'practice') &&
          data.revealed !== true &&
          data.endsAt &&
          now >= Date.parse(data.endsAt) + ANSWER_GRACE_MS) ||
        (data.phase === 'break' && data.breakEndsAt && now >= Date.parse(data.breakEndsAt)))
      if (!lazyPending) return { unchanged: true, version: knownVersion }
    }
  }
  const r: SubojRole = role === 'host' || role === 'tv' || role === 'team' ? role : 'guest'
  // Plné čítanie: hydratuje sa len bežiaca otázka; moderátor v lobby
  // potrebuje celý set na kontrolu, tam hydratujeme všetko.
  let { state } = await withLazy(cleanCode, 'current')
  if (r === 'host' && state.phase === 'lobby') {
    state = hydrateState(state)
  }
  let myTeamId: string | null = null
  if (r === 'host') await assertHost(state, token)
  else if (r === 'tv') {
    await assertTvOrHost(state, token)
    // Heartbeat TV (plné čítanie je aspoň každých ~20 s, počas
    // obrázkovej otázky každé ~3 s): moderátor podľa neho vie, či je
    // TV pripojená, a server podľa neho spúšťa poistku obrázka na
    // telefóny, keď TV vypadne.
    if (!state.tvLastSeenAt || Date.now() - Date.parse(state.tvLastSeenAt) > 2_000) {
      const heartbeat = updateSuboj(
        cleanCode,
        (s) => {
          s.tvLastSeenAt = new Date().toISOString()
          return s
        },
        { bumpVersion: false, tries: 1 },
      ).catch(() => null)
      const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime
      if (runtime?.waitUntil) runtime.waitUntil(heartbeat)
      else void heartbeat
    }
  }
  else if (r === 'team') {
    const team = await findTeam(state, token)
    myTeamId = team.id
    // Heartbeat tímu pre návrat/odovzdanie telefónu vo všetkých fázach
    // (inak počas otázky lastSeenAt zostarlo a tím šiel prevziať).
    // Jeden CAS pokus bez zvýšenia verzie odpovede neblokuje.
    if (Date.now() - Date.parse(team.lastSeenAt) > 15_000) {
      // Heartbeat nesmie zdržať pohľad — zápis beží na pozadí.
      const heartbeat = updateSuboj(
        cleanCode,
        (s) => {
          const t = s.teams.find((x) => x.id === team.id)
          if (t) t.lastSeenAt = new Date().toISOString()
          return s
        },
        { bumpVersion: false, tries: 1 },
      ).catch(() => null)
      const runtime = (globalThis as { EdgeRuntime?: { waitUntil?: (p: Promise<unknown>) => void } }).EdgeRuntime
      if (runtime?.waitUntil) runtime.waitUntil(heartbeat)
      else void heartbeat
    }
  }
  // Samooprava archívu: skončená hra, ktorej zápis do histórie/ligy
  // zlyhal (alebo večer skončil pred nasadením dávky 2), sa zapíše pri
  // prvom načítaní po finále. Idempotentné, chybu ticho prehltne.
  if (state.phase === 'finished' && state.finishedAt) {
    await archiveFinishedEvening(cleanCode, state)
  }
  return subojView(cleanCode, state, r, myTeamId)
}

export async function subojUpdateSettings(
  code: string,
  hostToken: string,
  opts: { rounds?: number; perRound?: number; breakMinutes?: number; theme?: string; venue?: string },
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  if (state.phase !== 'lobby') throw new Error('Nastavenia sa menia len pred začiatkom večera.')
  // Téma: známa téma/pevný balíček, alebo existujúci vlastný balíček
  // z editora; neznáma hodnota tému nemení (doterajšie správanie).
  let theme = state.theme
  let themeLabel = state.themeLabel
  let customPack: SubojEditorCustomPack | null = null
  const requested = typeof opts.theme === 'string' ? opts.theme : ''
  if (requested && requested !== state.theme) {
    if (THEMES[requested] !== undefined) {
      theme = requested
      themeLabel = fixedPackLabel(requested) ?? undefined
    } else if (isCustomPackId(requested)) {
      customPack = await lookupCustomPack(requested)
      if (customPack) {
        theme = requested
        themeLabel = customPack.label
      }
    }
  } else if (isCustomPackId(theme)) {
    // Bežiaci vlastný balíček: názov a počet kôl sa zosúladia
    // s editorom. Pri chybe načítania (alebo zmazanom balíčku)
    // ostáva nastavenie večera — prestávka/miesto sa meniť dajú ďalej.
    try {
      customPack = await lookupCustomPack(theme)
    } catch {
      customPack = null
    }
    if (customPack) themeLabel = customPack.label
  }
  // Pevné balíky sú set 5 × 10 a vlastný balíček má kolá podľa počtu
  // otázok (10 na kolo); iný počet kôl/otázok by ich rozbil, preto sa
  // pri nich opts.rounds/perRound ignorujú.
  const rounds = FIXED_PACKS[theme]
    ? 5
    : isCustomPackId(theme)
      ? customPack
        ? customPackRounds(customPack.questions.length)
        : state.settings.rounds
      : Math.min(7, Math.max(3, Math.round(Number(opts.rounds ?? state.settings.rounds))))
  const perRound =
    FIXED_PACKS[theme] || isCustomPackId(theme)
      ? 10
      : Math.min(15, Math.max(5, Math.round(Number(opts.perRound ?? state.settings.perRound))))
  const breakMinutes = Math.min(10, Math.max(3, Math.round(Number(opts.breakMinutes ?? state.settings.breakMinutes))))
  const venue = typeof opts.venue === 'string' ? opts.venue.trim().slice(0, 60) : state.venue
  const needRegen =
    rounds !== state.settings.rounds || perRound !== state.settings.perRound || theme !== state.theme
  const generated = needRegen ? await generateSet(rounds, perRound, theme) : null
  if (generated?.label) themeLabel = generated.label
  await updateSuboj(code, (s) => {
    if (s.phase !== 'lobby') return null
    s.settings = { rounds, perRound, breakMinutes }
    s.theme = theme
    s.themeLabel = themeLabel
    s.venue = venue
    if (generated) {
      s.questions = generated.questions
      s.practice = generated.practice
      s.nextIndex = 0
      s.log.push(`Set pregenerovaný: ${rounds} kôl × ${perRound} otázok, téma ${theme}.`)
    }
    return s
  }, { initial })
}

export async function subojRegenerateSet(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  if (state.phase !== 'lobby') throw new Error('Set sa dá pregenerovať len pred začiatkom.')
  // Pri vlastnom balíčku pregenerovanie dotiahne aktuálnu podobu
  // z editora (vrátane zmien počtu otázok — kolá sa prepočítajú).
  const generated = await generateSet(state.settings.rounds, state.settings.perRound, state.theme)
  await updateSuboj(code, (s) => {
    if (s.phase !== 'lobby') return null
    s.questions = generated.questions
    s.practice = generated.practice
    if (isCustomPackId(s.theme)) {
      s.settings = {
        ...s.settings,
        rounds: customPackRounds(generated.questions.length),
        perRound: 10,
      }
    }
    if (generated.label) s.themeLabel = generated.label
    s.nextIndex = 0
    s.log.push('Moderátor pregeneroval celý set otázok.')
    return s
  }, { initial })
}

export async function subojReplaceQuestion(code: string, hostToken: string, index: number): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  if (state.phase !== 'lobby') throw new Error('Otázky sa menia len pred začiatkom večera.')
  if (FIXED_PACKS[state.theme]) throw new Error(`${fixedPackLabel(state.theme)} je pevný skontrolovaný set, otázky sa v ňom nemenia.`)
  if (isCustomPackId(state.theme)) throw new Error(`Vlastný balíček „${state.themeLabel ?? ''}“ sa upravuje v editore balíčkov, otázky sa v ňom počas večera nemenia.`)
  const old = state.questions[index]
  if (!old) throw new Error('Otázka neexistuje.')
  const used = new Set(state.questions.map((q) => q.key))
  const fresh = await generateQuestion(old.type, old.difficulty, state.theme, used)
  if (!fresh) throw new Error('Náhradnú otázku sa nepodarilo nájsť.')
  await updateSuboj(code, (s) => {
    if (s.phase !== 'lobby' || !s.questions[index]) return null
    s.questions[index] = fresh
    s.log.push(`Moderátor vymenil otázku č. ${index + 1}.`)
    return s
  }, { initial })
}

/** Otázky podniku: zopár otázok zamiešaných do celého kvízu (nie celé kolo). */
export async function subojAddVenueQuestion(
  code: string,
  hostToken: string,
  q: { question: string; options: string[]; correct: number; fact?: string },
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  if (state.phase !== 'lobby') throw new Error('Otázky podniku sa pridávajú pred začiatkom.')
  if (FIXED_PACKS[state.theme]) throw new Error(`Do pevného balíka ${fixedPackLabel(state.theme)} sa otázky podniku nepridávajú.`)
  if (isCustomPackId(state.theme)) throw new Error(`Do vlastného balíčka „${state.themeLabel ?? ''}“ sa otázky podniku nepridávajú — uprav ho v editore balíčkov.`)
  const question = String(q?.question ?? '').trim()
  const options = (Array.isArray(q?.options) ? q.options : []).map((o) => String(o).trim()).filter(Boolean)
  const correct = Math.round(Number(q?.correct))
  if (question.length < 5 || options.length !== 4 || correct < 0 || correct > 3) {
    throw new Error('Otázka podniku potrebuje text, 4 možnosti a označenú správnu.')
  }
  await updateSuboj(code, (s) => {
    if (s.phase !== 'lobby') return null
    const venueCount = s.questions.filter((x) => x.source === 'podnik').length
    if (venueCount >= 5) throw new Error('Otázok podniku môže byť najviac 5.')
    // Nahradí náhodnú klasickú otázku z banky — zamieša sa do celého kvízu.
    const candidates = s.questions
      .map((x, i) => ({ x, i }))
      .filter(({ x }) => x.type === 'klasicka' && x.source === 'banka')
    if (candidates.length === 0) throw new Error('Nie je kam otázku zamiešať.')
    const target = pick(candidates)
    s.questions[target.i] = {
      key: `podnik-${uid()}`,
      type: 'klasicka',
      category: 'Otázka podniku',
      question,
      options,
      correct,
      fact: String(q?.fact ?? '').trim() || `Správna odpoveď: ${options[correct]}.`,
      difficulty: 2,
      source: 'podnik',
    }
    s.log.push('Pridaná otázka podniku (zamiešaná do kvízu).')
    return s
  }, { initial })
}

export async function subojOpenBreakVote(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    s.breakVote = { open: true, votes: {}, result: null }
    s.log.push('Hlasovanie stolov o prestávkach otvorené.')
    return s
  }, { initial })
}

export async function subojVoteBreak(code: string, teamToken: string, choice: string): Promise<void> {
  if (!['kazde', 'dve-styri', 'polovica'].includes(choice)) {
    throw new Error('Neplatná voľba prestávok.')
  }
  const rpc = await subojRpc('suboj_vote_break', {
    p_code: code.trim().toUpperCase(),
    p_token_hash: teamToken ? await hashToken(teamToken) : '',
    p_choice: choice,
  })
  if (rpc) {
    rpcError(rpc)
    return
  }
  const initial = await fetchSubojGame(code)
  const team = await findTeam(initial.state, teamToken)
  await updateSuboj(
    code,
    (s) => {
      if (!s.breakVote.open) throw new Error('Hlasovanie o prestávkach práve nebeží.')
      s.breakVote.votes[team.id] = choice as SubojBreakMode
      return s
    },
    { initial },
  )
}

export async function subojCloseBreakVote(
  code: string,
  hostToken: string,
  override?: string,
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    let result: SubojBreakMode
    if (override && ['kazde', 'dve-styri', 'polovica', 'ziadne'].includes(override)) {
      result = override as SubojBreakMode
    } else {
      const counts: Record<string, number> = {}
      for (const v of Object.values(s.breakVote.votes)) counts[v] = (counts[v] ?? 0) + 1
      const sorted = Object.entries(counts).sort((a, b) => b[1] - a[1])
      result =
        sorted.length === 0 || (sorted[1] && sorted[0][1] === sorted[1][1])
          ? 'dve-styri'
          : (sorted[0][0] as SubojBreakMode)
    }
    s.breakVote.open = false
    s.breakVote.result = result
    s.log.push(`Prestávky rozhodnuté: ${result}.`)
    return s
  }, { initial })
}

export async function subojStartPractice(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (s.phase !== 'lobby') throw new Error('Cvičné otázky bežia len pred večerom.')
    if (s.practice.length === 0) throw new Error('Cvičné otázky chýbajú.')
    s.introVideoEndsAt = null
    openQuestion(s, 0, true)
    s.log.push('Cvičné otázky spustené (bez bodov).')
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

export async function subojStartEvening(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (s.phase !== 'lobby' && s.phase !== 'practice') {
      throw new Error('Večer už beží.')
    }
    if (activeTeams(s).length === 0) throw new Error('Najprv sa musí pripojiť aspoň jeden tím.')
    if (!s.breakVote.result) s.breakVote.result = 'dve-styri'
    s.breakVote.open = false
    for (const t of s.teams) {
      t.score = 0
      t.roundScores = []
      t.correct = 0
      t.fastestMs = null
    }
    s.introVideoEndsAt = null
    openQuestion(s, 0, false)
    s.log.push('Večer spustený. Moderátor číta prvú otázku.')
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

export async function subojStartTimer(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    const cur = s.current
    if (!cur || cur.revealed || (s.phase !== 'question' && s.phase !== 'practice')) {
      throw new Error('Časomiera sa spúšťa pri otvorenej otázke.')
    }
    if (cur.startedAt) throw new Error('Časomiera už beží.')
    const now = Date.now()
    cur.startedAt = new Date(now).toISOString()
    cur.endsAt = new Date(now + cur.seconds * 1000).toISOString()
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

export async function subojAnswer(
  code: string,
  teamToken: string,
  choice: number | number[],
  meta?: { optionText?: string; optionTexts?: string[]; questionIndex?: number; practice?: boolean } | null,
): Promise<unknown> {
  // Odpoveď podľa textu možnosti (Daniel 16. 12. 2026 večer: Pizza team
  // ťukol C Louis Armstrong, server zapísal B a body nedal). Telefón posiela
  // aj text vybranej možnosti a číslo otázky; server zapíše index tej
  // možnosti v aktuálnom poradí, nie index zo zastaranej obrazovky.
  // Ťuknutie na starú otázku sa odmietne namiesto zápisu do novej.
  // Potvrdenie pre tím (automatická poistka): server vráti, čo presne
  // zapísal (text možnosti + čas), tím to hneď vidí a moderátor pri
  // 12 tímoch nemusí nič sledovať ani pridávať body.
  const tappedChoice = choice
  let corrected = false
  if (meta && typeof meta.optionText === 'string' && meta.optionText) {
    const { state } = await fetchSubojGame(code)
    assertNotPaused(state)
    const cur = state.current
    const q = currentQuestion(state)
    if (!cur || !q || cur.revealed) throw new Error('Otázka práve nebeží.')
    if (
      typeof meta.questionIndex === 'number' &&
      (meta.questionIndex !== cur.index || !!meta.practice !== cur.practice)
    ) {
      throw new Error('Otázka sa medzitým zmenila — odpovedzte na aktuálnu otázku.')
    }
    const display = cur.order.map((i) => q.options[i])
    const idx = display.indexOf(meta.optionText)
    if (idx < 0) throw new Error('Možnosť sa medzitým zmenila — odpovedzte znova.')
    corrected = idx !== tappedChoice
    choice = idx
  } else if (meta && Array.isArray(meta.optionTexts) && meta.optionTexts.length === 4) {
    const { state } = await fetchSubojGame(code)
    assertNotPaused(state)
    const cur = state.current
    const q = currentQuestion(state)
    if (!cur || !q || cur.revealed) throw new Error('Otázka práve nebeží.')
    if (
      typeof meta.questionIndex === 'number' &&
      (meta.questionIndex !== cur.index || !!meta.practice !== cur.practice)
    ) {
      throw new Error('Otázka sa medzitým zmenila — odpovedzte na aktuálnu otázku.')
    }
    const display = cur.order.map((i) => (q.items ?? [])[i])
    const mapped = meta.optionTexts.map((t) => display.indexOf(t))
    if (mapped.some((i) => i < 0) || new Set(mapped).size !== 4) {
      throw new Error('Možnosti sa medzitým zmenili — odpovedzte znova.')
    }
    corrected = JSON.stringify(mapped) !== JSON.stringify(tappedChoice)
    choice = mapped
  }
  if (!meta || (typeof meta.optionText !== 'string' && !Array.isArray(meta.optionTexts))) {
    // Bez platnej meta server stav ešte nečítal — pauza sa musí
    // skontrolovať pred RPC, RPC v DB o pozastavení nevie.
    const { state } = await fetchSubojGame(code)
    assertNotPaused(state)
  }
  const rpc = await subojRpc('suboj_answer', {
    p_code: code.trim().toUpperCase(),
    p_token_hash: teamToken ? await hashToken(teamToken) : '',
    p_choice: choice,
  })
  const makeAck = async (known?: SubojState) => {
    try {
      const st = known ?? (await fetchSubojGame(code)).state
      const team = await findTeam(st, teamToken)
      const cur = st.current
      const q = currentQuestion(st)
      const ans = cur?.answers[team.id]
      if (!cur || !q || !ans) return null
      const display = cur.order.map((i) => (q.type === 'zoradovacka' ? (q.items ?? [])[i] : q.options[i]))
      return {
        questionIndex: cur.index,
        practice: cur.practice,
        choice: ans.choice,
        optionText: Array.isArray(ans.choice) ? null : (display[ans.choice] ?? null),
        optionTexts: Array.isArray(ans.choice) ? ans.choice.map((i) => display[i] ?? '') : null,
        ms: ans.ms,
        at: ans.at,
        corrected,
      }
    } catch {
      return null
    }
  }
  if (rpc && rpc.error !== 'Čas na odpoveď vypršal.') {
    rpcError(rpc)
    // Pauza mohla začať medzi kontrolou a RPC zápisom (RPC o pauze
    // nevie): odpoveď zapísaná po pausedAt sa vráti späť.
    {
      const { state: afterRpc } = await fetchSubojGame(code)
      if (afterRpc.pausedAt && afterRpc.current && !afterRpc.current.revealed) {
        const team = await findTeam(afterRpc, teamToken).catch(() => null)
        const ans = team ? afterRpc.current.answers[team.id] : null
        if (team && ans && Date.parse(ans.at) > Date.parse(afterRpc.pausedAt)) {
          await updateSuboj(code, (s) => {
            if (s.current && !s.current.revealed) delete s.current.answers[team.id]
            return s
          }).catch(() => null)
          throw new Error('Večer je pozastavený — moderátor ho musí najprv pokračovať.')
        }
      }
    }
    // Všetci odpovedali → odhalenie hneď (jeden zápis posledného tímu).
    if (rpc.allAnswered === true) {
      const { state: nextState } = await updateSuboj(code, (s) => {
        if (s.pausedAt || !s.current || s.current.revealed) return null
        if (activeTeams(s).every((t) => s.current!.answers[t.id])) revealCurrent(s)
        return s
      })
      const ack = await makeAck(nextState)
      if (nextState.current?.revealed) return { ack, ...subojPingResult(code, nextState) }
      return { ack }
    }
    return { ack: await makeAck() }
  }
  // RPC v DB odmieta odpovede po konci časomiery + 2 s. Odpoveď na ceste
  // doručená v dlhšej poistke ANSWER_GRACE_MS sa zapíše verziou stráženým
  // zápisom nižšie, ktorý hranicu aj odhalenie skontroluje znova — po
  // odhalení (manuálnom moderátorom alebo po poistke) sa už nezapíše.
  const initial = await fetchSubojGame(code)
  const team = await findTeam(initial.state, teamToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    const cur = s.current
    const q = currentQuestion(s)
    if (!cur || !q || cur.revealed || (s.phase !== 'question' && s.phase !== 'practice')) {
      throw new Error('Otázka práve nebeží.')
    }
    if (!cur.startedAt || !cur.endsAt) {
      throw new Error('Počkajte, kým moderátor spustí časomieru — až vtedy sa zobrazia možnosti.')
    }
    if (cur.answers[team.id]) {
      throw new Error('Odpoveď už máte odoslanú — prvá odpoveď je konečná.')
    }
    const now = Date.now()
    if (now > Date.parse(cur.endsAt) + ANSWER_GRACE_MS) {
      throw new Error('Čas na odpoveď vypršal.')
    }
    if (q.type === 'zoradovacka') {
      const arr = Array.isArray(choice) ? choice.map((n) => Math.round(Number(n))) : []
      const valid =
        arr.length === 4 && new Set(arr).size === 4 && arr.every((n) => n >= 0 && n <= 3)
      if (!valid) throw new Error('Zoraďte všetky 4 položky.')
      cur.answers[team.id] = {
        choice: arr,
        at: new Date(now).toISOString(),
        ms: Math.min(cur.seconds * 1000, Math.max(0, now - Date.parse(cur.startedAt))),
      }
    } else {
      const c = Math.round(Number(choice))
      if (!(c >= 0 && c <= 3)) throw new Error('Neplatná odpoveď.')
      cur.answers[team.id] = {
        choice: c,
        at: new Date(now).toISOString(),
        ms: Math.min(cur.seconds * 1000, Math.max(0, now - Date.parse(cur.startedAt))),
      }
    }
    // Všetci odpovedali → odhalenie hneď (automatický priebeh).
    if (activeTeams(s).every((t) => cur.answers[t.id])) {
      revealCurrent(s)
    }
    return s
  }, { initial })
  const ack = await makeAck(nextState)
  if (nextState.current?.revealed) return { ack, ...subojPingResult(code, nextState) }
  return { ack }
}

export async function subojReveal(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (!s.current) return null
    revealCurrent(s)
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Ďalší krok moderátora: ďalšia otázka / poradie / prestávka / finále. */
export async function subojNext(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    // Cvičné otázky: ďalšia cvičná, po poslednej späť do lobby.
    if (s.phase === 'practice' && s.current?.practice) {
      if (!s.current.revealed) revealCurrent(s)
      advancePastCurrent(s)
      return s
    }
    if (s.phase === 'question' && s.current && !s.current.revealed) {
      revealCurrent(s)
      return s
    }
    if (s.phase === 'reveal' && s.current) {
      auditCurrent(s)
      advancePastCurrent(s)
      return s
    }
    if (s.phase === 'standings') {
      if (s.breakAfterRound != null) {
        s.phase = 'break'
        s.breakEndsAt = new Date(Date.now() + s.settings.breakMinutes * 60_000).toISOString()
        s.log.push(`Prestávka ${s.settings.breakMinutes} min — hry z ?BLIZKO! a Čmáranica na TV.`)
        return s
      }
      openQuestion(s, s.nextIndex, false)
      return s
    }
    if (s.phase === 'break') {
      s.phase = 'standings'
      s.breakEndsAt = null
      s.cmaranica = null
      s.breakAfterRound = null
      return s
    }
    if (s.phase === 'lobby') {
      throw new Error('Večer spustíte tlačidlom Štart večera.')
    }
    return s
  }, { initial })
  if (nextState.phase === 'finished') await archiveFinishedEvening(code, nextState)
  return subojPingResult(code, nextState)
}

/** Posun za aktuálnu otázku: ďalšia otázka / poradie po kole / finále.
 *  Používa ho Ďalej po odhalení aj preskočenie otázky bez bodov. */
function advancePastCurrent(s: SubojState): void {
  const cur = s.current
  if (!cur) return
  if (cur.practice) {
    const next = cur.index + 1
    if (next < s.practice.length) {
      openQuestion(s, next, true)
    } else {
      s.current = null
      s.phase = 'lobby'
      s.log.push('Cvičné otázky skončili.')
    }
    return
  }
  const idx = cur.index
  const round = roundOf(s, idx)
  const lastOfRound = (idx + 1) % s.settings.perRound === 0
  const lastOverall = idx + 1 >= s.questions.length
  if (lastOverall) {
    finishEvening(s)
    return
  }
  if (lastOfRound) {
    s.phase = 'standings'
    s.breakAfterRound = breakDueAfterRound(s, round) ? round : null
    s.log.push(`Poradie po ${round}. kole.`)
    return
  }
  openQuestion(s, idx + 1, false)
}

/** Preskočiť otázku bez bodov (dávka 1, 18. 12. 2026): moderátor
 *  otázku zahodí a ide rovno na ďalšiu — nikto za ňu nedostane body,
 *  ani tímy, čo už odpovedali. Po odhalení sa už preskočiť nedá
 *  (body sú rozdané), vtedy platí obyčajné Ďalej. Funguje aj počas
 *  pozastavenia; ďalšia otázka čaká na prečítanie. */
export async function subojSkipQuestion(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    const cur = s.current
    if (!cur || cur.revealed || (s.phase !== 'question' && s.phase !== 'practice')) {
      throw new Error('Preskočiť sa dá len otvorená otázka pred odhalením.')
    }
    s.lastSkippedAt = new Date().toISOString()
    s.log.push(
      cur.practice
        ? `Cvičná otázka ${cur.index + 1} preskočená moderátorom.`
        : `Otázka ${cur.index + 1}/${s.questions.length} preskočená moderátorom — bez bodov.`,
    )
    advancePastCurrent(s)
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Pozastaviť večer (dávka 1, 18. 12. 2026): časomiera, prestávka aj
 *  odpočet stoja, tímy aj TV ostávajú pripojené a vidia oznam.
 *  Odpovede sa počas pauzy neprijímajú. */
export async function subojPauseEvening(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    if (s.phase === 'finished') throw new Error('Večer už skončil.')
    if (s.pausedAt) return null
    s.pausedAt = new Date().toISOString()
    s.log.push('Večer pozastavený moderátorom.')
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Pokračovať po pozastavení: všetky časovače sa posunú o dĺžku
 *  pauzy, takže časomiera pokračuje presne tam, kde stála, a časy
 *  odpovedí (bonus za rýchlosť) pauzu neobsahujú. */
export async function subojResumeEvening(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    if (!s.pausedAt) return null
    const shiftMs = Math.max(0, Date.now() - Date.parse(s.pausedAt))
    const shift = (iso: string | null | undefined): string | null =>
      iso ? new Date(Date.parse(iso) + shiftMs).toISOString() : null
    if (s.current?.startedAt) s.current.startedAt = shift(s.current.startedAt)
    if (s.current?.endsAt) s.current.endsAt = shift(s.current.endsAt)
    s.breakEndsAt = shift(s.breakEndsAt)
    s.countdownEndsAt = shift(s.countdownEndsAt)
    s.introVideoEndsAt = shift(s.introVideoEndsAt)
    s.pausedAt = null
    s.log.push(`Večer pokračuje po pauze (${Math.round(shiftMs / 1000)} s).`)
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

function finishEvening(s: SubojState): void {
  const teams = activeTeams(s)
  const max = Math.max(0, ...teams.map((t) => t.score))
  const leaders = teams.filter((t) => t.score === max && max > 0)
  if (leaders.length > 1) {
    s.phase = 'tiebreak'
    s.tiebreakRan = true
    s.tieGuesses = {}
    s.log.push('Remíza o víťaza — tipovačka: výška Kriváňa.')
  } else {
    s.phase = 'finished'
    s.finishedAt = new Date().toISOString()
    s.winnerIds = leaders.map((t) => t.id)
    s.log.push(
      leaders.length === 1 ? `Víťaz večera: ${leaders[0].name} (${max} b).` : 'Večer skončil bez víťaza.',
    )
  }
}

export async function subojTieGuess(code: string, teamToken: string, guess: number): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = await findTeam(state, teamToken)
  const value = Math.round(Number(guess))
  if (!Number.isFinite(value) || value < 0 || value > 10000) {
    throw new Error('Tip musí byť číslo v metroch.')
  }
  await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (s.phase !== 'tiebreak') throw new Error('Tipovačka práve nebeží.')
    if (s.tieGuesses[team.id] != null) throw new Error('Tip už máte odoslaný.')
    s.tieGuesses[team.id] = value
    return s
  }, { initial })
}

export async function subojTieReveal(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (s.phase !== 'tiebreak') return null
    const teams = activeTeams(s)
    const max = Math.max(0, ...teams.map((t) => t.score))
    const leaders = teams.filter((t) => t.score === max)
    let best: SubojTeam[] = []
    let bestDiff = Infinity
    for (const t of leaders) {
      const g = s.tieGuesses[t.id]
      if (g == null) continue
      const diff = Math.abs(g - TIEBREAK_ANSWER)
      if (diff < bestDiff) {
        bestDiff = diff
        best = [t]
      } else if (diff === bestDiff) {
        best.push(t)
      }
    }
    s.winnerIds = (best.length > 0 ? best : leaders).map((t) => t.id)
    s.phase = 'finished'
    s.finishedAt = new Date().toISOString()
    s.log.push(`Tipovačka vyhodnotená (Kriváň ${TIEBREAK_ANSWER} m).`)
    return s
  }, { initial })
  if (nextState.phase === 'finished') await archiveFinishedEvening(code, nextState)
}

export async function subojAdjustScore(
  code: string,
  hostToken: string,
  teamId: string,
  delta: number,
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const d = Math.max(-50, Math.min(50, Math.round(Number(delta) || 0)))
  if (d === 0) throw new Error('Úprava bodov nesmie byť 0.')
  const { state: nextState } = await updateSuboj(code, (s) => {
    const team = s.teams.find((t) => t.id === teamId && !t.removed)
    if (!team) throw new Error('Tím neexistuje.')
    team.score = Math.round(team.score)
    const applied = Math.max(0, team.score + d) - team.score
    team.score += applied
    // Súčty kôl musia sedieť s celkovým skóre (kontrola kódu 16. 12. 2026).
    if (team.roundScores.length > 0) {
      team.roundScores[team.roundScores.length - 1] = Math.max(
        0,
        team.roundScores[team.roundScores.length - 1] + applied,
      )
    }
    s.log.push(`Moderátor upravil body tímu „${team.name}" o ${d > 0 ? '+' : ''}${d}.`)
    return s
  }, { initial })
  // Úprava po finále musí sedieť aj v histórii a lige.
  if (nextState.phase === 'finished') await archiveFinishedEvening(code, nextState)
}

export async function subojRemoveTeam(code: string, hostToken: string, teamId: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    const team = s.teams.find((t) => t.id === teamId)
    if (!team) return null
    team.removed = true
    s.log.push(`Tím „${team.name}" odstránený moderátorom.`)
    const cur = s.current
    if (
      cur && !cur.revealed && cur.startedAt &&
      (s.phase === 'question' || s.phase === 'practice') &&
      activeTeams(s).length > 0 &&
      activeTeams(s).every((t) => cur.answers[t.id])
    ) revealCurrent(s)
    return s
  }, { initial })
  if (nextState.phase === 'finished') await archiveFinishedEvening(code, nextState)
}

export async function subojRateQuestion(code: string, teamToken: string, stars: number): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = await findTeam(state, teamToken)
  const value = Math.min(5, Math.max(1, Math.round(Number(stars) || 0)))
  await updateSuboj(code, (s) => {
    const q = currentQuestion(s)
    if (!q || !s.current?.revealed) throw new Error('Otázku hodnotíte až po odhalení.')
    const r = s.ratings[q.key] ?? { sum: 0, count: 0, ratedBy: [] }
    r.ratedBy = r.ratedBy ?? []
    if (r.ratedBy.includes(team.id)) return null
    r.ratedBy.push(team.id)
    r.sum += value
    r.count += 1
    s.ratings[q.key] = r
    return s
  }, { initial })
}

export async function subojSubmitTeamQuestion(
  code: string,
  teamToken: string,
  text: string,
  options: string[],
  correct: number,
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = await findTeam(state, teamToken)
  const cleanText = String(text ?? '').trim().slice(0, 200)
  const cleanOptions = (Array.isArray(options) ? options : []).map((o) => String(o).trim().slice(0, 60))
  if (cleanText.length < 5 || cleanOptions.filter(Boolean).length !== 4) {
    throw new Error('Otázka od tímu potrebuje text a 4 možnosti.')
  }
  await updateSuboj(code, (s) => {
    if (s.phase !== 'finished') {
      throw new Error('Otázku od tímu môžete poslať až na konci kvízu.')
    }
    // Strop 3 otázky na tím a večer — inak jeden tím zaplaví
    // moderátorovi zoznam na schvaľovanie. Staré záznamy bez teamId
    // sa rátajú podľa názvu tímu.
    const mine = s.teamQuestions.filter(
      (q) => q.teamId === team.id || (!q.teamId && q.teamName === team.name),
    ).length
    if (mine >= 3) {
      throw new Error('Váš tím už poslal 3 otázky — to je na jeden večer maximum.')
    }
    s.teamQuestions.push({
      id: uid(),
      teamId: team.id,
      teamName: team.name,
      text: cleanText,
      options: cleanOptions,
      correct: Math.min(3, Math.max(0, Math.round(Number(correct) || 0))),
      at: new Date().toISOString(),
      status: 'nova',
    })
    return s
  }, { initial })
}

export async function subojApproveTeamQuestion(
  code: string,
  hostToken: string,
  id: string,
  approve: boolean,
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    const tq = s.teamQuestions.find((x) => x.id === id)
    if (!tq) return null
    const nextStatus = approve ? 'schvalena' : 'zamietnuta'
    // Idempotentné: opakované schválenie vkladalo otázku do setu viackrát.
    if (tq.status === nextStatus) return null
    tq.status = nextStatus
    if (!approve) {
      // Už vložená schválená otázka sa zo setu vyberie a slot dostane
      // klasickú otázku z banky.
      const idx = s.questions.findIndex((x) => x.key === `tim-${tq.id}`)
      if (idx >= 0) {
        const used = new Set(s.questions.map((x) => x.key))
        const replacement = classicQuestion(2, s.theme, used)
        if (replacement) s.questions[idx] = replacement
      }
    }
    if (approve && s.phase === 'lobby' && !s.questions.some((x) => x.key === `tim-${tq.id}`)) {
      // Schválená otázka od tímu sa zamieša do setu namiesto klasickej z banky.
      const candidates = s.questions
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.type === 'klasicka' && x.source === 'banka')
      if (candidates.length > 0) {
        const target = pick(candidates)
        s.questions[target.i] = {
          key: `tim-${tq.id}`,
          type: 'klasicka',
          category: 'Otázka od tímu',
          question: tq.text,
          options: tq.options,
          correct: tq.correct,
          fact: `Správna odpoveď: ${tq.options[tq.correct]}. Otázku poslal tím ${tq.teamName}.`,
          difficulty: 2,
          source: 'tim',
        }
      }
    }
    s.log.push(`Otázka od tímu ${tq.teamName} ${approve ? 'schválená' : 'zamietnutá'}.`)
    return s
  }, { initial })
}

// --- Čmáranica na TV počas prestávky (minihra bez bodov) -------------------

export async function subojCmaranicaStart(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (s.phase !== 'break' && s.phase !== 'lobby' && s.phase !== 'standings') {
      throw new Error('Čmáranica na TV beží počas prestávky alebo čakania.')
    }
    const teams = activeTeams(s)
    if (teams.length === 0) throw new Error('Najprv sa musí pripojiť aspoň jeden tím.')
    const drawer = pick(teams)
    const used = new Set(s.cmaranica?.usedWords ?? [])
    const pool = KRESLI_WORDS.filter((w) => !used.has(w.word))
    const word = pick(pool.length > 0 ? pool : KRESLI_WORDS)
    s.cmaranica = {
      drawerTeamId: drawer.id,
      drawerTeamName: drawer.name,
      word: word.word,
      category: String(word.category),
      strokes: [],
      buzzes: [],
      state: 'drawing',
      roundNo: (s.cmaranica?.roundNo ?? 0) + 1,
      usedWords: [...used, word.word].slice(-50),
    }
    s.log.push(`Čmáranica na TV: kreslí tím „${drawer.name}".`)
    return s
  }, { initial })
}

/** Sanitizácia ťahov Čmáranice: len {c,w,p} v rozumných medziach,
 *  cudzie polia a obrovské polia sa zahodia (stav aj broadcast). */
function sanitizeCmaranicaStrokes(strokes: unknown[]): { c: string; w: number; p: number[] }[] {
  const out: { c: string; w: number; p: number[] }[] = []
  let totalNumbers = 0
  for (const raw of strokes.slice(0, 300)) {
    const st = raw as { c?: unknown; w?: unknown; p?: unknown }
    if (!st || !Array.isArray(st.p)) continue
    const p: number[] = []
    for (const v of st.p.slice(0, 1000)) {
      const n = Number(v)
      if (!Number.isFinite(n)) break
      p.push(Math.max(-100, Math.min(1100, Math.round(n * 10) / 10)))
    }
    if (p.length < 2) continue
    if (p.length % 2 === 1) p.pop()
    totalNumbers += p.length
    if (totalNumbers > 20000) break
    out.push({
      c: typeof st.c === 'string' && /^#[0-9a-f]{6}$/i.test(st.c) ? st.c : '#111827',
      w: Math.max(1, Math.min(40, Number(st.w) || 10)),
      p,
    })
  }
  return out
}

function cmaranicaPhaseOk(s: SubojState): boolean {
  return s.phase === 'break' || s.phase === 'lobby' || s.phase === 'standings'
}

export async function subojCmaranicaStrokes(
  code: string,
  teamToken: string,
  strokes: unknown[],
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = await findTeam(state, teamToken)
  if (!Array.isArray(strokes) || strokes.length > 400) {
    throw new Error('Kresba je príliš veľká.')
  }
  const clean = sanitizeCmaranicaStrokes(strokes)
  await updateSuboj(code, (s) => {
    if (s.pausedAt || !cmaranicaPhaseOk(s) || !s.cmaranica || s.cmaranica.state !== 'drawing') return null
    if (s.cmaranica.drawerTeamId !== team.id) {
      throw new Error('Kreslí len vylosovaný tím.')
    }
    s.cmaranica.strokes = clean
    return s
  }, { initial })
}

/** Tlačidlo na prihlásenie sa: tím pri inom stole vie odpoveď. */
export async function subojCmaranicaBuzz(code: string, teamToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  const team = await findTeam(state, teamToken)
  await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (!cmaranicaPhaseOk(s) || !s.cmaranica || s.cmaranica.state !== 'drawing') {
      throw new Error('Čmáranica práve nebeží.')
    }
    if (s.cmaranica.drawerTeamId === team.id) {
      throw new Error('Kresliaci tím sa neprihlasuje.')
    }
    if (!s.cmaranica.buzzes.some((b) => b.teamId === team.id)) {
      s.cmaranica.buzzes.push({
        teamId: team.id,
        teamName: team.name,
        at: new Date().toISOString(),
      })
    }
    return s
  }, { initial })
}

/** Moderátor schvaľuje: správny tip ukončí a odhalí, nesprávny pustí ďalšieho. */
export async function subojCmaranicaJudge(
  code: string,
  hostToken: string,
  correct: boolean,
): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    assertNotPaused(s)
    if (!cmaranicaPhaseOk(s) || !s.cmaranica) return null
    if (correct) {
      s.cmaranica.state = 'revealed'
      const winner = s.cmaranica.buzzes[0]
      s.log.push(
        `Čmáranica uhádnutá${winner ? ` (tím „${winner.teamName}")` : ''} — bez bodov, len minihra.`,
      )
    } else {
      s.cmaranica.buzzes = s.cmaranica.buzzes.slice(1)
    }
    return s
  }, { initial })
}

/** Moderátor ukončí TV obrazovku (Daniel 16. 12. 2026): TV je čistá
 *  obrazovka bez ovládania, ukončuje ju moderátor zo svojej stránky. */
export async function subojEndTv(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  await updateSuboj(code, (s) => {
    s.tvEnded = true
    s.log.push('TV obrazovka ukončená moderátorom.')
    return s
  }, { initial })
}

/** Moderátor prepne, čo TV ukazuje (Daniel 16. 12. 2026). */
export async function subojSetTvDisplay(code: string, hostToken: string, display: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const d = display === 'standings' || display === 'break' || display === 'league' ? display : 'auto'
  await updateSuboj(code, (s) => { s.tvDisplay = d; return s }, { initial })
}

/** Začiatočný odpočet pred kvízom/kolom (Daniel 16. 12. 2026):
 *  moderátor stlačí tlačidlo, na TV aj telefónoch tímov beží 60 s odpočet. */
export async function subojStartCountdown(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    assertNotPaused(s)
    // 60 sekúnd čísel 60..1 + 1 sekunda ŠTART! (Daniel 16. 12. 2026).
    s.countdownEndsAt = new Date(Date.now() + 61_000).toISOString()
    s.log.push('Začiatočný odpočet 60 sekúnd.')
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Moderátor odpočet predčasne ukončí/preskočí: skočí rovno na ŠTART!. */
export async function subojStopCountdown(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    if (s.countdownEndsAt && Date.parse(s.countdownEndsAt) > Date.now() + 1000) {
      s.countdownEndsAt = new Date(Date.now() + 1000).toISOString()
      s.log.push('Začiatočný odpočet preskočený.')
    }
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Inštruktážne video pred začiatkom (Daniel 18. 12. 2026): moderátor
 *  ho tlačidlom v lobby pustí na TV na celú obrazovku so zvukom.
 *  Video má 60 s; čas na serveri je o niečo dlhší kvôli načítaniu.
 *  Ak TV nie je pripojená, nič sa nespustí a klient video prehrá
 *  moderátorovi na jeho zariadení. */
export async function subojStartIntroVideo(
  code: string,
  hostToken: string,
): Promise<{ tvConnected: boolean }> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const tvConnected =
    state.tvEnded !== true &&
    !!state.tvLastSeenAt &&
    Date.now() - Date.parse(state.tvLastSeenAt) < 45_000
  if (!tvConnected) return { tvConnected: false }
  const { state: nextState } = await updateSuboj(code, (s) => {
    s.introVideoEndsAt = new Date(Date.now() + 65_000).toISOString()
    s.log.push('Inštruktážne video spustené na TV.')
    return s
  }, { initial })
  return { tvConnected: true, ...subojPingResult(code, nextState) }
}

/** Moderátor inštruktážne video zastaví/skryje — TV sa vráti do lobby. */
export async function subojStopIntroVideo(code: string, hostToken: string): Promise<unknown> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    if (s.introVideoEndsAt) {
      s.introVideoEndsAt = null
      s.log.push('Inštruktážne video zastavené moderátorom.')
    }
    return s
  }, { initial })
  return subojPingResult(code, nextState)
}

/** Zrušenie starej hry priamo z TV (Daniel 16. 12. 2026): malé tlačidlo
 *  s potvrdením na TV, overené TV tokenom. */
export async function subojCancelFromTv(code: string, tvToken: string): Promise<void> {
  const { game, state } = await fetchSubojGame(code)
  if (!state.tvTokenHashes?.includes(await hashToken(tvToken))) throw new Error('TV nie je pripojená k tomuto večeru.')
  await supabase.from('games').delete().eq('id', game.id)
}

export async function subojEndEvening(code: string, hostToken: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  const { state: nextState } = await updateSuboj(code, (s) => {
    s.pausedAt = null
    if (s.phase !== 'finished') finishEvening(s)
    if (s.phase === 'tiebreak') {
      const teams = activeTeams(s)
      const max = Math.max(0, ...teams.map((t) => t.score))
      s.winnerIds = teams.filter((t) => t.score === max && max > 0).map((t) => t.id)
      s.phase = 'finished'
      s.finishedAt = new Date().toISOString()
    }
    s.log.push('Večer ukončený moderátorom.')
    return s
  }, { initial })
  if (nextState.phase === 'finished') await archiveFinishedEvening(code, nextState)
}

/**
 * Nová hra v tom istom večeri (Daniel 18. 12. 2026): moderátor vyberie
 * nový balíček/tému a pokračuje sa s tými istými tímami a TV —
 * nikto sa neodpája a kód večera sa nemení. Body sa vynulujú a večer
 * sa vráti do lobby s novým setom otázok. Dostupné počas večera aj
 * po finále; potvrdenie proti omylu rieši klient.
 */
export async function subojNewGame(code: string, hostToken: string, theme: string): Promise<void> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  // Vlastný balíček z editora: theme = jeho id, overí sa existencia
  // v DB (neexistujúci padne na 'mix'), kolá podľa počtu otázok.
  const resolved = await resolveSubojTheme(String(theme ?? ''))
  const cleanTheme = resolved.theme
  // Pevné balíky sú set 5 × 10; pri témach ostáva nastavenie večera.
  const rounds = resolved.rounds ?? state.settings.rounds
  const perRound = resolved.perRound ?? state.settings.perRound
  const generated = await generateSet(rounds, perRound, cleanTheme)
  // Skončená hra patrí do histórie/ligy skôr, než sa body vynulujú.
  if (state.phase === 'finished') await archiveFinishedEvening(code, state)
  await updateSuboj(code, (s) => {
    s.gameId = uid()
    s.finishedAt = null
    // Nová hra po expirácii večer oživí — expired flag musí preč,
    // inak by sa nová hra nikdy nezapísala do archívu/ligy.
    s.expired = false
    s.theme = cleanTheme
    s.themeLabel = generated.label ?? resolved.label ?? undefined
    s.settings = { ...s.settings, rounds, perRound }
    s.questions = generated.questions
    s.practice = generated.practice
    s.phase = 'lobby'
    s.nextIndex = 0
    s.current = null
    s.breakEndsAt = null
    s.breakAfterRound = null
    s.cmaranica = null
    s.countdownEndsAt = null
    s.introVideoEndsAt = null
    s.pausedAt = null
    s.lastSkippedAt = null
    s.tvDisplay = 'auto'
    s.tvEnded = false
    s.breakVote = { open: false, votes: {}, result: s.breakVote?.result ?? null }
    s.tieGuesses = {}
    s.tiebreakRan = false
    s.winnerIds = []
    // Schválené otázky od tímov (aj zo skončenej fázy) sa zaradia do
    // nového setu namiesto klasických z banky, až potom sa zoznam maže.
    for (const tq of s.teamQuestions.filter((x) => x.status === 'schvalena')) {
      if (s.questions.some((x) => x.key === `tim-${tq.id}`)) continue
      const candidates = s.questions
        .map((x, i) => ({ x, i }))
        .filter(({ x }) => x.type === 'klasicka' && x.source === 'banka')
      if (candidates.length === 0) break
      const target = pick(candidates)
      s.questions[target.i] = {
        key: `tim-${tq.id}`,
        type: 'klasicka',
        category: 'Otázka od tímu',
        question: tq.text,
        options: tq.options,
        correct: tq.correct,
        fact: `Správna odpoveď: ${tq.options[tq.correct]}. Otázku poslal tím ${tq.teamName}.`,
        difficulty: 2,
        source: 'tim',
      }
    }
    s.teamQuestions = []
    s.hostAlerts = []
    s.lastAudit = null
    for (const t of s.teams) {
      t.score = 0
      t.roundScores = []
      t.correct = 0
      t.fastestMs = null
    }
    s.log.push(
      `Nová hra: moderátor vybral ${generated.label ?? resolved.label ?? `tému ${cleanTheme}`}, ` +
        'body vynulované, tímy a TV ostávajú pripojené.',
    )
    return s
  }, { initial })
}

export async function subojDeleteEvening(code: string, hostToken: string): Promise<void> {
  const { game, state } = await fetchSubojGame(code)
  await assertHost(state, hostToken)
  await supabase.from('games').delete().eq('id', game.id)
}


// --- Archív moderátora: história, vlastné otázky, liga/sezóna (dávka 2) ---

/** História večerov + vlastné otázky + liga — len moderátor s PIN-om
 *  (pred večerom) alebo host tokenom (počas večera). Tímy ani TV
 *  históriu a vlastné otázky nikdy nedostanú. */
export async function subojArchive(
  pin: string,
  code: string,
  hostToken: string,
  testMode?: boolean,
) {
  const test = await assertArchiveHost(pin, code, hostToken, testMode)
  const { archive } = await fetchArchive(test)
  return archiveView(archive, test)
}

/** Liga aktuálnej sezóny pre moderátora a TV obrazovku (token večera). */
export async function subojLeague(code: string, token: string) {
  const { state } = await fetchSubojGame(code)
  await assertTvOrHost(state, token)
  const test = isTestEvening(state)
  const { archive } = await fetchArchive(test)
  return leagueOf(archive, test)
}

function cleanCustomQuestion(q: {
  id?: string
  question: string
  options: string[]
  correct: number
  fact?: string
  category?: string
}): Omit<SubojCustomQuestion, 'id' | 'createdAt' | 'updatedAt' | 'usedCount' | 'lastUsedAt'> {
  const question = String(q?.question ?? '').trim().slice(0, 200)
  const options = (Array.isArray(q?.options) ? q.options : []).map((o) =>
    String(o).trim().slice(0, 80),
  )
  const correct = Math.round(Number(q?.correct))
  if (question.length < 5) throw new Error('Vlastná otázka potrebuje text aspoň 5 znakov.')
  if (options.length !== 4 || options.some((o) => !o)) {
    throw new Error('Vlastná otázka potrebuje všetky 4 možnosti A–D.')
  }
  if (new Set(options.map((o) => o.toLowerCase())).size !== 4) {
    throw new Error('Možnosti A–D musia byť navzájom rôzne.')
  }
  if (!(correct >= 0 && correct <= 3)) {
    throw new Error('Označ správnu možnosť A–D.')
  }
  return {
    question,
    options,
    correct,
    fact: String(q?.fact ?? '').trim().slice(0, 300),
    category: String(q?.category ?? '').trim().slice(0, 40) || 'Vlastná otázka',
  }
}

/** Pridať alebo upraviť vlastnú otázku moderátora v knižnici. */
export async function subojSaveCustomQuestion(
  pin: string,
  code: string,
  hostToken: string,
  q: { id?: string; question: string; options: string[]; correct: number; fact?: string; category?: string },
  testMode?: boolean,
) {
  const test = await assertArchiveHost(pin, code, hostToken, testMode)
  const clean = cleanCustomQuestion(q)
  const now = new Date().toISOString()
  const archive = await updateArchive(test, (a) => {
    if (q?.id) {
      const existing = a.customQuestions.find((x) => x.id === q.id)
      if (!existing) throw new Error('Vlastná otázka už v knižnici nie je.')
      Object.assign(existing, clean, { updatedAt: now })
    } else {
      if (a.customQuestions.length >= ARCHIVE_MAX_CUSTOM) {
        throw new Error(`Knižnica vlastných otázok je plná (najviac ${ARCHIVE_MAX_CUSTOM}).`)
      }
      a.customQuestions.unshift({
        id: uid(), ...clean, createdAt: now, updatedAt: now, usedCount: 0, lastUsedAt: null,
      })
    }
    return a
  })
  return archiveView(archive, test)
}

/** Zmazať vlastnú otázku z knižnice (už zaradená kópia vo večeri ostáva). */
export async function subojDeleteCustomQuestion(
  pin: string,
  code: string,
  hostToken: string,
  id: string,
  testMode?: boolean,
) {
  const test = await assertArchiveHost(pin, code, hostToken, testMode)
  const archive = await updateArchive(test, (a) => {
    a.customQuestions = a.customQuestions.filter((x) => x.id !== id)
    return a
  })
  return archiveView(archive, test)
}

/**
 * Použiť vlastnú otázku v tomto večeri (len v lobby pred štartom):
 * nahradí jednu otázku setu — prednostne klasickú z banky, inak hociktorú
 * z banky (aj v pevnom balíčku, moderátor to robí vedome). Počet kôl
 * a otázok sa nemení. Tá istá vlastná otázka sa do jedného večera
 * nezaradí dvakrát.
 */
export async function subojUseCustomQuestion(
  code: string,
  hostToken: string,
  customId: string,
): Promise<{ index: number; round: number }> {
  const initial = await fetchSubojGame(code)
  const { state } = initial
  await assertHost(state, hostToken)
  if (state.phase !== 'lobby') {
    throw new Error('Vlastná otázka sa do večera zaraďuje v lobby pred štartom.')
  }
  const { archive } = await fetchArchive(state.test === true)
  const custom = archive.customQuestions.find((x) => x.id === customId)
  if (!custom) throw new Error('Vlastná otázka už v knižnici nie je.')
  const key = `moderator-${custom.id}`
  if (state.questions.some((x) => x.key === key)) {
    throw new Error('Táto vlastná otázka už v tomto večeri je.')
  }
  let placedIndex = -1
  await updateSuboj(code, (s) => {
    if (s.phase !== 'lobby') throw new Error('Vlastná otázka sa do večera zaraďuje v lobby pred štartom.')
    if (s.questions.some((x) => x.key === key)) {
      throw new Error('Táto vlastná otázka už v tomto večeri je.')
    }
    const indexed = s.questions.map((x, i) => ({ x, i }))
    const classic = indexed.filter(({ x }) => x.type === 'klasicka' && x.source === 'banka')
    const anyBank = indexed.filter(({ x }) => x.source === 'banka')
    const pool = classic.length > 0 ? classic : anyBank
    if (pool.length === 0) throw new Error('V sete už nie je otázka, ktorú by vlastná nahradila.')
    const target = pick(pool)
    placedIndex = target.i
    s.questions[target.i] = {
      key,
      type: 'klasicka',
      category: custom.category || 'Vlastná otázka',
      question: custom.question,
      options: [...custom.options],
      correct: custom.correct,
      fact: custom.fact || `Správna odpoveď: ${custom.options[custom.correct]}.`,
      difficulty: 2,
      source: 'moderator',
    }
    s.log.push(
      `Vlastná otázka moderátora zaradená ako otázka ${target.i + 1}/${s.questions.length} ` +
        `(${roundOf(s, target.i)}. kolo).`,
    )
    return s
  }, { initial })
  // Počítadlo použitia v knižnici (len informácia pre moderátora).
  try {
    await updateArchive(state.test === true, (a) => {
      const item = a.customQuestions.find((x) => x.id === customId)
      if (item) {
        item.usedCount += 1
        item.lastUsedAt = new Date().toISOString()
      }
      return a
    })
  } catch {
    /* počítadlo nesmie pokaziť zaradenie otázky */
  }
  return { index: placedIndex, round: roundOf(state, placedIndex) }
}

/** Začať novú sezónu ligy: body sa počítajú od nuly, história ostáva. */
export async function subojNewSeason(
  pin: string,
  code: string,
  hostToken: string,
  testMode?: boolean,
) {
  const test = await assertArchiveHost(pin, code, hostToken, testMode)
  const archive = await updateArchive(test, (a) => {
    a.season = {
      id: uid(),
      number: a.season.number + 1,
      startedAt: new Date().toISOString(),
    }
    return a
  })
  return archiveView(archive, test)
}

// --- Editor balíčkov: akcie pre Windows program (28. 12. 2026) ---
// Všetky chránené moderátorským PIN-om ako prvým argumentom; v
// game-api sú v NO_PING, PIN_ACTIONS aj ADMIN_OR_PUBLIC, takže
// fungujú aj počas údržby stránky a PIN nikdy neskončí v názve
// broadcast kanála. Úložisko a generovanie sú vyššie pri FIXED_PACKS.

function cleanEditorPackLabel(label: unknown, fallback: string): string {
  const clean = String(label ?? '').trim()
  if (clean.length > EDITOR_LIMITS.label) {
    throw new Error(`Názov balíčka je príliš dlhý (najviac ${EDITOR_LIMITS.label} znakov).`)
  }
  return clean || fallback
}

function newCustomPackId(): string {
  const buf = new Uint8Array(6)
  crypto.getRandomValues(buf)
  return `vlastny-${[...buf].map((b) => b.toString(16).padStart(2, '0')).join('')}`
}

function findCustomPackOrThrow(
  store: SubojEditorStore,
  packId: string,
): SubojEditorCustomPack {
  const pack = store.customPacks.find((p) => p.id === packId)
  if (!pack) throw new Error('Vlastný balíček sa v editore nenašiel.')
  return pack
}

function assertEditorIndex(index: unknown, length: number): number {
  const idx = Math.round(Number(index))
  if (!Number.isInteger(idx) || idx < 0 || idx >= length) {
    throw new Error('Otázka v balíčku neexistuje.')
  }
  return idx
}

/**
 * Kópia otázky do vlastného balíčka. Obrázková a hudobná otázka sa
 * skopíruje ako klasická textová BEZ média (obrázok ani ukážka sa do
 * vlastného balíčka neprenášajú) a text nesie značku šablóny, takže
 * balíček sa nedá hrať, kým moderátor texty neprepíše — inak by
 * tímy videli „Čo je na obrázku?“ bez obrázka. Správna odpoveď je
 * v texte uvedená len pre moderátora v editore.
 */
function copiedEditorQuestion(q: SubojEditorQuestion): SubojEditorStoredQuestion {
  if (q.type === 'obrazkova') {
    return cleanEditorQuestion({
      type: 'klasicka',
      category: q.category,
      question:
        `Obrázková otázka bez obrázka ${EDITOR_TEMPLATE_MARK} text otázky ` +
        `(správna odpoveď: ${q.options[q.correct] ?? ''})`,
      options: q.options,
      correct: q.correct,
      fact: q.fact,
      difficulty: q.difficulty,
    })
  }
  if (q.type === 'hudobna') {
    return cleanEditorQuestion({
      type: 'klasicka',
      category: q.category,
      question:
        `Hudobná otázka bez ukážky ${EDITOR_TEMPLATE_MARK} text otázky ` +
        `(skladba: ${q.options[q.correct] ?? ''}, interpret: ${q.artist})`,
      options: q.options,
      correct: q.correct,
      fact: q.fact,
      difficulty: q.difficulty,
    })
  }
  return cleanEditorQuestion(q)
}

/** Zoznam balíčkov editora: všetkých 70 pevných + vlastné.
 *  `edited` je počet prepísaných otázok pevného balíčka. */
export async function subojEditorPacks(pin: string) {
  assertModeratorPin(pin)
  const { store } = await fetchEditorStore(true)
  const categoryOrder = ['Všeobecné', 'Slovensko', 'Vianočné', 'Obrázkové', 'Filmy', 'Hudobné']
  const fixed = Object.entries(FIXED_PACKS)
    .map(([id, pack]) => ({
      id,
      label: pack.label,
      category: fixedPackCategory(id) ?? 'Všeobecné',
      custom: false,
      questions: pack.questions.length,
      practice: pack.practice.length,
      edited: Object.keys(store.overrides).filter((k) => k.startsWith(`${id}:`)).length,
    }))
    .sort(
      (a, b) =>
        categoryOrder.indexOf(a.category) - categoryOrder.indexOf(b.category) ||
        a.label.localeCompare(b.label, 'sk'),
    )
  const custom = store.customPacks.map((pack) => ({
    id: pack.id,
    label: pack.label,
    category: 'Vlastné',
    custom: true,
    questions: pack.questions.length,
    practice: pack.practice.length,
    edited: 0,
  }))
  return { packs: [...fixed, ...custom] }
}

/** Celý balíček pre editor: rozlíšené texty z bánk (hudobné bez
 *  iTunes) s aplikovanými prepismi, resp. uložené otázky vlastného. */
export async function subojEditorGetPack(pin: string, packId: string) {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  const { store } = await fetchEditorStore(true)
  if (FIXED_PACKS[id]) {
    const resolved = await resolveFixedPackEditor(id, store)
    return {
      id,
      label: FIXED_PACKS[id].label,
      category: fixedPackCategory(id) ?? 'Všeobecné',
      custom: false,
      practice: resolved.practice,
      questions: resolved.questions,
    }
  }
  const pack = findCustomPackOrThrow(store, id)
  const withEdited = (list: SubojEditorStoredQuestion[]): SubojEditorQuestion[] =>
    list.map((q) => ({
      ...q,
      options: [...q.options],
      items: [...q.items],
      notes: [...q.notes],
      edited: false,
    }))
  return {
    id: pack.id,
    label: pack.label,
    category: 'Vlastné',
    custom: true,
    practice: withEdited(pack.practice),
    questions: withEdited(pack.questions),
  }
}

/**
 * Uloží otázku z editora. Pevný balíček = prepis (override), typ
 * otázky sa nemení (médium originálu ostáva); vlastný balíček =
 * zápis priamo do balíčka a nesie len textové typy.
 */
export async function subojEditorSaveQuestion(
  pin: string,
  packId: string,
  practice: boolean,
  index: number,
  q: unknown,
): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  const isPractice = practice === true
  if (FIXED_PACKS[id]) {
    const pack = FIXED_PACKS[id]
    const specs = isPractice ? pack.practice : pack.questions
    const idx = assertEditorIndex(index, specs.length)
    const base = await balikQuestion(specs[idx], pack.label, false)
    const input = { ...((q ?? {}) as Record<string, unknown>) }
    if (!String(input.type ?? '').trim()) input.type = base.type
    if (input.type !== base.type) {
      throw new Error(
        'Typ otázky pevného balíčka sa v editore nemení — obrázok ani ukážka by sa stratili. ' +
          'Ak chceš iný typ, skopíruj balíček ako vlastný.',
      )
    }
    if (!String(input.category ?? '').trim()) input.category = base.category
    const clean = cleanEditorQuestion(input)
    await updateEditorStore((s) => {
      s.overrides[editorOverrideKey(id, isPractice, idx)] = clean
      return s
    })
    return { ok: true }
  }
  if (isCustomPackId(id)) {
    const type = String(((q ?? {}) as Record<string, unknown>).type ?? '')
    if (type === 'obrazkova' || type === 'hudobna') {
      throw new Error(
        'Vlastný balíček nesie len textové otázky (klasická / zoraďovačka) — ' +
          'obrázok ani hudobnú ukážku doň uložiť nejde.',
      )
    }
    const clean = cleanEditorQuestion(q)
    await updateEditorStore((s) => {
      const pack = findCustomPackOrThrow(s, id)
      const list = isPractice ? pack.practice : pack.questions
      list[assertEditorIndex(index, list.length)] = clean
      return s
    })
    return { ok: true }
  }
  throw new Error('Balíček sa v editore nenašiel.')
}

/** Zmaže prepis otázky pevného balíčka — vráti sa pôvodná podoba. */
export async function subojEditorResetQuestion(
  pin: string,
  packId: string,
  practice: boolean,
  index: number,
): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  if (!FIXED_PACKS[id]) {
    throw new Error('Pôvodná podoba sa vracia len pri pevnom balíčku — vlastný balíček ju nemá.')
  }
  const specs = practice === true ? FIXED_PACKS[id].practice : FIXED_PACKS[id].questions
  const idx = assertEditorIndex(index, specs.length)
  await updateEditorStore((s) => {
    delete s.overrides[editorOverrideKey(id, practice === true, idx)]
    return s
  })
  return { ok: true }
}

/**
 * Nový vlastný balíček: bez zdroja 4 cvičné + 50 šablónových
 * klasických otázok na vyplnenie, so zdrojom kópia rozlíšených
 * otázok (vrátane prepisov; obrázkové/hudobné ako klasické textové
 * bez médií, pozri copiedEditorQuestion).
 */
export async function subojEditorCreatePack(
  pin: string,
  label: string,
  copyFromId?: string,
): Promise<{ id: string; label: string }> {
  assertModeratorPin(pin)
  const copyId = String(copyFromId ?? '').trim()
  let practice: SubojEditorStoredQuestion[]
  let questions: SubojEditorStoredQuestion[]
  let fallbackLabel = 'Nový vlastný balíček'
  if (copyId) {
    const { store } = await fetchEditorStore(true)
    if (FIXED_PACKS[copyId]) {
      const resolved = await resolveFixedPackEditor(copyId, store)
      practice = resolved.practice.map(copiedEditorQuestion)
      questions = resolved.questions.map(copiedEditorQuestion)
      fallbackLabel = `${FIXED_PACKS[copyId].label} (kópia)`
    } else if (isCustomPackId(copyId)) {
      const source = findCustomPackOrThrow(store, copyId)
      const copyList = (list: SubojEditorStoredQuestion[]) =>
        list.map((q) => copiedEditorQuestion({ ...q, edited: false }))
      practice = copyList(source.practice)
      questions = copyList(source.questions)
      fallbackLabel = `${source.label} (kópia)`
    } else {
      throw new Error('Zdrojový balíček na kopírovanie sa nenašiel.')
    }
  } else {
    practice = [1, 2, 3, 4].map((n) => editorTemplateQuestion(n))
    questions = Array.from({ length: 50 }, (_, i) => editorTemplateQuestion(i + 1))
  }
  const cleanLabel = cleanEditorPackLabel(label, fallbackLabel.slice(0, EDITOR_LIMITS.label))
  let id = newCustomPackId()
  await updateEditorStore((s) => {
    if (s.customPacks.length >= EDITOR_MAX_CUSTOM_PACKS) {
      throw new Error(`Vlastných balíčkov môže byť najviac ${EDITOR_MAX_CUSTOM_PACKS}.`)
    }
    while (s.customPacks.some((p) => p.id === id)) id = newCustomPackId()
    s.customPacks.push({ id, label: cleanLabel, practice, questions })
    return s
  })
  return { id, label: cleanLabel }
}

export async function subojEditorRenamePack(
  pin: string,
  packId: string,
  label: string,
): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  if (FIXED_PACKS[id]) throw new Error('Pevný balíček sa premenovať nedá.')
  const cleanLabel = cleanEditorPackLabel(label, '')
  if (!cleanLabel) throw new Error('Balíček potrebuje názov.')
  await updateEditorStore((s) => {
    findCustomPackOrThrow(s, id).label = cleanLabel
    return s
  })
  return { ok: true }
}

export async function subojEditorDeletePack(
  pin: string,
  packId: string,
): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  if (FIXED_PACKS[id]) throw new Error('Pevný balíček sa zmazať nedá.')
  await updateEditorStore((s) => {
    findCustomPackOrThrow(s, id)
    s.customPacks = s.customPacks.filter((p) => p.id !== id)
    return s
  })
  return { ok: true }
}

/** Pridá šablónovú otázku na koniec vlastného balíčka. */
export async function subojEditorAddQuestion(
  pin: string,
  packId: string,
  practice: boolean,
): Promise<{ index: number }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  if (FIXED_PACKS[id]) {
    throw new Error('Do pevného balíčka sa otázky nepridávajú — skopíruj ho ako vlastný.')
  }
  const isPractice = practice === true
  let newIndex = -1
  await updateEditorStore((s) => {
    const pack = findCustomPackOrThrow(s, id)
    const list = isPractice ? pack.practice : pack.questions
    const max = isPractice ? EDITOR_MAX_PRACTICE : EDITOR_MAX_QUESTIONS
    if (list.length >= max) {
      throw new Error(
        isPractice
          ? `Cvičných otázok môže byť najviac ${max}.`
          : `Hlavných otázok môže byť najviac ${max}.`,
      )
    }
    list.push(editorTemplateQuestion(list.length + 1))
    newIndex = list.length - 1
    return s
  })
  return { index: newIndex }
}

/** Zmaže otázku vlastného balíčka; minimá (1 cvičná, 10 hlavných) ostávajú. */
export async function subojEditorDeleteQuestion(
  pin: string,
  packId: string,
  practice: boolean,
  index: number,
): Promise<{ ok: true }> {
  assertModeratorPin(pin)
  const id = String(packId ?? '')
  if (FIXED_PACKS[id]) {
    throw new Error('Z pevného balíčka sa otázky nemažú — skopíruj ho ako vlastný.')
  }
  const isPractice = practice === true
  await updateEditorStore((s) => {
    const pack = findCustomPackOrThrow(s, id)
    const list = isPractice ? pack.practice : pack.questions
    const idx = assertEditorIndex(index, list.length)
    const min = isPractice ? EDITOR_MIN_PRACTICE : EDITOR_MIN_QUESTIONS
    if (list.length <= min) {
      throw new Error(
        isPractice
          ? `Balíček musí mať aspoň ${min} cvičnú otázku.`
          : `Balíček musí mať aspoň ${min} hlavných otázok.`,
      )
    }
    list.splice(idx, 1)
    return s
  })
  return { ok: true }
}

/** Odznak NAŽIVO na tlačidle Súboj mozgov (bez prezradenia kódu).
 *  Svieti len pri nedávnej skutočnej aktivite; starý nedokončený
 *  večer po 2 hodinách nečinnosti rovno automaticky ukončí, aby
 *  nesvietil NAŽIVO, keď sa už dávno nehrá (Daniel, 22. 12. 2026). */
export async function subojLiveStatus(): Promise<{ live: boolean; teams: number }> {
  try {
    const { data } = await supabase
      .from('games')
      .select(
        'code, status, test:kviz_state->test, phase:kviz_state->>phase, createdAt:kviz_state->>createdAt, lastActivityAt:kviz_state->>lastActivityAt, pausedAt:kviz_state->>pausedAt, lastSkippedAt:kviz_state->>lastSkippedAt, teams:kviz_state->teams, current:kviz_state->current, teamQuestions:kviz_state->teamQuestions',
      )
      .eq('mode', 'kviz')
      .in('status', ['playing', 'lobby'])
      .eq('kviz_state->>suboj', 'true')
      .order('created_at', { ascending: false })
      .limit(20)
    for (const row of data ?? []) {
      const r = row as {
        code: string
        status: string
        test?: boolean
        phase?: string
      } & Partial<ActivitySource>
      if (r.phase === 'finished') continue
      if (subojInactive(r)) {
        // Samo sa vypne: ukončí sa v DB, nielen skryje odznak.
        await updateSuboj(r.code, (st) => (expireInactiveEvening(st) ? st : null), {
          touchActivity: false,
        }).catch(() => null)
        continue
      }
      const hasTestTeam = (r.teams ?? []).some(
        (t) => t.test === true || isTestTeamName(t.name),
      )
      if (!r.test && !hasTestTeam && r.status === 'playing') {
        return { live: true, teams: (r.teams ?? []).filter((t) => !t.removed).length }
      }
    }
  } catch {
    /* odznak je doplnok */
  }
  return { live: false, teams: 0 }
}

/** High-scores: víťazi posledných večerov (záloha výsledkov v DB). */
export async function subojHighScores(): Promise<
  { code: string; venue: string; at: string; winners: { name: string; score: number }[] }[]
> {
  try {
    const { data } = await supabase
      .from('games')
      .select(
        'code, created_at, test:kviz_state->test, expired:kviz_state->expired, venue:kviz_state->>venue, winnerIds:kviz_state->winnerIds, teams:kviz_state->teams',
      )
      .eq('mode', 'kviz')
      .eq('status', 'finished')
      .eq('kviz_state->>suboj', 'true')
      .order('created_at', { ascending: false })
      .limit(30)
    const out: { code: string; venue: string; at: string; winners: { name: string; score: number }[] }[] = []
    for (const row of data ?? []) {
      const r = row as {
        code: string
        created_at: string
        test?: boolean
        expired?: boolean
        venue?: string
        winnerIds?: string[]
        teams?: SubojTeam[]
      }
      if (
        r.test ||
        r.expired ||
        (r.teams ?? []).some((t) => t.test === true || isTestTeamName(t.name))
      ) continue
      const winners = (r.teams ?? [])
        .filter((t) => (r.winnerIds ?? []).includes(t.id))
        .map((t) => ({ name: t.name, score: Math.round(t.score) }))
      if (winners.length === 0) continue
      out.push({ code: r.code, venue: r.venue ?? '', at: r.created_at, winners })
      if (out.length >= 10) break
    }
    return out
  } catch {
    return []
  }
}
