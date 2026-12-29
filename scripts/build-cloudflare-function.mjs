// Zbalí herný server pre Cloudflare Pages Functions do catch-all
// functions/api/game-api/[[path]].js, takže obslúži podcesty
// https://blizko.win/api/game-api/* (napr. .../sprava/...).
// Samotnú presnú cestu /api/game-api (POST akcií aj media GET
// ?media=...) obslúži functions/api/game-api/index.js, ktorý len
// re-exportuje onRequest z tohto bundle — [[path]] podľa
// dokumentácie Pages chytá segmenty až za základnou cestou,
// takže bez index.js by presná cesta nemusela funkciu trafiť.
// (Starý výstup functions/api/game-api.js obsluhoval len presnú
// cestu a podcesty padali do SPA HTML.)
// Spúšťa sa ako súčasť `npm run build`, takže Cloudflare Pages ho
// pri každom nasadení z GitHubu vygeneruje nanovo; vygenerovaný
// súbor sa do repozitára necommituje.
// Deno/JSR/NPM špecifiká sa nahradia stubmi v cloudflare/stubs/:
//  - jsr:@supabase/supabase-js -> DB ide cez D1 binding,
//  - npm:web-push -> WebCrypto implementácia (VAPID + aes128gcm,
//    test: node cloudflare/web-push.test.mjs),
//  - npm:imagescript -> skutočný balík imagescript z dependencies
//    (rovnaká verzia 4.5.1 ako v Dene; čistý JS bez WASM, vlákna
//    sa vo Workers samy vypnú — dlaždice Čo je to? bežia, len CPU
//    limit free plánu ostáva riziko, viď cloudflare/MIGRATION-MAP.md §4.2).
import { build } from 'esbuild'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

// Zvyšok po starom routingu: keby v pracovnom strome (alebo v
// build cache) ostal vygenerovaný functions/api/game-api.js,
// Cloudflare by ho nasadil ako funkciu len pre presnú cestu.
// Je to len generovaný súbor, takže zmazať ho je bezpečné.
rmSync(path.join(root, 'functions/api/game-api.js'), { force: true })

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
      path: path.join(root, 'node_modules/imagescript/dist/index.js'),
    }))
  },
}

await build({
  entryPoints: [path.join(root, 'cloudflare/game-api-entry.ts')],
  outfile: path.join(root, 'functions/api/game-api/[[path]].js'),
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
