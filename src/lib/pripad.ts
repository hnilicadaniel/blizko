// Klient PIN brány Prípadu večera. PIN sa overuje na serveri
// (Supabase secret), v klientovi sa neukladá.
import { callGameApi } from './game'

export async function verifyPripadPin(pin: string): Promise<void> {
  await callGameApi('pripadVerifyPin', [pin])
}
