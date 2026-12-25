import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/**
 * Boot recovery v index.html (inline script) sa spúšťala pri chybe
 * načítania KTORÉHOKOĽVEK <script> alebo <link> — aj faviconu,
 * manifestu či štýlu — a zbytočne mazala keše + odregistrovávala
 * service worker. Zotavenie má zmysel len pri zlyhaní hlavného
 * balíčka appky, preto sa podmienka pri builde zužuje len naň
 * (/assets/index-<hash>.js, v dev /src/main.tsx).
 * Keď sa text v index.html zmení a záplata nesadne, build spadne
 * nahlas namiesto tichého návratu starej chyby.
 */
function bootRecoveryMainScriptOnly(): Plugin {
  const needle = "if (t && (t.tagName === 'SCRIPT' || t.tagName === 'LINK')) {"
  const patched =
    "if (t && t.tagName === 'SCRIPT' && /\\/(?:assets\\/index-[^/]+\\.js|src\\/main\\.tsx)(?:\\?.*)?$/.test(t.src || '')) {"
  return {
    name: 'blizko-boot-recovery-main-script-only',
    transformIndexHtml(html) {
      if (html.includes(patched)) return html
      if (!html.includes(needle)) {
        throw new Error(
          'boot-recovery: podmienka v index.html sa nenašla — skontroluj inline recovery script a záplatu vo vite.config.ts.',
        )
      }
      return html.replace(needle, patched)
    },
  }
}

export default defineConfig({
  plugins: [react(), bootRecoveryMainScriptOnly()],
  build: {
    // Zhodné s tsconfig targetom; explicitné, nech sa výstup nemení
    // so zmenou predvoleného targetu vo Vite.
    target: 'es2020',
    // Zdrojové mapy do produkcie nepatria (predvolené, ale explicitné).
    sourcemap: false,
    rollupOptions: {
      output: {
        // Knižnice do vlastných chunkov: appka sa nasadzuje často,
        // React/Supabase zriedka — ich chunky tak prežijú v keši
        // prehliadača cez nasadenia a hlavný balíček je menší.
        manualChunks(id) {
          if (!id.includes('node_modules')) return undefined
          if (/node_modules\/(?:react|react-dom|scheduler)\//.test(id)) return 'vendor-react'
          if (id.includes('node_modules/@supabase/')) return 'vendor-supabase'
          if (id.includes('node_modules/qrcode.react/')) return 'vendor-qr'
          return undefined
        },
      },
    },
  },
})
