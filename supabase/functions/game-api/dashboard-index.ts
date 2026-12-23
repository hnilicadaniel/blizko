// Minimálny index.ts na vloženie do Supabase dashboardu (Edge Functions
// → game-api → Code). Celá funkcia (core + dáta, všetkých 78 akcií) je
// v jednom bundle súbore na GitHube; dashboard editor dlhý index.ts
// pri vkladaní skracoval a akcie potom chýbali („Neznáma akcia.“).
// Po každej zmene serverového kódu: node scripts/build-game-api-bundle.mjs,
// pushnúť bundle, prepísať commit nižšie na nový a v dashboarde znova
// vložiť tento krátky súbor + Deploy updates. Verify JWT musí byť vypnuté.
import 'https://raw.githubusercontent.com/hnilicadaniel/blizko/b4acfb05659a62b106658f6a846f4667c5c804c7/supabase/functions/_shared/game-api.bundle.mjs'
