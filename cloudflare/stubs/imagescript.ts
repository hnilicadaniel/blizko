// Náhrada npm:imagescript v Cloudflare builde (presun 29. 12. 2026).
// Dlaždice Čo je to? potrebujú dekódovanie/orez obrázka; imagescript
// (WASM) zatiaľ v Workers builde nie je — endpoint vtedy vráti chybu
// len pre dlaždice, zvyšok hry beží. Ďalší krok: pridať imagescript
// ako npm závislosť a overiť CPU limit Workers.
// deno-lint-ignore-file no-explicit-any
export const Image: any = {
  async decode(..._args: any[]): Promise<never> {
    throw new Error('Dlaždice obrázkov zatiaľ na Cloudflare nebežia.')
  },
}
