/** Simple SHA-256 hex hash for kiosk/admin PINs. This is a soft deterrent
 * against casual use of the shared kiosk device (PRD section 5/10), not a
 * security boundary against a determined attacker -- so a fast client-side
 * hash (rather than a slow server-side KDF) is an appropriate trade-off. */
export async function hashPin(pin: string): Promise<string> {
  const data = new TextEncoder().encode(pin)
  const digest = await crypto.subtle.digest('SHA-256', data)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

export async function verifyPin(pin: string, hash: string | null): Promise<boolean> {
  if (!hash) return false
  return (await hashPin(pin)) === hash
}
