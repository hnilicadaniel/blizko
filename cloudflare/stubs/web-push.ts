// Náhrada npm:web-push v Cloudflare builde (presun 29. 12. 2026).
// Push oznamy z Windows programu (adminSendPush) a claim push zatiaľ
// na Cloudflare nebežia — web-push potrebuje Node crypto/https.
// Ďalší krok: prepísať na WebCrypto (VAPID ES256 + aes128gcm).
// deno-lint-ignore-file no-explicit-any
export default {
  setVapidDetails(..._args: any[]): void {},
  async sendNotification(..._args: any[]): Promise<never> {
    throw new Error('Push oznamy zatiaľ na Cloudflare nebežia.')
  },
}
