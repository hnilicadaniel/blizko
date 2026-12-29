// Náhrada supabase-js v Cloudflare builde: na Cloudflare sa DB
// obsluhuje cez D1 binding (cloudflare/d1-client.ts), supabase-js
// sa nikdy nemá zavolať. Keby sa zavolal, zlyhá nahlas.
// deno-lint-ignore-file no-explicit-any
export function createClient(..._args: any[]): any {
  throw new Error('supabase-js nie je na Cloudflare dostupný — chýba D1 binding DB.')
}
