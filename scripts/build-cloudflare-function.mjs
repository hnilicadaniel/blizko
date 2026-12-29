// Zbalí herný server pre Cloudflare Pages Functions do
// functions/api/game-api.js (beží na https://blizko.win/api/game-api).
// Spúšťa sa ako súčasť `npm run build`, takže Cloudflare Pages ho
// pri každom nasadení z GitHubu vygeneruje nanovo; vygenerovaný
// súbor sa do repozitára necommituje.
// Deno/JSR/NPM špecifiká sa nahradia stubmi v cloudflare/stubs/:
//  - jsr:@supabase/supabase-js -> DB ide cez D1 binding,
//  - npm:web-push -> push zatiaľ na Cloudflare nebeží,
//  - npm:imagescript -> dlaždice Čo je to? zatiaľ nebežia.
import { build } from 'esbuild'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

const stubPlugin = {
  name: 'blizko-cf-stubs',
  setup(b) {
    b.onResolve({ filter: /^jsr:@supabase\/supabase-js/ }, () => ({
      path: path.join(root, 'cloudflare/stubs/supabase-js.ts'),
    }))
    b.onResolve({ filter: /^npm:web-push/ }, () => ({
      path: path.join(root, 'cloudflare/stubs/web-push.ts'),
    }))
    b.onResolve({ filter: /^npm:imagescript/ }, () => ({
      path: path.join(root, 'cloudflare/stubs/imagescript.ts'),
    }))
  },
}

await build({
  entryPoints: [path.join(root, 'cloudflare/game-api-entry.ts')],
  outfile: path.join(root, 'functions/api/game-api.js'),
  bundle: true,
  format: 'esm',
  platform: 'neutral',
  target: 'es2022',
  minify: true,
  plugins: [stubPlugin],
  banner: {
    js: '// ?BLIZKO! game-api pre Cloudflare — generované scripts/build-cloudflare-function.mjs, needitovať ručne.',
  },
  logLevel: 'info',
})
