// Zbalí celú Edge Function game-api (index + core + db + dáta) do
// jediného súboru supabase/functions/_shared/game-api.bundle.mjs.
// Dashboard editor pri vkladaní dlhý index.ts skracoval (chýbali akcie
// startGame/leaveGame → „Neznáma akcia.“), preto sa do dashboardu vkladá
// len minimálny dashboard-index.ts, ktorý tento bundle importuje
// z raw GitHubu pripnutý na konkrétny commit.
// Použitie: node scripts/build-game-api-bundle.mjs
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

await build({
  entryPoints: [path.join(root, 'supabase/functions/game-api/index.ts')],
  outfile: path.join(root, 'supabase/functions/_shared/game-api.bundle.mjs'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  minify: true,
  // supabase-js dodá Deno runtime cez JSR; Deno globál ostáva externý.
  external: ['jsr:*', 'npm:*'],
  banner: {
    js: '// ?BLIZKO! game-api bundle — generované scripts/build-game-api-bundle.mjs, needitovať ručne.',
  },
  logLevel: 'info',
})
