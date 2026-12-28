// Test jednorazového znovuotvorenia stránky (28. 12. 2026).
// Beží lokálne s falošnými modulmi, bez siete a bez secretov.
// Použitie: node --experimental-strip-types scripts/admin-settings.test.ts
import { build } from 'esbuild'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const outfile = path.join(mkdtempSync(path.join(tmpdir(), 'admin-settings-test-')), 'admin.bundle.mjs')

await build({
  stdin: {
    contents: `export * from ${JSON.stringify(path.join(root, 'supabase/functions/_shared/admin.ts'))}`,
    resolveDir: root,
    loader: 'ts',
  },
  bundle: true,
  format: 'esm',
  platform: 'node',
  outfile,
  logLevel: 'silent',
  plugins: [{
    name: 'stubs',
    setup(b) {
      b.onResolve({ filter: /\/db\.ts$/ }, () => ({ path: 'db', namespace: 'stub' }))
      b.onResolve({ filter: /^npm:web-push/ }, () => ({ path: 'webpush', namespace: 'stub' }))
      b.onLoad({ filter: /.*/, namespace: 'stub' }, (args) => ({
        contents: args.path === 'db'
          ? 'export const supabase = {}'
          : 'export default { setVapidDetails() {}, async sendNotification() {} }',
        loader: 'ts',
      }))
    },
  }],
})

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const core: any = await import(outfile)
let passed = 0
let failed = 0
function check(name: string, ok: boolean) {
  if (ok) passed++
  else failed++
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}`)
}

const legacyNull = core.normalizeAdminSettings({
  maintenance: null,
  disabledGames: [],
  updatedAt: '2026-12-28T10:00:00.000Z',
})
check('starý null stav otvorí stránku', legacyNull.maintenance === false)
check('starý stav nechá Bingo a Bleskové slová vypnuté',
  legacyNull.disabledGames.includes('bingo') && legacyNull.disabledGames.includes('blesk'))

const legacyTrue = core.normalizeAdminSettings({
  maintenance: true,
  disabledGames: ['faraon'],
  updatedAt: '2026-12-28T10:00:00.000Z',
})
check('starý explicitný true stav otvorí stránku', legacyTrue.maintenance === false)
check('ostatné vypnuté hry ostanú vypnuté', legacyTrue.disabledGames.includes('faraon'))

const future = core.normalizeAdminSettings({
  maintenance: true,
  disabledGames: [],
  updatedAt: '2026-12-28T14:00:00.000Z',
})
check('novšia explicitná údržba platí', future.maintenance === true)
check('novšie zapnutie Binga a Bleskových slov platí', future.disabledGames.length === 0)

console.log(`\n${passed}/${passed + failed} PASS`)
if (failed) process.exit(1)
