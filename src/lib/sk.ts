// Slovenské skloňovanie po číslovke: 1 bod, 2–4 body, 0 a 5+ bodov.
// Záporné čísla sa skloňujú podľa absolútnej hodnoty (−1 bod, −3 body).
export function skPlural(n: number, one: string, few: string, many: string): string {
  const a = Math.abs(n)
  return a === 1 ? one : a >= 2 && a <= 4 ? few : many
}

export const bodWord = (n: number): string => skPlural(n, 'bod', 'body', 'bodov')
export const sekundaWord = (n: number): string =>
  skPlural(n, 'sekunda', 'sekundy', 'sekúnd')
export const minutaWord = (n: number): string => skPlural(n, 'minúta', 'minúty', 'minút')
export const timWord = (n: number): string => skPlural(n, 'tím', 'tímy', 'tímov')
export const clovekWord = (n: number): string => skPlural(n, 'človek', 'ľudia', 'ľudí')
